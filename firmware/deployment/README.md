# R12 deployment

The dashboard runs on a Node.js server with SQLite storage. The reference Linux deployment runs the application as a systemd service and serves it through Nginx over HTTPS.

## Configuration

Use distinct device and administrator keys. Set them in a private environment file based on [r12.env.example](r12.env.example). Substitute your hostname and TLS certificate paths in [nginx.conf](nginx.conf), and review the SSH target and identity paths in the deployment scripts.

The device key authorizes telemetry uploads and update downloads. The administrator key authorizes dashboard operations.

## Deployment files

| File | Role |
| --- | --- |
| [provision.sh](provision.sh) | Installs application files and service configuration. |
| [publish.sh](publish.sh) | Builds the dashboard and transfers application files. |
| [release.sh](release.sh) | Publishes a signed firmware image. |
| [verify.py](verify.py) | Checks the deployed API with a private verification profile. |

[Original deployment runbook and operating notes in Vietnamese](README.vi.md)
