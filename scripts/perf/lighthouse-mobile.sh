#!/usr/bin/env bash
# Mobile Lighthouse (performance, accessibility, best practices, SEO) for one path of the local production build.
# Usage: npm run build && PORT=3200 NODE_ENV=production node build/server.cjs &
#        CHROME_PATH=/path/to/chrome scripts/perf/lighthouse-mobile.sh /            # or /shop, /product/medjool-dates
# Starts scripts/perf/gzip-proxy.cjs on :3300 (production is gzip via Railway's edge) and prints the key numbers.
set -euo pipefail
PATH_TO_TEST="${1:-/}"
OUT="${TMPDIR:-/tmp}/lighthouse-$(echo "$PATH_TO_TEST" | tr '/' '_').json"
if ! curl -s -o /dev/null http://localhost:3300/; then
  node "$(dirname "$0")/gzip-proxy.cjs" > /dev/null 2>&1 &
  sleep 1
fi
npx -y lighthouse@12 "http://localhost:3300${PATH_TO_TEST}" --quiet \
  --chrome-flags="--headless=new --no-sandbox" \
  --only-categories=performance,accessibility,best-practices,seo \
  --output=json --output-path="$OUT" > /dev/null 2>&1
node -e '
const d = require(process.argv[1]); const a = d.audits; const c = d.categories;
const score = k => (c[k] && c[k].score != null) ? Math.round(c[k].score * 100) : "-";
console.log(`path ${process.argv[2]}: performance ${score("performance")}, accessibility ${score("accessibility")}, best practices ${score("best-practices")}, SEO ${score("seo")}`);
console.log(`FCP ${a["first-contentful-paint"].displayValue}, LCP ${a["largest-contentful-paint"].displayValue}, TBT ${a["total-blocking-time"].displayValue}, CLS ${a["cumulative-layout-shift"].displayValue}, ${a["total-byte-weight"].displayValue}`);
' "$OUT" "$PATH_TO_TEST"
