/* TekFab form tracking for www.tekfab.co.uk. Built 2026-12-09T22:10Z from src/00-core.js, 05-internal-traffic.js, 07-consent.js and 66-form-tracking.js. Do not edit forms.js directly. */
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

// Internal traffic flag (KMP 14, 3 Dec 2026). Keeps Keith's and Claude's own visits and test quote requests out of
// GA4 key events and reports.
//
// Turn on in a browser: open any shop page with the private code in the address hash, e.g.
//   https://shop.tekfab.co.uk/#tf-internal-<code>
// The code itself is NOT in this public file: only its SHA-256 hash is, so it cannot be guessed or read from here.
// (A hash, not a ?parameter, because Zoho strips extra parameters - AZS9-I7. Hashes are never sent to the server.)
// Turn off: https://shop.tekfab.co.uk/#tf-internal-off
//
// While on, every GA4 event sent after this script runs carries traffic_type=internal, which GA4's "Internal Traffic"
// data filter removes. The quote form Tracking field also gets internal=yes, so test tickets are marked in Desk.
// The flag lives in this browser's localStorage (tf_internal), so it is needed once per browser/device.
var TF_INTERNAL_KEY = 'tf_internal';
var TF_INTERNAL_HASH = 'e60885035ff235b3e65dfb5dcf265804fead3a29ff7133ebb80bdaadcb2dc4e8';

TF.isInternal = function () {
  try { return localStorage.getItem(TF_INTERNAL_KEY) === '1'; } catch (e) { return false; }
};

function tfMarkInternal() {
  try {
    window.dataLayer = window.dataLayer || [];
    if (typeof window.gtag === 'function') {
      window.gtag('set', { traffic_type: 'internal' });
    } else {
      window.dataLayer.push(['set', { traffic_type: 'internal' }]);
    }
  } catch (e) {}
}

function tfInternalNotice(text) {
  TF.ready(function () {
    var n = document.createElement('div');
    n.setAttribute('role', 'status');
    n.style.cssText = 'position:fixed;left:50%;bottom:20px;transform:translateX(-50%);z-index:99999;background:#1f2937;' +
      'color:#fff;padding:10px 16px;border-radius:8px;font:14px/1.4 sans-serif;box-shadow:0 2px 10px rgba(0,0,0,.3)';
    n.textContent = text;
    document.body.appendChild(n);
    setTimeout(function () { if (n.parentNode) { n.parentNode.removeChild(n); } }, 6000);
  });
}

function tfClearHash() {
  try { history.replaceState(null, '', window.location.pathname + window.location.search); } catch (e) {}
}

(function () {
  var m = /^#tf-internal-([A-Za-z0-9]{1,64})$/.exec(window.location.hash || '');
  if (m) {
    var given = m[1];
    tfClearHash();
    if (given === 'off') {
      try { localStorage.removeItem(TF_INTERNAL_KEY); } catch (e) {}
      tfInternalNotice('TekFab: internal traffic flag OFF for this browser.');
    } else if (window.crypto && window.crypto.subtle && window.TextEncoder) {
      window.crypto.subtle.digest('SHA-256', new TextEncoder().encode(given)).then(function (buf) {
        var hex = Array.prototype.map.call(new Uint8Array(buf), function (b) { return ('0' + b.toString(16)).slice(-2); }).join('');
        if (hex === TF_INTERNAL_HASH) {
          try { localStorage.setItem(TF_INTERNAL_KEY, '1'); } catch (e) {}
          tfMarkInternal();
          tfInternalNotice('TekFab: internal traffic flag ON for this browser.');
        }
      }).catch(function () {});
    }
  }
  if (TF.isInternal()) { tfMarkInternal(); }
})();

