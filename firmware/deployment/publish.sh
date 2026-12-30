#!/bin/bash
set -euo pipefail
cd "$(dirname "$0")/.."
python3 web/build.py
COPYFILE_DISABLE=1 tar -czf - server/{server.mjs,alarm.mjs,tide.mjs,r12.service} main/index.html deployment/{provision.sh,nginx.conf} | ssh -o BatchMode=yes -o StrictHostKeyChecking=yes -i "$HOME/.ssh/datn-server.pem" ubuntu@example.invalid 'set -e; d=$(mktemp -d); cd "$d"; tar -xzf -; sudo bash deployment/provision.sh'
