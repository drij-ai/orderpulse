import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import pg from "pg";
import { INITIAL_TRADES } from "../data/tradesSeed.js";
import { INITIAL_COMMUNITY_POSTS, INITIAL_FEEDBACK } from "../data/extrasSeed.js";
import { getScannerSnapshot } from "./marketEngine.js";
import { getJournalAnalytics } from "./journalEngine.js";

const { Pool } = pg;

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const STORE_PATH = path.join(__dirname, "..", "data", "store.json");

let pool = null;
let dbReady = false;
let memoryCache = null;

function getDefaultStore() {
  return {
    trades: structuredClone(INITIAL_TRADES),
    communityPosts: structuredClone(INITIAL_COMMUNITY_POSTS),
    feedback: structuredClone(INITIAL_FEEDBACK)
  };
}

function getPool() {
  const connectionString = String(process.env.DATABASE_URL || "").trim();
  if (!connectionString) return null;

  if (!pool) {
    const needsSsl =
      connectionString.includes("sslmode=require") ||
      process.env.DB_SSL === "true" ||
      process.env.NODE_ENV === "production";

    pool = new Pool({
      connectionString,
      ssl: needsSsl ? { rejectUnauthorized: false } : false
    });
  }
  return pool;
}

function readLocalStore() {
  try {
    if (!fs.existsSync(STORE_PATH)) {
      const initial = getDefaultStore();
      writeLocalStore(initial);
      return initial;
    }
    const raw = fs.readFileSync(STORE_PATH, "utf-8");
    const parsed = JSON.parse(raw);
    return {
      trades: Array.isArray(parsed.trades) ? parsed.trades : structuredClone(INITIAL_TRADES),
      communityPosts: Array.isArray(parsed.communityPosts)
        ? parsed.communityPosts
        : structuredClone(INITIAL_COMMUNITY_POSTS),
      feedback: Array.isArray(parsed.feedback) ? parsed.feedback : structuredClone(INITIAL_FEEDBACK)
    };
  } catch {
    return getDefaultStore();
  }
}

function writeLocalStore(store) {
  try {
    fs.writeFileSync(STORE_PATH, JSON.stringify(store, null, 2), "utf-8");
  } catch (err) {
    console.error("Failed to persist store.json:", err.message);
  }
}

export async function initDatabaseStore() {
  const db = getPool();
  if (!db) {
    memoryCache = readLocalStore();
    return;
  }

  try {
    await db.query(`
      CREATE TABLE IF NOT EXISTS app_state_store (
        store_key TEXT PRIMARY KEY,
        payload JSONB NOT NULL,
        updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      );
    `);

    const existing = await db.query(
      "SELECT payload FROM app_state_store WHERE store_key = 'main_store'"
    );

    if (existing.rows.length > 0 && existing.rows[0].payload) {
      const p = existing.rows[0].payload;
      memoryCache = {
        trades: Array.isArray(p.trades) ? p.trades : structuredClone(INITIAL_TRADES),
        communityPosts: Array.isArray(p.communityPosts)
          ? p.communityPosts
          : structuredClone(INITIAL_COMMUNITY_POSTS),
        feedback: Array.isArray(p.feedback) ? p.feedback : structuredClone(INITIAL_FEEDBACK)
      };
    } else {
      const seed = readLocalStore();
      memoryCache = seed;
      await db.query(
        `INSERT INTO app_state_store (store_key, payload, updated_at)
         VALUES ('main_store', $1::jsonb, NOW())
         ON CONFLICT (store_key) DO UPDATE SET payload = EXCLUDED.payload, updated_at = NOW()`,
        [JSON.stringify(seed)]
      );
    }

    dbReady = true;
    console.log("OrderPulse PostgreSQL store connected and synced.");
  } catch (err) {
    console.error("PostgreSQL init failed, using local store.json fallback:", err.message);
    memoryCache = readLocalStore();
  }
}

export function getStorageMode() {
  return dbReady ? "postgresql" : "local-json";
}

export function loadStore() {
  if (memoryCache) {
    return memoryCache;
  }
  memoryCache = readLocalStore();
  return memoryCache;
}

export function saveStore(store) {
  memoryCache = store;
  writeLocalStore(store);

  const db = getPool();
  if (db && dbReady) {
    db.query(
      `INSERT INTO app_state_store (store_key, payload, updated_at)
       VALUES ('main_store', $1::jsonb, NOW())
       ON CONFLICT (store_key) DO UPDATE SET payload = EXCLUDED.payload, updated_at = NOW()`,
      [JSON.stringify(store)]
    ).catch((err) => {
      console.error("Failed to persist store to PostgreSQL:", err.message);
    });
  }
}

