import { fetchNormalizedAngelQuotes, hasAngelCredentials } from "./angelOneService.js";

const NSE_FNO_SYMBOLS = [
  { symbol: "SBIN", yahoo: "SBIN.NS", angelToken: "3045", sector: "PSU Bank", lotSize: 750, fallbackPrice: 842.35 },
  { symbol: "AXISBANK", yahoo: "AXISBANK.NS", angelToken: "5900", sector: "Private Bank", lotSize: 625, fallbackPrice: 1168.4 },
  { symbol: "TITAN", yahoo: "TITAN.NS", angelToken: "3506", sector: "Consumer", lotSize: 175, fallbackPrice: 3412.8 },
  { symbol: "RELIANCE", yahoo: "RELIANCE.NS", angelToken: "2885", sector: "Energy", lotSize: 250, fallbackPrice: 1294.5 },
  { symbol: "ICICIBANK", yahoo: "ICICIBANK.NS", angelToken: "4963", sector: "Private Bank", lotSize: 700, fallbackPrice: 1318.2 },
  { symbol: "LT", yahoo: "LT.NS", angelToken: "11483", sector: "Infra", lotSize: 150, fallbackPrice: 3645.0 },
  { symbol: "BAJFINANCE", yahoo: "BAJFINANCE.NS", angelToken: "317", sector: "NBFC", lotSize: 125, fallbackPrice: 6890.5 },
  { symbol: "SUNPHARMA", yahoo: "SUNPHARMA.NS", angelToken: "3351", sector: "Pharma", lotSize: 350, fallbackPrice: 1812.6 },
  { symbol: "INFY", yahoo: "INFY.NS", angelToken: "1594", sector: "IT", lotSize: 400, fallbackPrice: 1604.2 },
  { symbol: "TCS", yahoo: "TCS.NS", angelToken: "11536", sector: "IT", lotSize: 175, fallbackPrice: 3918.0 },
  { symbol: "HDFCBANK", yahoo: "HDFCBANK.NS", angelToken: "1333", sector: "Private Bank", lotSize: 550, fallbackPrice: 1742.9 },
  { symbol: "KOTAKBANK", yahoo: "KOTAKBANK.NS", angelToken: "1922", sector: "Private Bank", lotSize: 400, fallbackPrice: 1785.4 },
  { symbol: "MARUTI", yahoo: "MARUTI.NS", angelToken: "10999", sector: "Auto", lotSize: 50, fallbackPrice: 11240.0 },
  { symbol: "TATAMOTORS", yahoo: "TATAMOTORS.NS", angelToken: "3456", sector: "Auto", lotSize: 550, fallbackPrice: 792.3 },
  { symbol: "WIPRO", yahoo: "WIPRO.NS", angelToken: "3787", sector: "IT", lotSize: 1500, fallbackPrice: 294.8 },
  { symbol: "TECHM", yahoo: "TECHM.NS", angelToken: "13538", sector: "IT", lotSize: 600, fallbackPrice: 1688.5 }
];

let cache = {
  fetchedAt: 0,
  chartFetchedAt: 0,
  baseList: null,
  liveSuccessCount: 0,
  stocks: null,
  previousRanks: new Map(),
  source: "boot"
};

let inFlightPromise = null;

const QUOTE_CACHE_TTL_MS = 10 * 1000; // 10s fast quote refresh (1 batch SmartAPI call)
const CHART_CACHE_TTL_MS = 45 * 1000; // 45s 15m chart refresh to protect Yahoo rate limits
const FALLBACK_YAHOO_TTL_MS = 15 * 1000; // 15s refresh when running without Angel One

export function getIndianMarketSessionStatus() {
  const now = new Date();
  const istString = now.toLocaleString("en-US", { timeZone: "Asia/Kolkata" });
  const ist = new Date(istString);
  const day = ist.getDay(); // 0 = Sun, 6 = Sat
  const minutes = ist.getHours() * 60 + ist.getMinutes();

  const isWeekday = day >= 1 && day <= 5;
  const isMarketHours = minutes >= 9 * 60 + 15 && minutes <= 15 * 60 + 30;

  if (isWeekday && isMarketHours) {
    return { isOpen: true, label: "Market open • Live NSE" };
  }
  return { isOpen: false, label: "Market closed • Last session" };
}

