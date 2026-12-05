# همراه وام

Persian Telegram Mini App for loan installment calculations, offer comparison, monthly budget estimates, installment tracking, and educational banking notes. The interface is Persian and RTL, and it is meant to feel like a mobile financial app inside Telegram.

The app does not approve loans, does not connect to a bank, and does not collect card numbers or banking passwords.

## Stack

- Frontend: React, TypeScript, Vite, Tailwind CSS, Lucide, Vazirmatn
- Telegram: official `@telegram-apps/sdk-react` v3 (`BackButton`, theme, viewport, haptics, `MainButton`)
- Backend: Node.js, TypeScript, Express
- Database: PostgreSQL, Prisma
- Shared calculations and navigation rules: `@vam/shared`, Zod

## Repository

```text
frontend/   Telegram Mini App
backend/    REST API, Prisma schema, migrations, seed
shared/     formulas, Jalali dates, navigation reducer, theme helpers
docs/       API reference and Telegram Ads checklist
```

## Local setup

Requirements: Node.js 20+, Docker (for PostgreSQL).

```bash
docker compose up -d
copy .env.example backend\.env
npm install
npm run db:setup
npm run dev
```

On macOS or Linux, use `cp .env.example backend/.env`.

- App: http://localhost:5173
- API: http://localhost:4000
- Vite proxies `/api` to the backend

Set `BOT_TOKEN` from BotFather before testing inside Telegram. `ALLOW_DEV_AUTH=true` is accepted only when `NODE_ENV` is not `production`. In Vite dev, the browser sends `Authorization: dev 10001` so records can be saved without Telegram. Production rejects that header even if the flag is mistakenly left on; startup also refuses to boot when both `NODE_ENV=production` and `ALLOW_DEV_AUTH=true`.

Outside Telegram, a small «بازگشت» control is shown only because Telegram’s native BackButton does not exist. Inside Telegram that control is not rendered. The native BackButton is hidden on the five root tabs and shown on nested screens. If a bottom sheet or dialog is open, the first back action closes it.

The dev user id can be changed in browser local storage under `vam.devTelegramId`.

## Scripts

```bash
npm test          # formula, auth, access-control, API, and navigation tests
npm run lint      # TypeScript check for shared, backend, and frontend
npm run build     # shared library, backend bundle, frontend production build
npm run db:migrate
npm run db:seed
```

PostgreSQL is required for migrate, seed, and the running API. Unit tests mock the database and do not need it.

## Production

On a fresh Ubuntu or Debian server, point the domain’s A record at the server, then run this once. The same command updates the app later: it pulls the latest code, rebuilds, migrates, renews the certificate when needed, and restarts the service.

```bash
curl -fsSL https://raw.githubusercontent.com/miladgiotin074/VamTelegramBot/main/install.sh | sudo bash
```

The script installs Node.js 22, PostgreSQL, Nginx, and Certbot, asks for the domain, certificate email, BotFather token, and support username, obtains Let’s Encrypt SSL, and keeps the API running with systemd. The domain’s A record must point directly at the server. A proxied Cloudflare record blocks the first certificate until the proxy is paused. Saved answers live in `/etc/vam/config.env` and are reused on the next run. Add `--reconfigure` to change them:

```bash
curl -fsSL https://raw.githubusercontent.com/miladgiotin074/VamTelegramBot/main/install.sh | sudo bash -s -- --reconfigure
```

Nginx serves `frontend/dist` and proxies `/api` to `127.0.0.1:4000`. `VITE_API_URL` stays empty so the Mini App and API share one HTTPS origin.

Required production values, written by the script:

- `NODE_ENV=production`
- `DATABASE_URL`
- `BOT_TOKEN` (never exposed to the frontend)
- `ALLOW_DEV_AUTH=false`
- `CORS_ORIGIN=https://your-domain`
- `SUPPORT_CONTACT=@your_support_username`

## BotFather

1. `/newbot` and keep the token only on the server.
2. Set the bot name, about text, and description in Persian so they match the real Mini App. Do not mention a bank partnership, guaranteed approval, or a rate the app does not offer.
3. `/newapp` (or Bot Settings → Configure Mini App) and set the HTTPS URL of the frontend.
4. `/setmenubutton` with the same URL if you want the menu button.
5. Suggested short description: «محاسبه قسط، مقایسه پیشنهاد وام و یادآوری سررسید. ابزار آموزشی است و وام پرداخت نمی‌کند.»
6. Optional start parameters understood by the app: `calculator`, `education`, `installments`, `compare`, `plan`, `more`.

Open the bot in Telegram Android, iOS, Desktop, and Web. On Android, confirm the system BackButton returns through nested screens and does not close the Mini App until the root tab.

## Manual test pass

- Annuity and simple-interest results, including a zero rate and a down payment.
- Three-offer comparison, including the disclaimer that no offer is universally best.
- Budget estimate with income set to zero.
- Create an installment plan, mark a payment, and delete the plan.
- Search educational articles.
- Theme change and keyboard open/close inside Telegram.
- BackButton on every nested screen, sheet, and dialog.
- Invalid or expired `initData` is rejected, and one user cannot read another user’s records.

## Asset protection

Buttons, navigation, and labels use `user-select: none`, and the context menu is suppressed on non-editable UI. Inputs and educational text stay selectable. A Mini App cannot prevent screenshots, devtools inspection, or network capture. No private media is served.

## Compliance

See [docs/TELEGRAM_ADS_CHECKLIST.md](docs/TELEGRAM_ADS_CHECKLIST.md) and [docs/API.md](docs/API.md). Technical quality does not guarantee Telegram Ads approval.
