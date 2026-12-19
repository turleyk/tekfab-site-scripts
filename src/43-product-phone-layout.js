// Lantern product pages on phones and tablets (one-column layout, up to 991px): photo and price first, and a fixed
// bar with the price and an Add to Cart button (Keith, 19 Dec 2026; KMP 1 AZS9-T84, build KMP 14 A5A7-T67).
// Zoho's theme puts the title, description, size box and price ahead of the photo in one column. The order is changed
// with CSS only: nothing is moved in the page, and desktop (992px and up) is untouched. If the theme changes and the
// parts aren't found, nothing is applied and the page keeps Zoho's own order.
// The size box ends up below Add to Cart, so a short link to the same size finder goes under the price: each listing is
// one set size, and a customer thought we only sold one (18 Dec 2026).
// The bar never picks options for the customer (lanterns are made to order): with options missing it goes to the first
// one; when all are chosen it presses Zoho's own Add to Cart button, so basket and tracking work as before.
TF.css('.tf-buybar,.tf-sizes-link{display:none}\n@media (max-width:991px){\n' +
  '.tf-pcol{display:flex !important;flex-direction:column !important}\n' +
  '.tf-pcol>*{order:60;width:100%}\n' +
  '.tf-pcol>.theme-desktop-product-data{display:contents !important}\n' +
  '.tf-pcol>.theme-desktop-product-data>*{order:7}\n' +
  '.tf-pcol>.theme-desktop-product-data>.theme-tag-social-contianer{order:1}\n' + // (sic) Zoho's spelling
  '.tf-pcol>.theme-desktop-product-data>.theme-product-name{order:2}\n' +
  '.tf-pcol>.theme-product-detail-image-container{order:3}\n' +
  '.tf-pcol>.theme-desktop-product-data>[data-zs-pricing-container]{order:4}\n' +
  '.tf-pcol>.theme-desktop-product-data>.tf-sizes-link{order:4;display:flex;align-items:center;box-sizing:border-box;min-height:44px;width:auto;align-self:flex-start;' +
  'font-family:inherit;font-size:15px;font-weight:600;line-height:1.3;color:#0369a1;text-decoration:underline}\n' +
  '.tf-pcol>.theme-desktop-product-data>.tf-trust-box{order:5}\n' +
  '.tf-pcol>.theme-desktop-product-data>.theme-short-desc-review-container{order:6}\n' +
  '.tf-pcol>.theme-product-varients-area{order:10}\n' +
  '.tf-pcol>.theme-custom-field-accordion{order:11}\n' +
  '.tf-pcol>.theme-product-quantity-cart-area{order:12}\n' +
  '.tf-pcol>.theme-desktop-product-data>.size-notice-box{order:13}\n' +
  // Below Zoho's phone menu (z-index 250), basket messages (500) and the cookie banner, so it never covers them.
  '.tf-buybar.tf-on{position:fixed;left:0;right:0;bottom:0;z-index:240;display:flex;align-items:center;justify-content:space-between;gap:12px;' +
  'box-sizing:border-box;background:#fff;border-top:1px solid #e2e8f0;box-shadow:0 -2px 8px rgba(0,0,0,.08);' +
  'padding:10px 16px;padding-bottom:calc(10px + env(safe-area-inset-bottom,0px));font-family:inherit}\n' +
  '.tf-buybar-price{font-size:18px;font-weight:700;line-height:1.2;color:#0f172a}\n' +
  '.tf-buybar small{display:block;font-size:12px;color:#475569}\n' +
  '.tf-buybar button{flex:0 0 auto;display:flex;align-items:center;justify-content:center;min-height:48px;min-width:152px;margin:0;padding:0 20px;line-height:1.2;border:0;border-radius:6px;background:#0369a1;color:#fff;' +
  'font-family:inherit;font-size:15px;font-weight:700;cursor:pointer}\n' +
  '.tf-buybar button:focus-visible{outline:3px solid #0f172a;outline-offset:2px}\n' +
  '.tf-buybar button[aria-disabled="true"]{opacity:.6}\n' +
  'body.tf-has-buybar{padding-bottom:calc(76px + env(safe-area-inset-bottom,0px))}\n' +
  '.tf-opt-missing select,select.tf-opt-missing{border-color:#b91c1c !important;box-shadow:0 0 0 2px rgba(185,28,28,.25) !important}\n}\n@media print{.tf-buybar.tf-on{display:none}}');