async function fetchYahooChart(item) {
  const url = `https://query1.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(
    item.yahoo
  )}?interval=15m&range=2d`;

  const res = await fetch(url, {
    signal: AbortSignal.timeout(8000),
    headers: {
      "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) OrderPulse/2.0"
    }
  });

  if (!res.ok) throw new Error(`Yahoo HTTP ${res.status}`);
  const json = await res.json();
  const result = json?.chart?.result?.[0];
  if (!result) throw new Error("Empty chart result");

  const meta = result.meta || {};
  const timestamps = result.timestamp || [];
  const quote = result.indicators?.quote?.[0] || {};

  const candles = [];
  for (let i = 0; i < timestamps.length; i++) {
    const o = quote.open?.[i];
    const h = quote.high?.[i];
    const l = quote.low?.[i];
    const c = quote.close?.[i];
    const v = quote.volume?.[i] || 0;
    if (o != null && h != null && l != null && c != null) {
      candles.push({
        time: new Date(timestamps[i] * 1000).toLocaleTimeString("en-IN", {
          timeZone: "Asia/Kolkata",
          hour: "2-digit",
          minute: "2-digit",
          hour12: false
        }),
        open: Number(o.toFixed(2)),
        high: Number(h.toFixed(2)),
        low: Number(l.toFixed(2)),
        close: Number(c.toFixed(2)),
        volume: Math.round(v)
      });
    }
  }

  const latestCandle = candles[candles.length - 1];
  const ltp = Number((meta.regularMarketPrice || latestCandle?.close || item.fallbackPrice).toFixed(2));
  const prevClose = Number(
    (meta.chartPreviousClose || meta.previousClose || candles[0]?.open || ltp).toFixed(2)
  );
  const changePct = prevClose > 0 ? Number((((ltp - prevClose) / prevClose) * 100).toFixed(2)) : 0;

  return {
    symbol: item.symbol,
    sector: item.sector,
    lotSize: item.lotSize,
    ltp,
    prevClose,
    changePct,
    dayHigh: Number((meta.regularMarketDayHigh || latestCandle?.high || ltp).toFixed(2)),
    dayLow: Number((meta.regularMarketDayLow || latestCandle?.low || ltp).toFixed(2)),
    volume: Number(meta.regularMarketVolume || latestCandle?.volume || 1250000),
    candles: candles.slice(-28),
    isLiveFeed: true
  };
}

function buildFallbackCandles(basePrice, finalLtp, seedOffset = 0) {
  const count = 20;
  const candles = [];
  let prevClose = basePrice;
  const startMinutes = 9 * 60 + 15;

  for (let i = 0; i < count; i++) {
    const progress = (i + 1) / count;
    const target = basePrice + (finalLtp - basePrice) * progress;
    const wave = Math.sin((i + 1 + seedOffset) * 1.15) * basePrice * 0.0022;
    const close = i === count - 1 ? finalLtp : Number((target + wave).toFixed(2));
    const open = Number(prevClose.toFixed(2));
    const spread = Math.max(0.4, Math.abs(close - open) * 0.45 + basePrice * 0.0012);
    const high = Number((Math.max(open, close) + spread).toFixed(2));
    const low = Number((Math.min(open, close) - spread * 0.9).toFixed(2));

    const totalMins = startMinutes + i * 15;
    const hh = String(Math.floor(totalMins / 60)).padStart(2, "0");
    const mm = String(totalMins % 60).padStart(2, "0");

    candles.push({
      time: `${hh}:${mm}`,
      open,
      high,
      low,
      close,
      volume: Math.round(75000 + Math.abs(Math.cos(i + seedOffset)) * 95000)
    });
    prevClose = close;
  }

  return candles;
}

