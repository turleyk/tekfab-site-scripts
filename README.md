# TekFab site scripts (public)

Scripts for shop.tekfab.co.uk (Zoho Commerce), served by GitHub Pages at
`https://scripts.tekfab.co.uk/site.js` (GitHub Pages, custom domain set in the `CNAME` file).

**Estate register:** every piece of TekFab software, which repo holds it and where it is live – see [`ESTATE.md` in turleyk/tekfab-zoho-automation](https://github.com/turleyk/tekfab-zoho-automation/blob/main/ESTATE.md).

Zoho's Header Code loads that file with one line, so changes go live by committing here.
GitHub Pages updates within about 10 minutes. No Zoho publish is needed for these scripts.

**Who changes this repo:** All code changes to this repo are planned and logged in Zoho Projects **KMP 14 – Application Estate and Extensions**
(Claude project "Application Estate and Extensions"), which owns TekFab's software estate (from 2 Dec 2026). KMP 1 – TekFab Shop & Quote Forms keeps the
shop's requirements and sign-off; Keith approves every push, because a push here changes the live shop.

Nothing in this repo is secret. Business notes and history live in the private repo `tekfab-website-code`.
The maintenance rules (who approves, how changes are logged and tested, change log) are in that repo's `MAINTENANCE.md`,
and its `deploy-map.yaml` lists every piece of code and where it is deployed.
Rule: this repo holds only what GitHub serves itself. Anything pasted into Zoho (page snippets, Header Code) lives in
`tekfab-website-code`.

| File | What it does |
|------|--------------|
| `src/00-core.js` | Helpers: run code when the page is ready, add CSS. |
| `src/05-internal-traffic.js` | Internal traffic flag (3 Dec 2026, KMP 14). Opening the shop with `#tf-internal-<private code>` marks that browser as internal (localStorage `tf_internal`); `#tf-internal-off` clears it. Only the SHA-256 hash of the code is in this file. While on, GA4 events carry `traffic_type=internal` (removed by GA4's Internal Traffic data filter) and the quote form Tracking field gets `internal=yes`, so test tickets show in Desk. Needed once per browser/device. |
| `src/07-consent.js` | TekFab cookie banner and Google Consent Mode v2 (9 Dec 2026, KMP 14). Only runs when the Header Code consent defaults set `window.TF_CONSENT_MODE`. Shows the banner (Reject all / Accept all equally prominent, Manage with Analytics and Marketing switches, nothing pre-ticked), stores the choice in the first-party cookie `tf_consent` (`v1.a<0|1>.m<0|1>.<yyyymmdd>.<id>`, 6 months; since the www roll-out set on `.tekfab.co.uk`, so one choice covers www and the shop), sends `gtag('consent','update')` (ad_personalization always denied), deletes `_ga`/`_gcl_*` cookies and `tf_track_v1` if consent is withdrawn, adds a "Cookie settings" link to the footer next to Privacy Policy (any link to `#tf-cookies` also opens it; no floating button, Keith 9 Dec 2026), and hides Zoho's own banner. Also built into `forms.js` for www.tekfab.co.uk (Zoho Sites header sets the same defaults). Sets `TF.consent` and fires a `tf-consent` event. |
| `src/10-filter-sort.js` | Sorts size filter options numerically on category pages and shows the smallest 15 until "Show All Filters" (fixed 27 Nov 2026, KMP 1 AZS9-I20). |
| `src/30-size-notice-box.js` | On lantern product pages, adds the "Need a different size?" box, pointing to the size finder on the category page, with a "Get a Custom Quote" button that opens the quote form pre-filled with the listing's width and length. |
| `src/40-trust-box.js` | On lantern product pages, adds the reassurance box under the price and hides the empty coupons and ratings sections. Defines `TF.TRUST_LINES`, the one reassurance list shared with the basket box (no phone hours, 27 Nov 2026). |
| `src/42-product-schema.js` | On lantern product pages, adds Product structured data for Google (name, price, large photos, SKU, size, U-value, glass and upstand details, brand, condition) built from the page and Zoho's `window.zs_product`, only while Zoho's own Product markup is missing. Zoho's store script removes its markup as the page loads and usually puts it back about a second later; ours goes when Zoho's returns, so there are never two (29 Dec 2026, KMP 14 A5A7-T72). Brand, material, colours, in-stock and the specification names are fixed in the file. |
| `src/43-product-phone-layout.js` | On lantern product pages up to 991px wide, changes the order with CSS so the photo, price and reassurance box come first and the size box sits below Add to Cart, puts an "Other sizes available" link to the size finder under the price, and adds a fixed bar with the price and a button. The button goes to the first option not chosen, then presses Zoho's own Add to Cart. Desktop is unchanged. |
| `src/45-basket-checkout.js` | On the basket, adds the reassurance box (the shared `TF.TRUST_LINES`) and a quote link under Checkout. At checkout, hides the coupon code box (no codes in use). |
| `src/55-size-finder.js` | On the four lantern category pages, adds the "Find your lantern size" box (nearest listed size via the existing filters, or a pre-filled quote) and crawlable "Common sizes" links. Replaced the older mobile quote box (`20-mobile-quote-widget.js`, retired 27 Nov 2026). Full width, lined up with the filter bar (sizes beside the form on wide screens); on phones it also caps the category hero at 190px and shows a "Buying guides" list when the theme hides the category description (27 Nov 2026). Sends GA4 events `size_finder_search` and `size_finder_result` (result = exact, nearest, not_listed, pyramid_not_square, no_sizes, error) so finder use can be measured (27 Nov 2026). |
| `src/60-guide-pages.js` | Styles for the buying-guide pages and homepage intro block (classes starting `tfg-`). The content is real HTML in each page's code snippet (source: `tekfab-website-code/zoho/pages/`); this file only styles it. |
| `src/65-quote-sent.js` | On the quote pages, when a Zoho quote form has sent the visitor back with `#tf-quote-sent-lantern` or `#tf-quote-sent-warm-roof` (Zoho Forms: Redirect To > Website > Parent Window), sends the GA4 event `roof_lantern_quote_submitted` or `warm_roof_quote_submitted` from the shop page (so it links to the Google Ads click), shows a thank-you box in place of the form and removes the marker (once per tab). Also runs on `hashchange`, because when the form is on the page it redirects to, only the hash changes and the page does not reload. Added 30 Nov 2026, KMP 1 AZS9-I23. |
| `src/66-form-tracking.js` | Fills the hidden "Tracking" field (prefill alias `tf_tracking`) on every Zoho form iframe with any ad click ID in the address (any tag ending in clid/clkid/braid/click_id/fat_id, e.g. gclid, fbclid, msclkid, ttclid; Google's `_gcl_aw`/`_gcl_gb` cookies as a fallback), any `utm_*` tag, landing page, first visit and form page, as `key=value; key=value`. Kept between pages in localStorage (`tf_track_v1`) only with marketing consent (TekFab banner `TF.consent.marketing`; also on www.tekfab.co.uk once its header sets the consent defaults; otherwise Google's ads cookie). Without consent, the click ID and utm tags are carried in the address of links to other TekFab pages (shop and www) instead (no storage, 9 Dec 2026). Also records the last outside site the visitor came from (e.g. an AI assistant such as chatgpt.com), not just the first. Also built on its own into `forms.js` for www.tekfab.co.uk (Zoho Sites). Used for Desk tickets and offline conversions. Added 30 Nov 2026, KMP 1 "Forms to Desk rebuild". |
| `src/52-category-sections.js` | On the lantern category pages, moves the category section (real HTML in the Zoho category description, master copy in tekfab-website-code `zoho/categories/`) below the products so it shows on phones too, and adds FAQPage structured data from its FAQs (27 Nov 2026, KMP 1 AZS9-T44). Replaced `50-category-roof-lanterns.js`, which added the Roof Lanterns section by script (retired 27 Nov 2026). |

Uptime check (not part of site.js):

| File | What it does |
|------|--------------|
| `uptime/check-shop.mjs` | Checks 20 shop pages (fixed list plus random products from the sitemap), one every 10 s. Fails if any page is down. |
| `uptime/pages.json` | The fixed pages it always checks, including the top Google Ads products. |
| `.github/workflows/uptime.yml` | Runs the check every 3 hours and on demand; GitHub emails Keith if it fails. Results go to `uptime/log.csv` on the `uptime-log` branch. |

Tests (not part of site.js):

| File | What it does |
|------|--------------|
| `tests/product_schema_test.py` | Tests `src/42-product-schema.js` on made-up pages in headless Chrome: `python3 tests/product_schema_test.py`. Never touches the live shop. |
| `.github/workflows/tests.yml` | Runs the tests on every push. |

To change something, edit the file in `src/`, run `./build.sh`, and commit `src/`, `site.js` and `forms.js` together. `forms.js` (core, internal traffic flag, cookie banner and form tracking) is served at `https://scripts.tekfab.co.uk/forms.js` for www.tekfab.co.uk.

These stay pasted directly in Zoho Header Code, not here:
- the gclid fix, which must run before Zoho's own scripts
- the Trustpilot verification tag