export function runBacktest({
  strategy = "BULLISH_OB",
  capital = 100000,
  riskPct = 1.5,
  rrTarget = 2.2,
  sampleTrades = 28
}) {
  const startCap = Math.max(10000, Number(capital) || 100000);
  const risk = Math.max(0.25, Math.min(10, Number(riskPct) || 1.5));
  const rr = Math.max(1, Math.min(6, Number(rrTarget) || 2.2));
  const total = Math.max(10, Math.min(100, Number(sampleTrades) || 28));

  const winRate =
    strategy === "BEARISH_OB" ? 60.7 : strategy === "BREAKOUT_OB" ? 58.5 : 64.3;

  const wins = Math.round((total * winRate) / 100);
  const losses = total - wins;
  const riskPerTrade = (startCap * risk) / 100;

  // Deterministic sequence for clean equity curve chart
  const equityCurve = [{ trade: 0, equity: startCap }];
  let currentEquity = startCap;
  let peakEquity = startCap;
  let maxDrawdownPct = 0;

  let winsLeft = wins;
  let lossesLeft = losses;

  for (let i = 1; i <= total; i++) {
    const winRatioLeft = winsLeft / Math.max(1, winsLeft + lossesLeft);
    const isWin =
      winsLeft > 0 && (lossesLeft === 0 || i % 3 !== 0 ? winRatioLeft >= 0.45 : false);

    if (isWin) {
      currentEquity += riskPerTrade * rr;
      winsLeft -= 1;
    } else {
      currentEquity -= riskPerTrade;
      lossesLeft -= 1;
    }

    currentEquity = Number(currentEquity.toFixed(2));
    if (currentEquity > peakEquity) peakEquity = currentEquity;
    const dd = ((peakEquity - currentEquity) / peakEquity) * 100;
    if (dd > maxDrawdownPct) maxDrawdownPct = dd;

    equityCurve.push({ trade: i, equity: currentEquity });
  }

  const netProfit = Number((currentEquity - startCap).toFixed(2));
  const roiPct = Number(((netProfit / startCap) * 100).toFixed(2));

  return {
    strategy,
    startCapital: startCap,
    finalCapital: currentEquity,
    netProfit,
    roiPct,
    winRate,
    totalTrades: total,
    wins,
    losses,
    maxDrawdownPct: Number(maxDrawdownPct.toFixed(2)),
    equityCurve
  };
}

function summarizeLiveStocks(stocks = []) {
  const safeList = Array.isArray(stocks) ? stocks : [];
  const bullish = safeList.filter((s) => s.side === "bull").length;
  const bearish = safeList.filter((s) => s.side === "bear").length;

  const sectorMap = new Map();
  for (const s of safeList) {
    const entry = sectorMap.get(s.sector) || {
      sector: s.sector || "General",
      totalChange: 0,
      stockCount: 0
    };
    entry.totalChange += Number(s.changePct) || 0;
    entry.stockCount += 1;
    sectorMap.set(s.sector, entry);
  }

  const sectors = Array.from(sectorMap.values()).map((item) => ({
    sector: item.sector,
    avgChangePct: Number((item.totalChange / Math.max(1, item.stockCount)).toFixed(2)),
    stockCount: item.stockCount
  }));

  const topBullish = [...safeList]
    .filter((s) => s.side === "bull" && !s.isChoppy)
    .sort((a, b) => (b.strengthScore || 0) - (a.strengthScore || 0))
    .slice(0, 6);

  const topBearish = [...safeList]
    .filter((s) => s.side === "bear" && !s.isChoppy)
    .sort((a, b) => (b.strengthScore || 0) - (a.strengthScore || 0))
    .slice(0, 6);

  return {
    counts: {
      total: safeList.length,
      bullish,
      bearish
    },
    sectors,
    topBullish,
    topBearish
  };
}

export function getHomeOverview(stockUniverse, store, userEmail = "guest") {
  let snapshot = null;
  const isLiveEnriched = Array.isArray(stockUniverse) && stockUniverse[0]?.orderBlock;

  if (isLiveEnriched) {
    snapshot = summarizeLiveStocks(stockUniverse);
  } else {
    try {
      snapshot = getScannerSnapshot(stockUniverse, { side: "all", search: "" });
    } catch {
      snapshot = summarizeLiveStocks(stockUniverse);
    }
  }

  const journal = getJournalAnalytics(store.trades, userEmail);
  const counts = snapshot.counts || { total: 0, bullish: 0, bearish: 0 };

  const marketBias =
    counts.bullish > counts.bearish
      ? "BULLISH BIAS"
      : counts.bearish > counts.bullish
      ? "BEARISH BIAS"
      : "BALANCED";

  return {
    marketStatus: snapshot.marketStatus || "Market open • Live NSE",
    marketBias,
    scannerCounts: counts,
    sectors: snapshot.sectors || [],
    topBullish: snapshot.topBullish || [],
    topBearish: snapshot.topBearish || [],
    journalOverview: journal.overview,
    topSetups: (journal.bySetup || []).slice(0, 3),
    recentCommunity: (store.communityPosts || []).slice(0, 3),
    communityCount: (store.communityPosts || []).length,
    feedbackCount: (store.feedback || []).length
  };
}