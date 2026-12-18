# OrderPulse — NSE F&O Order Block & Liquidity Terminal

![OrderPulse CI](https://github.com/drij-ai/orderpulse/actions/workflows/ci.yml/badge.svg)

A full-stack NSE F&O market scanner and trading desk built with **React + Vite**, **Node.js + Express**, **Angel One SmartAPI**, **Yahoo Finance 15m charts**, **PostgreSQL** (with local JSON fallback), and **Brevo Email OTP** authentication.

---

## Architecture

```mermaid
flowchart TB
    Client["React + Vite Client<br/>• Landing & Sign-In UI<br/>• Order Block Scanner<br/>• Candlestick OB Charts<br/>• Per-User Journal"]
    API["Node.js + Express API<br/>• /api/auth (Brevo OTP)<br/>• /api/market & /api/scanner<br/>• /api/trades & analytics<br/>• /api/community & feedback"]
    Market["Market Data Engine<br/>• Angel One SmartAPI (10s)<br/>• Yahoo Finance 15m (45s)<br/>• Safe Synthetic Fallback"]
    Storage["Storage Engine<br/>• PostgreSQL (app_state_store)<br/>• Local server/data/store.json<br/>  (automatic fallback)"]
    Auth["Auth Email Delivery<br/>• Brevo Transactional HTTPS API<br/>• IP & Email Rate Limiting"]

    Client <-->|"HTTPS / JSON<br/>6s polling · ?force=1 scan"| API
    API --> Market
    API --> Storage
    API --> Auth
