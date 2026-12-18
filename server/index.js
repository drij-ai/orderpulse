import dotenv from "dotenv";
import path from "path";
import { fileURLToPath } from "url";
import express from "express";
import cors from "cors";
import crypto from "crypto";
import { getLiveMarketUniverse } from "./services/liveMarketService.js";
import {
  filterTrades,
  getJournalAnalytics,
  normalizeUserEmail,
  getTradeOwnerEmail
} from "./services/journalEngine.js";
import {
  initDatabaseStore,
  getStorageMode,
  loadStore,
  saveStore,
  runBacktest,
  getHomeOverview
} from "./services/storeEngine.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
dotenv.config({ path: path.join(__dirname, ".env") });

const app = express();
app.set("trust proxy", 1);
const PORT = Number(process.env.PORT) || 5000;

const ALLOWED_ORIGINS = String(process.env.CORS_ORIGINS || "")
  .split(",")
  .map((o) => o.trim())
  .filter(Boolean);

app.use(
  cors({
    origin(origin, callback) {
      if (!origin || ALLOWED_ORIGINS.length === 0 || ALLOWED_ORIGINS.includes(origin)) {
        return callback(null, true);
      }
      return callback(new Error("Origin not allowed by CORS policy"));
    }
  })
);
app.use(express.json({ limit: "256kb" }));

// Persistent store (PostgreSQL when DATABASE_URL is configured, local store.json fallback)
await initDatabaseStore();
let store = loadStore();

// Lightweight in-memory rate limiter for auth endpoints
const rateBuckets = new Map();

function checkRateLimit(key, maxRequests, windowMs) {
  const now = Date.now();
  const bucket = rateBuckets.get(key);
  if (!bucket || now > bucket.resetAt) {
    rateBuckets.set(key, { count: 1, resetAt: now + windowMs });
    return { allowed: true, retryAfterSec: 0 };
  }
  if (bucket.count >= maxRequests) {
    return {
      allowed: false,
      retryAfterSec: Math.max(1, Math.ceil((bucket.resetAt - now) / 1000))
    };
  }
  bucket.count += 1;
  return { allowed: true, retryAfterSec: 0 };
}

function getClientIp(req) {
  const forwarded = String(req.headers["x-forwarded-for"] || "").split(",")[0].trim();
  return forwarded || req.ip || "unknown";
}

function safeEqualStrings(a, b) {
  const bufA = Buffer.from(String(a));
  const bufB = Buffer.from(String(b));
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

// 1. Health Check
app.get("/api/health", (req, res) => {
  const storage = getStorageMode();
  res.status(200).json({
    status: "ok",
    service: "OrderPulse Backend",
    version: "2.1-live",
    storage,
    uptimeSec: Math.floor(process.uptime()),
    counts: {
      trades: Array.isArray(store?.trades) ? store.trades.length : 0,
      communityPosts: Array.isArray(store?.communityPosts) ? store.communityPosts.length : 0
    },
    timestamp: new Date().toISOString()
  });
});

// 1B. Email OTP Authentication (Brevo HTTPS API)
const otpStore = new Map();

function getBrevoConfig() {
  const apiKey = (process.env.BREVO_API_KEY || "").trim();
  const senderEmail = (process.env.MAIL_FROM_EMAIL || "").trim();
  const senderName = (process.env.MAIL_FROM_NAME || "OrderPulse Terminal").trim();

  if (!apiKey || !senderEmail) {
    return null;
  }

  return { apiKey, senderEmail, senderName };
}

async function sendBrevoOtpEmail({ apiKey, senderEmail, senderName }, toEmail, otp) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 12000);

  try {
    const response = await fetch("https://api.brevo.com/v3/smtp/email", {
      method: "POST",
      headers: {
        "api-key": apiKey,
        "Content-Type": "application/json",
        Accept: "application/json"
      },
      signal: controller.signal,
      body: JSON.stringify({
        sender: { name: senderName, email: senderEmail },
        to: [{ email: toEmail }],
        subject: `${otp} is your OrderPulse sign-in verification code`,
        textContent: `Your 6-digit OrderPulse login OTP is ${otp}. Valid for 5 minutes.`,
        htmlContent: `<div style="font-family:Inter,Arial,sans-serif;max-width:460px;margin:auto;padding:24px;background:#090b10;color:#f3f4f6;border-radius:12px;border:1px solid #1e2433;">
          <div style="font-size:11px;font-weight:700;color:#7c69ef;letter-spacing:1.2px;text-transform:uppercase;">OrderPulse Terminal</div>
          <h2 style="margin:8px 0 10px;font-size:20px;">Verify your sign-in</h2>
          <p style="margin:0 0 16px;color:#9ca3af;font-size:14px;">Enter this 6-digit code to access your F&amp;O Liquidity &amp; Order Block desk:</p>
          <div style="font-size:32px;font-weight:800;letter-spacing:8px;color:#ffffff;background:#131722;padding:14px 18px;border-radius:10px;text-align:center;">${otp}</div>
          <p style="margin:16px 0 0;font-size:12px;color:#6b7280;">Valid for 5 minutes. Never share this code with anyone.</p>
        </div>`
      })
    });

    if (!response.ok) {
      const details = await response.text();
      throw new Error(`Brevo API error (${response.status}): ${details}`);
    }
  } finally {
    clearTimeout(timer);
  }
}

