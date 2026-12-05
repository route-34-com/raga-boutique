<h1 align="center">Raga Boutique — Online Store & Admin Panel</h1>
<br>
<p align="center">
  <img src="https://img.shields.io/badge/python-3670A0?style=for-the-badge&logo=python&logoColor=ffdd54" alt="Python">
  <img src="https://img.shields.io/badge/FastAPI-009688?style=for-the-badge&logo=fastapi&logoColor=white" alt="FastAPI">
  <img src="https://img.shields.io/badge/PostgreSQL-4169E1?style=for-the-badge&logo=postgresql&logoColor=white" alt="PostgreSQL">
  <img src="https://img.shields.io/badge/react-20232A?style=for-the-badge&logo=react&logoColor=61DAFB" alt="React">
  <img src="https://img.shields.io/badge/typescript-3178C6?style=for-the-badge&logo=typescript&logoColor=white" alt="TypeScript">
  <img src="https://img.shields.io/badge/vite-646CFF?style=for-the-badge&logo=vite&logoColor=white" alt="Vite">
  <img src="https://img.shields.io/badge/tailwindcss-0F172A?style=for-the-badge&logo=tailwindcss&logoColor=38BDF8" alt="Tailwind CSS">
  <img src="https://img.shields.io/badge/shadcn%2Fui-000000?style=for-the-badge&logo=shadcnui&logoColor=white" alt="shadcn/ui">
</p>
<br>

👗 E-commerce store and admin panel for Raga Boutique, Tiruchengode.

The store is a full-stack app that combines:

   ⚡ **FastAPI + SQLAlchemy + Alembic + Postgres 16** for a typed API where prices, stock and order rules all run on the server

   🎨 **React + TypeScript + Vite + Tailwind + shadcn/ui** (with TanStack Query and Zustand) for the storefront and a lazy-loaded admin panel

   📲 **OTP login and order messages** by SMS, WhatsApp and email, each with a free demo mode

## Features

- **Storefront** — catalogue, filters, search, sizes, bag and wishlist (saved in the browser), store story and location
- **Checkout** — cash/UPI on delivery, UPI QR to the shop's UPI ID, or Razorpay online payment (UPI, cards, netbanking)
- **OTP login** — phone number sign-in at checkout; 6-digit codes, valid 5 minutes, 5 wrong tries max
- **No overselling** — stock rows are locked while an order is placed, so two people can't buy the last piece
- **Order flow** — placed → confirmed → packed → shipped (with courier tracking) → delivered; cancelling restocks and refunds
- **Reviews** — customers review delivered pieces; admins moderate them
- **Admin panel** — dashboard, orders, dispatch, products and photos, categories, customers, reviews, purchases,
  expenses, staff and store settings; lazy-loaded, so shoppers never download it
- **Admins and super admins** — super admins alone add or remove admin numbers
- **Order messages** — new order, accepted, shipped and delivered messages by WhatsApp and email
- **Store details** — phone, WhatsApp, email, address, hours, social links, UPI ID and brand colour edited in the admin panel

Taking over the project? Start with **[HANDOVER.md](HANDOVER.md)**: what is done, which integrations still need
accounts and keys, and the production checklist.

## Installation

### Prerequisites