(function () {
  var LANTERN_SLUGS = ['ridged-aluminium-lantern-roof', 'single-vented-aluminium-lantern-roof',
                       'double-vented-aluminium-lantern-roof', 'pyramid-aluminium-lantern-roof'];
  var bar = null, priceEl = null, btn = null, holding = false;

  function isLanternPage() {
    var p = window.location.pathname.toLowerCase();
    if (p.indexOf('/products/') === -1) { return false; }
    return LANTERN_SLUGS.some(function (s) { return p.indexOf(s) > -1; });
  }

  function shown(el) { return !!(el && el.getClientRects().length); }
  function firstShown(list) {
    for (var i = 0; i < list.length; i++) { if (shown(list[i])) { return list[i]; } }
    return null;
  }

  // The column holding title, photo, options and Add to Cart; null if the theme no longer has that shape.
  function column() {
    var data = document.querySelector('.theme-desktop-product-data');
    var col = data && data.parentElement;
    return col && col.querySelector('[data-zs-add-to-cart]') && col.querySelector('.theme-product-detail-image-container') ? col : null;
  }
  function cartButton(col) { return firstShown(col.querySelectorAll('[data-zs-add-to-cart]')); }

  // What the customer still has to choose: a size or style group with nothing picked, then required options still on
  // "Choose an option" (Zoho marks them data-validate="required"). Hidden ones don't count, but ones inside a
  // closed "Customize" section do, because goTo() opens it.
  function missing(col) {
    var picked = {}, first = {}, out = [];
    [].slice.call(col.querySelectorAll('.theme-product-varients-area input[type="radio"]')).forEach(function (r) {
      if (!r.name) { return; }
      if (r.checked) { picked[r.name] = 1; }
      if (!first[r.name] && shown(r.parentElement)) { first[r.name] = r; }
    });
    Object.keys(first).forEach(function (n) { if (!picked[n]) { out.push(first[n]); } });
    return out.concat([].slice.call(col.querySelectorAll('select[data-validate="required"]')).filter(function (s) {
      var box = s.closest('details');
      if ((!box || box.open) && !shown(s)) { return false; }
      return s.selectedIndex < 1 || !s.value;
    }));
  }

  function clearMarks(col) {
    [].slice.call(col.querySelectorAll('.tf-opt-missing')).forEach(function (r) { r.classList.remove('tf-opt-missing'); });
  }

  function goTo(select) {
    var box = select.closest('details');
    if (box) { box.open = true; }
    var row = select.closest('.theme-product-varients-row') || select;
    row.classList.add('tf-opt-missing');
    var top = row.getBoundingClientRect().top + window.pageYOffset - 80; // clear of the fixed header
    var calm = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    window.scrollTo({ top: Math.max(0, top), behavior: calm ? 'auto' : 'smooth' });
    select.focus({ preventScroll: true });
  }

  function press() {
    var col = column();
    if (!col || holding) { return; }
    clearMarks(col);
    var gaps = missing(col);
    if (gaps.length) { goTo(gaps[0]); return; }
    var real = cartButton(col);
    if (!real) { return; }
    holding = true; // a double tap must not add two
    btn.setAttribute('aria-disabled', 'true'); // not disabled: that would drop keyboard focus
    setTimeout(function () { holding = false; btn.removeAttribute('aria-disabled'); }, 2000);
    real.click();
  }

  // "Other sizes available" under the price. Takes its address from the size box's button, so there is one list of links;
  // no size box, no link. Phones and tablets only (CSS above).
  function sizesLink(col) {
    var to = document.querySelector('.size-notice-box .size-notice-btn');
    var after = col.querySelector('.theme-desktop-product-data > [data-zs-pricing-container]');
    if (!to || !after || col.querySelector('.tf-sizes-link')) { return; }
    var a = document.createElement('a');
    a.className = 'tf-sizes-link';
    a.href = to.href;
    a.textContent = 'Other sizes available \u2192';
    after.insertAdjacentElement('afterend', a);
  }

  // Only write when something changed, because the observer below watches these elements too.
  function setText(el, t) { if (el.textContent !== t) { el.textContent = t; } }

  function update() {
    var col = column();
    var real = col && cartButton(col);
    var price = col && firstShown(col.querySelectorAll('[data-zs-pricing-container] [data-zs-selling-price]'));
    if (col) { col.classList.add('tf-pcol'); sizesLink(col); }
    var on = !!(real && !real.disabled && price);
    // While Zoho is adding to the basket its button may be disabled for a moment: keep the bar up.
    if (holding && bar) { on = true; }
    if (on && !bar) {
      bar = document.createElement('div');
      bar.className = 'tf-buybar';
      bar.setAttribute('role', 'region');
      bar.setAttribute('aria-label', 'Price and Add to Cart');
      bar.innerHTML = '<div><div class="tf-buybar-price"></div><small>inc. VAT</small></div><button type="button"></button>';
      priceEl = bar.querySelector('.tf-buybar-price');
      btn = bar.querySelector('button');
      btn.addEventListener('click', press);
      document.body.appendChild(bar);
    }
    if (!bar) { return; }
    bar.classList.toggle('tf-on', on);
    document.body.classList.toggle('tf-has-buybar', on);
    if (price) { setText(priceEl, price.textContent.replace(/\s+/g, ' ').trim()); }
    if (col) { setText(btn, missing(col).length ? 'Choose options' : 'Add to Cart'); }
  }

  TF.ready(function () {
    if (!isLanternPage()) { return; }
    var safe = function () { try { update(); } catch (e) { /* never break the page */ } };
    safe();
    document.addEventListener('change', function (e) {
      var row = e.target && e.target.closest && e.target.closest('.tf-opt-missing');
      if (row) { row.classList.remove('tf-opt-missing'); }
      safe();
    });
    window.addEventListener('resize', safe);
    // Zoho re-draws parts of the page (e.g. after choosing options), so re-apply when that happens.
    var timer = null;
    new MutationObserver(function () { clearTimeout(timer); timer = setTimeout(safe, 300); })
      .observe(document.body, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ['disabled'] });
  });
})();
