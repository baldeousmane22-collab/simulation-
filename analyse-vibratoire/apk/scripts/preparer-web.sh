#!/usr/bin/env bash
# Copie l'application web du dossier analyse-vibratoire (index.html, js/, vendor/)
# dans analyse-vibratoire/apk/www pour l'APK.
set -euo pipefail
cd "$(dirname "$0")/.."
rm -rf www
mkdir -p www
cp ../index.html www/
cp -r ../js ../vendor www/
test -f www/index.html
test -f www/js/analyse.js
test -f www/js/app.js
test -f www/vendor/jspdf.umd.min.js
echo "Application web prête dans analyse-vibratoire/apk/www"
