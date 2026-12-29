/* TekFab site scripts for shop.tekfab.co.uk. Built 2026-12-29T18:19Z from src/. Do not edit site.js directly. */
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

// Sorts numeric filter options (e.g. Width, Length) in number order on category pages. Originally a Zoho Header Code snippet.
function reorderByNumericValue() {
let wrappers = document.querySelectorAll("[data-zs-filter-option-values-wrapper]");
wrappers.forEach(wrapper => {
let filterOptionContainers = Array.from(wrapper.querySelectorAll("[data-zs-filter-option-value-container]"));

let sortedContainers = filterOptionContainers
.filter(filterOption => {
let optionElement = filterOption.querySelector("[data-zs-filter-option-value-formatted]");
if (optionElement) {
let optionValue = optionElement.getAttribute("data-zs-filter-option-value-formatted");
return !isNaN(optionValue);
}
})
.sort((a, b) => {
let aValue = parseFloat(a.querySelector("[data-zs-filter-option-value-formatted]").getAttribute("data-zs-filter-option-value-formatted"));
let bValue = parseFloat(b.querySelector("[data-zs-filter-option-value-formatted]").getAttribute("data-zs-filter-option-value-formatted"));
return bValue - aValue;
});

sortedContainers.forEach(container => {
wrapper.insertBefore(container, wrapper.firstChild);
});
let defaultValueElement = wrapper.closest("[data-zs-filter-option-default-value-to-show]");
let totalOptions = sortedContainers.length;
if (defaultValueElement) {
let maxVisibleOptions = parseInt(defaultValueElement.getAttribute("data-zs-filter-option-default-value-to-show"), 10) || 0;
// sortedContainers runs largest first; show the smallest N, the same as Zoho's own "Show less".
sortedContainers.slice().reverse().forEach((container, index) => {
if (maxVisibleOptions > 0 && index >= maxVisibleOptions && maxVisibleOptions < totalOptions) {
container.style.display = "none";
} else {
container.style.display = "flex";
}
});
}
});
}

TF.ready(reorderByNumericValue);
document.addEventListener("zp-event-search-success", reorderByNumericValue);
document.addEventListener('click', (event) => {
if (event.target.matches('[data-zs-filter-option-value], [data-zs-filter-refineby-clear-btn], [data-zs-selected-filter] svg')) {
setTimeout(() => {
reorderByNumericValue();
}, 2000);
}
});

// Lantern product pages: "Need a different size?" box above the price. Originally a Zoho Header Code snippet.
TF.css(".size-notice-box {\nbackground-color: #f8fafc;\nborder: 2px solid #0284c7;\nborder-radius: 8px;\npadding: 14px 18px;\nmargin: 12px 0 16px 0;\nbox-shadow: 0 2px 4px rgba(0,0,0,0.05);\nfont-family: inherit;\n}\n.size-notice-breadcrumb {\nfont-size: 11px;\ntext-transform: uppercase;\nletter-spacing: 0.5px;\nfont-weight: 700;\ncolor: #64748b;\nmargin-bottom: 4px;\n}\n.size-notice-breadcrumb a {\ncolor: #0284c7 !important;\ntext-decoration: none !important;\n}\n.size-notice-breadcrumb a:hover {\ntext-decoration: underline !important;\n}\n.size-notice-title {\nfont-size: 14px;\nfont-weight: 700;\ncolor: #0f172a;\nmargin-bottom: 4px;\ndisplay: flex;\nalign-items: center;\ngap: 6px;\n}\n.size-notice-desc {\nfont-size: 12px;\ncolor: #475569;\nmargin-bottom: 8px;\nline-height: 1.35;\n}\n.size-notice-guide {\nbackground-color: #f1f5f9;\nborder-left: 3px solid #0284c7;\npadding: 6px 10px;\nmargin-bottom: 10px;\nfont-size: 11px;\ncolor: #334155;\nline-height: 1.35;\nborder-radius: 0 4px 4px 0;\n}\n.size-notice-btn {\ndisplay: block;\ntext-align: center;\nbackground-color: #0284c7;\ncolor: #ffffff !important;\nfont-weight: 600;\nfont-size: 13px;\npadding: 8px 12px;\nborder-radius: 5px;\ntext-decoration: none !important;\ntransition: background-color 0.2s;\n}\n.size-notice-btn:hover {\nbackground-color: #0369a1;\n}\n.size-notice-quote {\nmargin-top: 10px;\npadding-top: 10px;\nborder-top: 1px solid #e2e8f0;\n}\n.size-notice-quote-title {\nfont-size: 13px;\nfont-weight: 700;\ncolor: #0f172a;\nmargin-bottom: 3px;\n}\n.size-notice-quote-desc {\nfont-size: 12px;\ncolor: #475569;\nmargin-bottom: 8px;\nline-height: 1.35;\n}\n.size-notice-btn-alt {\ndisplay: block;\ntext-align: center;\nbackground-color: #ffffff;\ncolor: #0284c7 !important;\nborder: 2px solid #0284c7;\nfont-weight: 600;\nfont-size: 13px;\npadding: 6px 12px;\nborder-radius: 5px;\ntext-decoration: none !important;\n}\n.size-notice-btn-alt:hover {\nbackground-color: #f0f9ff;\n}\n.size-notice-nav {\nmargin-top: 10px;\npadding-top: 8px;\nborder-top: 1px solid #e2e8f0;\nfont-size: 11px;\ncolor: #64748b;\nline-height: 1.4;\n}\n.size-notice-nav a {\ncolor: #0284c7 !important;\ntext-decoration: underline !important;\nfont-weight: 500;\n}\n.size-notice-nav a:hover {\ncolor: #0369a1 !important;\n}\n\n/* MOBILE-SPECIFIC OPTIMIZATIONS */\n@media (max-width: 600px) {\n.size-notice-box {\npadding: 10px 12px;\nmargin: 10px 0 14px 0;\n}\n.size-notice-title {\nfont-size: 13px;\n}\n.size-notice-desc {\nfont-size: 11px;\n}\n.size-notice-guide {\nfont-size: 11px;\npadding: 5px 8px;\nmargin-bottom: 8px;\n}\n.size-notice-btn {\nfont-size: 12px;\npadding: 7px 10px;\n}\n}");
TF.ready(function() {
if (document.querySelector('.size-notice-box')) { return; } // already added
// Only evaluate logic if we are on a product page
if (!window.location.pathname.includes('/products/')) {
return;
}

var currentPath = window.location.pathname.toLowerCase();

// STRICT PAGE GUARD: Only display on Roof Lantern SKU pages
var isLanternProduct = currentPath.includes("ridged-aluminium-lantern-roof") ||
currentPath.includes("single-vented-aluminium-lantern-roof") ||
currentPath.includes("double-vented-aluminium-lantern-roof") ||
currentPath.includes("pyramid-aluminium-lantern-roof");

if (!isLanternProduct) {
return; // Exit immediately for non-lantern products (e.g. rain sensors, accessories)
}

// DEFAULT FALLBACK VALUES
var targetUrl = "https://shop.tekfab.co.uk/categories/roof-lanterns/1565765000030904207";
var buttonText = "Find Your Lantern Size →";
var styleName = "Roof Lantern";
var styleDesc = "<strong>Quick Style Guide:</strong> Ridged lanterns are rectangular, Pyramids are square, and Vented options add electric opening vents for airflow.";

// ROUTE 1: Ridged Lanterns
if (currentPath.includes("ridged-aluminium-lantern-roof")) {
targetUrl = "https://shop.tekfab.co.uk/categories/ridged-lanterns/1565765000052482103";
buttonText = "Find Your Ridged Lantern Size →";
styleName = "Ridged Lanterns";
styleDesc = "<strong>Ridged Style:</strong> Designed for standard rectangular roof openings (not square).";
}
// ROUTE 2: Single Vented Lanterns
else if (currentPath.includes("single-vented-aluminium-lantern-roof")) {
targetUrl = "https://shop.tekfab.co.uk/categories/vented-roof-lanterns/1565765000052482117?pf=32328000003634033_Type_Single_Vented_Aluminium_Lantern_Roof";
buttonText = "Find Your Single Vented Size →";
styleName = "Vented Lanterns (Single)";
styleDesc = "<strong>Vented Style:</strong> Standard rectangular ridged lantern equipped with 1 electric opening vent for ventilation.";
}
// ROUTE 3: Double Vented Lanterns
else if (currentPath.includes("double-vented-aluminium-lantern-roof")) {
targetUrl = "https://shop.tekfab.co.uk/categories/vented-roof-lanterns/1565765000052482117?pf=32328000003634033_Type_Double_Vented_Aluminium_Lantern_Roof";
buttonText = "Find Your Double Vented Size →";
styleName = "Vented Lanterns (Double)";
styleDesc = "<strong>Vented Style:</strong> Standard rectangular ridged lantern equipped with 2 electric opening vents for maximum ventilation.";
}
// ROUTE 4: Pyramid Lanterns
else if (currentPath.includes("pyramid-aluminium-lantern-roof")) {
targetUrl = "https://shop.tekfab.co.uk/categories/pyramid-lanterns/1565765000052482061";
buttonText = "Find Your Pyramid Lantern Size →";
styleName = "Pyramid Lanterns";
styleDesc = "<strong>Pyramid Style:</strong> Designed specifically for perfectly square roof openings (equal length and width).";
}

// CUSTOM QUOTE LINK: pre-fill the quote form with this listing's size, read from the page address.
var quoteUrl = "https://shop.tekfab.co.uk/roof-lantern-quote-v2";
var sizeMatch = currentPath.match(/-(\d+(?:-\d+)?)m-x-(\d+(?:-\d+)?)m-/);
if (sizeMatch) {
var toMm = function (t) { return Math.round(parseFloat(t.replace('-', '.')) * 1000); };
quoteUrl += "?width=" + toMm(sizeMatch[1]) + "&length=" + toMm(sizeMatch[2]);
}

// NOTICE BOX HTML TEMPLATE
var bannerHTML = `
<div class="size-notice-box">
<!-- Breadcrumb Navigation -->
<div class="size-notice-breadcrumb">
<a href="https://shop.tekfab.co.uk/categories/roof-lanterns/1565765000030904207">Roof Lanterns</a> &gt; ${styleName}
</div>

<div class="size-notice-title">
<span>📐</span> Need a different size for your roof opening?
</div>
<div class="size-notice-desc">
This listing is for one set size. Enter your upstand width and length in the size finder on the category page to see the nearest listed size.
</div>

<!-- Quick Style Guide Callout -->
<div class="size-notice-guide">
${styleDesc}
</div>

<!-- Main Action Button -->
<a href="${targetUrl}" class="size-notice-btn">
${buttonText}
</a>

<!-- Custom Quote -->
<div class="size-notice-quote">
<div class="size-notice-quote-title">Need an exact size? Get a custom quote</div>
<div class="size-notice-quote-desc">Every lantern is made to order. If your roof opening isn't a standard size, tell us your measurements and we'll quote for a lantern made to fit.</div>
<a href="${quoteUrl}" class="size-notice-btn-alt">Get a Custom Quote →</a>
</div>

<!-- Quick-Jump Cross Navigation -->
<div class="size-notice-nav">
Looking for a different style? Browse:
<a href="https://shop.tekfab.co.uk/categories/ridged-lanterns/1565765000052482103">Ridged (Rectangular)</a> |
<a href="https://shop.tekfab.co.uk/categories/pyramid-lanterns/1565765000052482061">Pyramid (Square)</a> |
<a href="https://shop.tekfab.co.uk/categories/vented-roof-lanterns/1565765000052482117">Vented (Electric Opening)</a>
</div>
</div>
`;

// DOM INJECTION: Target price element
var target = document.querySelector('.product-price, .zs-product-price, [class*="product-price"], [class*="price"]');
if (target) {
target.insertAdjacentHTML('beforebegin', bannerHTML);
}
});

