#!/bin/bash
set -euo pipefail
cd "$(dirname "$0")/.."
version=$(cat VERSION)
[[ "$version" =~ ^[1-9][0-9]{0,5}$ ]]
grep -Eq '^#define (R12_NET_CHECK 1|FIELD_MODE true)$' main/local.hpp
grep -q '^CONFIG_SECURE_SIGNED_ON_UPDATE=y' sdkconfig
grep -q '^CONFIG_BOOTLOADER_APP_ROLLBACK_ENABLE=y' sdkconfig
p="$HOME/.espressif/python_env/idf5.5_py3.9_env/bin"
"$p/python" "$p/espsecure.py" verify_signature --version 2 --keyfile .private/ota.pem build/r12.bin
python3 - "$version" <<'PY'
import sys,pathlib
b=pathlib.Path('build/r12.bin').read_bytes()
assert len(b)<=4194304 and b[48:80].rstrip(b'\0')==sys.argv[1].encode() and b[80:112].rstrip(b'\0')==b'r12'
PY
sum=$(shasum -a 256 build/r12.bin|cut -d' ' -f1)
ssh -o BatchMode=yes -o StrictHostKeyChecking=yes -i "$HOME/.ssh/datn-server.pem" ubuntu@example.invalid "sudo bash -ec '
umask 077
install -d -o root -g r12 -m 750 /opt/r12/ota
cd /opt/r12/ota
test ! -e $version.bin
cat > $version.tmp
echo $sum $version.tmp | sha256sum -c -
chgrp r12 $version.tmp
chmod 640 $version.tmp
mv $version.tmp $version.bin
echo $version > next
chgrp r12 next
chmod 640 next
mv next current
'" < build/r12.bin