// TekFab cookie banner and Google Consent Mode v2 (KMP 14, 9 Dec 2026). Replaces Zoho Commerce's own banner, which
// blocked nothing (Google tags ran and kept their cookies before and after "Decline") and sent no Consent Mode signals.
//
// How it fits together:
// - Header Code (tekfab-website-code zoho/header-code/header-code.html) sets the Consent Mode DEFAULTS before Zoho's
//   GA4 tag runs: everything denied until the visitor chooses, or the visitor's stored choice on later visits. It also
//   sets window.TF_CONSENT_MODE = 1. This file does nothing unless that flag is set, so it can go live first.
// - "Advanced" Consent Mode: Google's tag still loads for everyone; without consent it sends cookie-free pings only,
//   which Google uses to model conversions. url_passthrough keeps the ad click ID in links instead of a cookie.
// - Also used on www.tekfab.co.uk (built into forms.js; Zoho Sites header sets the same defaults). The choice cookie is
//   shared by both sites.
// - This file shows the banner, stores the choice in the first-party cookie tf_consent for 6 months, sends the
//   Consent Mode UPDATE to Google, and lets the visitor change their mind ("Cookie settings" link added to the footer, or any link to #tf-cookies).
// UK rules followed (ICO guidance on storage and access technologies, 2025): Reject all is as easy and as prominent
// as Accept all; no optional cookie before consent; nothing pre-ticked; doing nothing is not consent.
//
// tf_consent format: v1.a<0|1>.m<0|1>.<date yyyymmdd>.<random id>   (a = analytics, m = marketing)
var TF_CONSENT_COOKIE = 'tf_consent';
var TF_CONSENT_DAYS = 182;
var TF_PRIVACY_URL = 'https://www.tekfab.co.uk/privacy-policy';

// Before 9 Dec 2026 19:20 the choice was a shop-only cookie; since then it is shared on .tekfab.co.uk. If a browser has
// both, the browser lists the old shop-only one first, so a newer choice made on www would be ignored. Remove the
// shop-only copy (a delete without a domain only touches that one) and tell Google the shared choice.
var tfConsentHadOld = (document.cookie.match(/(?:^|; )tf_consent=/g) || []).length > 1;
if (tfConsentHadOld) { document.cookie = 'tf_consent=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/'; }

TF.consent = (function () {
  var m = document.cookie.match(/(?:^|; )tf_consent=([^;]*)/);
  var p = m ? decodeURIComponent(m[1]).split('.') : [];
  var ok = p[0] === 'v1' && /^a[01]$/.test(p[1] || '') && /^m[01]$/.test(p[2] || '');
  return { decided: ok, analytics: ok && p[1] === 'a1', marketing: ok && p[2] === 'm1', id: ok ? (p[4] || '') : '' };
})();

function tfConsentGtag() {
  window.dataLayer = window.dataLayer || [];
  if (typeof window.gtag === 'function') { window.gtag.apply(window, arguments); } else { window.dataLayer.push(arguments); }
}

function tfConsentSignals(analytics, marketing) {
  var a = analytics ? 'granted' : 'denied', m = marketing ? 'granted' : 'denied';
  // ad_personalization stays denied: TekFab does not use remarketing/personalised ads (the banner says so).
  return { analytics_storage: a, ad_storage: m, ad_user_data: m, ad_personalization: 'denied' };
}

if (tfConsentHadOld && window.TF_CONSENT_MODE && TF.consent.decided) {
  tfConsentGtag('consent', 'update', tfConsentSignals(TF.consent.analytics, TF.consent.marketing));
}

// Remove Google cookies when consent is withdrawn (they were set while it was granted).
function tfConsentClearCookies(analytics, marketing) {
  var names = document.cookie.split(';').map(function (c) { return c.trim().split('=')[0]; });
  var host = window.location.hostname;
  var domains = ['', host, '.' + host, '.' + host.split('.').slice(-3).join('.')];
  names.forEach(function (n) {
    var isA = /^_ga(_|$)/.test(n), isM = /^_gcl_/.test(n);
    if ((isA && !analytics) || (isM && !marketing)) {
      domains.forEach(function (d) {
        document.cookie = n + '=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/' + (d ? '; domain=' + d : '');
      });
    }
  });
  if (!marketing) { try { localStorage.removeItem('tf_track_v1'); } catch (e) {} }
}

