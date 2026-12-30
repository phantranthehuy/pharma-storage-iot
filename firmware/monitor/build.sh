#!/bin/bash
set -e
cd "$(dirname "$0")"
export PATH="$HOME/.espressif/python_env/idf5.5_py3.9_env/bin:$PATH"
source "$HOME/esp/esp-idf/export.sh" >/dev/null
python3 ../web/build.py
python3 generate.py "$@"
idf.py build
