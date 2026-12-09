#!/bin/sh
# Joins src/*.js (in name order) into site.js, which GitHub Pages serves.
set -e
cd "$(dirname "$0")"
{
  echo "/* TekFab site scripts for shop.tekfab.co.uk. Built $(date -u +%Y-%m-%dT%H:%MZ) from src/. Do not edit site.js directly. */"
  echo "(function () {"
  for f in src/*.js; do echo; cat "$f"; done
  echo "})();"
} > site.js

# forms.js: core helpers, internal flag, cookie banner and form tracking, for www.tekfab.co.uk (Zoho Sites), which does
# not load site.js. The banner and internal flag only act once the Zoho Sites header sets them up (TF_CONSENT_MODE).
{
  echo "/* TekFab form tracking for www.tekfab.co.uk. Built $(date -u +%Y-%m-%dT%H:%MZ) from src/00-core.js, 05-internal-traffic.js, 07-consent.js and 66-form-tracking.js. Do not edit forms.js directly. */"
  echo "(function () {"
  for f in src/00-core.js src/05-internal-traffic.js src/07-consent.js src/66-form-tracking.js; do echo; cat "$f"; done
  echo "})();"
} > forms.js
