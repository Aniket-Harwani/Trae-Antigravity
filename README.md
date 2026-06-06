# 👗 WA Catalog — WhatsApp Cloth Shop Automation

A full-stack SaaS platform that lets cloth shop owners automatically respond to WhatsApp messages with their product catalog — categories, images, prices, and smart pagination — powered by the Meta WhatsApp Business Cloud API.

---

## 🚀 Features

- **Auto Bot**: Replies with category menu → sends product images with prices
- **Multi-Tenant**: Every shop owner has their own isolated workspace
- **Image Upload**: Cloudflare R2 (production) or local `/public/uploads` (dev)
- **Admin Panel**: Platform-wide stats, user management at `/admin`
- **Forgot Password**: Token-based reset (email or dev link)
- **OTP Verification**: Verify your WhatsApp API works by sending a test OTP
- **DB-backed Sessions**: Bot state stored in PostgreSQL/SQLite — works on Vercel

---

## 📋 Quick Start (Local Development)

```bash
# 1. Install dependencies
npm install

# 2. Create the database (SQLite for dev)
npx prisma db push

# 3. Start the server
npm run dev
```

Open [http://localhost:3001](http://localhost:3001) (or 3000 if free).

---

## ⚙️ Environment Variables

Copy `.env` and fill in your values:

| Variable | Description | Required |
|---|---|---|
| `DATABASE_URL` | Database connection string | ✅ |
| `NEXTAUTH_URL` | Full URL of your deployment (e.g. `http://localhost:3001`) | ✅ |
| `NEXTAUTH_SECRET` | Random string — run `openssl rand -base64 32` | ✅ |
| `R2_ACCOUNT_ID` | Cloudflare Account ID | For production uploads |
| `R2_ACCESS_KEY_ID` | R2 Access Key | For production uploads |
| `R2_SECRET_ACCESS_KEY` | R2 Secret Key | For production uploads |
| `R2_BUCKET_NAME` | R2 Bucket name | For production uploads |
| `R2_PUBLIC_URL` | Public R2 URL e.g. `https://pub-xxx.r2.dev` | For production uploads |
| `SMTP_HOST` | SMTP server for forgot-password emails | Optional |
| `SMTP_PORT` | SMTP port (usually 587) | Optional |
| `SMTP_USER` | SMTP username/email | Optional |
| `SMTP_PASS` | SMTP password / App password | Optional |
| `SMTP_FROM` | From address for emails | Optional |

> **Without SMTP**: Forgot password shows the reset link directly on screen (dev mode).  
> **Without R2**: Images are saved to `public/uploads/` on the server (works but not persistent on serverless).

---

## 🗄️ Switching to PostgreSQL

### Step 1 — Get a PostgreSQL database

**Option A: Neon (free, serverless)**
1. Go to [neon.tech](https://neon.tech) → Create account → New Project
2. Copy the connection string (looks like `postgresql://user:pass@host/dbname?sslmode=require`)

**Option B: Supabase (free)**
1. Go to [supabase.com](https://supabase.com) → New Project
2. Go to Project Settings → Database → Connection String (URI mode)

**Option C: Railway**
1. Go to [railway.app](https://railway.app) → New Project → PostgreSQL
2. Click on the PostgreSQL service → Connect → copy the DATABASE_URL

### Step 2 — Update `prisma/schema.prisma`

```diff
datasource db {
-  provider = "sqlite"
+  provider = "postgresql"
   url      = env("DATABASE_URL")
}
```

### Step 3 — Update `.env`

```env
DATABASE_URL="postgresql://user:password@host:5432/dbname?sslmode=require"
```

### Step 4 — Push the schema

```bash
npx prisma db push
```

That's it. All tables are created automatically.

---

## ☁️ Deploying on Vercel

### Q: If Vercel "sleeps" when idle, what happens when someone messages on WhatsApp?

**Answer: Nothing breaks.** Here's why:

- Vercel uses **serverless functions** — they don't "sleep". They spin up in ~200ms on any incoming request.
- When a customer messages your WhatsApp number, Meta sends a **POST request** to your webhook URL.
- Vercel wakes up instantly, handles the request, queries PostgreSQL for your products, fetches image URLs from R2, and sends the reply — all within 1–2 seconds.
- **You pay only for actual compute time**, not idle time.

> ⚠️ The only thing that doesn't work on Vercel: **local file uploads** (`public/uploads/`). You must configure Cloudflare R2 for image storage in production.

### Deployment Steps

#### 1. Push code to GitHub
```bash
git init
git add .
git commit -m "Initial commit"
git remote add origin https://github.com/yourname/wa-catalog.git
git push -u origin main
```

#### 2. Deploy to Vercel
1. Go to [vercel.com](https://vercel.com) → Import Git Repository
2. Select your repo
3. Vercel auto-detects Next.js — just click **Deploy**

#### 3. Set Environment Variables in Vercel
Go to your project → **Settings** → **Environment Variables** and add:
```
DATABASE_URL          = postgresql://...  (your Neon/Supabase connection string)
NEXTAUTH_URL          = https://your-app.vercel.app
NEXTAUTH_SECRET       = (run: openssl rand -base64 32)
R2_ACCOUNT_ID         = ...
R2_ACCESS_KEY_ID      = ...
R2_SECRET_ACCESS_KEY  = ...
R2_BUCKET_NAME        = ...
R2_PUBLIC_URL         = https://pub-xxx.r2.dev
```

#### 4. Set up Meta Webhook
In Meta Developer App → WhatsApp → Configuration:
- **Callback URL**: `https://your-app.vercel.app/api/webhook/whatsapp`
- **Verify Token**: Same value as your `verifyToken` in Settings
- Subscribe to: **messages**

#### 5. Run DB migration on Vercel
After first deploy, run this once:
```bash
npx vercel env pull .env.local   # sync env vars locally
npx prisma db push               # create tables in production DB
```

---

## 🔑 Making Yourself Admin

After registering your account:

```bash
node scripts/make-admin.js your@email.com
```

Then **log out and log back in** to get the updated admin role in your session.

Admin panel is at `/admin`.

---

## 🔐 Forgot Password Flow

1. User clicks "Forgot password?" on the login page
2. Enters their email address
3. If SMTP is configured → receives email with reset link
4. If no SMTP → reset link shown directly on screen (dev mode)
5. Reset link expires in **1 hour**

To enable email: add `SMTP_HOST`, `SMTP_USER`, `SMTP_PASS`, `SMTP_FROM` to `.env`

---

## 📱 WhatsApp Setup Flow

1. Get your **Phone Number ID** and **Access Token** from Meta Developer App
2. Enter them in Dashboard → Settings
3. Click **Test Credentials** — verifies with Meta API instantly
4. Click **Send OTP** — sends a 6-digit code to any phone via your WhatsApp API
5. Enter the OTP → your number is **Verified** ✅
6. Add the webhook URL to Meta → you're live

---

## 🏗️ Architecture

```
Customer WhatsApp ──→ Meta Cloud API ──→ /api/webhook/whatsapp
                                              │
                                    ┌─────────▼──────────┐
                                    │  Bot State Machine  │
                                    │  (stored in DB)     │
                                    └─────────┬──────────┘
                                              │
                                    ┌─────────▼──────────┐
                                    │  PostgreSQL/SQLite  │
                                    │  Categories/Products│
                                    └─────────┬──────────┘
                                              │
                                    ┌─────────▼──────────┐
                                    │  Cloudflare R2      │
                                    │  (image URLs)       │
                                    └────────────────────┘
```

**Why bot state is in the database (not memory):**
Vercel runs multiple serverless instances — an in-memory `Map` would reset between requests. Bot state (`IDLE/BROWSING`, current category, pagination page) is stored in the `Conversation` table so it persists across any number of server instances.

---

## 💰 Cost Considerations

| Service | Free Tier | Cost After |
|---|---|---|
| Vercel | 100GB bandwidth, unlimited deployments | Hobby: free |
| Neon PostgreSQL | 0.5GB, 1 project | Free for small shops |
| Cloudflare R2 | 10GB storage, 10M reads/month | $0.015/GB storage |
| Meta WhatsApp API | 1000 free conversations/month | ~₹0.58 per business-initiated conversation |

> Meta charges **per conversation window (24h)**, not per message/image. So sending 15 product images in one conversation = 1 conversation charge.

---

## 🛠️ Useful Scripts

```bash
# List all users in DB
node scripts/list-users.js

# Make a user admin
node scripts/make-admin.js user@email.com

# Reset a user's password
node scripts/reset-password.js user@email.com newpassword123

# Open Prisma Studio (visual DB browser)
npx prisma studio
```