TF.setConsent = function (analytics, marketing) {
  analytics = !!analytics; marketing = !!marketing;
  var d = new Date();
  var date = String(d.getFullYear()) + ('0' + (d.getMonth() + 1)).slice(-2) + ('0' + d.getDate()).slice(-2);
  var id = TF.consent.id || Math.random().toString(36).slice(2, 10);
  var value = ['v1', analytics ? 'a1' : 'a0', marketing ? 'm1' : 'm0', date, id].join('.');
  // One choice covers www.tekfab.co.uk and shop.tekfab.co.uk (cookie on .tekfab.co.uk, 9 Dec 2026). Choices made
  // before then were host-only shop cookies; remove that copy so only the shared one is read.
  var shared = /(^|\.)tekfab\.co\.uk$/.test(window.location.hostname) ? '; domain=.tekfab.co.uk' : '';
  if (shared) { document.cookie = TF_CONSENT_COOKIE + '=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/'; }
  document.cookie = TF_CONSENT_COOKIE + '=' + value + '; max-age=' + (TF_CONSENT_DAYS * 86400) +
    '; path=/' + shared + '; SameSite=Lax' + (window.location.protocol === 'https:' ? '; Secure' : '');
  var before = TF.consent;
  TF.consent = { decided: true, analytics: analytics, marketing: marketing, id: id };
  tfConsentGtag('consent', 'update', tfConsentSignals(analytics, marketing));
  if ((before.analytics && !analytics) || (before.marketing && !marketing)) { tfConsentClearCookies(analytics, marketing); }
  try { document.dispatchEvent(new CustomEvent('tf-consent', { detail: TF.consent })); } catch (e) {}
};

