// Lantern product pages: Product structured data (JSON-LD) for Google.
// Why: Zoho sends its own Product markup in the page, but its store script (zstore-core.js) removes it as the page loads,
// because no size option is selected yet. Google's copy of the plain lantern addresses then has none (Rich Results Test
// 27 Nov and 29 Dec 2026). In a browser Zoho's comes back about a second later.
// This adds a Product block built from what the page itself holds, ONLY while Zoho's is missing: it goes when Zoho's comes
// back and returns if Zoho's goes again, so a page never keeps two. Approved by Keith 27 Nov 2026 (KMP 1 AZS9-T45); photo
// links, SKU, size and specifications added 29 Dec 2026 (AZS9-I29, AZS9-I27). No returns or delivery details yet (Keith's
// decision); no reviews.
// Updates itself on every page load: name (h1), price and currency (Zoho's data-zs-selling-price), description (product SEO
// description in Commerce), page address, and from Zoho's window.zs_product: photos, SKU, size and specifications.
// Photo addresses must keep ?storefront_domain=<shop> on the end; without it Zoho answers 404.
// FIXED HERE (change this file if they change): brand 'Sheerline', material 'Aluminium', the colour list,
// availability 'InStock' (all lanterns are made to order), the four lantern URL types in LANTERN_SLUGS and the
// specification names in SPECS.
(function () {
  var LANTERN_SLUGS = ['ridged-aluminium-lantern-roof', 'single-vented-aluminium-lantern-roof',
                       'double-vented-aluminium-lantern-roof', 'pyramid-aluminium-lantern-roof'];
  var BLOCK_ID = 'tf-product-ld';
  var IMAGE_HOST = 'https://cdn1.zohoecommerce.com';
  // Specifications to pass on: [name in Commerce ("Recomended" is Commerce's spelling), name we give Google]
  var SPECS = [[/^u-?\s?value/i, 'U-value (overall)'],
               [/^glass thickness$/i, 'Glass thickness'],
               [/^minimum upstand thickness$/i, 'Minimum upstand thickness'],
               [/^recomm?ended upstand height$/i, 'Recommended upstand height']];

  function isLanternPage() {
    var p = window.location.pathname.toLowerCase();
    if (p.indexOf('/products/') === -1) { return false; }
    return LANTERN_SLUGS.some(function (s) { return p.indexOf(s) > -1; });
  }

  function hasOtherProductMarkup() {
    var blocks = document.querySelectorAll('script[type="application/ld+json"]');
    for (var i = 0; i < blocks.length; i++) {
      if (blocks[i].id !== BLOCK_ID && /"@type"\s*:\s*\[?\s*"Product(Group)?"/.test(blocks[i].textContent)) { return true; }
    }
    return false;
  }

  function text(el) { return el ? el.textContent.replace(/\s+/g, ' ').trim() : ''; }

  // Zoho's own data for this page's product, or null if it is missing or for another product.
  function pageProduct() {
    var p = window.zs_product, id = p && p.product_id && String(p.product_id);
    return id && window.location.pathname.split('/').indexOf(id) > -1 ? p : null;
  }

  function photosFromProduct(p) {
    var seen = {}, out = [];
    (p && Array.isArray(p.images) ? p.images : []).forEach(function (im) {
      if (!im || im.is_placeholder_image || !/^\/product-images\//.test(im.url || '') || seen[im.url]) { return; }
      seen[im.url] = 1;
      out.push(IMAGE_HOST + im.url + '/1200x1200?storefront_domain=' + window.location.hostname);
    });
    return out.slice(0, 8);
  }

  // Fallback if zs_product has no photos: the ones on the page, large version, address ending kept, each photo once.
  function photosFromPage() {
    var seen = {}, out = [], imgs = document.querySelectorAll('img');
    for (var i = 0; i < imgs.length && out.length < 8; i++) {
      var src = imgs[i].currentSrc || imgs[i].src || '';
      var key = src.split('?')[0].replace(/\/\d+x\d+$/, '');
      if (/\/product-images\//.test(src) && !seen[key]) { seen[key] = 1; out.push(src.replace(/\/\d+x\d+(?=\?|$)/, '/1200x1200')); }
    }
    return out;
  }

  // SKU and size belong to one variant, so they are only given when the product has exactly one.
  function onlyVariant(p) { return p && Array.isArray(p.variants) && p.variants.length === 1 ? p.variants[0] : null; }

  function sizeOf(v) {
    var w, l;
    (Array.isArray(v.options) ? v.options : []).forEach(function (o) {
      if (!o || !/^\d+$/.test(o.value)) { return; }
      if (/^width \(mm\)$/i.test(o.name)) { w = o.value; }
      if (/^length \(mm\)$/i.test(o.name)) { l = o.value; }
    });
    return w && l ? w + 'mm x ' + l + 'mm' : '';
  }

  function specsOf(p) {
    var found = [];
    (p && Array.isArray(p.specification_group) ? p.specification_group : []).forEach(function (g) {
      (g && Array.isArray(g.attributes) ? g.attributes : []).forEach(function (a) {
        if (a && a.name && a.value) { found.push({ name: String(a.name).trim(), value: String(a.value).trim() }); }
      });
    });
    var out = [];
    SPECS.forEach(function (s) {
      var hit = found.filter(function (a) { return s[0].test(a.name) && a.value; })[0];
      if (hit) {
        out.push({ '@type': 'PropertyValue', name: s[1], value: hit.value.replace(/w\/m2k/i, 'W/m\u00b2K') });
      }
    });
    return out;
  }

  // Extra details from zs_product. Any surprise in Zoho's data leaves the basic block as it is.
  function addDetails(data) {
    var p = pageProduct(), photos = photosFromProduct(p), v = onlyVariant(p), specs = specsOf(p);
    if (!photos.length) { photos = photosFromPage(); }
    if (photos.length) { data.image = photos; }
    if (v && /^\S+$/.test(v.sku || '')) { data.sku = String(v.sku); }
    var size = v ? sizeOf(v) : '';
    if (size) { data.size = size; }
    if (specs.length) { data.additionalProperty = specs; }
  }

  function build() {
    var name = text(document.querySelector('h1'));
    var priceEl = document.querySelector('[data-zs-selling-price]');
    var price = priceEl && priceEl.getAttribute('data-zs-selling-price');
    var currency = (priceEl && priceEl.getAttribute('data-zs-currency-code')) || 'GBP';
    if (!name || !price || isNaN(parseFloat(price))) { return null; }

    var canon = document.querySelector('link[rel="canonical"]');
    var url = canon && canon.href ? canon.href : window.location.origin + window.location.pathname;
    var meta = document.querySelector('meta[name="description"]');
    var idEl = document.querySelector('[data-zs-product-id]');

    var data = {
      '@context': 'https://schema.org',
      '@type': 'Product',
      name: name,
      url: url,
      brand: { '@type': 'Brand', name: 'Sheerline' },
      material: 'Aluminium',
      color: 'Pure White, Anthracite Grey, Jet Black',
      offers: {
        '@type': 'Offer',
        url: url,
        price: String(parseFloat(price).toFixed(2)),
        priceCurrency: currency,
        availability: 'https://schema.org/InStock',
        itemCondition: 'https://schema.org/NewCondition',
        seller: { '@type': 'Organization', name: 'TekFab' }
      }
    };
    if (meta && meta.content) { data.description = meta.content.trim(); }
    if (idEl) { data.productID = idEl.getAttribute('data-zs-product-id'); }
    try { addDetails(data); } catch (e) { /* keep the basic block */ }
    return data;
  }

  // Makes the page right: ours only while there is no other Product block. Returns false if the page is not ready yet.
  function sync() {
    var ours = document.getElementById(BLOCK_ID);
    if (hasOtherProductMarkup()) {
      if (ours) { ours.parentNode.removeChild(ours); }
      return true;
    }
    if (ours) { return true; }
    var data = build();
    if (!data) { return false; }
    var s = document.createElement('script');
    s.type = 'application/ld+json';
    s.id = BLOCK_ID;
    s.textContent = JSON.stringify(data);
    document.head.appendChild(s);
    return true;
  }

  // Zoho rewrites its block (script#schemagenerator, in the head) each time an option changes.
  function watch() {
    if (!window.MutationObserver) { return; }
    new MutationObserver(function () {
      try { sync(); } catch (e) { /* never break the page */ }
    }).observe(document.head, { childList: true, subtree: true, characterData: true });
  }

  TF.ready(function () {
    try {
      if (!isLanternPage()) { return; }
      watch();
      if (sync()) { return; }
      var tries = 0, iv = setInterval(function () {
        try { if (sync() || ++tries > 20) { clearInterval(iv); } } catch (e) { clearInterval(iv); }
      }, 300);
    } catch (e) { /* never break the page */ }
  });
})();
