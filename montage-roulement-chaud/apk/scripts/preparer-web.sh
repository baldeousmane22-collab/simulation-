#!/usr/bin/env bash
# Copie l'application web du dossier montage-roulement-chaud (index.html) dans montage-roulement-chaud/apk/www pour l'APK.
set -euo pipefail
cd "$(dirname "$0")/.."
rm -rf www
mkdir -p www
cp ../index.html www/
test -f www/index.html
echo "Application web prête dans montage-roulement-chaud/apk/www"
