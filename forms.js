/* TekFab form tracking for www.tekfab.co.uk. Built 2026-12-09T18:49Z from src/00-core.js and src/66-form-tracking.js. Do not edit forms.js directly. */
(function () {

// TekFab site scripts core helpers. Loaded from Zoho Commerce Header Code via GitHub Pages.
var TF = window.TF || {};
window.TF = TF;
TF.ready = function (fn) {
  var safe = function () { try { fn(); } catch (e) { if (window.console) { console.warn('TF script error', e); } } };
  if (document.readyState === 'loading') { document.addEventListener('DOMContentLoaded', safe); } else { safe(); }
};
TF.css = function (text) {
  var st = document.createElement('style');
  st.setAttribute('data-tf', '1');
  st.textContent = text;
  (document.head || document.documentElement).appendChild(st);
};

// Quote and lead form tracking (added 30 Nov 2026, KMP 1 "Forms to Desk rebuild").
// Each Zoho form has a hidden multi-line field "Tracking" with the prefill alias tf_tracking. This script fills it
// with the Google Ads click ID and first-visit details, so the Desk ticket and later the Books quote can be linked
// back to the ad click (offline conversions). Format: "key=value; key=value" (same style as the Desk Setup field).
//
// Consent: values are only kept between pages (localStorage tf_track_v1) when the visitor has allowed marketing
// cookies. On the shop that is TekFab's own banner (07-consent.js, TF.consent, 9 Dec 2026); where that banner is not
// running (www.tekfab.co.uk via forms.js) it falls back to Google's own ads cookie (_gcl_au / _gcl_aw), which Google
// only sets once ad storage is allowed. Without consent, only the current page's address is used.
TF.ready(function () {
  var STORE = 'tf_track_v1';
  // Any source, no fixed list: click IDs are any address tag ending in clid/clkid/braid/click_id/clickid/fat_id
  // (gclid, gbraid, wbraid, fbclid, msclkid, ttclid, twclid, li_fat_id, ...); campaign tags are any utm_* tag.
  // A new ad platform is picked up without a code change.
  var CLICK_RE = /^[a-z0-9_]{1,30}(clid|clkid|braid|click_?id|fat_id)$/i;
  var UTM_RE = /^utm_[a-z0-9_]{1,30}$/i;
  function keysOf(re) {
    var out = [];
    if (params) { params.forEach(function (v, k) { if (v && re.test(k) && out.indexOf(k.toLowerCase()) === -1) { out.push(k.toLowerCase()); } }); }
    return out;
  }
  function storedKeys(d, re) { return Object.keys(d).filter(function (k) { return re.test(k); }); }

  function cookie(name) {
    var m = document.cookie.match(new RegExp('(?:^|; )' + name + '=([^;]*)'));
    return m ? decodeURIComponent(m[1]) : '';
  }
  // Google cookies look like GCL.<time>.<id>; the id is the last part.
  function gclCookieId(name) {
    var v = cookie(name);
    if (!v) { return ''; }
    var parts = v.split('.');
    return parts.length >= 3 ? parts.slice(2).join('.') : '';
  }
  function adsConsent() {
    if (window.TF_CONSENT_MODE && TF.consent) { return !!TF.consent.marketing; }
    return !!(cookie('_gcl_au') || cookie('_gcl_aw') || cookie('_gcl_gb'));
  }
  function clean(v) { return String(v || '').replace(/[;\r\n]/g, ' ').slice(0, 300); }
  function load() {
    try { return JSON.parse(localStorage.getItem(STORE) || '{}') || {}; } catch (e) { return {}; }
  }
  function save(data) {
    if (!adsConsent()) { return; }
    try { localStorage.setItem(STORE, JSON.stringify(data)); } catch (e) {}
  }

  // 1. Record what this page view tells us.
  var data = load();
  var params;
  try { params = new URLSearchParams(window.location.search); } catch (e) { params = null; }
  var now = new Date().toISOString();
  // Outside site = any referrer that is not TekFab or Zoho (forms, payments). AI assistants (chatgpt.com,
  // perplexity.ai, ...) arrive this way; Desk sorts sites into source types, so no list is kept here.
  var ref = document.referrer || '';
  var refHost = '';
  try { refHost = ref ? new URL(ref).hostname.toLowerCase() : ''; } catch (e) {}
  var outside = refHost && !/(^|\.)tekfab\.co\.uk$/.test(refHost) && refHost.indexOf('zoho') === -1;
  if (!data.first_seen) {
    data.first_seen = now;
    data.landing = window.location.pathname;
    if (outside) { data.referrer = ref.split('?')[0]; }
  }
  if (outside) {
    data.last_referrer = ref.split('?')[0];
    data.last_referrer_time = now;
  }
  function val(k) { var v = ''; params.forEach(function (pv, pk) { if (!v && pk.toLowerCase() === k) { v = pv; } }); return v; }
  var newClicks = keysOf(CLICK_RE);
  if (newClicks.length) {
    // A new ad click replaces the old click details (last ad click wins, as the ad platforms count it).
    storedKeys(data, CLICK_RE).forEach(function (k) { delete data[k]; });
    newClicks.forEach(function (k) { data[k] = val(k); });
    data.click_time = now;
    data.click_page = window.location.pathname;
  }
  var newUtms = keysOf(UTM_RE);
  if (newUtms.length) {
    storedKeys(data, UTM_RE).forEach(function (k) { delete data[k]; });
    newUtms.forEach(function (k) { data[k] = val(k); });
  }
  save(data);
  // If the visitor accepts marketing cookies later on this page, keep what this page view recorded.
  document.addEventListener('tf-consent', function () { save(data); });

  // Without marketing consent nothing is stored, so carry the ad click ID and utm_* tags in the address instead:
  // when the visitor follows a link to another shop page, the tags from this page's address are added to it
  // (the Header Code gclid fix keeps them when Zoho rewrites the address). No cookie or storage is used, so the
  // quote form can still record "came from a Google ad" for visitors who reject cookies (9 Dec 2026).
  var carry = {};
  if (params) { params.forEach(function (v, k) { if (v && (CLICK_RE.test(k) || UTM_RE.test(k))) { carry[k] = v; } }); }
  if (Object.keys(carry).length) {
    var decorate = function (ev) {
      if (adsConsent()) { return; }
      var a = ev.target && ev.target.closest ? ev.target.closest('a[href]') : null;
      if (!a) { return; }
      try {
        var u = new URL(a.getAttribute('href'), window.location.href);
        if (u.hostname !== window.location.hostname || !/^https?:$/.test(u.protocol)) { return; }
        var changed = false;
        Object.keys(carry).forEach(function (k) { if (!u.searchParams.has(k)) { u.searchParams.set(k, carry[k]); changed = true; } });
        if (changed) { a.setAttribute('href', u.toString()); }
      } catch (e) {}
    };
    document.addEventListener('click', decorate, true);
    document.addEventListener('auxclick', decorate, true);
  }

  // 2. Build the value for the form's hidden Tracking field.
  function trackingValue() {
    var out = {};
    var d = load();
    Object.keys(data).forEach(function (k) { d[k] = data[k]; });
    storedKeys(d, CLICK_RE).concat(storedKeys(d, UTM_RE)).forEach(function (k) { if (d[k]) { out[k] = d[k]; } });
    // Fall back to Google's own cookies when the address had no click ID.
    if (!out.gclid) { var aw = gclCookieId('_gcl_aw'); if (aw) { out.gclid = aw; out.gclid_from = 'cookie'; } }
    if (!out.gbraid) { var gb = gclCookieId('_gcl_gb'); if (gb) { out.gbraid = gb; } }
    ['click_time', 'click_page', 'landing', 'first_seen', 'referrer', 'last_referrer', 'last_referrer_time'].forEach(function (k) { if (d[k]) { out[k] = d[k]; } });
    out.form_page = window.location.pathname;
    out.consent = adsConsent() ? 'yes' : 'no';
    // Keith's / Claude's own test submissions (see 05-internal-traffic.js); not in forms.js on www.tekfab.co.uk.
    if (TF.isInternal && TF.isInternal()) { out.internal = 'yes'; }
    return Object.keys(out).map(function (k) { return k + '=' + clean(out[k]); }).join('; ');
  }

  // 3. Add it to every Zoho form iframe on the page (loads the form once more with the value filled in).
  function tag(iframe) {
    var src = iframe.getAttribute('src') || '';
    if (src.indexOf('/formperma/') === -1 || src.indexOf('tf_tracking=') !== -1) { return; }
    iframe.setAttribute('src', src + (src.indexOf('?') === -1 ? '?' : '&') + 'tf_tracking=' + encodeURIComponent(trackingValue()));
  }
  var frames = document.querySelectorAll('[id^="zf_div_"] iframe, iframe[src*="/formperma/"]');
  for (var i = 0; i < frames.length; i++) { tag(frames[i]); }
  // Forms added after the page loads.
  if (window.MutationObserver) {
    new MutationObserver(function (list) {
      list.forEach(function (m) {
        for (var j = 0; j < m.addedNodes.length; j++) {
          var n = m.addedNodes[j];
          if (n.tagName === 'IFRAME') { tag(n); } else if (n.querySelectorAll) {
            var inner = n.querySelectorAll('iframe');
            for (var k = 0; k < inner.length; k++) { tag(inner[k]); }
          }
        }
      });
    }).observe(document.body, { childList: true, subtree: true });
  }
});
})();