app.post("/api/auth/send-otp", async (req, res) => {
  const rawEmail = String(req.body?.email || "").trim().toLowerCase();
  const clientIp = getClientIp(req);

  try {
    if (!rawEmail || rawEmail.length > 160 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(rawEmail)) {
      return res.status(400).json({ error: "Please enter a valid email address." });
    }

    const ipLimit = checkRateLimit(`send-otp:ip:${clientIp}`, 10, 10 * 60 * 1000);
    if (!ipLimit.allowed) {
      return res.status(429).json({
        error: `Too many OTP requests. Try again in ${ipLimit.retryAfterSec}s.`
      });
    }

    const emailLimit = checkRateLimit(`send-otp:email:${rawEmail}`, 3, 5 * 60 * 1000);
    if (!emailLimit.allowed) {
      return res.status(429).json({
        error: `Please wait ${emailLimit.retryAfterSec}s before requesting another code.`
      });
    }

    const brevoConfig = getBrevoConfig();
    if (!brevoConfig) {
      return res.status(503).json({
        error: "Email OTP service not configured. Set BREVO_API_KEY and MAIL_FROM_EMAIL."
      });
    }

    const otp = String(crypto.randomInt(100000, 1000000));
    const expiresAt = Date.now() + 5 * 60 * 1000;
    otpStore.set(rawEmail, { otp, expiresAt, attempts: 0 });

    await sendBrevoOtpEmail(brevoConfig, rawEmail, otp);

    return res.json({
      ok: true,
      message: `6-digit OTP sent to ${rawEmail}. Check your inbox (or Spam folder).`
    });
  } catch (err) {
    otpStore.delete(rawEmail);
    console.error("Send OTP error:", err);
    return res.status(500).json({
      error: "Failed to deliver OTP email. Verify BREVO_API_KEY and sender verification."
    });
  }
});

app.post("/api/auth/verify-otp", (req, res) => {
  const rawEmail = String(req.body?.email || "").trim().toLowerCase();
  const code = String(req.body?.otp || "").trim();
  const clientIp = getClientIp(req);

  if (!rawEmail || !/^\d{6}$/.test(code)) {
    return res.status(400).json({ error: "Valid email and 6-digit OTP are required." });
  }

  const verifyLimit = checkRateLimit(`verify-otp:ip:${clientIp}`, 20, 10 * 60 * 1000);
  if (!verifyLimit.allowed) {
    return res.status(429).json({
      error: `Too many verification attempts. Try again in ${verifyLimit.retryAfterSec}s.`
    });
  }

  const record = otpStore.get(rawEmail);
  if (!record || Date.now() > record.expiresAt) {
    otpStore.delete(rawEmail);
    return res.status(400).json({ error: "OTP expired or invalid. Please request a new code." });
  }

  if (record.attempts >= 5) {
    otpStore.delete(rawEmail);
    return res.status(429).json({ error: "Maximum OTP attempts exceeded. Request a new code." });
  }

  if (!safeEqualStrings(record.otp, code)) {
    record.attempts += 1;
    return res.status(401).json({ error: "Incorrect OTP code." });
  }

  otpStore.delete(rawEmail);
  const rawName =
    rawEmail
      .split("@")[0]
      .replace(/[^a-zA-Z]/g, " ")
      .trim()
      .split(/\s+/)[0]
      ?.slice(0, 20) || "Trader";
  const formattedName = rawName.charAt(0).toUpperCase() + rawName.slice(1).toLowerCase();
  const token = crypto.randomBytes(24).toString("hex");

  return res.json({
    ok: true,
    token,
    user: {
      email: rawEmail,
      name: formattedName
    }
  });
});

