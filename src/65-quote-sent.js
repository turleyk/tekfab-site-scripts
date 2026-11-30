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