// Lantern product pages: reassurance box under the price; hides empty coupon and ratings sections. Originally a Zoho Header Code snippet.
TF.css(".tf-trust-box{border:1px solid #e2e8f0;border-radius:8px;background:#fff;padding:12px 16px;margin:4px 0 16px 0;font-family:inherit}\n.tf-trust-box ul{list-style:none;margin:0;padding:0}\n.tf-trust-box li{display:flex;gap:8px;align-items:flex-start;font-size:13px;line-height:1.4;color:#1e293b;padding:4px 0}\n.tf-trust-box li span.tf-tick{color:#16a34a;font-weight:700;flex:0 0 auto}\n.tf-trust-box small{display:block;color:#64748b;font-size:11px;margin-top:1px}\n.tf-trust-box a{color:#0284c7 !important;text-decoration:none !important;font-weight:600}\n@media (max-width:600px){.tf-trust-box{padding:10px 12px}.tf-trust-box li{font-size:12px}}");
// Reassurance lines shared by the product-page box (here) and the basket box (45-basket-checkout.js).
// Phone hours deliberately not shown (Keith, 27 Nov 2026).
TF.TRUST_LINES =
      '<li><span class="tf-tick">&#10003;</span><div>Free delivery to most UK mainland postcodes' +
        '<small>Some areas (e.g. Scotland, Cornwall, parts of Kent) carry a delivery charge, shown at checkout before you pay.</small></div></li>' +
      '<li><span class="tf-tick">&#10003;</span><div>Made to order, delivered in around 10 days (15 days for vented lanterns)' +
        '<small>From payment clearing.</small></div></li>' +
      '<li><span class="tf-tick">&#10003;</span><div>Price includes VAT</div></li>' +
      '<li><span class="tf-tick">&#10003;</span><div>Sheerline S1 system: 25-year manufacturer guarantee' +
        '<small>Covers the aluminium profiles, powder-coated finish and thermal performance (gaskets 10 years).</small></div></li>' +
      '<li><span class="tf-tick">&#10003;</span><div>Questions? Call <a href="tel:01785508212">01785 508212</a> ' +
        'or email <a href="mailto:enquiries@tekfab.co.uk">enquiries@tekfab.co.uk</a></div></li>';
(function () {
  var LANTERN_SLUGS = ['ridged-aluminium-lantern-roof', 'single-vented-aluminium-lantern-roof',
                       'double-vented-aluminium-lantern-roof', 'pyramid-aluminium-lantern-roof'];

  function isLanternPage() {
    var p = window.location.pathname.toLowerCase();
    if (p.indexOf('/products/') === -1) { return false; }
    return LANTERN_SLUGS.some(function (s) { return p.indexOf(s) > -1; });
  }

  var HTML = '<div class="tf-trust-box" id="tf-trust-box"><ul>' + TF.TRUST_LINES + '</ul></div>';

  function hideEmptySections() {
    var all = document.querySelectorAll('details');
    for (var i = 0; i < all.length; i++) {
      var d = all[i];
      var s = d.querySelector('summary');
      if (!s) { continue; }
      var title = s.textContent.replace(/\s+/g, ' ').trim().toLowerCase();
      var body = d.textContent.toLowerCase();
      if (title.indexOf('available coupons') === 0 && body.indexOf('no coupons available') > -1) { d.style.display = 'none'; }
      if (title.indexOf('ratings and reviews') === 0 && body.indexOf('no ratings') > -1) { d.style.display = 'none'; }
    }
  }

  function addTrustBox() {
    if (document.getElementById('tf-trust-box')) { return; }
    var price = document.querySelector('.theme-desktop-product-data > [data-zs-pricing-container]') ||
                document.querySelector('[data-zs-pricing-container]');
    if (price) { price.insertAdjacentHTML('afterend', HTML); }
  }

  function run() {
    if (!isLanternPage()) { return; }
    try { addTrustBox(); hideEmptySections(); } catch (e) { /* never break the page */ }
  }

  TF.ready(function () {
    run();
    // Zoho re-draws parts of the page (e.g. after choosing options), so re-apply when that happens.
    var timer = null;
    try {
      new MutationObserver(function () {
        clearTimeout(timer);
        timer = setTimeout(run, 300);
      }).observe(document.body, { childList: true, subtree: true });
    } catch (e) {}
  });
})();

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