// Helper: Ranked Boards, Breadth Bar & Sector Flow Payload
function buildOrderBlockBoardPayload(stocks, session, source, updatedAt) {
  const activeStocks = stocks.filter((s) => !s.isChoppy);
  const bullishBoard = activeStocks.filter((s) => s.side === "bull").slice(0, 8);
  const bearishBoard = activeStocks.filter((s) => s.side === "bear").slice(0, 8);

  const bullCount = stocks.filter((s) => s.changePct > 0).length;
  const bearCount = stocks.filter((s) => s.changePct < 0).length;
  const flatCount = Math.max(0, stocks.length - bullCount - bearCount);
  const total = Math.max(1, stocks.length);

  const sectorMap = new Map();
  for (const s of stocks) {
    const entry = sectorMap.get(s.sector) || {
      sector: s.sector,
      totalChange: 0,
      count: 0,
      bullish: 0,
      bearish: 0
    };
    entry.totalChange += s.changePct;
    entry.count += 1;
    if (s.changePct > 0) entry.bullish += 1;
    if (s.changePct < 0) entry.bearish += 1;
    sectorMap.set(s.sector, entry);
  }

  const sectors = Array.from(sectorMap.values())
    .map((item) => ({
      sector: item.sector,
      avgChangePct: Number((item.totalChange / Math.max(1, item.count)).toFixed(2)),
      bullish: item.bullish,
      bearish: item.bearish
    }))
    .sort((a, b) => Math.abs(b.avgChangePct) - Math.abs(a.avgChangePct));

  return {
    marketStatus: session.label,
    isMarketOpen: session.isOpen,
    feedSource: source,
    updatedAt,
    breadth: {
      bullishCount: bullCount,
      bearishCount: bearCount,
      flatCount,
      bullishPct: Math.round((bullCount / total) * 100),
      bearishPct: Math.round((bearCount / total) * 100),
      totalSymbols: stocks.length
    },
    bullishBoard,
    bearishBoard,
    sectors
  };
}

// 2. Home Dashboard Overview
app.get("/api/market/overview", async (req, res) => {
  try {
    const force = req.query.force === "1";
    const userEmail = normalizeUserEmail(req.query.userEmail);
    const { stocks, source, updatedAt, session } = await getLiveMarketUniverse(force);
    const baseOverview = getHomeOverview(stocks, store, userEmail);
    const board = buildOrderBlockBoardPayload(stocks, session, source, updatedAt);

    res.json({
      ...baseOverview,
      ...board
    });
  } catch (err) {
    console.error("Overview live error:", err);
    res.status(500).json({ error: "Failed to build live market overview." });
  }
});

// 3. Stock Detail & Order Block Levels (Popup Chart Data)
app.get("/api/stocks/:symbol/detail", async (req, res) => {
  try {
    const symbol = String(req.params.symbol || "").toUpperCase().trim();
    const { stocks, updatedAt, session } = await getLiveMarketUniverse(false);
    const stock = stocks.find((item) => item.symbol === symbol);

    if (!stock) {
      return res.status(404).json({ error: `Stock '${symbol}' not found` });
    }

    res.json({
      ...stock,
      marketStatus: session.label,
      updatedAt
    });
  } catch (err) {
    console.error("Stock detail error:", err);
    res.status(500).json({ error: "Failed to fetch stock detail." });
  }
});

