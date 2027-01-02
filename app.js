/* «Домашняя лавка» mini app.
 *
 * The catalog is a static file published by the bot (catalog.json). The order is sent
 * back to the bot with Telegram.WebApp.sendData; the bot re-checks prices and stock.
 * All catalog texts are inserted with textContent, never as HTML.
 */
(function () {
  "use strict";

  // ---------- language ----------
  // The bot passes the language the customer chose (?lang=ru|en|vi) in the button URL;
  // texts are keyed by the Russian original.
  var LANG = (function () {
    var m = /[?&]lang=(ru|en|vi)(?:&|$)/.exec(window.location.search);
    return m ? m[1] : "ru";
  })();
  var LANG_INDEX = { en: 0, vi: 1 };
  var DICT = {
    "вс": ["Sun", "CN"],
    "пн": ["Mon", "T2"],
    "вт": ["Tue", "T3"],
    "ср": ["Wed", "T4"],
    "чт": ["Thu", "T5"],
    "пт": ["Fri", "T6"],
    "сб": ["Sat", "T7"],
    "суп": ["soup", "món canh"],
    "второе": ["main course", "món chính"],
    "салат": ["salad", "salad"],
    "🏢 Башни Океанус": ["🏢 Oceanus towers", "🏢 Tòa Oceanus"],
    "Доставка бесплатная": ["Free delivery", "Giao hàng miễn phí"],
    "🛵 Другой адрес": ["🛵 Another address", "🛵 Địa chỉ khác"],
    "По тарифу Grab, сумму сообщим при подтверждении": ["At Grab rates, we'll tell you the amount on confirmation", "Theo giá Grab, báo số tiền khi xác nhận"],
    "💯 100% сразу": ["💯 100% now", "💯 100% ngay"],
    "Оплата всего заказа по VietQR после подтверждения": ["Pay the whole order by VietQR after confirmation", "Thanh toán toàn bộ đơn qua VietQR sau khi xác nhận"],
    "🌓 Предоплата 50%": ["🌓 50% prepayment", "🌓 Trả trước 50%"],
    "Половина по VietQR, остаток при получении": ["Half by VietQR, the rest on delivery", "Một nửa qua VietQR, phần còn lại khi nhận hàng"],
    "💵 Наличными при получении": ["💵 Cash on delivery", "💵 Tiền mặt khi nhận hàng"],
    "Всю сумму отдаёте курьеру": ["Pay the whole amount to the courier", "Trả toàn bộ cho người giao hàng"],
    " г": [" g", " g"],
    " шт": [" pcs", " cái"],
    " г": [" g", " g"],
    " / шт": [" / pc", " / cái"],
    "сегодня": ["today", "hôm nay"],
    "завтра": ["tomorrow", "ngày mai"],
    "Меньше": ["Less", "Bớt"],
    "Больше": ["More", "Thêm"],
    " и ": [" and ", " và "],
    "🎉 Полный обед собран: суп, второе и салат!": ["🎉 A full lunch is ready: soup, main course and salad!", "🎉 Đủ một bữa trưa: canh, món chính và salad!"],
    "💡 Рекомендуем взять ещё ": ["💡 Add ", "💡 Thêm "],
    ", получится полный обед.": [" too, and you'll have a full lunch.", " nữa là đủ một bữa trưa."],
    "Нет в наличии": ["Out of stock", "Hết hàng"],
    "В корзину": ["Add to cart", "Thêm vào giỏ"],
    "Каталог пока пуст. Загляните позже!": ["The catalog is empty for now. Come back later!", "Danh mục đang trống. Bạn quay lại sau nhé!"],
    "🏡 Домашняя лавка": ["🏡 Home Lavka", "🏡 Home Lavka"],
    "Домашняя еда с доставкой по Нячангу": ["Home-made food delivered in Nha Trang", "Món ăn nhà làm, giao hàng trong Nha Trang"],
    "В этом разделе пока ничего нет.": ["Nothing in this section yet.", "Mục này chưa có gì."],
    "Меню обновлено ": ["Menu updated ", "Cập nhật menu "],
    "💬 Отзывы покупателей · ": ["💬 Customer reviews · ", "💬 Đánh giá của khách hàng · "],
    " и ещё ": [" +", " +"],
    "Фото к отзыву": ["Review photo", "Ảnh đánh giá"],
    "✅ Заказ из лавки: ": ["✅ Ordered from the shop: ", "✅ Đã đặt tại cửa hàng: "],
    "💬 Отзывы покупателей": ["💬 Customer reviews", "💬 Đánh giá của khách hàng"],
    "← К меню": ["← To the menu", "← Về menu"],
    "Сейчас нет в наличии": ["Out of stock now", "Hiện đang hết hàng"],
    "В корзине на ": ["In cart: ", "Trong giỏ: "],
    "Добавить ": ["Add ", "Thêm "],
    "Добавить в корзину": ["Add to cart", "Thêm vào giỏ"],
    "Закрыть": ["Close", "Đóng"],
    "🧺 Корзина": ["🧺 Cart", "🧺 Giỏ hàng"],
    "В корзине пока пусто": ["Your cart is empty", "Giỏ hàng trống"],
    "Открыть меню": ["Open the menu", "Mở menu"],
    "⚠️ Некоторых товаров сейчас нет в наличии, они не войдут в заказ.": ["⚠️ Some products are out of stock now and won't be in the order.", "⚠️ Một số sản phẩm đang hết hàng và sẽ không có trong đơn."],
    "нет в наличии": ["out of stock", "hết hàng"],
    "Убрать": ["Remove", "Bỏ"],
    "Товары": ["Products", "Sản phẩm"],
    "Доставка в башни Океанус бесплатно, по другим адресам по тарифу Grab.": ["Delivery to the Oceanus towers is free, other addresses at Grab rates.", "Giao đến tòa Oceanus miễn phí, địa chỉ khác theo giá Grab."],
    "🗑 Очистить корзину": ["🗑 Clear cart", "🗑 Xóa giỏ hàng"],
    "Геолокация недоступна на этом устройстве. Напишите адрес текстом.": ["Location is not available on this device. Please type the address.", "Thiết bị này không hỗ trợ vị trí. Vui lòng nhập địa chỉ."],
    "Разрешите доступ к геолокации в настройках или напишите адрес текстом.": ["Allow location access in the settings or type the address.", "Hãy cho phép truy cập vị trí trong cài đặt hoặc nhập địa chỉ."],
    "📝 Оформление": ["📝 Checkout", "📝 Đặt hàng"],
    "Контакты": ["Contacts", "Liên hệ"],
    "Промокод": ["Promo code", "Mã khuyến mãi"],
    "Применить": ["Apply", "Áp dụng"],
    "Убрать": ["Remove", "Bỏ"],
    "✅ Промокод {code}: скидка {percent}% на товары": ["✅ Promo code {code}: {percent}% off the goods", "✅ Mã {code}: giảm {percent}% tiền hàng"],
    "Такого промокода нет": ["There is no such promo code", "Không có mã khuyến mãi này"],
    "Скидка по промокоду": ["Promo code discount", "Giảm giá theo mã"],
    "«{category}» доставляем до {date} включительно.": ["«{category}» are delivered until {date} inclusive.", "«{category}» được giao đến hết ngày {date}."],
    "«{category}» доставляем только до {date} включительно, сейчас заказать их уже нельзя. Уберите их из корзины, пожалуйста.": ["«{category}» are delivered only until {date} inclusive, they can no longer be ordered. Please remove them from the cart.", "«{category}» chỉ giao đến hết ngày {date}, hiện không thể đặt nữa. Vui lòng xóa khỏi giỏ hàng."],
    "🕐 Другой день по согласованию": ["🕐 Another day (to be agreed)", "🕐 Ngày khác (thỏa thuận)"],
    "Выберите день, затем напишите удобное время": ["Choose a day, then write a convenient time", "Chọn ngày, sau đó ghi giờ thuận tiện"],
    "Выберите день доставки": ["Choose the delivery day", "Chọn ngày giao hàng"],
    "Во сколько": ["What time", "Mấy giờ"],
    "Для кого заказ": ["Who is the order for", "Đơn hàng dành cho ai"],
    "🙋 Заказать для себя": ["🙋 Order for myself", "🙋 Đặt cho bản thân"],
    "🎁 Заказать другу": ["🎁 Order for a friend", "🎁 Đặt cho bạn bè"],
    "Ваши данные из прошлого заказа": ["Your details from the last order", "Thông tin của bạn từ đơn trước"],
    "Укажете данные получателя": ["You will enter the recipient's details", "Bạn nhập thông tin người nhận"],
    "Ваши данные": ["Your details", "Thông tin của bạn"],
    "✏️ Изменить данные": ["✏️ Change details", "✏️ Sửa thông tin"],
    "Получатель": ["Recipient", "Người nhận"],
    "Имя получателя": ["Recipient's name", "Tên người nhận"],
    "Вьетнамский номер телефона получателя": ["Recipient's Vietnamese phone number", "Số điện thoại Việt Nam của người nhận"],
    "Как к вам обращаться": ["Your name", "Tên của bạn"],
    "Вьетнамский номер телефона": ["Vietnamese phone number", "Số điện thoại Việt Nam"],
    "Куда доставить": ["Where to deliver", "Giao đến đâu"],
    "Башня и номер апартаментов": ["Tower and apartment number", "Tòa và số căn hộ"],
    "Адрес доставки": ["Delivery address", "Địa chỉ giao hàng"],
    "Например: Башня B, кв. 1205": ["For example: Tower B, apt 1205", "Ví dụ: Tòa B, căn 1205"],
    "Улица, дом, здание, квартира": ["Street, house, building, apartment", "Đường, số nhà, tòa nhà, căn hộ"],
    "Уточнение: здание, этаж, квартира": ["Details: building, floor, apartment", "Chi tiết: tòa nhà, tầng, căn hộ"],
    "📍 Геолокация добавлена": ["📍 Location added", "📍 Đã thêm vị trí"],
    "Убрать геолокацию": ["Remove location", "Bỏ vị trí"],
    "📍 Отправить мою геолокацию": ["📍 Share my location", "📍 Gửi vị trí của tôi"],
    "Время доставки": ["Delivery time", "Giờ giao hàng"],
    "Доставка на": ["Delivery for", "Giao vào"],
    "🕐 Другое время по согласованию": ["🕐 Another time (to be agreed)", "🕐 Giờ khác (thỏa thuận)"],
    "⚡ Сегодня, по согласованию": ["⚡ Today (to be agreed)", "⚡ Hôm nay (thỏa thuận)"],
    "Доставка в день заказа, только после нашего подтверждения": ["Same-day delivery, only after we confirm it", "Giao trong ngày, chỉ sau khi chúng tôi xác nhận"],
    "Во сколько сегодня": ["What time today", "Mấy giờ hôm nay"],
    "Например: 18:00": ["For example: 18:00", "Ví dụ: 18:00"],
    "Напишите удобное время, мы подтвердим его": ["Write a convenient time, we'll confirm it", "Hãy ghi giờ phù hợp, chúng tôi sẽ xác nhận"],
    "Когда вам удобно": ["When suits you", "Khi nào bạn tiện"],
    "Например: послезавтра в 18:00": ["For example: the day after tomorrow at 18:00", "Ví dụ: ngày kia lúc 18:00"],
    "Оплата": ["Payment", "Thanh toán"],
    "Комментарий": ["Comment", "Ghi chú"],
    "Например: позвонить за 10 минут": ["For example: call 10 minutes before", "Ví dụ: gọi trước 10 phút"],
    "Итого": ["Total", "Tổng"],
    "Товары (": ["Products (", "Sản phẩm ("],
    "Доставка": ["Delivery", "Giao hàng"],
    "бесплатно": ["free", "miễn phí"],
    "по тарифу Grab": ["at Grab rates", "theo giá Grab"],
    "Предоплата 50%": ["50% prepayment", "Trả trước 50%"],
    "Наличными курьеру": ["Cash to the courier", "Tiền mặt cho người giao"],
    "К оплате": ["To pay", "Cần thanh toán"],
    "Мы проверим наличие и подтвердим заказ в чате с ботом.": ["We'll check availability and confirm the order in the chat with the bot.", "Chúng tôi sẽ kiểm tra hàng và xác nhận đơn trong cuộc trò chuyện với bot."],
    "После подтверждения бот пришлёт VietQR-код для оплаты.": ["After confirmation the bot will send a VietQR code for payment.", "Sau khi xác nhận, bot sẽ gửi mã VietQR để thanh toán."],
    "Укажите имя": ["Enter your name", "Hãy nhập tên"],
    "Укажите номер, например +84 912 345 678": ["Enter a number, e.g. +84 912 345 678", "Hãy nhập số, ví dụ +84 912 345 678"],
    "Укажите башню и квартиру": ["Enter the tower and apartment", "Hãy nhập tòa và căn hộ"],
    "Укажите адрес": ["Enter the address", "Hãy nhập địa chỉ"],
    "Напишите удобное время": ["Write a convenient time", "Hãy ghi giờ phù hợp"],
    "Выберите время доставки": ["Choose a delivery time", "Hãy chọn giờ giao hàng"],
    "В корзине нет товаров в наличии.": ["There are no products in stock in the cart.", "Trong giỏ không có sản phẩm còn hàng."],
    "Заказ получился слишком большим. Сократите комментарий или адрес.": ["The order is too big. Please shorten the comment or the address.", "Đơn hàng quá lớn. Hãy rút ngắn ghi chú hoặc địa chỉ."],
    "Чтобы оформить заказ, откройте магазин в Telegram кнопкой «🛒 Магазин-приложение» в боте.": ["To place an order, open the shop in Telegram with the «🛒 Shop app» button in the bot.", "Để đặt hàng, hãy mở cửa hàng trong Telegram bằng nút «🛒 Cửa hàng (ứng dụng)» trong bot."],
    "Откройте магазин кнопкой «🛒 Магазин-приложение» внизу чата с ботом, чтобы оформить заказ.": ["Open the shop with the «🛒 Shop app» button at the bottom of the bot chat to place an order.", "Hãy mở cửa hàng bằng nút «🛒 Cửa hàng (ứng dụng)» ở cuối cuộc trò chuyện với bot để đặt hàng."],
    "Не получилось отправить заказ. Закройте магазин и откройте его кнопкой «🛒 Магазин-приложение» внизу чата с ботом.": ["Couldn't send the order. Close the shop and open it with the «🛒 Shop app» button at the bottom of the bot chat.", "Không gửi được đơn hàng. Hãy đóng cửa hàng và mở lại bằng nút «🛒 Cửa hàng (ứng dụng)» ở cuối cuộc trò chuyện với bot."],
    "🧺 Корзина · ": ["🧺 Cart · ", "🧺 Giỏ hàng · "],
    "Готово": ["Done", "Xong"],
    "Оформить заказ · ": ["Place order · ", "Đặt hàng · "],
    "🎁 «{item}» добавлено в корзину. Его можно заказать только вместе с товаром из раздела «{category}», не забудьте добавить его!": ["🎁 «{item}» is in the cart. It can only be ordered together with an item from «{category}», don't forget to add one!", "🎁 «{item}» đã được thêm vào giỏ. Chỉ đặt được kèm với một sản phẩm trong mục «{category}», đừng quên thêm vào nhé!"],
    "«{item}» заказывается только вместе с другим товаром из раздела «{category}». Добавьте его в корзину, пожалуйста 🎁": ["«{item}» can only be ordered together with another item from «{category}». Please add one to the cart 🎁", "«{item}» chỉ đặt được cùng với một sản phẩm khác trong mục «{category}». Vui lòng thêm vào giỏ hàng 🎁"],
    "✅ Подтвердить заказ": ["✅ Confirm order", "✅ Xác nhận đơn hàng"],
    "Попробовать ещё раз": ["Try again", "Thử lại"],
    "Загружаем меню…": ["Loading the menu…", "Đang tải menu…"],
    "Не получилось загрузить меню. Проверьте интернет.": ["Couldn't load the menu. Check your internet connection.", "Không tải được menu. Hãy kiểm tra kết nối internet."]
  };
  function T(text) {
    if (LANG === "ru") return text;
    var tr = DICT[text];
    return tr ? tr[LANG_INDEX[LANG]] : text;
  }
  function nm(o) { return (LANG !== "ru" && o["name_" + LANG]) || o.name; }
  function ds(p) { return (LANG !== "ru" && p["desc_" + LANG]) || p.desc; }
  function reviewList() { return (LANG !== "ru" && catalog["reviews_" + LANG]) || catalog.reviews || []; }
  function foodNotice() { return (LANG !== "ru" && catalog["foodNotice_" + LANG]) || catalog.foodNotice; }
  document.documentElement.lang = LANG;
  if (LANG !== "ru") document.title = "Home Lavka";

  var tg = window.Telegram && window.Telegram.WebApp;
  // Opened from a reply keyboard button, Telegram passes no initData at all,
  // so the platform is the only reliable sign; in a normal browser it is "unknown".
  var inTelegram = !!(tg && (tg.initData || (tg.platform && tg.platform !== "unknown") ||
    window.TelegramWebviewProxy || window.parent !== window));
  var CART_KEY = "lavka_cart_v1";
  var PROFILE_KEY = "lavka_profile_v1";
  var ORDER_VERSION = 1;
  var MAX_SEND_BYTES = 4096;
  var WEEKDAYS = [T("вс"), T("пн"), T("вт"), T("ср"), T("чт"), T("пт"), T("сб")];
  var COURSES = ["soup", "main", "salad"];
  var COURSE_NAMES = { soup: T("суп"), main: T("второе"), salad: T("салат") };
  var ZONES = [
    { id: "oceanus", title: T("🏢 Башни Океанус"), sub: T("Доставка бесплатная") },
    { id: "other", title: T("🛵 Другой адрес"), sub: T("По тарифу Grab, сумму сообщим при подтверждении") },
  ];
  var PAYMENTS = [
    { id: "full", title: T("💯 100% сразу"), sub: T("Оплата всего заказа по VietQR после подтверждения") },
    { id: "half", title: T("🌓 Предоплата 50%"), sub: T("Половина по VietQR, остаток при получении") },
    { id: "cash", title: T("💵 Наличными при получении"), sub: T("Всю сумму отдаёте курьеру") },
  ];

  var catalog = null;
  var byId = {};          // product id -> product
  var catById = {};       // category id -> category
  var cart = {};          // product id -> qty
  var profile = {};
  var form = null;        // checkout form state
  var screen = "catalog"; // catalog | cart | checkout | reviews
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
  function qtyText(qty, unit) { return group(qty) + (unit === "g" ? T(" г") : T(" шт")); }
  function unitPrice(p) {
    return vnd(p.price) + (p.unit === "g" ? " / " + catalog.gramBase + T(" г") : T(" / шт"));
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
  // An add-on (a letter from Ded Moroz) is ordered only with a regular product of its category.
  function addonProblem(justAdded) {
    var lines = cartLines().filter(function (l) { return available(l.product); });
    var withBase = {};
    lines.forEach(function (l) { if (!l.product.addon) withBase[l.product.cat] = true; });
    var lonely = lines.filter(function (l) { return l.product.addon && !withBase[l.product.cat]; })[0];
    if (!lonely) return null;
    var cat = catById[lonely.product.cat];
    return (justAdded ? T("🎁 «{item}» добавлено в корзину. Его можно заказать только вместе с товаром из раздела «{category}», не забудьте добавить его!") : T("«{item}» заказывается только вместе с другим товаром из раздела «{category}». Добавьте его в корзину, пожалуйста 🎁"))
      .replace("{item}", nm(lonely.product)).replace("{category}", cat ? nm(cat) : "");
  }
  // Sweet gifts are delivered only until a set day (category "until", inclusive).
  function isoDay(d) {
    return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
  }
  function dayLabel(iso) {
    var d = new Date(iso + "T12:00:00");
    return String(d.getDate()).padStart(2, "0") + "." + String(d.getMonth() + 1).padStart(2, "0") + " (" + WEEKDAYS[d.getDay()] + ")";
  }
  function deadlineInfo() {
    var best = null;
    cartLines().filter(function (l) { return available(l.product); }).forEach(function (l) {
      var c = catById[l.product.cat];
      while (c) {
        if (c.until && (!best || c.until < best.until)) best = { until: c.until, cat: nm(c) };
        c = c.parent ? catById[c.parent] : null;
      }
    });
    if (!best) return null;
    var now = new Date();
    var today = isoDay(now);
    var slotDay = new Date(now);
    if (now.getHours() >= catalog.sameDayUntil) slotDay.setDate(slotDay.getDate() + 1);
    var dates = [];
    var d = new Date(now);
    for (var i = 0; i < 10; i++) {
      d.setDate(d.getDate() + 1);
      if (isoDay(d) > best.until) break;
      dates.push(isoDay(d));
    }
    best.slots = isoDay(slotDay) <= best.until;
    best.today = today <= best.until;
    best.dates = dates;
    best.closed = !(best.slots || best.today || dates.length);
    best.text = function (tpl) { return tpl.replace("{category}", best.cat).replace("{date}", dayLabel(best.until).slice(0, 5)); };
    return best;
  }
  function deadlineProblem() {
    var info = deadlineInfo();
    return info && info.closed ? info.text(T("«{category}» доставляем только до {date} включительно, сейчас заказать их уже нельзя. Уберите их из корзины, пожалуйста.")) : null;
  }
  // Promo codes: the catalog has only SHA-256 hashes of the active codes.
  function sha256hex(text) {
    if (!(window.crypto && crypto.subtle)) return Promise.resolve("");
    return crypto.subtle.digest("SHA-256", new TextEncoder().encode(text)).then(function (buf) {
      return Array.prototype.map.call(new Uint8Array(buf), function (b) { return b.toString(16).padStart(2, "0"); }).join("");
    });
  }
  function applyPromo() {
    var code = (form.promoText || "").trim().toUpperCase();
    if (!code) return;
    sha256hex(code).then(function (hash) {
      var found = (catalog.promos || []).filter(function (p) { return p.h === hash; })[0];
      if (!found) { form.errors.promoText = T("Такого промокода нет"); haptic("err"); refresh(); return; }
      delete form.errors.promoText;
      form.promo = { code: code, pct: found.pct };
      haptic("ok");
      refresh();
    });
  }
  function alertBox(text) {
    if (inTelegram && tg.showAlert) tg.showAlert(text); else window.alert(text);
  }
  function deliveryDay() {
    var now = new Date();
    var day = new Date(now);
    var word = T("сегодня");
    if (now.getHours() >= catalog.sameDayUntil) { day.setDate(day.getDate() + 1); word = T("завтра"); }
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
    var added = qty > 0 && !cart[p.id];
    if (qty > 0) cart[p.id] = qty; else delete cart[p.id];
    save(CART_KEY, cart);
    haptic();
    refresh();
    if (added && p.addon) {
      var notice = addonProblem(true);
      if (notice) alertBox(notice);
    }
  }
  function stepper(p, big) {
    var qty = cart[p.id] || 0;
    return h("div", { class: "stepper" + (big ? " big" : ""), onclick: function (e) { e.stopPropagation(); } },
      h("button", { type: "button", "aria-label": T("Меньше"), onclick: function () { setQty(p, qty - p.step); } }, "−"),
      h("span", { text: qtyText(qty, p.unit) }),
      h("button", { type: "button", "aria-label": T("Больше"), onclick: function () { setQty(p, qty + p.step); } }, "+"));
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
    return names.slice(0, -1).join(", ") + T(" и ") + names[names.length - 1];
  }
  function lunchBanner() {
    var present = presentCourses();
    if (!COURSES.some(function (c) { return present[c]; })) return null;
    var missing = COURSES.filter(function (c) { return !present[c]; });
    if (!missing.length) return h("div", { class: "banner" }, T("🎉 Полный обед собран: суп, второе и салат!"));
    var recommend = missing.filter(function (c) { return courseCategories(c).length; });
    if (!recommend.length) return null;
    var chips = [];
    recommend.forEach(function (course) {
      courseCategories(course).forEach(function (c) {
        chips.push(h("button", { class: "chip", type: "button", onclick: function () { openCategory(c.id); } }, "➕ " + nm(c)));
      });
    });
    return h("div", { class: "banner" },
      T("💡 Рекомендуем взять ещё ") + joinNames(recommend) + T(", получится полный обед."),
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
    if (!p.stock) foot = h("div", { class: "badge-off", text: T("Нет в наличии") });
    else if (cart[p.id]) foot = stepper(p, false);
    else foot = h("button", { class: "add", type: "button", onclick: function (e) { e.stopPropagation(); setQty(p, p.step); } },
      p.unit === "g" ? "+ " + p.step + T(" г") : T("В корзину"));
    return h("div", { class: "card" + (p.stock ? "" : " off"), role: "button", onclick: function () { openProduct(p); } },
      photo(p, "photo"),
      h("div", { class: "card-body" },
        h("div", { class: "card-name", text: nm(p) }),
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
      root.appendChild(h("div", { class: "empty-state" }, "🧺", h("p", { text: T("Каталог пока пуст. Загляните позже!") })));
      return;
    }
    if (!catById[activeTab]) activeTab = tops[0].id;
    root.appendChild(h("div", { class: "header" },
      h("h1", { text: T("🏡 Домашняя лавка") }),
      h("p", { text: T("Домашняя еда с доставкой по Нячангу") }),
      reviewsLink()));
    var top = catById[activeTab];
    // tabs and the lunch hint stay on screen while scrolling down to salads etc.
    var sticky = h("div", { class: "sticky", id: "sticky" },
      h("nav", { class: "tabs" }, tops.map(function (c) {
        return h("button", {
          class: "tab" + (c.id === activeTab ? " active" : ""), type: "button",
          onclick: function () { activeTab = c.id; window.scrollTo(0, 0); refresh(); },
        }, nm(c));
      })));
    var lunch = top.food ? lunchBanner() : null;
    if (lunch) { lunch.classList.add("compact"); sticky.appendChild(lunch); }
    root.appendChild(sticky);

    var subs = children(top.id);
    if (subs.length) {
      root.appendChild(h("div", { class: "chips" }, subs.map(function (s) {
        return h("button", { class: "chip", type: "button", onclick: function () { openCategory(s.id); } }, nm(s));
      })));
    }
    if (top.food) root.appendChild(h("div", { class: "banner", text: "🕛 " + foodNotice().replace(/^🕛\s*/, "") }));

    var sections = [{ cat: top, products: productsOf(top.id) }].concat(subs.map(function (s) {
      return { cat: s, products: productsOf(s.id) };
    }));
    var shown = 0;
    sections.forEach(function (sec) {
      if (!sec.products.length) return;
      shown++;
      if (sec.cat !== top) root.appendChild(h("h2", { class: "section-title", id: "sec-" + sec.cat.id, text: nm(sec.cat) }));
      else if (subs.length) root.appendChild(h("div", { style: "height:12px" }));
      else root.appendChild(h("div", { style: "height:12px" }));
      root.appendChild(h("div", { class: "grid" }, sec.products.map(productCard)));
    });
    if (!shown) root.appendChild(h("p", { class: "empty-cat", text: T("В этом разделе пока ничего нет.") }));
    if (catalog.updated) root.appendChild(h("p", { class: "updated", text: T("Меню обновлено ") + catalog.updated }));
  }

  // ---------- reviews ----------

  function reviewsLink() {
    var n = (reviewList() || []).length;
    if (!n) return null;
    return h("button", { class: "reviews-link", type: "button", onclick: function () { go("reviews"); } },
      T("💬 Отзывы покупателей · ") + n);
  }

  function itemsLine(items) {
    var shown = items.slice(0, 3).join(", ");
    return items.length > 3 ? shown + T(" и ещё ") + (items.length - 3) : shown;
  }

  function openViewer(src) {
    var viewer = h("div", { class: "viewer", role: "button", onclick: function () { viewer.remove(); } },
      h("img", { src: src, alt: T("Фото к отзыву") }));
    document.body.appendChild(viewer);
  }

  function reviewCard(r) {
    return h("div", { class: "review" },
      h("div", { class: "review-head" },
        h("span", { class: "review-name", text: r.name }),
        h("span", { class: "review-date", text: r.date })),
      r.items.length ? h("div", { class: "review-items", text: T("✅ Заказ из лавки: ") + itemsLine(r.items) }) : null,
      r.text ? h("div", { class: "review-text", text: r.text }) : null,
      r.photos.length ? h("div", { class: "review-photos" }, r.photos.map(function (src) {
        var img = h("img", { src: src, alt: T("Фото к отзыву"), loading: "lazy", onclick: function () { openViewer(src); } });
        img.addEventListener("error", function () { img.remove(); });
        return img;
      })) : null);
  }

  function renderReviews(root) {
    root.appendChild(h("div", { class: "header" },
      h("h1", { text: T("💬 Отзывы покупателей") })));
    if (!inTelegram) {
      root.appendChild(h("button", { class: "link-btn", type: "button", style: "margin:8px 16px 0", onclick: function () { go("catalog"); } }, T("← К меню")));
    }
    root.appendChild(h("div", { class: "reviews" }, reviewList().map(reviewCard)));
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
      h("h2", { text: nm(p) }),
      h("div", { class: "price", text: unitPrice(p) }),
      ds(p) ? h("div", { class: "desc", text: ds(p) }) : null);
    if (!p.stock) {
      body.appendChild(h("div", { class: "badge-off", text: T("Сейчас нет в наличии") }));
    } else if (qty) {
      body.appendChild(stepper(p, true));
      if (p.unit === "g") {
        body.appendChild(h("div", { class: "quick" },
          h("button", { type: "button", onclick: function () { setQty(p, qty - catalog.gramBigStep); } }, "−" + catalog.gramBigStep + T(" г")),
          h("button", { type: "button", onclick: function () { setQty(p, qty + catalog.gramBigStep); } }, "+" + catalog.gramBigStep + T(" г"))));
      }
      body.appendChild(h("div", { class: "total", text: T("В корзине на ") + vnd(lineTotal(p, qty)) }));
    } else {
      body.appendChild(h("button", { class: "add", type: "button", onclick: function () { setQty(p, p.step); } },
        p.unit === "g" ? T("Добавить ") + p.step + T(" г") : T("Добавить в корзину")));
    }
    var cat = catById[p.cat];
    if (cat && cat.course) {
      var banner = lunchBanner();
      if (banner) { banner.style.margin = "4px 0 0"; body.appendChild(banner); }
    }
    sheet.appendChild(h("div", { style: "position:relative" },
      photo(p, "photo"),
      h("button", { class: "close-x", type: "button", "aria-label": T("Закрыть"), onclick: closeSheet }, "✕")));
    sheet.appendChild(body);
  }

  // ---------- cart screen ----------

  function renderCart(root) {
    root.appendChild(h("h1", { class: "page-title", text: T("🧺 Корзина") }));
    var lines = cartLines();
    if (!lines.length) {
      root.appendChild(h("div", { class: "empty-state" }, "🧺",
        h("p", { text: T("В корзине пока пусто") }),
        h("button", { class: "add", type: "button", style: "width:auto;padding:10px 20px", onclick: function () { go("catalog"); } }, T("Открыть меню"))));
      return;
    }
    var off = lines.filter(function (l) { return !available(l.product); });
    if (off.length) root.appendChild(h("div", { class: "banner warn", text: T("⚠️ Некоторых товаров сейчас нет в наличии, они не войдут в заказ.") }));
    var addonWarn = addonProblem();
    if (addonWarn) root.appendChild(h("div", { class: "banner warn", text: "⚠️ " + addonWarn }));
    var deadlineWarn = deadlineProblem();
    if (deadlineWarn) root.appendChild(h("div", { class: "banner warn", text: "⚠️ " + deadlineWarn }));
    var lunch = lunchBanner();
    if (lunch) root.appendChild(lunch);
    root.appendChild(h("div", { class: "group" }, lines.map(function (l) {
      var p = l.product;
      return h("div", { class: "row" + (available(p) ? "" : " off") },
        photo(p, "thumb"),
        h("div", { class: "info" },
          h("div", { class: "name", text: nm(p) }),
          h("div", { class: "sub", text: available(p) ? vnd(lineTotal(p, l.qty)) : T("нет в наличии") })),
        available(p) ? stepper(p, false) : h("button", { class: "remove", type: "button", onclick: function () { setQty(p, 0); } }, T("Убрать")));
    })));
    root.appendChild(h("div", { class: "group" },
      h("div", { class: "sum total" }, h("span", { text: T("Товары") }), h("span", { text: vnd(cartTotal()) }))));
    root.appendChild(h("p", { class: "note", text: T("Доставка в башни Океанус бесплатно, по другим адресам по тарифу Grab.") }));
    root.appendChild(h("button", { class: "link-btn", type: "button", style: "margin:8px 16px", onclick: function () {
      cart = {}; save(CART_KEY, cart); refresh();
    } }, T("🗑 Очистить корзину")));
  }

  // ---------- checkout screen ----------

  function hasProfile() { return !!(profile.name && profile.phone && profile.address); }

  // «for me» fills the contacts from the saved profile; «for a friend» starts empty
  function setWho(who) {
    if (form.who === who) return;
    form.who = who;
    form.editOwn = false;
    form.errors = {};
    form.lat = form.lon = null;
    if (who === "me") {
      form.name = profile.name; form.phone = profile.phone;
      form.zone = profile.zone || "oceanus"; form.address = profile.address;
    } else {
      form.name = ""; form.phone = ""; form.zone = "oceanus"; form.address = "";
    }
    refresh();
  }

  function newForm() {
    var user = inTelegram && tg.initDataUnsafe && tg.initDataUnsafe.user;
    return {
      who: hasProfile() ? "me" : null, editOwn: false,
      name: profile.name || (user ? user.first_name : "") || "",
      phone: profile.phone || "",
      zone: profile.zone || "oceanus",
      address: profile.address || "",
      lat: null, lon: null,
      slot: null, custom: false, today: false, customText: "",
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
      if (!lm.isLocationAvailable) { alertBox(T("Геолокация недоступна на этом устройстве. Напишите адрес текстом.")); return; }
      lm.getLocation(function (data) {
        if (!data) {
          if (lm.isAccessRequested && !lm.isAccessGranted && lm.openSettings) {
            alertBox(T("Разрешите доступ к геолокации в настройках или напишите адрес текстом."));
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
    root.appendChild(h("h1", { class: "page-title", text: T("📝 Оформление") }));

    if (form.who) {
      root.appendChild(h("div", { class: "group-title", text: T("Для кого заказ") }));
      root.appendChild(h("div", { class: "group" },
        option(form.who === "me", { title: T("🙋 Заказать для себя"), sub: T("Ваши данные из прошлого заказа") }, function () { setWho("me"); }),
        option(form.who === "friend", { title: T("🎁 Заказать другу"), sub: T("Укажете данные получателя") }, function () { setWho("friend"); })));
    }
    if (form.who === "me" && !form.editOwn) {
      // the saved details are filled in automatically: the customer only checks them
      var zoneTitle = (ZONES.filter(function (z) { return z.id === form.zone; })[0] || ZONES[0]).title;
      root.appendChild(h("div", { class: "group-title", text: T("Ваши данные") }));
      root.appendChild(h("div", { class: "group" },
        h("div", { class: "field" }, h("div", { text: "👤 " + form.name }), h("div", { text: "📞 " + form.phone }),
          h("div", { text: zoneTitle }), h("div", { text: "📍 " + form.address })),
        h("button", { class: "link-btn", type: "button", style: "margin:0 12px 10px", onclick: function () {
          form.editOwn = true; refresh();
        } }, T("✏️ Изменить данные"))));
    } else {
      renderContacts(root);
    }

    renderTime(root);
  }

  function renderContacts(root) {
    var friend = form.who === "friend";
    root.appendChild(h("div", { class: "group-title", text: friend ? T("Получатель") : T("Контакты") }));
    root.appendChild(h("div", { class: "group" },
      field("name", friend ? T("Имя получателя") : T("Как к вам обращаться"), bind(h("input", { maxlength: 64, autocomplete: friend ? "off" : "given-name" }), "name")),
      field("phone", friend ? T("Вьетнамский номер телефона получателя") : T("Вьетнамский номер телефона"), bind(h("input", { type: "tel", maxlength: 24, placeholder: "+84 912 345 678", autocomplete: friend ? "off" : "tel" }), "phone"))));
    root.appendChild(h("div", { class: "group-title", text: T("Куда доставить") }));
    var zoneGroup = h("div", { class: "group" }, ZONES.map(function (z) {
      return option(form.zone === z.id, z, function () {
        if (form.zone !== z.id) { form.zone = z.id; form.address = ""; form.lat = form.lon = null; }
        refresh();
      });
    }));
    root.appendChild(zoneGroup);
    renderAddress(root);
  }

  function renderAddress(root) {
    var addrLabel = form.zone === "oceanus" ? T("Башня и номер апартаментов") : T("Адрес доставки");
    var addrHint = form.zone === "oceanus" ? T("Например: Башня B, кв. 1205") : T("Улица, дом, здание, квартира");
    if (form.lat !== null) addrLabel = T("Уточнение: здание, этаж, квартира");
    var addrGroup = h("div", { class: "group" },
      field("address", addrLabel, bind(h("textarea", { rows: 2, maxlength: 250, placeholder: addrHint }), "address")));
    if (form.zone === "other" && locationManager()) {
      if (form.lat !== null) {
        addrGroup.appendChild(h("div", { class: "geo-ok", text: T("📍 Геолокация добавлена") }));
        addrGroup.appendChild(h("button", { class: "link-btn", type: "button", onclick: function () { form.lat = form.lon = null; refresh(); } }, T("Убрать геолокацию")));
      } else {
        addrGroup.appendChild(h("button", { class: "link-btn", type: "button", onclick: requestLocation }, T("📍 Отправить мою геолокацию")));
      }
    }
    root.appendChild(addrGroup);
  }

  function renderTime(root) {
    root.appendChild(h("div", { class: "group-title", text: T("Время доставки") }));
    var hasFood = cartLines().some(function (l) {
      var c = catById[l.product.cat];
      return available(l.product) && c && c.food;
    });
    var info = deadlineInfo();
    var slotsOk = !info || info.slots, todayOk = !info || info.today, otherOk = !info || info.dates.length > 0;
    // a choice that no longer fits the last delivery day is dropped
    if (!slotsOk && !form.custom) form.slot = null;
    if (form.custom && form.today && !todayOk) form.custom = false;
    if (form.custom && !form.today && !otherOk) form.custom = false;
    if (info && form.customDate && info.dates.indexOf(form.customDate) < 0) form.customDate = null;
    var timeGroup = h("div", { class: "group" });
    if (info) timeGroup.appendChild(h("div", { class: "field" }, h("div", { text: info.text(T("«{category}» доставляем до {date} включительно.")) })));
    if (slotsOk) {
      timeGroup.appendChild(h("div", { class: "field" }, h("label", { text: T("Доставка на") }), h("div", { text: deliveryDay() }),
        hasFood ? h("div", { class: "sub", style: "color:var(--hint);font-size:13px;margin-top:4px", text: foodNotice() }) : null));
      timeGroup.appendChild(h("div", { class: "slots" }, catalog.slots.map(function (slot, i) {
        return h("button", { class: "slot" + (!form.custom && form.slot === i ? " on" : ""), type: "button", onclick: function () {
          form.slot = i; form.custom = false; form.today = false; delete form.errors.time; refresh();
        } }, slot);
      })));
    }
    if (todayOk) timeGroup.appendChild(option(form.custom && form.today, { title: T("⚡ Сегодня, по согласованию"), sub: T("Доставка в день заказа, только после нашего подтверждения") }, function () {
      form.custom = true; form.today = true; form.slot = null; delete form.errors.time; refresh();
    }));
    if (otherOk) timeGroup.appendChild(option(form.custom && !form.today, info
      ? { title: T("🕐 Другой день по согласованию"), sub: T("Выберите день, затем напишите удобное время") }
      : { title: T("🕐 Другое время по согласованию"), sub: T("Напишите удобное время, мы подтвердим его") }, function () {
      form.custom = true; form.today = false; form.slot = null; delete form.errors.time; refresh();
    }));
    if (form.custom && !form.today && info) {
      timeGroup.appendChild(h("div", { class: "slots" }, info.dates.map(function (iso) {
        return h("button", { class: "slot" + (form.customDate === iso ? " on" : ""), type: "button", onclick: function () {
          form.customDate = iso; delete form.errors.time; refresh();
        } }, dayLabel(iso));
      })));
    }
    if (form.custom) {
      timeGroup.appendChild(form.today
        ? field("customText", T("Во сколько сегодня"), bind(h("input", { maxlength: 200, placeholder: T("Например: 18:00") }), "customText"))
        : info
          ? field("customText", T("Во сколько"), bind(h("input", { maxlength: 200, placeholder: T("Например: 18:00") }), "customText"))
          : field("customText", T("Когда вам удобно"), bind(h("input", { maxlength: 200, placeholder: T("Например: послезавтра в 18:00") }), "customText")));
    }
    if (form.errors.time) timeGroup.appendChild(h("div", { class: "err", style: "padding:0 12px 10px", text: form.errors.time }));
    root.appendChild(timeGroup);

    root.appendChild(h("div", { class: "group-title", text: T("Оплата") }));
    root.appendChild(h("div", { class: "group" }, PAYMENTS.map(function (pm) {
      return option(form.payment === pm.id, pm, function () { form.payment = pm.id; refresh(); });
    })));

    root.appendChild(h("div", { class: "group-title", text: T("Комментарий") }));
    root.appendChild(h("div", { class: "group" },
      field("comment", T("Например: позвонить за 10 минут"), bind(h("textarea", { rows: 2, maxlength: 300 }), "comment"))));

    root.appendChild(h("div", { class: "group-title", text: T("Промокод") }));
    if (form.promo) {
      root.appendChild(h("div", { class: "group" },
        h("div", { class: "field" }, h("div", { text: T("✅ Промокод {code}: скидка {percent}% на товары").replace("{code}", form.promo.code).replace("{percent}", form.promo.pct) })),
        h("button", { class: "link-btn", type: "button", style: "margin:0 12px 10px", onclick: function () {
          form.promo = null; form.promoText = ""; refresh();
        } }, T("Убрать"))));
    } else {
      var promoInput = bind(h("input", { maxlength: 32, autocomplete: "off", autocapitalize: "characters" }), "promoText");
      root.appendChild(h("div", { class: "group" },
        field("promoText", T("Промокод"), promoInput),
        h("button", { class: "link-btn", type: "button", style: "margin:0 12px 10px", onclick: function () { applyPromo(); } }, T("Применить"))));
    }

    var goods = cartTotal();
    var cut = form.promo ? Math.floor(goods * form.promo.pct / 100) : 0;
    var total = goods - cut;
    var due = form.payment === "half" ? Math.ceil(total / 2) : total;
    root.appendChild(h("div", { class: "group-title", text: T("Итого") }));
    var sums = h("div", { class: "group" },
      h("div", { class: "sum" }, h("span", { text: T("Товары (") + cartCount() + ")" }), h("span", { text: vnd(goods) })));
    if (cut) sums.appendChild(h("div", { class: "sum" }, h("span", { text: T("Скидка по промокоду") + " " + form.promo.code }), h("span", { text: "−" + vnd(cut) })));
    sums.appendChild(h("div", { class: "sum" }, h("span", { text: T("Доставка") }), h("span", { text: form.zone === "oceanus" ? T("бесплатно") : T("по тарифу Grab") })));
    if (form.payment === "half") sums.appendChild(h("div", { class: "sum total" }, h("span", { text: T("Предоплата 50%") }), h("span", { text: vnd(due) })));
    else sums.appendChild(h("div", { class: "sum total" }, h("span", { text: form.payment === "cash" ? T("Наличными курьеру") : T("К оплате") }), h("span", { text: vnd(total) })));
    root.appendChild(sums);
    root.appendChild(h("p", { class: "note", text: form.payment === "cash"
      ? T("Мы проверим наличие и подтвердим заказ в чате с ботом.")
      : T("После подтверждения бот пришлёт VietQR-код для оплаты.") }));
  }

  function validate() {
    var e = {};
    form.name = (form.name || "").trim();
    form.phone = (form.phone || "").trim();
    form.address = (form.address || "").trim();
    if (!form.name) e.name = T("Укажите имя");
    var digits = form.phone.replace(/\D/g, "");
    if (/[^\d\s+()\-]/.test(form.phone) || digits.length < 7 || digits.length > 15) e.phone = T("Укажите номер, например +84 912 345 678");
    if (!form.address && form.lat === null) e.address = form.zone === "oceanus" ? T("Укажите башню и квартиру") : T("Укажите адрес");
    if (form.custom) {
      if (!(form.customText || "").trim()) e.customText = T("Напишите удобное время");
      if (!form.today && deadlineInfo() && !form.customDate) e.time = T("Выберите день доставки");
    }
    else if (form.slot === null) e.time = T("Выберите время доставки");
    form.errors = e;
    if (e.name || e.phone || e.address) form.editOwn = true;
    return !Object.keys(e).length;
  }

  function submit() {
    var problem = addonProblem() || deadlineProblem();
    if (problem) { alertBox(problem); return; }
    if (!validate()) {
      haptic("err");
      refresh();
      var first = document.querySelector(".field.error, .err");
      if (first) first.scrollIntoView({ behavior: "smooth", block: "center" });
      return;
    }
    var items = cartLines().filter(function (l) { return available(l.product); })
      .map(function (l) { return [l.product.id, l.qty]; });
    if (!items.length) { alertBox(T("В корзине нет товаров в наличии.")); return; }
    var order = {
      v: ORDER_VERSION, i: items, n: form.name, p: form.phone, z: form.zone, a: form.address,
      t: form.custom ? -1 : form.slot, tc: form.custom ? form.customText.trim() : "", td: form.custom && form.today,
      pm: form.payment, c: (form.comment || "").trim(),
    };
    if (form.who === "friend") order.f = true;
    if (form.promo) order.pc = form.promo.code;
    if (form.custom && !form.today && form.customDate && deadlineInfo()) order.dd = form.customDate;  // a friend's details never become the profile
    if (form.lat !== null && form.zone === "other") { order.lat = form.lat; order.lon = form.lon; }
    var data = JSON.stringify(order);
    if (new TextEncoder().encode(data).length > MAX_SEND_BYTES) {
      alertBox(T("Заказ получился слишком большим. Сократите комментарий или адрес."));
      return;
    }
    if (!tg || typeof tg.sendData !== "function") {
      alertBox(T("Чтобы оформить заказ, откройте магазин в Telegram кнопкой «🛒 Магазин-приложение» в боте."));
      return;
    }
    if (tg.initDataUnsafe && tg.initDataUnsafe.query_id) {
      // opened from an inline / menu button: Telegram does not allow sendData there
      alertBox(T("Откройте магазин кнопкой «🛒 Магазин-приложение» внизу чата с ботом, чтобы оформить заказ."));
      return;
    }
    if (form.who !== "friend") {
      profile = { name: form.name, phone: form.phone, zone: form.zone, address: form.lat === null ? form.address : (profile.address || "") };
      save(PROFILE_KEY, profile);
    }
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
      alertBox(T("Не получилось отправить заказ. Закройте магазин и откройте его кнопкой «🛒 Магазин-приложение» внизу чата с ботом."));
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
    else if (screen === "cart" || screen === "reviews") go("catalog");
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
    if (screen === "reviews") {
      if (count) setMain(T("🧺 Корзина · ") + vnd(cartTotal()), function () { go("cart"); });
      else setMain(null);
    } else if (screen === "catalog") {
      if (sheetProduct && cart[sheetProduct.id]) setMain(T("Готово"), closeSheet);
      else if (count) setMain(T("🧺 Корзина · ") + vnd(cartTotal()), function () { go("cart"); });
      else setMain(null);
    } else if (screen === "cart") {
      if (count) setMain(T("Оформить заказ · ") + vnd(cartTotal()), function () {
        var problem = addonProblem() || deadlineProblem();
        if (problem) { alertBox(problem); return; }
        form = form || newForm(); go("checkout");
      });
      else setMain(null);
    } else if (screen === "checkout") {
      if (count) setMain(T("✅ Подтвердить заказ"), submit); else setMain(null);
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
    else if (screen === "reviews" && reviewList() && reviewList().length) renderReviews(app);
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
      h("button", { class: "add", type: "button", style: "width:auto;padding:10px 20px", onclick: start }, T("Попробовать ещё раз"))));
  }

  function start() {
    var app = document.getElementById("app");
    app.textContent = "";
    app.appendChild(h("div", { class: "loading" }, h("div", { class: "spinner" }), h("p", { text: T("Загружаем меню…") })));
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
      .catch(function () { showError(T("Не получилось загрузить меню. Проверьте интернет.")); });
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
