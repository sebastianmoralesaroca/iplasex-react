#!/usr/bin/env bash
set -euo pipefail
directorio_proyecto="$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")/.." && pwd)"
source "$directorio_proyecto/android-env.sh"
cd "$directorio_proyecto"
npm run sincronizar:android
cd "$directorio_proyecto/aplicacion-movil"
cordova build android --debug
