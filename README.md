# OrderPulse — NSE F&O Order Block & Liquidity Terminal

OrderPulse is a full-stack institutional-style NSE F&O market scanner and trading desk built with **React + Vite**, **Node.js + Express**, **Angel One SmartAPI**, **Yahoo Finance 15m charts**, **PostgreSQL** (with local JSON fallback), and **Brevo Email OTP** authentication.

---

## Architecture

```text
+--------------------------+        HTTPS / JSON        +-------------------------------+
|  React + Vite Client     | <------------------------> |  Node.js + Express API        |
|  - Landing & Sign-In UI  |   6s Live Tick Polling     |  - /api/auth (Brevo OTP)      |
|  - Order Block Scanner   |   ?force=1 Instant Scan    |  - /api/market & /api/scanner |
|  - Candlestick OB Charts |                            |  - /api/trades & analytics    |
|  - Per-User Journal      |                            |  - /api/community & feedback  |
+--------------------------+                            +---------------+---------------+
                                                                        |
                        +-----------------------------------------------+----------------------------------+
                        |                                               |                                  |
                        v                                               v                                  v
        +-------------------------------+             +---------------------------------+    +--------------------------+
        |  Market Data Engine           |             |  Storage Engine                 |    |  Auth Email Delivery     |
        |  - Angel One SmartAPI (10s)   |             |  - PostgreSQL (app_state_store) |    |  - Brevo Transactional   |
        |  - Yahoo Finance 15m (45s)    |             |  - Local server/data/store.json |    |    HTTPS Email API       |
        |  - Safe Synthetic Fallback    |             |    automatic fallback           |    |  - IP & Email Rate Limit |
        +-------------------------------+             +---------------------------------+    +--------------------------+
```

---

## Key Features

- **Real-Time Order Block & Liquidity Scanner**:
  - Two-tier backend caching: **10-second** batch quote refresh from Angel One SmartAPI + **45-second** 15-minute OHLC candle refresh from Yahoo Finance (with safe fallback candles if upstream feeds are unavailable).
  - Filters out choppy low-momentum names, ranks directional movers by strength score, tracks rank deltas (`▲` / `▼`), and computes Market Breadth & Sector Flow.
- **Interactive 15m Candlestick + Order Block Charts**:
  - Custom responsive SVG OHLC Candlestick chart inside stock detail popups showing shaded Demand (`BULLISH_OB`) / Supply (`BEARISH_OB`) boxes, dashed Support, Resistance, and Liquidity Sweep lines, and hover crosshairs.
- **Auto-Triggered Real-Time Alerts**:
  - 6-second live polling detects fresh `#1` rank jumps and strong directional breakouts, firing visual row flashes, optional audio chimes, and live alert feed entries.
- **Multi-User Passwordless Email OTP Auth**:
  - 6-digit OTP sign-in delivered via Brevo HTTPS API with IP/email rate limiting, attempt caps, and timing-safe code verification.
- **Per-User Isolated Trading Journal & 90-Day Heatmap**:
  - Trades, setup stats, weekday stats, habit tags, and a 90-day Daily P&L Calendar Heatmap isolated per signed-in `userEmail`.
- **Strategy Backtester, Community Feed & Dark/Light Themes**:
  - Equity curve simulation, trader setup discussions, feedback board, and split-scroll dark/light terminal UI.

---

## Tech Stack

| Layer | Technologies |
| :--- | :--- |
| **Frontend** | React 19, Vite 8, Lucide Icons, Custom Responsive CSS (`index.css`) |
| **Backend** | Node.js (ESM), Express 4, `cors`, `dotenv`, `pg` |
| **Market Data** | Angel One SmartAPI (TOTP + Batch Quote API), Yahoo Finance 15m Chart API |
| **Auth / Email** | Brevo Transactional Email HTTPS API, Crypto OTP & Rate Limiter |
| **Persistence** | PostgreSQL (`DATABASE_URL`) with automatic `server/data/store.json` fallback |

---

## Local Setup

### 1. Backend (`server/`)
```bash
cd server
npm install
cp .env.example .env
```
Edit `server/.env` with your credentials (leave `DATABASE_URL` empty to use local `server/data/store.json`, and configure `BREVO_API_KEY` + `MAIL_FROM_EMAIL` for Email OTP):
```bash
npm run dev
```
The API server starts on `http://localhost:5000`.

### 2. Frontend (`client/`)
```bash
cd client
npm install
cp .env.example .env
npm run dev
```
Open the Vite URL shown in the terminal (default `http://localhost:5173`).

---

## Render Deployment

1. **Git Safety**: Ensure `server/.env` is untracked (`git rm --cached server/.env`) and never committed.
2. **Backend Web Service (`server/`)**:
   - **Root Directory**: `server`
   - **Build Command**: `npm install`
   - **Start Command**: `npm start`
   - **Environment Variables**: `NODE_ENV=production`, `CORS_ORIGINS`, `DATABASE_URL`, `BREVO_API_KEY`, `MAIL_FROM_EMAIL`, `MAIL_FROM_NAME`, `ANGEL_API_KEY`, `ANGEL_CLIENT_CODE`, `ANGEL_PIN`, `ANGEL_TOTP_SECRET`
3. **Frontend Static Site (`client/`)**:
   - **Root Directory**: `client`
   - **Build Command**: `npm install && npm run build`
   - **Publish Directory**: `dist`
   - **Environment Variable**: `VITE_API_URL=https://<your-backend-service>.onrender.com/api`