// 4. Order Block Scanner
app.get("/api/scanner/order-blocks", async (req, res) => {
  try {
    const { side = "all", search = "", force = "0" } = req.query;
    const { stocks, source, updatedAt, session } = await getLiveMarketUniverse(force === "1");

    const q = String(search).trim().toLowerCase();
    const filtered = stocks.filter((item) => {
      if (side === "bull" && item.side !== "bull") return false;
      if (side === "bear" && item.side !== "bear") return false;
      if (
        q &&
        !item.symbol.toLowerCase().includes(q) &&
        !item.sector.toLowerCase().includes(q) &&
        !item.orderBlock.type.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });

    const board = buildOrderBlockBoardPayload(stocks, session, source, updatedAt);

    res.json({
      ...board,
      results: filtered,
      count: filtered.length
    });
  } catch (err) {
    console.error("Scanner live error:", err);
    res.status(500).json({ error: "Failed to run live Order Block scanner." });
  }
});

// 4B. Live Market Tick Feed
app.get("/api/market/live-tick", async (req, res) => {
  try {
    const { stocks, source, updatedAt, session } = await getLiveMarketUniverse(false);
    res.json({
      ok: true,
      marketStatus: session.label,
      feedSource: source,
      updatedAt,
      ticks: stocks.map((s) => ({
        symbol: s.symbol,
        ltp: s.ltp,
        changePct: s.changePct,
        oiChangePct: s.oiChangePct,
        rank: s.rank,
        rankDelta: s.rankDelta
      }))
    });
  } catch {
    res.status(500).json({ error: "Live tick unavailable." });
  }
});

// 5. Strategy Backtester
app.post("/api/backtest/run", (req, res) => {
  const result = runBacktest(req.body || {});
  res.json(result);
});

// 6. Trading Journal (List, Add, Delete, Analytics - Isolated per userEmail)
app.get("/api/trades", (req, res) => {
  const { side = "All", setup = "All", symbol = "", userEmail = "guest" } = req.query;
  const filtered = filterTrades(store.trades, { side, setup, symbol, userEmail });
  res.json({ trades: filtered, count: filtered.length, userEmail: normalizeUserEmail(userEmail) });
});

app.post("/api/trades", (req, res) => {
  const {
    date,
    symbol,
    side,
    qty,
    entry,
    exit,
    setup = "Order Block",
    tags = [],
    userEmail = "guest"
  } = req.body || {};

  const numQty = Number(qty);
  const numEntry = Number(entry);
  const numExit = Number(exit);

  if (!symbol || !side || !Number.isFinite(numQty) || !Number.isFinite(numEntry) || !Number.isFinite(numExit)) {
    return res.status(400).json({
      error: "Valid symbol, side, qty, entry, and exit are required"
    });
  }

  if (numQty <= 0 || numEntry <= 0 || numExit <= 0) {
    return res.status(400).json({
      error: "qty, entry, and exit must be greater than zero"
    });
  }

  const newTrade = {
    id: store.trades.length > 0 ? Math.max(...store.trades.map((t) => Number(t.id) || 0)) + 1 : 1,
    userEmail: normalizeUserEmail(userEmail),
    date: String(date || new Date().toISOString().slice(0, 10)).slice(0, 10),
    symbol: String(symbol).toUpperCase().trim().slice(0, 24),
    side: side === "Short" ? "Short" : "Long",
    qty: numQty,
    entry: numEntry,
    exit: numExit,
    setup: String(setup || "Order Block").trim().slice(0, 40),
    tags: Array.isArray(tags) ? tags.slice(0, 8).map((t) => String(t).slice(0, 32)) : []
  };

  store.trades.unshift(newTrade);
  saveStore(store);
  res.status(201).json({ trade: newTrade });
});

app.delete("/api/trades/:id", (req, res) => {
  const id = Number(req.params.id);
  const owner = normalizeUserEmail(req.query.userEmail || req.body?.userEmail);
  const before = store.trades.length;
  store.trades = store.trades.filter(
    (t) => !(Number(t.id) === id && getTradeOwnerEmail(t) === owner)
  );

  if (store.trades.length === before) {
    return res.status(404).json({ error: "Trade not found for this user" });
  }

  saveStore(store);
  res.json({ deletedId: id, userEmail: owner });
});

app.get("/api/journal/analytics", (req, res) => {
  const userEmail = normalizeUserEmail(req.query.userEmail);
  const analytics = getJournalAnalytics(store.trades, userEmail);
  res.json(analytics);
});

// 7. Community Setups & Discussions
app.get("/api/community/posts", (req, res) => {
  const { side = "all", search = "" } = req.query;
  const q = String(search).trim().toLowerCase();

  const filtered = store.communityPosts.filter((post) => {
    if (side !== "all" && post.side !== side) return false;
    if (
      q &&
      !post.symbol.toLowerCase().includes(q) &&
      !post.title.toLowerCase().includes(q) &&
      !post.author.toLowerCase().includes(q)
    ) {
      return false;
    }
    return true;
  });

  res.json({ posts: filtered, count: filtered.length });
});

app.post("/api/community/posts", (req, res) => {
  const {
    author = "Trader",
    handle = "@trader_fo",
    symbol,
    side = "bull",
    setup = "Order Block",
    zone = "-",
    title,
    notes = ""
  } = req.body || {};

  if (!symbol || !title || !String(symbol).trim() || !String(title).trim()) {
    return res.status(400).json({ error: "symbol and title are required" });
  }

  const newPost = {
    id:
      store.communityPosts.length > 0
        ? Math.max(...store.communityPosts.map((p) => Number(p.id) || 0)) + 1
        : 1,
    author: String(author).trim().slice(0, 40) || "Trader",
    handle: String(handle).trim().slice(0, 32) || "@trader_fo",
    symbol: String(symbol).toUpperCase().trim().slice(0, 24),
    side: side === "bear" ? "bear" : "bull",
    setup: String(setup || "Order Block").trim().slice(0, 40),
    zone: String(zone).trim().slice(0, 40) || "-",
    title: String(title).trim().slice(0, 140),
    notes: String(notes).trim().slice(0, 1000),
    likes: 1,
    likedByUser: true,
    createdAt: new Date().toISOString().slice(0, 16).replace("T", " "),
    comments: []
  };

  store.communityPosts.unshift(newPost);
  saveStore(store);
  res.status(201).json({ post: newPost });
});

app.post("/api/community/posts/:id/like", (req, res) => {
  const id = Number(req.params.id);
  const post = store.communityPosts.find((p) => Number(p.id) === id);

  if (!post) {
    return res.status(404).json({ error: "Post not found" });
  }

  post.likedByUser = !post.likedByUser;
  post.likes = Math.max(0, Number(post.likes || 0) + (post.likedByUser ? 1 : -1));
  saveStore(store);
  res.json({ post });
});

app.post("/api/community/posts/:id/comments", (req, res) => {
  const id = Number(req.params.id);
  const { author = "Trader", text } = req.body || {};
  const post = store.communityPosts.find((p) => Number(p.id) === id);

  if (!post) {
    return res.status(404).json({ error: "Post not found" });
  }
  if (!text || !String(text).trim()) {
    return res.status(400).json({ error: "Comment text is required" });
  }

  const comment = {
    id: Date.now(),
    author: String(author).trim().slice(0, 40) || "Trader",
    text: String(text).trim().slice(0, 500),
    time: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })
  };

  post.comments.push(comment);
  saveStore(store);
  res.status(201).json({ comment, post });
});