if (window.TF_CONSENT_MODE) {
  // Zoho's own banner stays hidden even if it is switched back on in Commerce settings.
  TF.css(
    '#zpcookie-banner-msgbar,.zpcookie-message-bar{display:none!important}' +
    '.tfc{position:fixed;left:0;right:0;bottom:0;z-index:2147483000;background:#0f1d33;color:#fff;' +
    'font:15px/1.5 Inter,system-ui,-apple-system,Segoe UI,Roboto,sans-serif;box-shadow:0 -4px 20px rgba(0,0,0,.25)}' +
    '.tfc *{box-sizing:border-box}' +
    '.tfc-in{max-width:1100px;margin:0 auto;padding:18px 20px;display:flex;gap:18px;align-items:center;flex-wrap:wrap}' +
    '.tfc-txt{flex:1 1 420px;margin:0}' +
    '.tfc-txt strong{display:block;font-size:17px;margin-bottom:2px}.tfc-txt p{margin:0}.tfc-m{display:none}' +
    '.tfc a{color:#7dd3fc;text-decoration:underline}' +
    '.tfc-btns{display:flex;gap:10px;flex-wrap:wrap;align-items:center}' +
    '.tfc-btn{min-width:130px;padding:11px 18px;border-radius:8px;border:2px solid #fff;background:#fff;color:#0f1d33;' +
    'font-family:inherit;font-size:15px;font-weight:600;line-height:1.2;cursor:pointer}' +
    '.tfc-btn:focus-visible,.tfc-link:focus-visible,.tfc-sw input:focus-visible+span{outline:3px solid #7dd3fc;outline-offset:2px}' +
    '.tfc-link{background:none;border:0;color:#fff;text-decoration:underline;font-family:inherit;font-size:15px;line-height:1.2;cursor:pointer;padding:8px 4px}' +
    '.tfc-panel{max-width:1100px;margin:0 auto;padding:0 20px 18px;display:none}' +
    '.tfc.tfc-open .tfc-panel{display:block}' +
    '.tfc-cat{border-top:1px solid rgba(255,255,255,.2);padding:12px 0;display:flex;gap:14px;align-items:flex-start}' +
    '.tfc-cat div{flex:1}.tfc-cat h3{margin:0 0 2px;font-size:15px;color:#fff}.tfc-cat p{margin:0;font-size:13px;color:#cbd5e1}' +
    '.tfc-sw{position:relative;display:inline-block;width:46px;height:26px;flex:0 0 46px;margin-top:2px}' +
    '.tfc-sw input{opacity:0;width:0;height:0;position:absolute}' +
    '.tfc-sw span{position:absolute;inset:0;background:#64748b;border-radius:26px;transition:.2s;cursor:pointer}' +
    '.tfc-sw span:before{content:"";position:absolute;width:20px;height:20px;left:3px;top:3px;background:#fff;border-radius:50%;transition:.2s}' +
    '.tfc-sw input:checked+span{background:#16a34a}.tfc-sw input:checked+span:before{transform:translateX(20px)}' +
    '.tfc-sw input:disabled+span{opacity:.6;cursor:default}' +
    '.tfc-save{margin-top:6px}' +
    '@media (max-width:640px){.tfc-in{padding:14px 14px}.tfc-btns{width:100%}.tfc-btn{flex:1 1 40%;min-width:0}' +
    '.tfc-txt{font-size:14px}.tfc-d{display:none}.tfc-m{display:block}}'
  );

  var tfcBox = null, tfcReopen = null;

  var tfcHide = function () {
    if (tfcBox && tfcBox.parentNode) { tfcBox.parentNode.removeChild(tfcBox); }
    tfcBox = null;
    tfcShowReopen();
  };

  // Way back in: a "Cookie settings" link added to the site footer next to "Privacy Policy" (Keith, 9 Dec 2026: no
  // floating button). Any link to #tf-cookies also opens the panel. If no footer link is found, nothing is added; the
  // privacy policy page and #tf-cookies still work.
  var tfcFooterTries = 0;
  var tfcShowReopen = function () {
    if (tfcReopen || !document.body) { return; }
    var priv = [].slice.call(document.querySelectorAll('a')).filter(function (a) {
      return /privacy/i.test(a.textContent || '') && a.closest && a.closest('li');
    }).pop();
    if (!priv) {
      if (tfcFooterTries++ < 10) { setTimeout(tfcShowReopen, 800); }
      return;
    }
    var li = priv.closest('li');
    var copy = li.cloneNode(true);
    var link = copy.querySelector('a');
    [].slice.call(copy.querySelectorAll('a')).slice(1).forEach(function (x) { x.parentNode.removeChild(x); });
    link.setAttribute('href', '#tf-cookies');
    link.removeAttribute('target');
    link.textContent = 'Cookie settings';
    link.className = (link.className ? link.className + ' ' : '') + 'tfc-footer-link';
    li.parentNode.insertBefore(copy, li.nextSibling);
    tfcReopen = copy;
  };

  document.addEventListener('click', function (e) {
    var a = e.target && e.target.closest && e.target.closest('a[href$="#tf-cookies"]');
    if (a) { e.preventDefault(); TF.openConsent(true); }
  }, true);

  TF.openConsent = function (showPanel) {
    if (tfcBox) { if (showPanel) { tfcBox.classList.add('tfc-open'); } return; }
    var c = TF.consent;
    tfcBox = document.createElement('div');
    tfcBox.className = 'tfc' + (showPanel ? ' tfc-open' : '');
    tfcBox.setAttribute('role', 'region');
    tfcBox.setAttribute('aria-label', 'Cookie choices');
    tfcBox.innerHTML =
      '<div class="tfc-in">' +
        // Wording agreed with Keith 9 Dec 2026: warmer text on larger screens, short text on phones. No advertiser is
        // named here; Google is named in Manage cookies and the privacy policy.
        '<div class="tfc-txt">' +
          '<p class="tfc-d"><strong>Your privacy, your choice</strong>' +
          'We\'re a small Staffordshire business, and we\'d rather be upfront with you. A few essential cookies keep the ' +
          'site and your basket working. With your OK, we\'d also like to see which pages are useful and which of our ' +
          'adverts bring people here, so we don\'t waste money on adverts that don\'t work. We never sell your data or show ' +
          'you adverts that follow you around. ' +
          '<a href="' + TF_PRIVACY_URL + '" target="_blank" rel="noopener">Privacy policy</a></p>' +
          '<p class="tfc-m"><strong>Cookies, honestly</strong>' +
          'Essential cookies keep the site working. With your OK we\'ll also see how the site is used and which adverts ' +
          'bring people here. We never sell your data or show you adverts that follow you around. Change your mind any ' +
          'time. <a href="' + TF_PRIVACY_URL + '" target="_blank" rel="noopener">Privacy policy</a></p>' +
        '</div>' +
        '<div class="tfc-btns">' +
          '<button type="button" class="tfc-btn" data-tfc="reject">Reject all</button>' +
          '<button type="button" class="tfc-btn" data-tfc="accept">Accept all</button>' +
          '<button type="button" class="tfc-link" data-tfc="manage" aria-expanded="' + (showPanel ? 'true' : 'false') + '">Manage cookies</button>' +
        '</div>' +
      '</div>' +
      '<div class="tfc-panel">' +
        '<div class="tfc-cat"><label class="tfc-sw"><input type="checkbox" checked disabled aria-label="Essential cookies (always on)"><span></span></label>' +
          '<div><h3>Essential (always on)</h3><p>Needed for the sites to work: your basket, checkout, security and remembering ' +
          'your cookie choice. Set by Zoho and TekFab (tf_consent).</p></div></div>' +
        '<div class="tfc-cat"><label class="tfc-sw"><input type="checkbox" data-tfc-cat="analytics" aria-label="Analytics cookies"' + (c.analytics ? ' checked' : '') + '><span></span></label>' +
          '<div><h3>Analytics</h3><p>Google Analytics (_ga cookies) tells us which pages are visited and how people use the ' +
          'site and shop, so we can improve them.</p></div></div>' +
        '<div class="tfc-cat"><label class="tfc-sw"><input type="checkbox" data-tfc-cat="marketing" aria-label="Marketing cookies"' + (c.marketing ? ' checked' : '') + '><span></span></label>' +
          '<div><h3>Marketing</h3><p>Google Ads (_gcl cookies) lets us see which of our adverts lead to quote requests and orders. ' +
          'We also remember the advert you came from so we can match it to your quote request. We do not use ' +
          'personalised advertising based on other sites you visit.</p></div></div>' +
        '<button type="button" class="tfc-btn tfc-save" data-tfc="save">Save my choices</button>' +
      '</div>';
    tfcBox.addEventListener('click', function (ev) {
      var t = ev.target.closest ? ev.target.closest('[data-tfc]') : null;
      if (!t) { return; }
      var act = t.getAttribute('data-tfc');
      if (act === 'accept') { TF.setConsent(true, true); tfcHide(); }
      else if (act === 'reject') { TF.setConsent(false, false); tfcHide(); }
      else if (act === 'manage') {
        var open = tfcBox.classList.toggle('tfc-open');
        t.setAttribute('aria-expanded', open ? 'true' : 'false');
      } else if (act === 'save') {
        var a = tfcBox.querySelector('[data-tfc-cat="analytics"]'), m = tfcBox.querySelector('[data-tfc-cat="marketing"]');
        TF.setConsent(a && a.checked, m && m.checked); tfcHide();
      }
    });
    document.body.appendChild(tfcBox);
  };

  TF.ready(function () {
    var hashOpen = /^#tf-cookies$/.test(window.location.hash || '');
    if (hashOpen) { try { history.replaceState(null, '', window.location.pathname + window.location.search); } catch (e) {} }
    if (!TF.consent.decided || hashOpen) { TF.openConsent(hashOpen); } else { tfcShowReopen(); }
  });
}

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
    // Without marketing consent, details stored earlier (e.g. on www before its banner, 9 Dec 2026) are not used.
    if (!adsConsent()) { try { localStorage.removeItem(STORE); } catch (e) {} return {}; }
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
  // when the visitor follows a link to another TekFab page (shop or www), the tags from this page's address are added to it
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
        if (!/(^|\.)tekfab\.co\.uk$/.test(u.hostname) || !/^https?:$/.test(u.protocol)) { return; }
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
