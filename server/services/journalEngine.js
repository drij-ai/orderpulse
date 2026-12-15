export function normalizeUserEmail(userEmail) {
  const cleaned = String(userEmail || "guest").trim().toLowerCase();
  return cleaned || "guest";
}

export function getTradeOwnerEmail(trade) {
  return normalizeUserEmail(trade?.userEmail || "guest");
}

export function calculateTradePnl(trade) {
  const { side, qty, entry, exit } = trade;
  const priceDiff = side === "Short" ? entry - exit : exit - entry;
  const pnl = Number((priceDiff * qty).toFixed(2));
  const isWin = pnl > 0;

  return {
    ...trade,
    userEmail: getTradeOwnerEmail(trade),
    pnl,
    isWin
  };
}

export function filterTrades(
  trades,
  { side = "All", setup = "All", symbol = "", userEmail = "guest" } = {}
) {
  const query = symbol.trim().toLowerCase();
  const owner = normalizeUserEmail(userEmail);

  return trades.map(calculateTradePnl).filter((trade) => {
    const matchesOwner = getTradeOwnerEmail(trade) === owner;
    const matchesSide = side === "All" || trade.side.toLowerCase() === side.toLowerCase();
    const matchesSetup = setup === "All" || trade.setup.toLowerCase() === setup.toLowerCase();
    const matchesSymbol =
      !query ||
      trade.symbol.toLowerCase().includes(query) ||
      trade.setup.toLowerCase().includes(query);

    return matchesOwner && matchesSide && matchesSetup && matchesSymbol;
  });
}

export function getJournalAnalytics(trades, userEmail = "guest") {
  const owner = normalizeUserEmail(userEmail);
  const userTrades = trades.filter((t) => getTradeOwnerEmail(t) === owner);
  const enriched = userTrades.map(calculateTradePnl);

  const totalTrades = enriched.length;
  const wins = enriched.filter((t) => t.isWin).length;
  const losses = totalTrades - wins;
  const netPnl = Number(enriched.reduce((sum, t) => sum + t.pnl, 0).toFixed(2));
  const winRate = totalTrades > 0 ? Number(((wins / totalTrades) * 100).toFixed(1)) : 0;

  // Group P&L by trading setup (Order Block, Breakout, Momentum, Reversal, etc.)
  const setupMap = new Map();
  // Group P&L by weekday (Mon, Tue, Wed, Thu, Fri)
  const weekdayMap = new Map();
  // Group P&L by behavioral tags (Followed plan, Disciplined, FOMO, Revenge, Early exit)
  const tagMap = new Map();
  // Group P&L by date (YYYY-MM-DD) for Daily P&L Calendar Heatmap
  const dailyMap = new Map();

  const weekdays = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

  for (const t of enriched) {
    // 1. Setup stats
    const sCurr = setupMap.get(t.setup) || { setup: t.setup, trades: 0, wins: 0, pnl: 0 };
    sCurr.trades += 1;
    if (t.isWin) sCurr.wins += 1;
    sCurr.pnl = Number((sCurr.pnl + t.pnl).toFixed(2));
    setupMap.set(t.setup, sCurr);

    // 2. Weekday stats
    const dayName = weekdays[new Date(t.date).getDay()] || "Mon";
    const wCurr = weekdayMap.get(dayName) || { day: dayName, trades: 0, pnl: 0 };
    wCurr.trades += 1;
    wCurr.pnl = Number((wCurr.pnl + t.pnl).toFixed(2));
    weekdayMap.set(dayName, wCurr);

    // 3. Tag / habit & mistake stats
    for (const tag of t.tags || []) {
      const gCurr = tagMap.get(tag) || { tag, trades: 0, wins: 0, pnl: 0 };
      gCurr.trades += 1;
      if (t.isWin) gCurr.wins += 1;
      gCurr.pnl = Number((gCurr.pnl + t.pnl).toFixed(2));
      tagMap.set(tag, gCurr);
    }

    // 4. Daily P&L stats
    const dateKey = String(t.date || "").slice(0, 10);
    if (dateKey) {
      const dCurr = dailyMap.get(dateKey) || { date: dateKey, trades: 0, wins: 0, pnl: 0 };
      dCurr.trades += 1;
      if (t.isWin) dCurr.wins += 1;
      dCurr.pnl = Number((dCurr.pnl + t.pnl).toFixed(2));
      dailyMap.set(dateKey, dCurr);
    }
  }

  return {
    userEmail: owner,
    overview: {
      totalTrades,
      wins,
      losses,
      netPnl,
      winRate
    },
    bySetup: Array.from(setupMap.values()).sort((a, b) => b.pnl - a.pnl),
    byWeekday: ["Mon", "Tue", "Wed", "Thu", "Fri"].map(
      (day) => weekdayMap.get(day) || { day, trades: 0, pnl: 0 }
    ),
    byTag: Array.from(tagMap.values()).sort((a, b) => b.pnl - a.pnl),
    dailyPnl: Array.from(dailyMap.values()).sort((a, b) => a.date.localeCompare(b.date))
  };
}