function computeOrderBlockMetrics(stock) {
  const { ltp, changePct, candles, dayHigh, dayLow, realOiChangePct } = stock;
  const absMove = Math.abs(changePct);

  // Classify choppy vs directional (filtering out low-momentum chop)
  const isChoppy = absMove < 0.35;
  const side = changePct >= 0 ? "bull" : "bear";

  // Find origin candle from recent intraday swing for Order Block zone
  const recent = candles.length >= 6 ? candles.slice(-12) : [];
  let originCandle = null;

  if (recent.length > 0) {
    if (side === "bull") {
      // Last bearish candle before upward impulse
      for (let i = recent.length - 2; i >= 0; i--) {
        if (recent[i].close < recent[i].open) {
          originCandle = recent[i];
          break;
        }
      }
    } else {
      // Last bullish candle before downward impulse
      for (let i = recent.length - 2; i >= 0; i--) {
        if (recent[i].close > recent[i].open) {
          originCandle = recent[i];
          break;
        }
      }
    }
  }

  const obLow = originCandle
    ? Number(originCandle.low.toFixed(2))
    : Number((side === "bull" ? ltp * 0.992 : ltp * 1.004).toFixed(2));
  const obHigh = originCandle
    ? Number(originCandle.high.toFixed(2))
    : Number((side === "bull" ? ltp * 0.996 : ltp * 1.008).toFixed(2));

  const resistance = Number(Math.max(dayHigh, ltp * 1.007).toFixed(2));
  const support = Number(Math.min(dayLow, obLow * 0.996).toFixed(2));
  const liquidityLevel =
    side === "bull"
      ? Number((obLow * 0.995).toFixed(2))
      : Number((obHigh * 1.005).toFixed(2));

  const oiChangePct =
    typeof realOiChangePct === "number" && Number.isFinite(realOiChangePct) && realOiChangePct !== 0
      ? realOiChangePct
      : Number(((side === "bull" ? 1 : -1) * (2.4 + absMove * 3.1)).toFixed(2));

  const strengthScore = isChoppy
    ? 0
    : Math.min(99, Math.round(52 + absMove * 14 + Math.min(18, Math.abs(oiChangePct))));

  const risk = Math.max(0.5, Math.abs(ltp - liquidityLevel));
  const reward = Math.max(1.0, Math.abs((side === "bull" ? resistance : support) - ltp));
  const rrRatio = Number((reward / risk).toFixed(1));

  return {
    ...stock,
    side,
    isChoppy,
    strengthScore,
    oiChangePct,
    buildUp:
      side === "bull"
        ? oiChangePct >= 0
          ? "LONG BUILD-UP"
          : "SHORT COVERING"
        : oiChangePct <= 0
          ? "SHORT BUILD-UP"
          : "LONG UNWINDING",
    orderBlock: {
      type: side === "bull" ? "BULLISH_OB" : "BEARISH_OB",
      low: Math.min(obLow, obHigh),
      high: Math.max(obLow, obHigh),
      label: `${Math.min(obLow, obHigh).toFixed(2)} - ${Math.max(obLow, obHigh).toFixed(2)}`
    },
    levels: {
      resistance,
      support,
      liquidity: liquidityLevel,
      rrRatio: `1 : ${Math.max(1.4, Math.min(4.5, rrRatio))}`
    }
  };
}

async function applyAngelOneLiveQuotes(rawList) {
  try {
    const symbols = rawList.map((s) => s.symbol);
    const quoteMap = await fetchNormalizedAngelQuotes(symbols);
    if (!quoteMap || quoteMap.size === 0) {
      return { list: rawList, angelCount: 0 };
    }

    let angelCount = 0;
    const merged = rawList.map((item) => {
      const q = quoteMap.get(item.symbol);
      if (!q) return item;

      angelCount += 1;
      const updatedLtp = q.ltp ?? item.ltp;
      const updatedDayHigh = Math.max(item.dayHigh, updatedLtp, q.dayHigh ?? 0);
      const updatedDayLow = Math.min(item.dayLow, updatedLtp, q.dayLow > 0 ? q.dayLow : item.dayLow);

      return {
        ...item,
        ltp: updatedLtp,
        changePct: typeof q.changePct === "number" ? q.changePct : item.changePct,
        dayHigh: Number(updatedDayHigh.toFixed(2)),
        dayLow: Number(updatedDayLow.toFixed(2)),
        volume: q.volume ?? item.volume,
        realOiChangePct: q.oiChangePct,
        isLiveFeed: true
      };
    });

    return { list: merged, angelCount };
  } catch (err) {
    console.warn("Angel One SmartAPI fallback triggered:", err?.message || err);
    return { list: rawList, angelCount: 0 };
  }
}

