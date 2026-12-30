# Deploying the Yatrik backend to AWS Lightsail

This deploys the Spring backend stack (4 Postgres DBs, identity, fleet, trip, ledger,
reporting, gateway) plus a Caddy HTTPS reverse proxy to a single Lightsail instance.
The React frontend stays on AWS Amplify.

## Prerequisites

- A Lightsail Ubuntu 22.04/24.04 instance in `ap-south-1` with at least **8 GB RAM**
  recommended (4 GB works with the 4 GB swap the script adds, but first builds are slow).
- The instance's Lightsail firewall (Networking → IPv4 firewall) must allow
  **SSH 22**, **HTTP 80**, and **HTTPS 443**.
- The repository is cloned on the instance (or copy it over with `rsync`/`scp`).

## 1. Connect to the instance

From your machine (the default Lightsail key lives at the repo root):

```bash
ssh -i LightsailDefaultKey-ap-south-1.pem ubuntu@<INSTANCE_PUBLIC_IP>
```

If SSH works, get the public IP also by running `curl -s https://checkip.amazonaws.com`.

## 2. Clone and run the bootstrap script

```bash
git clone https://github.com/sunumukundan/Yatrik.git ~/Yatrik
cd ~/Yatrik
bash deploy/lightsail/bootstrap.sh
```

The script:

1. Installs Docker (and the compose plugin) if missing.
2. Adds a 4 GB swap file on small instances.
3. Creates `.env.prod` from `deploy/lightsail/yatrik.env.example` and fills in
   generated passwords + `JWT_SECRET` (only if `.env.prod` does not exist).
4. Picks a public HTTPS hostname. If `API_DOMAIN` is left as `CHANGE_ME`, it derives
   `api.<public-ip-with-dashes>.sslip.io` so Caddy can obtain a Let's Encrypt
   certificate without you owning a domain.
5. Builds and starts the backend services with `docker-compose.prod.yml`
   (the `frontend` service is intentionally not started).
6. Starts Caddy, which listens on 80/443 and proxies to `gateway:8080`.

The first build compiles all Maven modules inside Docker and can take 15–30+ minutes.

## 3. Verify

```bash
curl -fsS https://<API_DOMAIN>/actuator/health
```

If using the default sslip.io hostname you can find it in `.env.prod`:

```bash
grep ^API_DOMAIN= .env.prod
```

## 4. Point the Amplify frontend at the new API

In the AWS Amplify console → your app → **Environment variables**, set:

```
VITE_API_BASE_URL=https://<API_DOMAIN>
```

Then trigger a new build/redeploy. Vite bakes this value in at build time, so the
frontend must be rebuilt after changing it.

## 5. CORS, Turnstile, SMS/email

- `deploy/lightsail/yatrik.env.example` already sets
  `SPRING_WEB_CORS_ALLOWED_ORIGINS=https://yatrik.amplify.app`. If your Amplify
  domain changes, update it in `.env.prod` and re-run the compose `up` commands.
- Add `yatrik.amplify.app` to the Cloudflare Turnstile widget's allowed domains,
  then set `TURNSTILE_ENABLED=true` and `TURNSTILE_SECRET_KEY=...` in `.env.prod`.
- Fill in Twilio / SMTP credentials in `.env.prod` and set
  `SMS_PROVIDER=twilio` / `EMAIL_PROVIDER=smtp` for real OTP delivery.

After editing `.env.prod`, restart:

```bash
docker compose -f docker-compose.prod.yml --env-file .env.prod up -d
```

## Using your own domain instead of sslip.io

Set in `.env.prod`:

```
API_DOMAIN=api.yourdomain.com
```

Point an A record for `api.yourdomain.com` at the Lightsail static IP, then:

```bash
docker compose -f deploy/lightsail/docker-compose.caddy.yml --env-file .env.prod up -d
```

Caddy will request the certificate for the new hostname automatically.

## Useful commands

```bash
# Service status
docker compose -f docker-compose.prod.yml --env-file .env.prod ps

# Logs
docker compose -f docker-compose.prod.yml --env-file .env.prod logs -f gateway

# Restart after .env.prod changes
docker compose -f docker-compose.prod.yml --env-file .env.prod up -d

# Stop everything
docker compose -f docker-compose.prod.yml --env-file .env.prod down
docker compose -f deploy/lightsail/docker-compose.caddy.yml --env-file .env.prod down
```

## Notes

- Ports 8080, 8082–8085 and 8096 are published by `docker-compose.prod.yml`, but
  the Lightsail firewall should only allow 22, 80 and 443. Do not open the
  service ports in the Lightsail console — Caddy is the only public entry point.
- Core dumps / DB volumes persist in Docker named volumes
  (`identity_data`, `fleet_data`, `trip_data`, `ledger_data`).
