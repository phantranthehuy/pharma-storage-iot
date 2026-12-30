#!/bin/bash
set -e
cd "$(dirname "$0")"
python3 web/build.py
if ! command -v idf.py >/dev/null; then
 export PATH="$HOME/.espressif/python_env/idf5.5_py3.9_env/bin:$PATH"
 source "${IDF_PATH:-$HOME/esp/esp-idf}/export.sh" >/dev/null
fi
idf.py build