async function fetchYahooBaseList() {
  const settled = await Promise.allSettled(NSE_FNO_SYMBOLS.map((item) => fetchYahooChart(item)));
  let liveSuccessCount = 0;

  const baseList = settled.map((res, idx) => {
    const meta = NSE_FNO_SYMBOLS[idx];
    if (res.status === "fulfilled") {
      liveSuccessCount += 1;
      return res.value;
    }

    // Fallback if a single symbol fails
    const drift = (idx % 2 === 0 ? 1 : -1) * (0.6 + (idx % 5) * 0.42);
    const ltp = Number((meta.fallbackPrice * (1 + drift / 100)).toFixed(2));
    const candles = buildFallbackCandles(meta.fallbackPrice, ltp, idx);
    const dayHigh = Math.max(ltp, ...candles.map((c) => c.high));
    const dayLow = Math.min(ltp, ...candles.map((c) => c.low));
    return {
      symbol: meta.symbol,
      sector: meta.sector,
      lotSize: meta.lotSize,
      ltp,
      prevClose: meta.fallbackPrice,
      changePct: Number(drift.toFixed(2)),
      dayHigh: Number(dayHigh.toFixed(2)),
      dayLow: Number(dayLow.toFixed(2)),
      volume: 1450000 + idx * 120000,
      candles,
      isLiveFeed: false
    };
  });

  return { baseList, liveSuccessCount };
}

function formatUpdatedAt(timestamp) {
  return new Date(timestamp).toLocaleTimeString("en-IN", {
    timeZone: "Asia/Kolkata",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit"
  });
}

export async function getLiveMarketUniverse(forceRefresh = false) {
  const now = Date.now();
  const activeQuoteTtl = hasAngelCredentials() ? QUOTE_CACHE_TTL_MS : FALLBACK_YAHOO_TTL_MS;

  if (!forceRefresh && cache.stocks && now - cache.fetchedAt < activeQuoteTtl) {
    return {
      stocks: cache.stocks,
      source: cache.source,
      updatedAt: formatUpdatedAt(cache.fetchedAt),
      session: getIndianMarketSessionStatus()
    };
  }

  if (inFlightPromise) {
    return inFlightPromise;
  }

  inFlightPromise = (async () => {
    const refreshTime = Date.now();
    const chartsFresh =
      !forceRefresh &&
      cache.baseList &&
      hasAngelCredentials() &&
      refreshTime - cache.chartFetchedAt < CHART_CACHE_TTL_MS;

    const { baseList, liveSuccessCount } = chartsFresh
      ? { baseList: cache.baseList, liveSuccessCount: cache.liveSuccessCount }
      : await fetchYahooBaseList();

    // Merge live Angel One SmartAPI quotes on top when available (falls back cleanly on any error)
    const { list: mergedList, angelCount } = await applyAngelOneLiveQuotes(baseList);

    const enriched = mergedList.map(computeOrderBlockMetrics);

    // Rank non-choppy stocks by strengthScore and track rank delta vs previous cycle
    const ranked = [...enriched].sort((a, b) => b.strengthScore - a.strengthScore);
    const nextRanks = new Map();

    ranked.forEach((stock, idx) => {
      const currentRank = idx + 1;
      const prevRank = cache.previousRanks.get(stock.symbol);
      stock.rank = currentRank;
      stock.rankDelta = prevRank ? prevRank - currentRank : 0;
      nextRanks.set(stock.symbol, currentRank);
    });

    let sourceLabel = "Fallback";
    if (angelCount > 0 && liveSuccessCount > 0) {
      sourceLabel = `Angel One SmartAPI (${angelCount}/${NSE_FNO_SYMBOLS.length}) + Yahoo Charts`;
    } else if (angelCount > 0) {
      sourceLabel = `Angel One SmartAPI (${angelCount}/${NSE_FNO_SYMBOLS.length})`;
    } else if (liveSuccessCount > 0) {
      sourceLabel = `Yahoo NSE Live (${liveSuccessCount}/${NSE_FNO_SYMBOLS.length})`;
    }

    cache = {
      fetchedAt: refreshTime,
      chartFetchedAt: chartsFresh ? cache.chartFetchedAt : refreshTime,
      baseList,
      liveSuccessCount,
      stocks: ranked,
      previousRanks: nextRanks,
      source: sourceLabel
    };

    return {
      stocks: ranked,
      source: cache.source,
      updatedAt: formatUpdatedAt(refreshTime),
      session: getIndianMarketSessionStatus()
    };
  })();

  try {
    return await inFlightPromise;
  } finally {
    inFlightPromise = null;
  }
}