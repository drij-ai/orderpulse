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
