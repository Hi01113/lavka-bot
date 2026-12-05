/* «Домашняя лавка» mini app.
 *
 * The catalog is a static file published by the bot (catalog.json). The order is sent
 * back to the bot with Telegram.WebApp.sendData; the bot re-checks prices and stock.
 * All catalog texts are inserted with textContent, never as HTML.
 */
(function () {
  "use strict";

  var tg = window.Telegram && window.Telegram.WebApp;
  // Opened from a reply keyboard button, Telegram passes no initData at all,
  // so the platform is the only reliable sign; in a normal browser it is "unknown".
  var inTelegram = !!(tg && (tg.initData || (tg.platform && tg.platform !== "unknown") ||
    window.TelegramWebviewProxy || window.parent !== window));
  var CART_KEY = "lavka_cart_v1";
  var PROFILE_KEY = "lavka_profile_v1";
  var ORDER_VERSION = 1;
  var MAX_SEND_BYTES = 4096;
  var WEEKDAYS = ["вс", "пн", "вт", "ср", "чт", "пт", "сб"];
  var COURSES = ["soup", "main", "salad"];
  var COURSE_NAMES = { soup: "суп", main: "второе", salad: "салат" };
  var ZONES = [
    { id: "oceanus", title: "🏢 Башни Океанус", sub: "Доставка бесплатная" },
    { id: "other", title: "🛵 Другой адрес", sub: "По тарифу Grab, сумму сообщим при подтверждении" },
  ];
  var PAYMENTS = [
    { id: "full", title: "💯 100% сразу", sub: "Оплата всего заказа по VietQR после подтверждения" },
    { id: "half", title: "🌓 Предоплата 50%", sub: "Половина по VietQR, остаток при получении" },
    { id: "cash", title: "💵 Наличными при получении", sub: "Всю сумму отдаёте курьеру" },
  ];

  var catalog = null;
  var byId = {};          // product id -> product
  var catById = {};       // category id -> category
  var cart = {};          // product id -> qty
  var profile = {};
  var form = null;        // checkout form state
  var screen = "catalog"; // catalog | cart | checkout
  var activeTab = null;
  var sheetProduct = null;
  var mainHandler = null;

  // ---------- helpers ----------

  function h(tag, props) {
    var el = document.createElement(tag);
    if (props) {
      Object.keys(props).forEach(function (key) {
        var value = props[key];
        if (value === undefined || value === null || value === false) return;
        if (key === "text") el.textContent = value;
        else if (key === "class") el.className = value;
        else if (key.slice(0, 2) === "on") el.addEventListener(key.slice(2), value);
        else el.setAttribute(key, value === true ? "" : value);
      });
    }
    for (var i = 2; i < arguments.length; i++) {
      var child = arguments[i];
      if (child === null || child === undefined || child === false) continue;
      if (Array.isArray(child)) child.forEach(function (c) { if (c) el.appendChild(c); });
      else el.appendChild(typeof child === "string" ? document.createTextNode(child) : child);
    }
    return el;
  }

  function load(key, fallback) {
    try { var raw = localStorage.getItem(key); return raw ? JSON.parse(raw) : fallback; }
    catch (e) { return fallback; }
  }
  function save(key, value) {
    try { localStorage.setItem(key, JSON.stringify(value)); } catch (e) { /* private mode */ }
  }

  function group(n) { return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, " "); }
  function vnd(n) { return group(n) + " ₫"; }
  function qtyText(qty, unit) { return group(qty) + (unit === "g" ? " г" : " шт"); }
  function unitPrice(p) {
    return vnd(p.price) + (p.unit === "g" ? " / " + catalog.gramBase + " г" : " / шт");
  }
  function lineTotal(p, qty) {
    if (p.unit === "g") return Math.floor((p.price * qty + catalog.gramBase / 2) / catalog.gramBase);
    return p.price * qty;
  }
  function haptic(kind) {
    try {
      if (kind === "ok") tg.HapticFeedback.notificationOccurred("success");
      else if (kind === "err") tg.HapticFeedback.notificationOccurred("error");
      else tg.HapticFeedback.impactOccurred("light");
    } catch (e) { /* not in Telegram */ }
  }
  function toast(text) {
    var el = document.getElementById("toast");
    el.textContent = text;
    el.hidden = false;
    clearTimeout(toast.timer);
    toast.timer = setTimeout(function () { el.hidden = true; }, 2200);
  }
  function alertBox(text) {
    if (inTelegram && tg.showAlert) tg.showAlert(text); else window.alert(text);
  }
  function deliveryDay() {
    var now = new Date();
    var day = new Date(now);
    var word = "сегодня";
    if (now.getHours() >= catalog.sameDayUntil) { day.setDate(day.getDate() + 1); word = "завтра"; }
    var dd = String(day.getDate()).padStart(2, "0");
    var mm = String(day.getMonth() + 1).padStart(2, "0");
    return word + ", " + dd + "." + mm + " (" + WEEKDAYS[day.getDay()] + ")";
  }
  function placeholder(cls) { return h("div", { class: cls + " placeholder" }, "🍽"); }
  function photo(p, cls) {
    if (!p.img) return placeholder(cls);
    var img = h("img", { class: cls, src: p.img, alt: "", loading: "lazy" });
    img.addEventListener("error", function () { img.replaceWith(placeholder(cls)); });
    return img;
  }

  // ---------- cart ----------

  function available(p) { return p && p.stock; }
  function cartLines() {
    return Object.keys(cart).map(function (id) {
      return { product: byId[id], qty: cart[id] };
    }).filter(function (l) { return l.product; });
  }
  function cartTotal() {
    return cartLines().reduce(function (sum, l) {
      return sum + (available(l.product) ? lineTotal(l.product, l.qty) : 0);
    }, 0);
  }
  function cartCount() {
    return cartLines().filter(function (l) { return available(l.product); }).length;
  }
  function setQty(p, qty) {
    qty = Math.max(0, Math.min(p.max, Math.floor(qty / p.step) * p.step));
    if (qty > 0) cart[p.id] = qty; else delete cart[p.id];
    save(CART_KEY, cart);
    haptic();
    refresh();
  }
  function stepper(p, big) {
    var qty = cart[p.id] || 0;
    return h("div", { class: "stepper" + (big ? " big" : ""), onclick: function (e) { e.stopPropagation(); } },
      h("button", { type: "button", "aria-label": "Меньше", onclick: function () { setQty(p, qty - p.step); } }, "−"),
      h("span", { text: qtyText(qty, p.unit) }),
      h("button", { type: "button", "aria-label": "Больше", onclick: function () { setQty(p, qty + p.step); } }, "+"));
  }

  // ---------- lunch recommendations (soup / main / salad) ----------

  function presentCourses() {
    var present = {};
    cartLines().forEach(function (l) {
      if (!available(l.product)) return;
      var c = catById[l.product.cat];
      if (c && c.course) present[c.course] = true;
    });
    return present;
  }
  function courseCategories(course) {
    return catalog.categories.filter(function (c) {
      return c.course === course && catalog.products.some(function (p) { return p.cat === c.id && p.stock; });
    });
  }
  function joinNames(list) {
    var names = list.map(function (c) { return COURSE_NAMES[c]; });
    if (names.length <= 1) return names.join("");
    return names.slice(0, -1).join(", ") + " и " + names[names.length - 1];
  }
  function lunchBanner() {
    var present = presentCourses();
    if (!COURSES.some(function (c) { return present[c]; })) return null;
    var missing = COURSES.filter(function (c) { return !present[c]; });
    if (!missing.length) return h("div", { class: "banner" }, "🎉 Полный обед собран: суп, второе и салат!");
    var recommend = missing.filter(function (c) { return courseCategories(c).length; });
    if (!recommend.length) return null;
    var chips = [];
    recommend.forEach(function (course) {
      courseCategories(course).forEach(function (c) {
        chips.push(h("button", { class: "chip", type: "button", onclick: function () { openCategory(c.id); } }, "➕ " + c.name));
      });
    });
    return h("div", { class: "banner" },
      "💡 Рекомендуем взять ещё " + joinNames(recommend) + ", получится полный обед.",
      h("div", { class: "chips" }, chips));
  }

  // ---------- catalog screen ----------

  function topCategories() {
    return catalog.categories.filter(function (c) { return c.parent === null; });
  }
  function children(id) {
    return catalog.categories.filter(function (c) { return c.parent === id; });
  }
  function productsOf(id) {
    return catalog.products.filter(function (p) { return p.cat === id; });
  }

  function productCard(p) {
    var foot;
    if (!p.stock) foot = h("div", { class: "badge-off", text: "Нет в наличии" });
    else if (cart[p.id]) foot = stepper(p, false);
    else foot = h("button", { class: "add", type: "button", onclick: function (e) { e.stopPropagation(); setQty(p, p.step); } },
      p.unit === "g" ? "+ " + p.step + " г" : "В корзину");
    return h("div", { class: "card" + (p.stock ? "" : " off"), role: "button", onclick: function () { openProduct(p); } },
      photo(p, "photo"),
      h("div", { class: "card-body" },
        h("div", { class: "card-name", text: p.name }),
        h("div", { class: "card-price", text: unitPrice(p) }),
        h("div", { class: "card-foot" }, foot)));
  }

  function openCategory(id) {
    var c = catById[id];
    if (!c) return;
    activeTab = c.parent === null ? c.id : c.parent;
    go("catalog");
    if (c.parent !== null) {
      var target = document.getElementById("sec-" + c.id);
      var bar = document.getElementById("sticky");
      if (target) {
        var offset = (bar ? bar.offsetHeight : 0) + 8;
        window.scrollTo({ top: target.getBoundingClientRect().top + window.scrollY - offset, behavior: "smooth" });
      }
    } else {
      window.scrollTo(0, 0);
    }
  }

  function renderCatalog(root) {
    var tops = topCategories();
    if (!tops.length) {
      root.appendChild(h("div", { class: "empty-state" }, "🧺", h("p", { text: "Каталог пока пуст. Загляните позже!" })));
      return;
    }
    if (!catById[activeTab]) activeTab = tops[0].id;
    root.appendChild(h("div", { class: "header" },
      h("h1", { text: "🏡 Домашняя лавка" }),
      h("p", { text: "Домашняя еда с доставкой по Нячангу" })));
    var top = catById[activeTab];
    // tabs and the lunch hint stay on screen while scrolling down to salads etc.
    var sticky = h("div", { class: "sticky", id: "sticky" },
      h("nav", { class: "tabs" }, tops.map(function (c) {
        return h("button", {
          class: "tab" + (c.id === activeTab ? " active" : ""), type: "button",
          onclick: function () { activeTab = c.id; window.scrollTo(0, 0); refresh(); },
        }, c.name);
      })));
    var lunch = top.food ? lunchBanner() : null;
    if (lunch) { lunch.classList.add("compact"); sticky.appendChild(lunch); }
    root.appendChild(sticky);

    var subs = children(top.id);
    if (subs.length) {
      root.appendChild(h("div", { class: "chips" }, subs.map(function (s) {
        return h("button", { class: "chip", type: "button", onclick: function () { openCategory(s.id); } }, s.name);
      })));
    }
    if (top.food) root.appendChild(h("div", { class: "banner", text: "🕛 " + catalog.foodNotice.replace(/^🕛\s*/, "") }));

    var sections = [{ cat: top, products: productsOf(top.id) }].concat(subs.map(function (s) {
      return { cat: s, products: productsOf(s.id) };
    }));
    var shown = 0;
    sections.forEach(function (sec) {
      if (!sec.products.length) return;
      shown++;
      if (sec.cat !== top) root.appendChild(h("h2", { class: "section-title", id: "sec-" + sec.cat.id, text: sec.cat.name }));
      else if (subs.length) root.appendChild(h("div", { style: "height:12px" }));
      else root.appendChild(h("div", { style: "height:12px" }));
      root.appendChild(h("div", { class: "grid" }, sec.products.map(productCard)));
    });
    if (!shown) root.appendChild(h("p", { class: "empty-cat", text: "В этом разделе пока ничего нет." }));
    if (catalog.updated) root.appendChild(h("p", { class: "updated", text: "Меню обновлено " + catalog.updated }));
  }

  // ---------- product sheet ----------

  function openProduct(p) {
    sheetProduct = p;
    renderSheet();
    document.getElementById("sheet").hidden = false;
    document.getElementById("sheet-backdrop").hidden = false;
    updateButtons();
  }
  function closeSheet() {
    sheetProduct = null;
    document.getElementById("sheet").hidden = true;
    document.getElementById("sheet-backdrop").hidden = true;
    updateButtons();
  }
  function renderSheet() {
    var sheet = document.getElementById("sheet");
    sheet.textContent = "";
    var p = sheetProduct;
    if (!p) return;
    var qty = cart[p.id] || 0;
    var body = h("div", { class: "sheet-body" },
      h("h2", { text: p.name }),
      h("div", { class: "price", text: unitPrice(p) }),
      p.desc ? h("div", { class: "desc", text: p.desc }) : null);
    if (!p.stock) {
      body.appendChild(h("div", { class: "badge-off", text: "Сейчас нет в наличии" }));
    } else if (qty) {
      body.appendChild(stepper(p, true));
      if (p.unit === "g") {
        body.appendChild(h("div", { class: "quick" },
          h("button", { type: "button", onclick: function () { setQty(p, qty - catalog.gramBigStep); } }, "−" + catalog.gramBigStep + " г"),
          h("button", { type: "button", onclick: function () { setQty(p, qty + catalog.gramBigStep); } }, "+" + catalog.gramBigStep + " г")));
      }
      body.appendChild(h("div", { class: "total", text: "В корзине на " + vnd(lineTotal(p, qty)) }));
    } else {
      body.appendChild(h("button", { class: "add", type: "button", onclick: function () { setQty(p, p.step); } },
        p.unit === "g" ? "Добавить " + p.step + " г" : "Добавить в корзину"));
    }
    var cat = catById[p.cat];
    if (cat && cat.course) {
      var banner = lunchBanner();
      if (banner) { banner.style.margin = "4px 0 0"; body.appendChild(banner); }
    }
    sheet.appendChild(h("div", { style: "position:relative" },
      photo(p, "photo"),
      h("button", { class: "close-x", type: "button", "aria-label": "Закрыть", onclick: closeSheet }, "✕")));
    sheet.appendChild(body);
  }

  // ---------- cart screen ----------

  function renderCart(root) {
    root.appendChild(h("h1", { class: "page-title", text: "🧺 Корзина" }));
    var lines = cartLines();
    if (!lines.length) {
      root.appendChild(h("div", { class: "empty-state" }, "🧺",
        h("p", { text: "В корзине пока пусто" }),
        h("button", { class: "add", type: "button", style: "width:auto;padding:10px 20px", onclick: function () { go("catalog"); } }, "Открыть меню")));
      return;
    }
    var off = lines.filter(function (l) { return !available(l.product); });
    if (off.length) root.appendChild(h("div", { class: "banner warn", text: "⚠️ Некоторых товаров сейчас нет в наличии, они не войдут в заказ." }));
    var lunch = lunchBanner();
    if (lunch) root.appendChild(lunch);
    root.appendChild(h("div", { class: "group" }, lines.map(function (l) {
      var p = l.product;
      return h("div", { class: "row" + (available(p) ? "" : " off") },
        photo(p, "thumb"),
        h("div", { class: "info" },
          h("div", { class: "name", text: p.name }),
          h("div", { class: "sub", text: available(p) ? vnd(lineTotal(p, l.qty)) : "нет в наличии" })),
        available(p) ? stepper(p, false) : h("button", { class: "remove", type: "button", onclick: function () { setQty(p, 0); } }, "Убрать"));
    })));
    root.appendChild(h("div", { class: "group" },
      h("div", { class: "sum total" }, h("span", { text: "Товары" }), h("span", { text: vnd(cartTotal()) }))));
    root.appendChild(h("p", { class: "note", text: "Доставка в башни Океанус бесплатно, по другим адресам по тарифу Grab." }));
    root.appendChild(h("button", { class: "link-btn", type: "button", style: "margin:8px 16px", onclick: function () {
      cart = {}; save(CART_KEY, cart); refresh();
    } }, "🗑 Очистить корзину"));
  }

  // ---------- checkout screen ----------

  function newForm() {
    var user = inTelegram && tg.initDataUnsafe && tg.initDataUnsafe.user;
    return {
      name: profile.name || (user ? user.first_name : "") || "",
      phone: profile.phone || "",
      zone: profile.zone || "oceanus",
      address: profile.address || "",
      lat: null, lon: null,
      slot: null, custom: false, customText: "",
      payment: "full",
      comment: "",
      errors: {},
    };
  }

  function option(selected, item, onpick) {
    return h("button", { class: "option" + (selected ? " on" : ""), type: "button", onclick: onpick },
      h("span", { class: "radio" }),
      h("span", null, h("div", { class: "title", text: item.title }), h("div", { class: "sub", text: item.sub })));
  }

  function field(key, label, input) {
    var err = form.errors[key];
    return h("div", { class: "field" + (err ? " error" : "") },
      h("label", { text: label }), input, err ? h("div", { class: "err", text: err }) : null);
  }
  function bind(input, key) {
    input.value = form[key] || "";
    input.dataset.key = key;
    input.addEventListener("input", function () {
      form[key] = input.value;
      if (form.errors[key]) { delete form.errors[key]; }
    });
    return input;
  }

  function locationManager() {
    var lm = inTelegram && tg.LocationManager;
    return lm && typeof lm.getLocation === "function" ? lm : null;
  }
  function requestLocation() {
    var lm = locationManager();
    if (!lm) return;
    var ask = function () {
      if (!lm.isLocationAvailable) { alertBox("Геолокация недоступна на этом устройстве. Напишите адрес текстом."); return; }
      lm.getLocation(function (data) {
        if (!data) {
          if (lm.isAccessRequested && !lm.isAccessGranted && lm.openSettings) {
            alertBox("Разрешите доступ к геолокации в настройках или напишите адрес текстом.");
          }
          return;
        }
        form.lat = Math.round(data.latitude * 1e6) / 1e6;
        form.lon = Math.round(data.longitude * 1e6) / 1e6;
        haptic("ok");
        refresh();
      });
    };
    if (lm.isInited) ask(); else lm.init(ask);
  }

  function renderCheckout(root) {
    if (!form) form = newForm();
    root.appendChild(h("h1", { class: "page-title", text: "📝 Оформление" }));

    root.appendChild(h("div", { class: "group-title", text: "Контакты" }));
    root.appendChild(h("div", { class: "group" },
      field("name", "Как к вам обращаться", bind(h("input", { maxlength: 64, autocomplete: "given-name" }), "name")),
      field("phone", "Вьетнамский номер телефона", bind(h("input", { type: "tel", maxlength: 24, placeholder: "+84 912 345 678", autocomplete: "tel" }), "phone"))));

    root.appendChild(h("div", { class: "group-title", text: "Куда доставить" }));
    var zoneGroup = h("div", { class: "group" }, ZONES.map(function (z) {
      return option(form.zone === z.id, z, function () {
        if (form.zone !== z.id) { form.zone = z.id; form.address = ""; form.lat = form.lon = null; }
        refresh();
      });
    }));
    root.appendChild(zoneGroup);
    var addrLabel = form.zone === "oceanus" ? "Башня и номер апартаментов" : "Адрес доставки";
    var addrHint = form.zone === "oceanus" ? "Например: Башня B, кв. 1205" : "Улица, дом, здание, квартира";
    if (form.lat !== null) addrLabel = "Уточнение: здание, этаж, квартира";
    var addrGroup = h("div", { class: "group" },
      field("address", addrLabel, bind(h("textarea", { rows: 2, maxlength: 250, placeholder: addrHint }), "address")));
    if (form.zone === "other" && locationManager()) {
      if (form.lat !== null) {
        addrGroup.appendChild(h("div", { class: "geo-ok", text: "📍 Геолокация добавлена" }));
        addrGroup.appendChild(h("button", { class: "link-btn", type: "button", onclick: function () { form.lat = form.lon = null; refresh(); } }, "Убрать геолокацию"));
      } else {
        addrGroup.appendChild(h("button", { class: "link-btn", type: "button", onclick: requestLocation }, "📍 Отправить мою геолокацию"));
      }
    }
    root.appendChild(addrGroup);

    root.appendChild(h("div", { class: "group-title", text: "Время доставки" }));
    var hasFood = cartLines().some(function (l) {
      var c = catById[l.product.cat];
      return available(l.product) && c && c.food;
    });
    var timeGroup = h("div", { class: "group" },
      h("div", { class: "field" }, h("label", { text: "Доставка на" }), h("div", { text: deliveryDay() }),
        hasFood ? h("div", { class: "sub", style: "color:var(--hint);font-size:13px;margin-top:4px", text: catalog.foodNotice }) : null),
      h("div", { class: "slots" }, catalog.slots.map(function (slot, i) {
        return h("button", { class: "slot" + (!form.custom && form.slot === i ? " on" : ""), type: "button", onclick: function () {
          form.slot = i; form.custom = false; delete form.errors.time; refresh();
        } }, slot);
      })),
      option(form.custom, { title: "🕐 Другое время по согласованию", sub: "Напишите удобное время, мы подтвердим его" }, function () {
        form.custom = true; form.slot = null; delete form.errors.time; refresh();
      }));
    if (form.custom) {
      timeGroup.appendChild(field("customText", "Когда вам удобно", bind(h("input", { maxlength: 200, placeholder: "Например: послезавтра в 18:00" }), "customText")));
    }
    if (form.errors.time) timeGroup.appendChild(h("div", { class: "err", style: "padding:0 12px 10px", text: form.errors.time }));
    root.appendChild(timeGroup);

    root.appendChild(h("div", { class: "group-title", text: "Оплата" }));
    root.appendChild(h("div", { class: "group" }, PAYMENTS.map(function (pm) {
      return option(form.payment === pm.id, pm, function () { form.payment = pm.id; refresh(); });
    })));

    root.appendChild(h("div", { class: "group-title", text: "Комментарий" }));
    root.appendChild(h("div", { class: "group" },
      field("comment", "Например: позвонить за 10 минут", bind(h("textarea", { rows: 2, maxlength: 300 }), "comment"))));

    var total = cartTotal();
    var due = form.payment === "half" ? Math.ceil(total / 2) : total;
    root.appendChild(h("div", { class: "group-title", text: "Итого" }));
    var sums = h("div", { class: "group" },
      h("div", { class: "sum" }, h("span", { text: "Товары (" + cartCount() + ")" }), h("span", { text: vnd(total) })),
      h("div", { class: "sum" }, h("span", { text: "Доставка" }), h("span", { text: form.zone === "oceanus" ? "бесплатно" : "по тарифу Grab" })));
    if (form.payment === "half") sums.appendChild(h("div", { class: "sum total" }, h("span", { text: "Предоплата 50%" }), h("span", { text: vnd(due) })));
    else sums.appendChild(h("div", { class: "sum total" }, h("span", { text: form.payment === "cash" ? "Наличными курьеру" : "К оплате" }), h("span", { text: vnd(total) })));
    root.appendChild(sums);
    root.appendChild(h("p", { class: "note", text: form.payment === "cash"
      ? "Мы проверим наличие и подтвердим заказ в чате с ботом."
      : "После подтверждения бот пришлёт VietQR-код для оплаты." }));
  }

  function validate() {
    var e = {};
    form.name = (form.name || "").trim();
    form.phone = (form.phone || "").trim();
    form.address = (form.address || "").trim();
    if (!form.name) e.name = "Укажите имя";
    var digits = form.phone.replace(/\D/g, "");
    if (/[^\d\s+()\-]/.test(form.phone) || digits.length < 7 || digits.length > 15) e.phone = "Укажите номер, например +84 912 345 678";
    if (!form.address && form.lat === null) e.address = form.zone === "oceanus" ? "Укажите башню и квартиру" : "Укажите адрес";
    if (form.custom) { if (!(form.customText || "").trim()) e.customText = "Напишите удобное время"; }
    else if (form.slot === null) e.time = "Выберите время доставки";
    form.errors = e;
    return !Object.keys(e).length;
  }

  function submit() {
    if (!validate()) {
      haptic("err");
      refresh();
      var first = document.querySelector(".field.error, .err");
      if (first) first.scrollIntoView({ behavior: "smooth", block: "center" });
      return;
    }
    var items = cartLines().filter(function (l) { return available(l.product); })
      .map(function (l) { return [l.product.id, l.qty]; });
    if (!items.length) { alertBox("В корзине нет товаров в наличии."); return; }
    var order = {
      v: ORDER_VERSION, i: items, n: form.name, p: form.phone, z: form.zone, a: form.address,
      t: form.custom ? -1 : form.slot, tc: form.custom ? form.customText.trim() : "",
      pm: form.payment, c: (form.comment || "").trim(),
    };
    if (form.lat !== null && form.zone === "other") { order.lat = form.lat; order.lon = form.lon; }
    var data = JSON.stringify(order);
    if (new TextEncoder().encode(data).length > MAX_SEND_BYTES) {
      alertBox("Заказ получился слишком большим. Сократите комментарий или адрес.");
      return;
    }
    if (!tg || typeof tg.sendData !== "function") {
      alertBox("Чтобы оформить заказ, откройте магазин в Telegram кнопкой «🛒 Магазин-приложение» в боте.");
      return;
    }
    if (tg.initDataUnsafe && tg.initDataUnsafe.query_id) {
      // opened from an inline / menu button: Telegram does not allow sendData there
      alertBox("Откройте магазин кнопкой «🛒 Магазин-приложение» внизу чата с ботом, чтобы оформить заказ.");
      return;
    }
    profile = { name: form.name, phone: form.phone, zone: form.zone, address: form.lat === null ? form.address : (profile.address || "") };
    save(PROFILE_KEY, profile);
    var kept = cart;
    cart = {};
    save(CART_KEY, cart);
    haptic("ok");
    // On success Telegram closes the mini app at once and the bot answers in the chat.
    // If the page is still open a moment later, sending did not work: keep the cart.
    try { tg.sendData(data); } catch (e) { /* handled below */ }
    setTimeout(function () {
      cart = kept;
      save(CART_KEY, cart);
      refresh();
      alertBox("Не получилось отправить заказ. Закройте магазин и откройте его кнопкой «🛒 Магазин-приложение» внизу чата с ботом.");
    }, 2500);
  }

  // ---------- navigation and buttons ----------

  function go(next) {
    screen = next;
    if (sheetProduct) closeSheet();
    if (next !== "checkout" && inTelegram && tg.disableClosingConfirmation) tg.disableClosingConfirmation();
    if (next === "checkout" && inTelegram && tg.enableClosingConfirmation) tg.enableClosingConfirmation();
    refresh();
    window.scrollTo(0, 0);
  }

  function back() {
    if (sheetProduct) closeSheet();
    else if (screen === "checkout") go("cart");
    else if (screen === "cart") go("catalog");
  }

  function setMain(text, handler, enabled) {
    mainHandler = handler;
    var fake = document.getElementById("fake-main");
    if (inTelegram) {
      if (!text) { tg.MainButton.hide(); return; }
      tg.MainButton.setParams({ text: text, is_active: enabled !== false, is_visible: true });
      fake.hidden = true;
    } else {
      fake.hidden = !text;
      fake.textContent = text || "";
      fake.disabled = enabled === false;
      document.body.classList.toggle("has-fake-main", !!text);
    }
  }

  function updateButtons() {
    if (inTelegram) {
      if (screen !== "catalog" || sheetProduct) tg.BackButton.show(); else tg.BackButton.hide();
    }
    var count = cartCount();
    if (screen === "catalog") {
      if (sheetProduct && cart[sheetProduct.id]) setMain("Готово", closeSheet);
      else if (count) setMain("🧺 Корзина · " + vnd(cartTotal()), function () { go("cart"); });
      else setMain(null);
    } else if (screen === "cart") {
      if (count) setMain("Оформить заказ · " + vnd(cartTotal()), function () { form = form || newForm(); go("checkout"); });
      else setMain(null);
    } else if (screen === "checkout") {
      if (count) setMain("✅ Подтвердить заказ", submit); else setMain(null);
    }
  }

  function refresh() {
    var app = document.getElementById("app");
    var y = window.scrollY;
    var focused = document.activeElement;
    var focusKey = focused && focused.dataset ? focused.dataset.key : null;
    app.textContent = "";
    if (screen === "cart") renderCart(app);
    else if (screen === "checkout") renderCheckout(app);
    else renderCatalog(app);
    if (sheetProduct) {
      sheetProduct = byId[sheetProduct.id] || null;
      renderSheet();
    }
    window.scrollTo(0, y);
    if (focusKey) { var again = app.querySelector('[data-key="' + focusKey + '"]'); if (again) again.focus(); }
    updateButtons();
  }

  // ---------- start ----------

  function showError(text) {
    var app = document.getElementById("app");
    app.textContent = "";
    app.appendChild(h("div", { class: "empty-state" }, "😔", h("p", { text: text }),
      h("button", { class: "add", type: "button", style: "width:auto;padding:10px 20px", onclick: start }, "Попробовать ещё раз")));
  }

  function start() {
    var app = document.getElementById("app");
    app.textContent = "";
    app.appendChild(h("div", { class: "loading" }, h("div", { class: "spinner" }), h("p", { text: "Загружаем меню…" })));
    fetch("catalog.json?t=" + Date.now(), { cache: "no-store" })
      .then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); })
      .then(function (data) {
        catalog = data;
        byId = {}; catById = {};
        data.products.forEach(function (p) { byId[p.id] = p; });
        data.categories.forEach(function (c) { catById[c.id] = c; });
        var saved = load(CART_KEY, {});
        cart = {};
        Object.keys(saved).forEach(function (id) {
          var p = byId[id], qty = parseInt(saved[id], 10);
          if (p && qty > 0) cart[id] = Math.min(p.max, Math.floor(qty / p.step) * p.step) || p.step;
        });
        save(CART_KEY, cart);
        refresh();
      })
      .catch(function () { showError("Не получилось загрузить меню. Проверьте интернет."); });
  }

  if (inTelegram) {
    document.documentElement.classList.add("tg");
    tg.ready();
    tg.expand();
    try { tg.setHeaderColor("bg_color"); tg.setBackgroundColor("secondary_bg_color"); } catch (e) { /* old clients */ }
    tg.MainButton.onClick(function () { if (mainHandler) mainHandler(); });
    tg.BackButton.onClick(back);
  }
  document.getElementById("fake-main").addEventListener("click", function () { if (mainHandler) mainHandler(); });
  document.getElementById("sheet-backdrop").addEventListener("click", closeSheet);
  profile = load(PROFILE_KEY, {});
  start();
})();
