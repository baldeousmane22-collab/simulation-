#!/usr/bin/env bash
# Copie l'application web du dossier reducteur-sew-x3ks-v2 (index.html) dans reducteur-sew-x3ks-v2/apk/www pour l'APK.
set -euo pipefail
cd "$(dirname "$0")/.."
rm -rf www
mkdir -p www
cp ../index.html www/
test -f www/index.html
echo "Application web prête dans reducteur-sew-x3ks-v2/apk/www"
