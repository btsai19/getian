#!/bin/sh
# 用 macOS 內建的 JavaScript 引擎跑，不用裝任何東西
cd "$(dirname "$0")" || exit 1
JSC=/System/Library/Frameworks/JavaScriptCore.framework/Versions/Current/Helpers/jsc
for z in Asia/Taipei America/New_York Europe/London Pacific/Auckland Asia/Kolkata; do printf '%s ' "$z"; TZ=$z $JSC -m day.test.js || exit 1; printf '  '; TZ=$z $JSC -m zone.test.js || exit 1; done