// 8. Feedback System
app.get("/api/feedback", (req, res) => {
  res.json({ feedback: store.feedback, count: store.feedback.length });
});

app.post("/api/feedback", (req, res) => {
  const { author = "Trader", category = "Feature Request", rating = 5, message } = req.body || {};

  if (!message || !String(message).trim()) {
    return res.status(400).json({ error: "Feedback message is required" });
  }

  const entry = {
    id:
      store.feedback.length > 0
        ? Math.max(...store.feedback.map((f) => Number(f.id) || 0)) + 1
        : 1,
    author: String(author).trim().slice(0, 40) || "Trader",
    category: String(category || "Feature Request").trim().slice(0, 40),
    rating: Math.max(1, Math.min(5, Number(rating) || 5)),
    message: String(message).trim().slice(0, 1000),
    createdAt: new Date().toISOString().slice(0, 10)
  };

  store.feedback.unshift(entry);
  saveStore(store);
  res.status(201).json({ entry });
});

// Global error handler
app.use((err, req, res, _next) => {
  if (err?.message === "Origin not allowed by CORS policy") {
    return res.status(403).json({ error: err.message });
  }
  console.error("Unhandled server error:", err);
  return res.status(500).json({ error: "Internal server error" });
});

app.listen(PORT, () => {
  console.log(`OrderPulse v2.1 live server running on http://localhost:${PORT}`);
});
