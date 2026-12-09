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
