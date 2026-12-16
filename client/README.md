# OrderPulse

Institutional-style NSE F&O Order Block scanner, liquidity zone viewer, per-user trading journal, community setup board, and strategy backtester built with React, Vite, Node.js, and Express.

## Features
- **Order Block & Liquidity Scanner:** Ranks bullish/bearish setups, sector breadth, and demand/supply zones.
- **Per-User Trading Journal:** Isolates trade entries by email with setup/tag breakdowns and analytics.
- **Email OTP Sign-In:** 6-digit one-time passcode flow with rate limiting and attempt caps.
- **Strategy Backtester & Community:** Simulate custom capital/R:R rules and share trade setups.
- **Persistent Storage:** Syncs application state with PostgreSQL (`DATABASE_URL`) with automatic local JSON fallback.

## Project Structure
- `client/` — React + Vite frontend (`services/api.js`, views, responsive sidebar & mobile drawer)
- `server/` — Express REST API, market/journal/store engines, and SMTP OTP handler

## Local Setup
1. **Backend:**
   ```bash
   cd server
   npm install
   cp .env.example .env
   npm run dev





  