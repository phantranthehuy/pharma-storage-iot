#!/bin/bash
set -euo pipefail
cd "$(dirname "$0")/.."
id r12 >/dev/null 2>&1 || useradd -r -d /var/lib/r12 -s /usr/sbin/nologin r12
install -d -m700 -o r12 -g r12 /var/lib/r12
install -d /opt/r12/{server,main}
install -m644 server/{server,tide,alarm}.mjs /opt/r12/server/
install -m644 main/index.html /opt/r12/main/
if [ ! -e /etc/r12.env ]; then
 (umask 077; printf "DEVICE_KEY=%s\nADMIN_KEY=%s\nPORT=8787\nDB=/var/lib/r12/r12.sqlite\n" "$(openssl rand -hex 32)" "$(openssl rand -hex 32)" >/etc/r12.env)
fi
install -m644 server/r12.service /etc/systemd/system/
install -m644 deployment/nginx.conf /etc/nginx/sites-available/r12
if [ "$(readlink /etc/nginx/sites-enabled/default || true)" = /etc/nginx/sites-available/default ];then unlink /etc/nginx/sites-enabled/default;fi
ln -sfn /etc/nginx/sites-available/r12 /etc/nginx/sites-enabled/r12
nginx -t
cat >/etc/systemd/system/r12-acme.service <<'UNIT'
[Unit]
Description=Renew R12 IP certificate
After=network-online.target
[Service]
Type=oneshot
ExecStart=/opt/r12-acme/bin/certbot renew --quiet --deploy-hook "/usr/bin/systemctl reload nginx"
UNIT
cat >/etc/systemd/system/r12-acme.timer <<'UNIT'
[Unit]
Description=Check R12 certificate every six hours
[Timer]
OnCalendar=*-*-* 00,06,12,18:00:00
RandomizedDelaySec=600
Persistent=true
[Install]
WantedBy=timers.target
UNIT
mkdir -p /etc/systemd/journald.conf.d
printf '[Journal]\nSystemMaxUse=150M\nRuntimeMaxUse=32M\n' >/etc/systemd/journald.conf.d/r12.conf
systemctl restart systemd-journald
systemctl daemon-reload
systemctl enable --now r12-acme.timer nginx r12
systemctl restart r12
systemctl reload nginx
sleep 2
curl -fsS http://127.0.0.1:8787/ >/dev/null
systemctl is-active r12 nginx r12-acme.timer
