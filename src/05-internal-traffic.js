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