// Basket and checkout (approved by Keith 25 Nov 2026, KMP 4 A21Y-T23):
// - basket: reassurance box under the Checkout button (desktop and mobile summaries)
// - checkout: hide the coupon code box (no coupon codes in use)
TF.css(".theme-cart-details-coupon-wrap{display:none !important}\n.tf-basket-trust{margin:12px 0 0 0}\n.tf-basket-trust .tf-quote-link{display:block;margin-top:8px;padding-top:8px;border-top:1px solid #e2e8f0;font-size:13px}");
(function () {
  var HTML =
    '<div class="tf-trust-box tf-basket-trust"><ul>' + TF.TRUST_LINES + '</ul>' +
    '<a class="tf-quote-link" href="https://shop.tekfab.co.uk/roof-lantern-quote-v2">Prefer a written quote first? Request one here &rarr;</a>' +
    '</div>';

  function isBasket() { return /^\/cart\/?$/i.test(window.location.pathname); }

  function addBox() {
    // Only the main basket summary (shown on desktop and mobile). Zoho's separate mobile
    // sticky bar is left alone so the box can't cover the screen.
    var areas = document.querySelectorAll('.theme-cart-summary-inner-container .theme-checkout-button-area');
    for (var i = 0; i < areas.length; i++) {
      var a = areas[i];
      var btn = a.querySelector('button.theme-checkout-button');
      if (!btn || /empty/i.test(btn.parentElement.className)) { continue; } // empty basket
      var next = a.nextElementSibling;
      if (next && next.classList && next.classList.contains('tf-basket-trust')) { continue; }
      a.insertAdjacentHTML('afterend', HTML);
    }
  }

  function run() {
    if (!isBasket()) { return; }
    try { addBox(); } catch (e) { /* never break the page */ }
  }

  TF.ready(function () {
    run();
    var timer = null;
    try {
      new MutationObserver(function () {
        clearTimeout(timer);
        timer = setTimeout(run, 300);
      }).observe(document.body, { childList: true, subtree: true });
    } catch (e) {}
  });
})();

