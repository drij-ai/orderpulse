export function analyzeStock(stock) {
  const { symbol, name, sector, basePrice, oiChangePct, candles } = stock;

  const firstOpen = candles[0].open;
  const lastCandle = candles[candles.length - 1];
  const ltp = Number(lastCandle.close.toFixed(2));

  // Percentage change vs basePrice and intraday vs first open
  const changePct = Number((((ltp - basePrice) / basePrice) * 100).toFixed(2));
  const intradayPct = Number((((ltp - firstOpen) / firstOpen) * 100).toFixed(2));

  // Session high and low across all candles
  const highs = candles.map((c) => c.high);
  const lows = candles.map((c) => c.low);
  const sessionHigh = Math.max(...highs);
  const sessionLow = Math.min(...lows);

  const isBullish = changePct >= 0;
  const buildUp = isBullish ? "LONG BUILD-UP" : "SHORT BUILD-UP";

  // Find candidate Order Block candle before a sharp impulse move
  let obCandle = candles[Math.max(0, candles.length - 4)];
  for (let i = candles.length - 2; i >= 1; i--) {
    const prev = candles[i - 1];
    const curr = candles[i];
    const movePct = ((curr.close - prev.open) / prev.open) * 100;

    if (isBullish && prev.close < prev.open && movePct > 0.6) {
      obCandle = prev;
      break;
    }
    if (!isBullish && prev.close > prev.open && movePct < -0.6) {
      obCandle = prev;
      break;
    }
  }

  const zoneLow = Number(obCandle.low.toFixed(2));
  const zoneHigh = Number(obCandle.high.toFixed(2));

  // Support (S1, S2) and Resistance (R1, R2, R3) levels
  const range = sessionHigh - sessionLow;
  const r1 = Number((sessionHigh - range * 0.15).toFixed(2));
  const r2 = Number(sessionHigh.toFixed(2));
  const r3 = Number((sessionHigh + range * 0.25).toFixed(2));

  const s1 = Number((sessionLow + range * 0.2).toFixed(2));
  const s2 = Number(sessionLow.toFixed(2));

  // Simple Risk-Reward ratio estimate
  const risk = Math.max(0.5, Math.abs(ltp - (isBullish ? s1 : r1)));
  const reward = Math.max(1.0, Math.abs((isBullish ? r2 : s2) - ltp));
  const rrRatio = `1:${Math.max(1.2, Number((reward / risk).toFixed(1)))}`;

  const strengthScore = Number(
    (Math.abs(changePct) * 20 + Math.abs(oiChangePct) * 8).toFixed(1)
  );

  return {
    symbol,
    name,
    sector,
    side: isBullish ? "bull" : "bear",
    buildUp,
    ltp,
    changePct,
    intradayPct,
    oiChangePct,
    strengthScore,
    orderBlock: {
      type: isBullish ? "BULLISH_OB" : "BEARISH_OB",
      zoneLow,
      zoneHigh,
      label: `${zoneLow} - ${zoneHigh}`
    },
    levels: { r1, r2, r3, s1, s2 },
    rrRatio,
    sparkline: candles.map((c) => c.close)
  };
}

export function getScannerSnapshot(stocks, { side = "all", search = "" } = {}) {
  const analyzed = stocks
    .map(analyzeStock)
    .sort((a, b) => b.strengthScore - a.strengthScore);

  const query = search.trim().toLowerCase();

  const results = analyzed.filter((item) => {
    const matchesSide = side === "all" || item.side === side;
    const matchesSearch =
      !query ||
      item.symbol.toLowerCase().includes(query) ||
      item.name.toLowerCase().includes(query) ||
      item.sector.toLowerCase().includes(query);
    return matchesSide && matchesSearch;
  });

  const topBullish = analyzed.filter((item) => item.side === "bull");
  const topBearish = analyzed.filter((item) => item.side === "bear");

  const sectorMap = new Map();
  for (const item of analyzed) {
    const prev = sectorMap.get(item.sector) || {
      sector: item.sector,
      totalChange: 0,
      count: 0
    };
    prev.totalChange += item.changePct;
    prev.count += 1;
    sectorMap.set(item.sector, prev);
  }

  const sectors = Array.from(sectorMap.values())
    .map((entry) => ({
      sector: entry.sector,
      avgChangePct: Number((entry.totalChange / entry.count).toFixed(2)),
      stockCount: entry.count
    }))
    .sort((a, b) => b.avgChangePct - a.avgChangePct);

  return {
    marketStatus: "Market open",
    updatedAt: new Date().toISOString(),
    counts: {
      total: analyzed.length,
      bullish: topBullish.length,
      bearish: topBearish.length
    },
    topBullish,
    topBearish,
    sectors,
    results
  };
}