- [Python 3.12+](https://www.python.org/downloads/) and [uv](https://docs.astral.sh/uv/)
- [Node.js 20+](https://nodejs.org/)
- [PostgreSQL 16](https://www.postgresql.org/download/) (macOS: `brew services start postgresql@16`)
- [Git](https://git-scm.com/downloads)

### Step 1: Clone the Repository

**Option A: Using VS Code Terminal**
1. Open Visual Studio Code
2. Open a new terminal (Terminal → New Terminal or ``Ctrl+Shift+` ``)
3. Navigate to your desired directory:
   ```bash
   cd path/to/your/desired/folder
   ```
4. Clone the repository:
   ```bash
   git clone <repository-url> raga-boutique
   ```
5. Open the project folder:
   ```bash
   cd raga-boutique
   ```
6. Open the project in VS Code:
   ```bash
   code .
   ```

**Option B: Using VS Code Git Integration**
1. Open Visual Studio Code
2. Press `Ctrl+Shift+P` (Windows/Linux) or `Cmd+Shift+P` (Mac)
3. Type "Git: Clone" and select it
4. Paste the repository URL
5. Choose a folder location and click "Select Repository Location"
6. Click "Open" when prompted

### Step 2: Create the Databases

With Postgres 16 running, create a `raga` user, the main database and the test database:

```bash
psql -d postgres -c "CREATE ROLE raga LOGIN PASSWORD 'raga_dev'" -c "CREATE DATABASE raga OWNER raga" -c "CREATE DATABASE raga_test OWNER raga"
```

### Step 3: Set Up the Backend

```bash
cd backend
cp .env.example .env
uv sync
uv run python -m alembic upgrade head
uv run python -m scripts.seed --admin 9000000001
```

`uv sync` creates the virtual environment and installs dependencies; no manual activation is needed when using `uv run`.

### Step 4: Set Up the Frontend

```bash
cd ../frontend
npm install
```

## Configuration

All backend settings live in `backend/.env`. [`backend/.env.example`](backend/.env.example) lists every setting,
grouped by integration, with what each value means. Out of the box everything runs in demo mode: login codes on
screen, WhatsApp by tap, email logged, online payment off.

**Important:** in production set `ENV=prod`, a long random `JWT_SECRET` and `COOKIE_SECURE=true` (see HANDOVER.md).

### Switching On Real SMS

Set in `backend/.env`: `OTP_PROVIDER=msg91`, `MSG91_AUTHKEY`, `MSG91_TEMPLATE_ID` (a DLT-approved template with an `##otp##` variable).
Another provider = one new file in `app/services/otp/` + one line in its `__init__.py`.

### Switching On WhatsApp and Email

Until set up, WhatsApp runs in **tap** mode (admin gets "Open WhatsApp" with the message typed; owner taps send) and email in **console** mode (logged only).

- **Email** — `EMAIL_PROVIDER=smtp`, `SMTP_HOST`, `SMTP_PORT` (587), `SMTP_USER`, `SMTP_PASSWORD`, `EMAIL_FROM`.
  Brevo free plan: host `smtp-relay.brevo.com`, port 587 (STARTTLS; port 465 is not supported), 300 emails/day.
  Hosts that block 587 (DigitalOcean) need port 2525. Also set the shop email under Admin → Settings for new-order alerts.
- **WhatsApp Cloud API (Meta)** — `WHATSAPP_MODE=cloud`, `WHATSAPP_PHONE_ID`, `WHATSAPP_TOKEN` (permanent system-user token), `WHATSAPP_LANG` (`en`). Create four **Utility** templates with these names and body variables, in this order:
  - `order_accepted`: `Hi {{1}}, your Raga order {{2}} is confirmed. We'll message you the tracking details once it ships. Total {{3}}.` ({{3}} is the amount with how it's paid, e.g. `₹23,200 (paid online)` or `₹7,450 (cash on delivery)`)
  - `order_shipped`: `Hi {{1}}, your Raga order {{2}} is on its way with {{3}}. Tracking ID: {{4}}. Track it here: {{5}}`
  - `order_delivered`: `Hi {{1}}, your Raga order {{2}} has been delivered. Hope you love it! Rate your order here: {{3}}`
  - `new_order_owner`: `New order {{1}}: {{2}} item(s), {{3}}, {{4}}, {{5}}.`

  The sender can be the shop's WhatsApp Business number (Meta "coexistence") or any other verified number.
- **Couriers** and their tracking links (`{id}` = tracking ID) are set under Admin → Settings.

### Switching On Online Payments (Razorpay)

`PAYMENT_PROVIDER` picks how shoppers pay online:

- `off` (default): checkout offers cash / UPI on delivery only.
- `demo`: a stand-in payment window so the whole flow can be tried. No money moves.
- `razorpay`: Razorpay Checkout (UPI, cards, netbanking, wallets).

To go live, create a Razorpay account (business KYC), then set in the server's `.env`:

```env
PAYMENT_PROVIDER=razorpay
RAZORPAY_KEY_ID=rzp_live_...        # rzp_test_... first, to try it with Razorpay's test cards
RAZORPAY_KEY_SECRET=...
RAZORPAY_WEBHOOK_SECRET=...         # any long random string, also entered in the Razorpay webhook
```

In the Razorpay Dashboard → Webhooks, add `https://<your-domain>/api/payments/razorpay/webhook` with the
`payment.captured` event and the same secret. How it works:

- The server creates a Razorpay order for the exact total; the browser opens Razorpay's checkout.
- A payment counts only after its signature is checked on the server; the webhook marks it paid too, for shoppers who
  close the tab early. The shop's new-order alert goes out once the order is paid.
- Admins can't accept an order until it's paid. Unpaid online orders are cancelled after 30 minutes and their stock released.
- Cancelling a paid order refunds it through Razorpay automatically.

Admin → Settings shows whether payments are live, in test mode, in demo mode or off. Keys stay on the server.

### Admins And Super Admins

Super admins are the mobiles in `SUPER_ADMIN_PHONES` (a JSON list in `.env`, empty by default). They are always admins,
can't be removed, and are the only ones who can add or remove admins under Admin → Settings. Other admins see the list
read-only.

### Store Details

Contact phone, WhatsApp, email, address, hours and Instagram/Facebook links are edited under Admin → Settings and appear in the footer, the Story page and on order confirmations. The seed fills the store's details from its Google Maps listing (Tiruchengode); confirm the WhatsApp number and add an email address there.

## Usage

### Running Locally

**Terminal 1 — API on port 8000** (docs at http://127.0.0.1:8000/api/docs):
```bash
cd backend && uv run uvicorn app.main:app --reload --reload-dir app
```

**Terminal 2 — site on port 5173** (proxies `/api` and `/uploads` to the API):
```bash
cd frontend && npm run dev
```

- **Store** — http://localhost:5173
- **Admin** — http://localhost:5173/admin (log in with **9000000001**)
- **Test customers** with order history — **9000000002** to **9000000006**. Any other number signs up as a new customer

In demo mode (`OTP_PROVIDER=console`) no SMS is sent: the code appears on screen and in the API log.

### Resetting the Demo

Wipes everything, then sets up the categories, store details and admin again:

```bash
cd backend && uv run python -m scripts.seed --admin 9000000001 --reset
```

The shop's pieces are added in Admin → Products, or in bulk from a folder of photos with
`uv run python -m scripts.import_pieces <photos folder>` (reads `scripts/new_pieces.json`).

### Running Tests

```bash
cd backend && uv run python -m pytest     # uses the raga_test database (override with TEST_DATABASE_URL)
```

79 tests cover OTP login and lockout, server-side prices, no overselling (row locks), duplicate cart lines,
cancellation restocking and refunds, the order status flow, admin and super-admin access, UPI and Razorpay payments
(signatures, webhooks), notifications, reviews, purchases and expenses, search, validation errors and contact settings.

### Lint and Format

```bash
cd backend && uv run ruff check . && uv run ruff format --check .
cd frontend && npm run lint && npm run build     # build includes the TypeScript type check
```

## Rules Worth Knowing

- Prices and stock are always read from the database at checkout; the browser only sends product, size and quantity
- Stock rows are locked while an order is placed, so two people can't buy the last piece
- Order flow: placed → confirmed (owner presses Accept) → packed → shipped (courier + tracking required) → delivered. Admins can skip ahead, never go back. Only admins can cancel; it puts stock back. No returns. COD orders are marked paid on delivery
- The bag lives in the browser tab only (sessionStorage); closing the tab asks first. Login happens at checkout; email is required
- Messages: new order → shop email (+ WhatsApp in cloud mode); Accept → customer WhatsApp + email; shipped (Admin → Dispatch, one tracking ID per order) → customer WhatsApp + email with the tracking link; delivered → customer WhatsApp + email asking for a review, with a link to their order. Each message goes out once per order and shows on the order
- Orders keep their own copy of the address, product name, price and photo, so editing or deleting a product never changes old orders
- OTP: 6 digits, valid 5 minutes, 5 wrong tries max, 30 s between resends, 5 per hour per number

## Deployment

The app is one FastAPI process plus a static frontend build, and runs on any host with Python 3.12 and Postgres 16.
Whatever the host, **every deploy must run `uv run python -m alembic upgrade head`** before the new API starts;
a missing migration makes endpoints fail with 500s.

### A Linux server (recommended for production)

[`deploy/README.md`](deploy/README.md) sets up one Ubuntu server (e.g. a DigitalOcean droplet, Bangalore) running
Postgres 16, the API under systemd and Caddy for HTTPS, plus how to update and back up. Use `IMAGE_STORE=disk` there
and back up the uploads folder with the database.

### Vercel (how the demo is hosted)

`vercel.json` builds the frontend and serves the API as one Python function (`api/index.py`); the catalogue photos
are copied into the build. Needs `IMAGE_STORE=db` (no lasting disk, so photos live in Postgres) and `SERVERLESS=true`.
Vercel does not run migrations: run them by hand against the database's unpooled URL after any deploy that adds one.
If backend dependencies change, regenerate `requirements.txt` (command at the top of that file).

## Troubleshooting

- **API won't start / database errors** — make sure Postgres 16 is running and the `raga` user and databases exist (Step 2)
- **Missing tables** — run `uv run python -m alembic upgrade head` in `backend/`
- **No OTP SMS arrives** — in demo mode none is sent; the code is on screen and in the API log
- **Tests fail to connect** — create the `raga_test` database or set `TEST_DATABASE_URL`
- **500s right after a deploy / new column missing** — the deploy skipped `alembic upgrade head`; run it on the server
- **Emails fail with Brevo** — use port 587 (STARTTLS), or 2525 where 587 is blocked; port 465 is not supported

## Not Built Yet

GST invoices, courier booking, returns, coupons. Real SMS, WhatsApp Cloud API, email and Razorpay are built and
switched on by settings once the shop has accounts (see HANDOVER.md).

## Project Structure

```
raga-boutique/
├── backend/                     # FastAPI · SQLAlchemy · Alembic · Postgres 16 · pytest
│   ├── app/
│   │   ├── core/                # Settings (.env), database session, session cookie (JWT), auth, admin roles
│   │   ├── models/              # Users, products, orders, reviews, notifications, purchases/expenses/staff, settings
│   │   ├── schemas/             # Request/response shapes
│   │   ├── services/            # orders, payments (Razorpay/UPI), otp/ (SMS), notify/ (WhatsApp, email), images
│   │   └── routers/             # auth, catalog (public), account (customer), payments (webhook), admin/*
│   ├── alembic/                 # Database migrations
│   ├── scripts/seed.py          # Categories, store details and the first admin
│   ├── scripts/import_pieces.py # Adds the shop's pieces and photos from new_pieces.json
│   ├── tests/                   # Pytest suite
│   └── .env.example             # Environment template
├── frontend/src/                # React · TypeScript · Vite · Tailwind · shadcn/ui
│   ├── components/ui/           # shadcn components
│   ├── components/common/       # OTP login form, status badge, order timeline
│   ├── components/store/        # Storefront pieces (pages in pages/store/)
│   ├── components/admin/        # Admin panel pieces (pages in pages/admin/, lazy-loaded)
│   ├── hooks/queries.ts         # Data fetching
│   ├── lib/api.ts               # API client
│   └── stores/                  # Bag + wishlist, login dialog
├── deploy/                      # Linux server setup: Postgres config, systemd service, Caddyfile
├── api/index.py                 # Vercel Python function entry (Vercel hosting only)
├── vercel.json                  # Vercel build and routing (Vercel hosting only)
├── requirements.txt             # Backend dependencies for Vercel
├── HANDOVER.md                  # Integrations still to switch on, production checklist
└── README.md                    # This documentation
```

## Working On It

- Branch from `main`; keep `uv run python -m pytest`, ruff and the frontend build passing.
- Any model change needs an Alembic migration (`uv run python -m alembic revision --autogenerate -m "..."`),
  reviewed by hand before committing.
- Prices, stock and order rules stay on the server; the browser only sends product, size and quantity.