// Lantern category pages: the category section (intro, details, FAQs) is real page HTML in the Zoho category
// description (master copy: tekfab-website-code zoho/categories/<slug>/description.html, built by
// tools/build-category-descriptions.py). The theme shows the description in the hero and hides it on phones,
// so this moves the section below the products, where it shows on every device, and adds FAQPage structured
// data from its FAQ blocks. Approved by Keith 27 Nov 2026 (KMP 1 AZS9-T44).
TF.css(".tf-cat-seo.tf-moved{margin:32px auto 24px !important}\n.tf-cat-seo a{color:#0284c7 !important}\n@media (max-width:600px){.tf-cat-seo.tf-moved{margin:24px 12px !important;padding:16px 14px !important;font-size:14px !important}.tf-cat-seo h2{font-size:19px !important}.tf-cat-seo h3{font-size:16px !important}}");
(function () {
  function faqSchema(section) {
    if (document.getElementById('tf-cat-faq-ld')) { return; }
    var items = [];
    var blocks = section.querySelectorAll('.tf-faq');
    for (var i = 0; i < blocks.length; i++) {
      var q = blocks[i].querySelector('.tf-faq-q');
      var a = blocks[i].querySelector('.tf-faq-a');
      if (q && a) {
        items.push({ '@type': 'Question', name: q.textContent.trim(),
          acceptedAnswer: { '@type': 'Answer', text: a.textContent.trim() } });
      }
    }
    if (!items.length) { return; }
    var s = document.createElement('script');
    s.type = 'application/ld+json';
    s.id = 'tf-cat-faq-ld';
    s.textContent = JSON.stringify({ '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: items });
    document.head.appendChild(s);
  }

  function run() {
    if (!/^\/categories\//.test(window.location.pathname)) { return; }
    var section = document.querySelector('.theme-category-desc .tf-cat-seo');
    if (!section) { return; }
    if (document.querySelector('.tf-cat-seo.tf-moved')) { // already moved; Zoho re-drew the description
      try { section.parentNode.removeChild(section); } catch (e) {}
      return;
    }
    var list = document.querySelector('.theme-product-category-section');
    if (!list) { return; }
    try {
      section.classList.add('tf-moved');
      list.insertAdjacentElement('afterend', section);
      faqSchema(section);
    } catch (e) { /* never break the page */ }
  }

  TF.ready(function () {
    run();
    var timer = null;
    try {
      new MutationObserver(function () { clearTimeout(timer); timer = setTimeout(run, 300); })
        .observe(document.body, { childList: true, subtree: true });
    } catch (e) {}
  });
})();

// Lantern category pages: "Find your size" box (enter upstand width and length, jump to the nearest
// listed size via the existing filters, or a pre-filled quote) plus crawlable "Common sizes" links
// to real product pages. Approved by Keith 26 Nov 2026 (KMP 4 A21Y-T33, A21Y-T34).
// Replaced the older mobile-only quote box (20-mobile-quote-widget.js, retired 27 Nov 2026, KMP 1 AZS9-T43).
// Nothing in Zoho's own filters or navigation is changed.
// 27 Nov 2026 (KMP 1 AZS9-T43): full width, aligned with the filter bar and product grid; sizes beside the form on wide screens.
TF.css(".tf-finder{width:100%;max-width:none;margin:28px 0 24px;padding:0;box-sizing:border-box;font-family:inherit}\n.tf-finder-in{background:#f8fafc;border:1px solid #e2e8f0;border-top:4px solid #0284c7;border-radius:6px;padding:18px 22px;box-sizing:border-box}\n.tf-finder-guides{margin-top:14px;padding-top:12px;border-top:1px solid #e2e8f0}\n.tf-finder-guides[hidden]{display:none}\n.tf-finder-guides h3{font-size:13px;font-weight:700;color:#0f172a;margin:0 0 6px}\n.tf-finder-guides ul{list-style:none;margin:0;padding:0}\n.tf-finder-guides li{margin:0 0 6px}\n.tf-finder-guides a{color:#0369a1 !important;font-weight:600;font-size:14px;text-decoration:none !important}\n.tf-finder-grid{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1.3fr);gap:28px;align-items:start}\n.tf-finder-grid .tf-finder-sizes{margin-top:0;padding-top:0;border-top:0}\n@media (max-width:900px){.tf-finder-grid{grid-template-columns:1fr;gap:0}.tf-finder-grid .tf-finder-sizes{margin-top:14px;padding-top:12px;border-top:1px solid #e2e8f0}}\n.tf-finder h2{font-size:17px;margin:0 0 4px;color:#0f172a;font-weight:700}\n.tf-finder p{font-size:13px;color:#475569;margin:0 0 10px;line-height:1.45}\n.tf-finder-row{display:flex;gap:10px;flex-wrap:wrap;align-items:flex-end}\n.tf-finder label{display:block;font-size:11px;font-weight:700;color:#64748b;text-transform:uppercase;margin-bottom:3px}\n.tf-finder input{width:130px;padding:8px;border:1px solid #cbd5e1;border-radius:4px;font-size:14px;color:#1e293b;background:#fff;box-sizing:border-box}\n.tf-finder button{background:#0284c7;color:#fff;border:0;border-radius:4px;padding:9px 16px;font-size:14px;font-weight:600;cursor:pointer}\n.tf-finder button:hover{background:#0369a1}\n.tf-finder-res{margin-top:12px;padding-top:10px;border-top:1px solid #e2e8f0;font-size:14px;color:#0f172a;line-height:1.5}\n.tf-finder-res:empty{display:none}\n.tf-finder-res a{display:inline-block;margin:6px 10px 0 0;padding:7px 12px;border-radius:4px;font-weight:600;font-size:13px;text-decoration:none !important}\n.tf-btn-main{background:#0284c7;color:#fff !important}\n.tf-btn-alt{background:#fff;color:#0284c7 !important;border:2px solid #0284c7;padding:5px 10px !important}\n.tf-finder-sizes{margin-top:14px;padding-top:12px;border-top:1px solid #e2e8f0}\n.tf-finder-sizes h3{font-size:13px;font-weight:700;color:#0f172a;margin:0 0 6px}\n.tf-finder-sizes ul{list-style:none;margin:0;padding:0;display:flex;flex-wrap:wrap;gap:6px}\n.tf-finder-sizes li{margin:0}\n.tf-finder-sizes a{display:inline-block;padding:5px 10px;border:1px solid #cbd5e1;border-radius:16px;background:#fff;font-size:13px;color:#0369a1 !important;text-decoration:none !important}\n.tf-finder-sizes a:hover{border-color:#0284c7;background:#f0f9ff}\n.tf-finder-sizes .tf-grp{font-size:12px;color:#64748b;margin:8px 0 4px;font-weight:600}\n.tf-spin{display:inline-block;width:16px;height:16px;border:3px solid #bae6fd;border-top-color:#0284c7;border-radius:50%;vertical-align:-3px;margin-right:6px;animation:tfspin .8s linear infinite}\n@keyframes tfspin{to{transform:rotate(360deg)}}\n.tf-finder button:disabled{opacity:.6;cursor:wait}\n.tf-nores-txt{color:#9a3412;font-weight:600}\n.tf-ov{position:fixed;inset:0;z-index:2147483000;background:rgba(255,255,255,.82);display:flex;align-items:center;justify-content:center}\n.tf-ov-card{background:#fff;border:1px solid #e2e8f0;border-top:4px solid #0284c7;border-radius:8px;box-shadow:0 10px 30px rgba(15,23,42,.15);padding:22px 28px;font-size:16px;font-weight:600;color:#0f172a;text-align:center;max-width:80vw}\n.tf-ov-card .tf-spin{width:34px;height:34px;border-width:4px;display:block;margin:0 auto 12px}\n.tf-near{display:flex;gap:10px;align-items:flex-start;margin-top:10px;background:#f0f9ff;border:1px solid #bae6fd;border-left:4px solid #0284c7;border-radius:6px;padding:10px 12px;font-size:14px;color:#0c4a6e}\n.tf-near-ico{font-size:18px;line-height:1.3}\n.tf-nores{background:#fff7ed;border:1px solid #fdba74;border-radius:6px;padding:12px 14px;margin:0 0 14px;font-size:14px;color:#7c2d12}\n.tf-nores a{color:#0284c7 !important;font-weight:700}\n@media (max-width:600px){.tf-finder-in{padding:12px}.tf-finder input{width:100%}.tf-finder-row>div{flex:1 1 45%}.tf-finder button{width:100%}}");
(function () {
  var QUOTE = 'https://shop.tekfab.co.uk/roof-lantern-quote-v2';
  var P = '/products/alr-';
  var R = 'ridged-aluminium-lantern-roof-', Y = 'pyramid-aluminium-lantern-roof-', S = 'single-vented-aluminium-lantern-roof-', D = 'double-vented-aluminium-lantern-roof-';
  // [label, product path]. Product URLs taken from Zoho Commerce on 26 Nov 2026.
  var RIDGED = [
    ['1m x 1.5m', R + '1m-x-1-5m-2way-4-pane/1565765000051460299'],
    ['1m x 2m', R + '1m-x-2m-2way-4-pane/1565765000051459923'],
    ['1m x 3m', R + '1m-x-3m-2way-4-pane/1565765000051459943'],
    ['1.5m x 2m', R + '1-5m-x-2m-2way-6-pane/1565765000051460357'],
    ['1.5m x 3m', R + '1-5m-x-3m-2way-4-pane/1565765000051460261'],
    ['1.5m x 4m', R + '1-5m-x-4m-2way-6-pane/1565765000051460395'],
    ['2m x 2.5m', R + '2m-x-2-5m-3way-8-pane/1565765000051493039'],
    ['2m x 3m', R + '2m-x-3m-2way-4-pane/1565765000051459903'],
    ['2m x 4m', R + '2m-x-4m-2way-6-pane/1565765000051469021'],
    ['2.5m x 4m', R + '2-5m-x-4m-3way-8-pane/1565765000051492403'],
    ['3m x 4m', R + '3m-x-4m-3way-8-pane/1565765000051469963'],
    ['3m x 5m', R + '3m-x-5m-2way-16-pane/1565765000051469655']
  ];
  var PYRAMID = [
    ['1m x 1m', Y + '1m-x-1m-4way-4-pane/1565765000051459589'],
    ['1.2m x 1.2m', Y + '1-2m-x-1-2m-4way-4-pane/1565765000051459573'],
    ['1.5m x 1.5m', Y + '1-5m-x-1-5m-4way-4-pane/1565765000051459605'],
    ['1.8m x 1.8m', Y + '1-8m-x-1-8m-4way-4-pane/1565765000051460021'],
    ['2m x 2m', Y + '2m-x-2m-4way-4-pane/1565765000051459715'],
    ['2.5m x 2.5m', Y + '2-5m-x-2-5m-4way-12-pane/1565765000051460205'],
    ['3m x 3m', Y + '3m-x-3m-4way-12-pane/1565765000051459811']
  ];
  var SINGLE = [
    ['1m x 2m', S + '1m-x-2m-2way-8-pane/1565765000064737174'],
    ['1m x 3m', S + '1m-x-3m-3way-10-pane/1565765000066511249'],
    ['1.2m x 2.4m', S + '1-2m-x-2-4m-3way-10-pane/1565765000066419721'],
    ['1.5m x 3m', S + '1-5m-x-3m-3way-10-pane/1565765000066811999'],
    ['2.4m x 4m', S + '2-4m-x-4m-3way-10-pane/1565765000065109911']
  ];
  var DOUBLE = [
    ['1m x 3m', D + '1m-x-3m-3way-10-pane/1565765000066510352'],
    ['1.2m x 3m', D + '1-2m-x-3m-3way-10-pane/1565765000066811195'],
    ['1.5m x 3m', D + '1-5m-x-3m-3way-10-pane/1565765000066871330'],
    ['2.2m x 4m', D + '2-2m-x-4m-3way-10-pane/1565765000065110509'],
    ['2.4m x 4m', D + '2-4m-x-4m-3way-10-pane/1565765000065109931']
  ];
  var PAGES = {
    '1565765000052482103': { style: 'ridged', groups: [['', RIDGED]] },
    '1565765000052482061': { style: 'pyramid', groups: [['', PYRAMID]] },
    '1565765000052482117': { style: 'vented', groups: [['Single vent', SINGLE], ['Double vent', DOUBLE]] },
    '1565765000030904207': { style: 'any', groups: [
      ['Ridged', RIDGED.filter(function (x) { return /^(1m x 2m|1m x 3m|1.5m x 3m|2m x 3m|2m x 4m|3m x 4m)$/.test(x[0]); })],
      ['Pyramid', PYRAMID.filter(function (x) { return /^(1m x 1m|1.5m x 1.5m|2m x 2m)$/.test(x[0]); })],
      ['Vented', SINGLE.filter(function (x) { return /^(1m x 2m|1.5m x 3m)$/.test(x[0]); })]
    ] }
  };

  // Zoho serves a category at /categories/<slug>/<id> and also /categories/<id>/<slug> (used by some homepage tiles).
  var m = location.pathname.match(/^\/categories\/(?:[^\/]+\/(\d+)|(\d+)\/[^\/]+)\/?$/);
  var page = m && PAGES[m[1] || m[2]];
  if (!page) { return; }

  // 27 Nov 2026 (KMP 1 AZS9-T43): on phones Zoho sets the category hero to ~750px tall, pushing the
  // finder and products off the first screen. Cap it and crop the picture to fit.
  TF.css('@media (max-width:767px){.theme-category-image-description-conatainer{min-height:190px !important;height:190px !important;background-size:cover !important;background-position:center !important}}');

  // Buying guides links. The theme hides the category description (where these normally sit) on phones,
  // so they are repeated inside the finder panel only when the description is hidden.
  var GUIDES = [
    ['/roof-lantern-sizes', 'Roof lantern sizes: how to measure your upstand'],
    ['/vented-or-fixed-roof-lantern', 'Vented or fixed: which do you need?'],
    ['/roof-lantern-vs-skylight', "Roof lantern or skylight: what\u2019s the difference?"],
    ['/lantern-roof', 'Sheerline S1 lantern: specification and options']
  ];

  function esc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;'); }
  function fmt(mm) { return (mm / 1000).toString() + 'm'; }
  function quoteUrl(w, l) { return QUOTE + '?width=' + w + '&length=' + l; }

  // Width and length options come from Zoho's own filter checkboxes. Zoho trims these lists once a
  // filter is ticked, so keep every option ever seen on this page (CACHE).
  var CACHE = { Width: {}, Length: {} };
  function options(kind) {
    var re = new RegExp('_' + kind + '_%28mm%29_(\\d+)$');
    document.querySelectorAll('input.theme-product-filter-check').forEach(function (e) {
      var v = e.getAttribute('data-zs-filter-option-value-id') || '';
      var mm = v.match(re);
      if (mm) { CACHE[kind][+mm[1]] = v; }
    });
    return CACHE[kind];
  }
  function nearest(map, target) {
    var best = null;
    Object.keys(map).forEach(function (k) {
      k = +k;
      if (best === null || Math.abs(k - target) < Math.abs(best - target)) { best = k; }
    });
    return best;
  }
  function boxFor(id) { return document.querySelector('input.theme-product-filter-check[data-zs-filter-option-value-id="' + id + '"]'); }
  function wait(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }
  function gridKey() {
    var a = document.querySelectorAll('.theme-prod-box a[href*="/products/"]');
    return a.length + '|' + (a[0] ? a[0].getAttribute('href') : '');
  }
  // Wait until Zoho has redrawn the product list (or give up after max ms).
  function settle(before, max) {
    var t0 = Date.now();
    return (function poll() {
      return wait(250).then(function () {
        if (gridKey() !== before && Date.now() - t0 > 600) { return wait(500); }
        if (Date.now() - t0 > max) { return null; }
        return poll();
      });
    })();
  }
  function clickBox(b) { var k = gridKey(); b.click(); return settle(k, 4000); }
  // Tick Zoho's own filter boxes (it ignores width/length in the address on page load).
  // Zoho doesn't show applied boxes as ticked, so this is only used on a page with no size filter applied.
  function applyFilters(ids) {
    var p = Promise.resolve();
    ids.forEach(function (id) {
      p = p.then(function () {
        var tries = 0;
        return (function tick() {
          var b = boxFor(id);
          if (b) { return clickBox(b); }
          if (++tries > 12) { return null; }
          return wait(300).then(tick);
        })();
      });
    });
    return p.then(function () { return wait(400); });
  }
  function sizeFiltered() { return /[?&]pf=[^&]*_(Width|Length)_/.test(location.search); }
  function cleanUrl() {
    var keep = location.search.replace(/^\?/, '').split('&').filter(function (x) { return x && !/_(Width|Length)_/.test(x); });
    return location.pathname + (keep.length ? '?' + keep.join('&') : '');
  }
  function productCount() {
    return new Set(Array.prototype.map.call(document.querySelectorAll('.theme-prod-box a[href*="/products/"]'), function (a) { return a.getAttribute('href'); })).size;
  }

  // Full-screen "Finding…" cover. Zoho jumps the page to the top on every filter click, so hold the
  // scroll position still underneath until the results are ready.
  var ov = null, pinY = 0;
  function holdScroll() { if (ov) { window.scrollTo(0, pinY); } }
  function cover(text) {
    if (!ov) {
      ov = document.createElement('div');
      ov.className = 'tf-ov';
      ov.setAttribute('role', 'status');
      document.body.appendChild(ov);
      pinY = window.pageYOffset;
      window.addEventListener('scroll', holdScroll, { passive: true });
    }
    ov.innerHTML = '<div class="tf-ov-card"><span class="tf-spin" aria-hidden="true"></span>' + esc(text) + '</div>';
  }
  function uncover() {
    window.removeEventListener('scroll', holdScroll);
    if (ov && ov.parentNode) { ov.parentNode.removeChild(ov); }
    ov = null;
  }

  // GA4 events (KMP 4 A21Y-T40, 27 Nov 2026) to measure finder use for the basket review:
  // size_finder_search on every search, size_finder_result with result = exact | nearest | not_listed |
  // pyramid_not_square | no_sizes | error. Sends nothing if GA4 isn't on the page.
  function track(name, params) {
    try { if (typeof window.gtag === 'function') { window.gtag('event', name, params); } } catch (e) {}
  }
  function result(kind, w, l) { track('size_finder_result', { result: kind, lantern_style: page.style, finder_width: w, finder_length: l }); }

  var busy = false;
  function find(w, l, out, btn) {
    if (busy) { return; }
    if (!(w >= 300 && w <= 8000 && l >= 300 && l <= 8000)) {
      out.innerHTML = 'Please enter both sizes in millimetres, for example 1000 and 2000.';
      return;
    }
    if (page.style !== 'pyramid' && w > l) { var t = w; w = l; l = t; }
    var W = options('Width'), L = options('Length');
    var q = '<a class="tf-btn-alt" href="' + esc(quoteUrl(w, l)) + '">Get a quote for ' + w + ' x ' + l + 'mm</a>';
    if (page.style === 'pyramid') {
      if (Math.abs(w - l) > 150) {
        out.innerHTML = 'Pyramid lanterns are square. For a rectangular opening, see our <a class="tf-btn-main" href="/categories/ridged-lanterns/1565765000052482103">ridged lanterns</a>' + q;
        result('pyramid_not_square', w, l);
        return;
      }
      if (!Object.keys(L).length) { L = W; }
    }
    var nw = nearest(W, w), nl = nearest(L, l);
    if (nw === null || nl === null) {
      out.innerHTML = 'Every lantern is made to order, so we can price your exact size.<br>' + q;
      result('no_sizes', w, l);
      return;
    }
    var exact = nw === w && nl === l, size = fmt(nw) + ' x ' + fmt(nl);
    busy = true;
    btn.disabled = true;
    out.innerHTML = '<span class="tf-spin" aria-hidden="true"></span> Finding ' + size + ' lanterns…';
    cover('Finding ' + size + ' lanterns…');
    if (sizeFiltered()) {
      try { sessionStorage.setItem('tfFinderNext', JSON.stringify({ w: w, l: l, p: location.pathname, t: Date.now() })); } catch (e) {}
      location.href = cleanUrl();
      return;
    }
    var ids = W === L ? [W[nw]] : [W[nw], L[nl]];
    applyFilters(ids).then(function () {
      var n = productCount();
      result(n > 0 ? (exact ? 'exact' : 'nearest') : 'not_listed', w, l);
      if (n > 0) {
        var shown = 'Showing <strong>' + n + '</strong> lantern' + (n > 1 ? 's' : '') + ' at <strong>' + size + '</strong>';
        out.innerHTML = exact
          ? shown + ' below.<br><a class="tf-btn-main tf-jump" href="#">View lanterns ↓</a>' + q
          : shown + ', the nearest listed size to ' + w + ' x ' + l + 'mm.' +
            '<div class="tf-near"><span class="tf-near-ico" aria-hidden="true">📐</span><div><strong>Want it to your exact size?</strong> We make every lantern to order, so we can quote for ' + w + ' x ' + l + 'mm.<br>' + q + '<a class="tf-btn-main tf-jump" href="#">View ' + size + ' lanterns ↓</a></div></div>';
        out.querySelector('.tf-jump').addEventListener('click', function (ev) {
          ev.preventDefault();
          var g = document.querySelector('.theme-prod-box');
          if (g) { g.scrollIntoView({ behavior: 'smooth', block: 'start' }); }
        });
        uncover();
        // Keep the result message in view, with the lanterns straight underneath it.
        var top = out.getBoundingClientRect().top + window.pageYOffset - 12;
        window.scrollTo({ top: Math.max(0, top), behavior: 'smooth' });
      } else {
        uncover();
        out.innerHTML = '<span class="tf-nores-txt">' + size + ' isn’t listed in this style. Every lantern is made to order, so we can price your exact size.</span><br>' + q;
        window.scrollTo({ top: Math.max(0, out.getBoundingClientRect().top + window.pageYOffset - 12), behavior: 'smooth' });
      }
    }).catch(function () {
      out.innerHTML = 'Something went wrong. Use the filters below, or get a quote.<br>' + q;
      result('error', w, l);
    }).then(function () { uncover(); busy = false; btn.disabled = false; });
  }

  function sizesHtml() {
    var multi = page.groups.length > 1;
    var body = page.groups.map(function (g) {
      var items = g[1].map(function (x) {
        return '<li><a href="' + P + x[1] + '">' + esc((multi ? g[0] + ' ' : '') + x[0]) + '</a></li>';
      }).join('');
      return (multi ? '<div class="tf-grp">' + esc(g[0]) + '</div>' : '') + '<ul>' + items + '</ul>';
    }).join('');
    return '<nav class="tf-finder-sizes" aria-label="Common lantern sizes"><h3>Common sizes</h3>' + body + '</nav>';
  }

  function build() {
    if (document.getElementById('tf-finder')) { return true; }
    var sec = document.querySelector('.theme-product-category-section');
    if (!sec) { return false; }
    var anchor = sec;
    var box = document.createElement('section');
    box.className = 'tf-finder';
    box.id = 'tf-finder';
    box.innerHTML = '<div class="tf-finder-in"><div class="tf-finder-grid"><div class="tf-finder-main">' +
      '<h2>Find your lantern size</h2>' +
      '<p>Enter the <strong>external size of your upstand</strong> (the kerb the lantern sits on), width first. We’ll show you the nearest listed size, or you can get a quote for your exact size.</p>' +
      '<form class="tf-finder-row" novalidate>' +
        '<div><label for="tf-fw">Width (mm)</label><input id="tf-fw" type="number" inputmode="numeric" min="300" max="8000" step="10" placeholder="e.g. 1000"></div>' +
        '<div><label for="tf-fl">Length (mm)</label><input id="tf-fl" type="number" inputmode="numeric" min="300" max="8000" step="10" placeholder="e.g. 2000"></div>' +
        '<div><button type="submit">Find my size</button></div>' +
      '</form></div>' +
      sizesHtml() +
      '</div><div class="tf-finder-res" aria-live="polite"></div>' +
      '<nav class="tf-finder-guides" aria-label="Buying guides" hidden><h3>Buying guides</h3><ul>' +
        GUIDES.map(function (g) { return '<li><a href="' + g[0] + '">' + esc(g[1]) + '</a></li>'; }).join('') +
      '</ul></nav>' +
      '</div>';
    anchor.parentNode.insertBefore(box, anchor);
    // Line up with the filter bar and product grid: copy the side padding of the category container.
    var zc = sec.querySelector('.zpcontainer');
    if (zc) { var cs = getComputedStyle(zc); box.style.paddingLeft = cs.paddingLeft; box.style.paddingRight = cs.paddingRight; }
    var guides = box.querySelector('.tf-finder-guides');
    var showGuides = function () {
      var d = document.querySelector('.theme-category-desc');
      guides.hidden = !(d && getComputedStyle(d).display === 'none');
    };
    showGuides();
    window.addEventListener('resize', showGuides);
    var form = box.querySelector('form'), res = box.querySelector('.tf-finder-res');
    options('Width'); options('Length');
    setTimeout(function () { options('Width'); options('Length'); }, 1500);
    var next = null;
    try { next = JSON.parse(sessionStorage.getItem('tfFinderNext') || 'null'); sessionStorage.removeItem('tfFinderNext'); } catch (e) {}
    if (next && next.p === location.pathname && Date.now() - next.t < 60000 && !sizeFiltered()) {
      box.querySelector('#tf-fw').value = next.w;
      box.querySelector('#tf-fl').value = next.l;
      res.innerHTML = '<span class="tf-spin" aria-hidden="true"></span> Finding lanterns…';
      box.scrollIntoView({ block: 'start' });
      cover('Finding lanterns…');
      setTimeout(function () { find(next.w, next.l, res, form.querySelector('button')); }, 2200);
    }
    form.addEventListener('submit', function (ev) {
      ev.preventDefault();
      var fw = Math.round(+box.querySelector('#tf-fw').value), fl = Math.round(+box.querySelector('#tf-fl').value);
      track('size_finder_search', { lantern_style: page.style, finder_width: fw, finder_length: fl });
      find(fw, fl, res, form.querySelector('button'));
    });
    return true;
  }

  TF.ready(function () {
    if (!build()) {
      var tries = 0, iv = setInterval(function () { if (build() || ++tries > 20) { clearInterval(iv); } }, 300);
    }
  });
})();

// Design styles for the guide pages and the homepage intro block. The content itself is real page HTML
// (built in the Zoho page builder's text code view, class names starting tfg-), so crawlers read it
// without this script; this only styles it. Keith approved the redesign 26 Nov 2026 (KMP 4).
TF.css([
  '.tfg{--ink:#1f2933;--muted:#52606d;--line:#e4e7eb;--soft:#f5f7f9;--brand:#0284c7;--dark:#3d4236;--night:#14181d;',
  'max-width:1140px;margin:0 auto;font-family:inherit;color:var(--ink);font-size:17px;line-height:1.65;text-align:left}',
  '.tfg *{box-sizing:border-box}',
  '.tfg p{margin:0 0 14px;font-size:17px;line-height:1.65;color:var(--ink);text-align:left}',
  '.tfg h1,.tfg h2,.tfg h3{font-family:inherit;color:var(--night);text-align:left;margin:0 0 14px;letter-spacing:-.01em}',
  '.tfg h1{font-size:40px;line-height:1.15;font-weight:600}',
  '.tfg h2{font-size:30px;line-height:1.2;font-weight:600}',
  '.tfg h3{font-size:20px;line-height:1.3;font-weight:600}',
  '.tfg a{color:var(--brand)}',
  '.tfg img{max-width:100%;height:auto;display:block;border-radius:10px}',
  '.tfg-eyebrow{display:inline-block;font-size:13px;font-weight:700;letter-spacing:.08em;text-transform:uppercase;color:var(--brand);margin:0 0 10px}',
  '.tfg-lead{font-size:19px !important;color:var(--muted) !important}',
  '.tfg-sec{padding:56px 0;border-top:1px solid var(--line)}',
  '.tfg-sec:first-child{border-top:0;padding-top:28px}',
  '.tfg-soft{background:var(--soft);border:0;border-radius:16px;padding:48px 44px;margin:8px 0}',
  '.tfg-split{display:grid;grid-template-columns:1.05fr .95fr;gap:48px;align-items:center}',
  '.tfg-split.tfg-rev .tfg-media{order:-1}',
  '.tfg-media img{width:100%;box-shadow:0 14px 40px rgba(15,23,42,.14)}',
  '.tfg-btns{display:flex;flex-wrap:wrap;gap:12px;margin-top:22px}',
  '.tfg-btn{display:inline-block;padding:13px 24px;border-radius:6px;font-weight:600;font-size:16px;text-decoration:none !important;line-height:1.2;border:2px solid var(--dark);transition:all .15s}',
  '.tfg-btn-p{background:var(--dark);color:#fff !important}',
  '.tfg-btn-p:hover{background:#2a2e25;border-color:#2a2e25}',
  '.tfg-btn-s{background:transparent;color:var(--dark) !important}',
  '.tfg-btn-s:hover{background:var(--dark);color:#fff !important}',
  '.tfg-btn-w{background:#fff;color:var(--night) !important;border-color:#fff}',
  '.tfg-btn-o{background:transparent;color:#fff !important;border-color:rgba(255,255,255,.8)}',
  '.tfg-head{max-width:720px;margin:0 0 30px}',
  '.tfg-grid{display:grid;gap:22px}',
  '.tfg-g2{grid-template-columns:repeat(2,1fr)}',
  '.tfg-g3{grid-template-columns:repeat(3,1fr)}',
  '.tfg-g4{grid-template-columns:repeat(4,1fr)}',
  '.tfg-card{background:#fff;border:1px solid var(--line);border-radius:12px;padding:26px;box-shadow:0 2px 6px rgba(15,23,42,.04)}',
  '.tfg-card h3{margin-bottom:8px}',
  '.tfg-card p{font-size:16px;color:var(--muted);margin:0}',
  '.tfg-card-img{padding:0;overflow:hidden}',
  '.tfg-card-img img{border-radius:0;width:100%;aspect-ratio:16/10;object-fit:cover}',
  '.tfg-card-img .tfg-card-body{padding:22px 24px 26px}',
  '.tfg-card-img .tfg-btns{margin-top:16px}',
  '.tfg-num{display:inline-flex;align-items:center;justify-content:center;width:40px;height:40px;border-radius:50%;background:var(--brand);color:#fff;font-weight:700;font-size:18px;margin-bottom:14px}',
  '.tfg-list{margin:0 0 6px;padding:0;list-style:none}',
  '.tfg-list li{position:relative;padding:0 0 10px 30px;font-size:16px;color:var(--ink)}',
  '.tfg-list li:before{content:"";position:absolute;left:4px;top:7px;width:14px;height:8px;border-left:3px solid var(--brand);border-bottom:3px solid var(--brand);transform:rotate(-45deg)}',
  '.tfg-table-wrap{overflow-x:auto;border:1px solid var(--line);border-radius:12px;background:#fff}',
  '.tfg table{width:100%;border-collapse:collapse;font-size:16px;margin:0}',
  '.tfg th{background:var(--night);color:#fff;text-align:left;font-weight:600;padding:14px 18px}',
  '.tfg td{padding:14px 18px;border-top:1px solid var(--line);vertical-align:top;text-align:left}',
  '.tfg tr:nth-child(even) td{background:var(--soft)}',
  '.tfg td:first-child{font-weight:600}',
  '.tfg th,.tfg td{word-break:normal;overflow-wrap:normal;hyphens:none}',
  '.tfg td:first-child:not(:has(a)){white-space:nowrap}',
  '.tfg-note{font-size:15px !important;color:var(--muted) !important;margin-top:14px !important}',
  '.tfg-stats{display:grid;grid-template-columns:repeat(4,1fr);gap:0;background:var(--night);border-radius:16px;overflow:hidden}',
  '.tfg-stat{padding:30px 22px;text-align:center;border-left:1px solid rgba(255,255,255,.12)}',
  '.tfg-stat:first-child{border-left:0}',
  '.tfg-stat b{display:block;font-size:32px;line-height:1.1;color:#fff;font-weight:700;margin-bottom:6px}',
  '.tfg-stat span{display:block;font-size:14px;color:#cbd2d9;line-height:1.4}',
  '.tfg-cta{position:relative;border-radius:16px;overflow:hidden;padding:60px 48px;margin:56px 0 24px;background:var(--night) center/cover no-repeat;color:#fff;text-align:center}',
  '.tfg-cta:before{content:"";position:absolute;inset:0;background:linear-gradient(90deg,rgba(15,20,26,.92),rgba(15,20,26,.7))}',
  '.tfg-cta>*{position:relative}',
  '.tfg-cta h2{color:#fff;text-align:center;margin-bottom:10px}',
  '.tfg-cta p{color:#e4e7eb;text-align:center;max-width:640px;margin:0 auto 6px;font-size:18px}',
  '.tfg-cta .tfg-btns{justify-content:center}',
  '.tfg-hero{position:relative;border-radius:16px;overflow:hidden;padding:90px 56px;background:var(--night) center/cover no-repeat;margin:20px 0 8px}',
  '.tfg-hero:before{content:"";position:absolute;inset:0;background:linear-gradient(90deg,rgba(15,20,26,.9) 0%,rgba(15,20,26,.55) 60%,rgba(15,20,26,.25) 100%)}',
  '.tfg-hero>*{position:relative;max-width:620px}',
  '.tfg-hero h1{color:#fff}',
  '.tfg-hero p{color:#e4e7eb}',
  '.tfg-hero .tfg-eyebrow{color:#7dd3fc}',
  '.tfg-links{display:flex;flex-wrap:wrap;gap:10px;justify-content:center;margin-top:8px}',
  '.tfg-links a{display:inline-block;padding:9px 16px;border:1px solid var(--line);border-radius:999px;background:#fff;font-size:15px;color:var(--night) !important;text-decoration:none !important}',
  '.tfg-links a:hover{border-color:var(--brand);color:var(--brand) !important}',
  '.tfg-center{text-align:center}',
  '.tfg p.tfg-center{text-align:center !important;margin-top:18px}',
  '.tfg-center h2,.tfg-center p{text-align:center;margin-left:auto;margin-right:auto}',
  '.tfg-bg-ridged{background-image:url(https://feeds.tekfab.co.uk/images/lifestyle-ridged.jpg)}',
  '.tfg-bg-vented{background-image:url(https://feeds.tekfab.co.uk/images/lifestyle-vented.jpg)}',
  '.tfg-bg-interior{background-image:url(https://feeds.tekfab.co.uk/images/interior-s1-lantern.jpg)}',
  '.tfg-bg-pyramid{background-image:url(https://feeds.tekfab.co.uk/images/lifestyle-pyramid.jpg)}',
  '.tfg-soft+.tfg-sec{border-top:0}',
  '.tfg-stats{margin:8px 0}',
  '.tfg-hero+.tfg-sec{border-top:0}',
  '.tfg-hero .tfg-lead,.tfg-cta .tfg-lead{color:#e4e7eb !important}',
  '.tfg-stats+.tfg-sec{border-top:0}',
  '.tfg-media img.tfg-diagram,.tfg img.tfg-diagram{width:auto;max-width:100%;max-height:440px;margin:0 auto;box-shadow:none;border:1px solid var(--line);background:#fff;padding:18px;border-radius:12px}',
  '.tfg img.tfg-diagram-sm{max-width:300px;width:100%;margin:18px 0 0;border:1px solid var(--line);padding:12px;border-radius:10px;box-shadow:none}',
  '.tfg-hero-img img{aspect-ratio:4/3;object-fit:cover}',
  '@media (max-width:900px){.tfg-split,.tfg-g3,.tfg-g4{grid-template-columns:1fr 1fr}.tfg-split{grid-template-columns:1fr;gap:28px}.tfg-split .tfg-media{order:-1}.tfg-stats{grid-template-columns:1fr 1fr}.tfg-stat:nth-child(3){border-left:0}.tfg-stat{border-top:1px solid rgba(255,255,255,.12)}}',
  '@media (max-width:600px){.tfg{font-size:16px}.tfg h1{font-size:30px}.tfg h2{font-size:24px}.tfg p{font-size:16px}.tfg-lead{font-size:17px !important}',
  '.tfg-g2,.tfg-g3,.tfg-g4{grid-template-columns:1fr}.tfg-sec{padding:36px 0}.tfg-soft{padding:28px 20px;border-radius:12px}',
  '.tfg-hero{padding:48px 22px}.tfg-cta{padding:40px 22px}.tfg-btn{width:100%;text-align:center}.tfg th,.tfg td{padding:11px 12px;font-size:15px}.tfg-stat b{font-size:26px}}',
  // Let the page-builder container breathe and keep guide pages off the grey Zoho padding.
  '.zpcontainer:has(> .zprow .tfg){max-width:1240px;margin-left:auto;margin-right:auto}',
  // Homepage: the intro snippet sits in a narrow centred column; let it use the full row and hide the emptied row below it.
  '.zpelem-col:has(.tfg){flex:0 0 100% !important;max-width:100% !important}',
  '.zpelem-col:has(.tfg) .zprow:not(:has(.zpelement)){display:none}'
].join('\n'));

// Quote form "sent" step (KMP 1 AZS9-I23, 30 Nov 2026).
// The quote forms are Zoho Forms in an iframe (forms.tekfab.co.uk). Zoho's own thank-you page sent the GA4
// conversion from inside the iframe, so it was never linked to the visitor's Google Ads click. Now each form
// redirects the PARENT window back to its quote page with a marker in the address hash, e.g.
//   /roof-lantern-quote-v2#tf-quote-sent-lantern     /tiled-warm-roof-quote#tf-quote-sent-warm-roof
// (a hash, not a ?parameter, because Zoho strips or rejects extra parameters - AZS9-I7).
// This file sends the GA4 event from the shop page itself (same visit, same ad click), shows a thank-you
// message in place of the form and removes the marker so a refresh or Back does not count it twice.
// When the form sits on the same page it redirects to, only the hash changes and the page does not reload, so
// this also runs on "hashchange" (fix 30 Nov 2026: the warm roof form stayed on screen after sending).
TF.ready(function () {
  tfQuoteSentCheck();
  window.addEventListener('hashchange', tfQuoteSentCheck);
});
function tfQuoteSentCheck() {
  var FORMS = {
    'lantern': { event: 'roof_lantern_quote_submitted', label: 'roof lantern' },
    'warm-roof': { event: 'warm_roof_quote_submitted', label: 'warm roof' }
  };
  var old = document.querySelector('.tf-quote-sent');
  var m = /^#tf-quote-sent-([a-z-]+)$/.exec(window.location.hash || '');
  if (!m || !FORMS[m[1]]) { return; }
  var key = m[1], form = FORMS[key];

  // Remove the marker straight away (keeps any query string, e.g. gclid).
  try { history.replaceState(null, '', window.location.pathname + window.location.search); } catch (e) {}

  // Count once per browser tab even if the page is reloaded with the marker.
  var once = 'tf_quote_sent_' + key;
  var already = false;
  try { already = sessionStorage.getItem(once) === '1'; sessionStorage.setItem(once, '1'); } catch (e) {}
  if (!already) {
    try {
      if (typeof window.gtag === 'function') {
        window.gtag('event', form.event, { form_type: key });
      }
    } catch (e) {}
  }

  if (old && old.parentNode) { old.parentNode.removeChild(old); }
  if (!document.querySelector('style[data-tf-quote-sent]')) { TF.css(
    '.tf-quote-sent{max-width:800px;margin:20px auto;padding:22px 24px;background:#ffffff;border:2px solid #16a34a;' +
    'border-radius:10px;color:#1f2937;font-family:inherit;text-align:center;box-shadow:0 2px 10px rgba(0,0,0,.08)}' +
    '.tf-quote-sent h2{margin:0 0 8px;font-size:24px;line-height:1.3;color:#15803d}' +
    '.tf-quote-sent p{margin:6px 0;font-size:15px;line-height:1.6}' +
    '.tf-quote-sent a{color:#0369a1;font-weight:600}' +
    '/*tf-quote-sent*/'
  ); var st = document.querySelectorAll('style[data-tf]'); st[st.length - 1].setAttribute('data-tf-quote-sent', '1'); }
  var box = document.createElement('div');
  box.className = 'tf-quote-sent';
  box.setAttribute('role', 'status');
  box.innerHTML =
    '<h2>Thank you, your ' + form.label + ' quote request has been sent</h2>' +
    '<p>We\'ll email your quote to the address you gave us.</p>' +
    '<p>Questions in the meantime? Call <a href="tel:01785508212">01785 508212</a> or email ' +
    '<a href="mailto:enquiries@tekfab.co.uk">enquiries@tekfab.co.uk</a>.</p>' +
    '<p><a href="#" data-tf-quote-again="1">Send another quote request</a></p>';

  var holder = document.querySelector('[id^="zf_div_"]');
  if (holder && holder.parentNode) {
    holder.style.display = 'none';
    holder.parentNode.insertBefore(box, holder);
  } else {
    (document.querySelector('main') || document.body).insertBefore(box, (document.querySelector('main') || document.body).firstChild);
  }
  try { box.scrollIntoView({ block: 'center' }); } catch (e) {}
  var again = box.querySelector('[data-tf-quote-again]');
  if (again) {
    again.addEventListener('click', function (ev) {
      ev.preventDefault();
      box.parentNode.removeChild(box);
      try { sessionStorage.removeItem(once); } catch (e2) {}
      if (holder) {
        // Load a fresh, empty copy of the form (same address, so the Tracking value is kept).
        var fr = holder.querySelector('iframe');
        if (fr) { fr.setAttribute('src', fr.getAttribute('src')); }
        holder.style.display = '';
      }
    });
  }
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
