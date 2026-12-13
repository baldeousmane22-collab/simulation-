#!/usr/bin/env bash
# Copie l'application web du dossier variateur-vitesse (index.html) dans variateur-vitesse/apk/www pour l'APK.
set -euo pipefail
cd "$(dirname "$0")/.."
rm -rf www
mkdir -p www
cp ../index.html www/
test -f www/index.html
echo "Application web prête dans variateur-vitesse/apk/www"
