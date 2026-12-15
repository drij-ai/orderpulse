import { useState, useMemo } from "react";
import {
  Plus,
  Search,
  BookOpen,
  TrendingUp,
  Tag,
  CalendarDays,
  Trash2,
  UserCheck
} from "lucide-react";
import { formatCurrency } from "../utils/helpers";

const AVAILABLE_TAGS = [
  "Followed plan",
  "Disciplined",
  "FOMO",
  "Revenge",
  "Early exit"
];

function computeTradePnl(trade) {
  const qty = Number(trade.qty) || 0;
  const entry = Number(trade.entry) || 0;
  const exit = Number(trade.exit) || 0;
  const diff = trade.side === "Short" ? entry - exit : exit - entry;
  return Number((diff * qty).toFixed(2));
}

function DailyPnlHeatmap({ dailyPnl = [], compactNumbers }) {
  const [hoveredDay, setHoveredDay] = useState(null);

  const { weeks, maxAbsPnl, activeDaysCount } = useMemo(() => {
    const map = new Map();
    let maxAbs = 0;
    for (const item of dailyPnl) {
      map.set(item.date, item);
      const abs = Math.abs(Number(item.pnl) || 0);
      if (abs > maxAbs) maxAbs = abs;
    }

    // Build 13 weeks (91 days) ending today
    const end = new Date();
    end.setHours(0, 0, 0, 0);
    const totalDays = 91;
    const start = new Date(end);
    start.setDate(end.getDate() - (totalDays - 1));
    // Align start to Monday (or Sunday) so columns match weekdays
    const startDay = start.getDay(); // 0 = Sun
    start.setDate(start.getDate() - startDay);

    const cols = [];
    const cursor = new Date(start);
    let activeCount = 0;

    while (cursor <= end) {
      const week = [];
      for (let d = 0; d < 7; d++) {
        const yyyy = cursor.getFullYear();
        const mm = String(cursor.getMonth() + 1).padStart(2, "0");
        const dd = String(cursor.getDate()).padStart(2, "0");
        const key = `${yyyy}-${mm}-${dd}`;
        const entry = map.get(key) || { date: key, trades: 0, wins: 0, pnl: 0 };
        if (entry.trades > 0) activeCount += 1;
        week.push({
          ...entry,
          isFuture: cursor > end,
          monthLabel: cursor.getDate() <= 7 ? cursor.toLocaleString("en-US", { month: "short" }) : ""
        });
        cursor.setDate(cursor.getDate() + 1);
      }
      cols.push(week);
    }

    return {
      weeks: cols,
      maxAbsPnl: Math.max(1, maxAbs),
      activeDaysCount: activeCount
    };
  }, [dailyPnl]);

  function getTileStyle(day) {
    if (day.isFuture) {
      return { backgroundColor: "transparent", borderColor: "transparent" };
    }
    if (!day.trades) {
      return { backgroundColor: "var(--bg-main)", borderColor: "var(--border-color)" };
    }
    const ratio = Math.min(1, Math.abs(day.pnl) / maxAbsPnl);
    const alpha = 0.25 + ratio * 0.65;
    if (day.pnl > 0) {
      return {
        backgroundColor: `rgba(16, 185, 129, ${alpha.toFixed(2)})`,
        borderColor: "rgba(16, 185, 129, 0.55)"
      };
    }
    if (day.pnl < 0) {
      return {
        backgroundColor: `rgba(239, 68, 68, ${alpha.toFixed(2)})`,
        borderColor: "rgba(239, 68, 68, 0.55)"
      };
    }
    return { backgroundColor: "var(--accent-bg)", borderColor: "var(--accent)" };
  }

  return (
    <div className="op-card" style={{ padding: "16px", display: "flex", flexDirection: "column", gap: "12px" }}>
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          flexWrap: "wrap",
          gap: "10px"
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
          <CalendarDays size={16} color="var(--accent)" />
          <span style={{ fontWeight: 700, fontSize: "14px" }}>Daily P&amp;L Calendar Heatmap (90 Days)</span>
          <span style={{ fontSize: "11.5px", color: "var(--text-muted)" }}>
            ({activeDaysCount} active trading {activeDaysCount === 1 ? "day" : "days"})
          </span>
        </div>

        <div
          className="op-num"
          style={{
            fontSize: "12px",
            padding: "5px 10px",
            borderRadius: "8px",
            backgroundColor: "var(--bg-main)",
            border: "1px solid var(--border-color)",
            color: "var(--text-secondary)"
          }}
        >
          {hoveredDay ? (
            <span>
              <strong>{hoveredDay.date}</strong> • {hoveredDay.trades}{" "}
              {hoveredDay.trades === 1 ? "trade" : "trades"} •{" "}
              <strong
                style={{
                  color:
                    hoveredDay.pnl > 0
                      ? "var(--bull)"
                      : hoveredDay.pnl < 0
                      ? "var(--bear)"
                      : "var(--text-primary)"
                }}
              >
                {hoveredDay.pnl > 0 ? "+" : ""}
                {formatCurrency(hoveredDay.pnl, compactNumbers)}
              </strong>
            </span>
          ) : (
            <span>Hover any day tile to inspect net P&amp;L</span>
          )}
        </div>
      </div>

      <div style={{ overflowX: "auto", paddingBottom: "4px" }}>
        <div style={{ display: "flex", gap: "6px", alignItems: "flex-start", minWidth: "520px" }}>
          <div
            style={{
              display: "grid",
              gridTemplateRows: "repeat(7, 15px)",
              gap: "4px",
              paddingTop: "18px",
              fontSize: "10px",
              color: "var(--text-muted)",
              paddingRight: "4px"
            }}
          >
            <span>Sun</span>
            <span>Mon</span>
            <span>Tue</span>
            <span>Wed</span>
            <span>Thu</span>
            <span>Fri</span>
            <span>Sat</span>
          </div>

          <div style={{ display: "flex", gap: "4px", flex: 1 }}>
            {weeks.map((week, wIdx) => {
              const monthHead = week.find((d) => d.monthLabel)?.monthLabel || "";
              return (
                <div key={wIdx} style={{ display: "flex", flexDirection: "column", gap: "4px" }}>
                  <div
                    style={{
                      height: "14px",
                      fontSize: "10px",
                      color: "var(--text-muted)",
                      fontWeight: 600
                    }}
                  >
                    {monthHead}
                  </div>
                  {week.map((day) => {
                    const style = getTileStyle(day);
                    const isHovered = hoveredDay?.date === day.date;
                    return (
                      <div
                        key={day.date}
                        title={`${day.date}: ${day.trades} trades | ${day.pnl >= 0 ? "+" : ""}${day.pnl}`}
                        onMouseEnter={() => !day.isFuture && setHoveredDay(day)}
                        onMouseLeave={() => setHoveredDay(null)}
                        style={{
                          width: "15px",
                          height: "15px",
                          borderRadius: "3.5px",
                          border: `1px solid ${isHovered ? "var(--text-primary)" : style.borderColor}`,
                          backgroundColor: style.backgroundColor,
                          cursor: day.isFuture ? "default" : "pointer",
                          transition: "transform 0.1s ease"
                        }}
                      />
                    );
                  })}
                </div>
              );
            })}
          </div>
        </div>
      </div>

      <div style={{ display: "flex", alignItems: "center", gap: "14px", fontSize: "11px", color: "var(--text-muted)" }}>
        <span style={{ display: "inline-flex", alignItems: "center", gap: "5px" }}>
          <span style={{ width: "11px", height: "11px", borderRadius: "3px", backgroundColor: "var(--bg-main)", border: "1px solid var(--border-color)" }} />
          No trades
        </span>
        <span style={{ display: "inline-flex", alignItems: "center", gap: "5px" }}>
          <span style={{ width: "11px", height: "11px", borderRadius: "3px", backgroundColor: "rgba(16, 185, 129, 0.75)" }} />
          Profitable day
        </span>
        <span style={{ display: "inline-flex", alignItems: "center", gap: "5px" }}>
          <span style={{ width: "11px", height: "11px", borderRadius: "3px", backgroundColor: "rgba(239, 68, 68, 0.75)" }} />
          Loss day
        </span>
      </div>
    </div>
  );
}

export default function JournalView({
  trades = [],
  analytics,
  userEmail = "guest",
  sideFilter,
  onSideFilterChange,
  setupFilter,
  onSetupFilterChange,
  searchQuery,
  onSearchChange,
  onAddTrade,
  onDeleteTrade,
  compactNumbers
}) {
  const [form, setForm] = useState({
    date: new Date().toISOString().slice(0, 10),
    symbol: "",
    side: "Long",
    qty: 50,
    entry: "",
    exit: "",
    setup: "Order Block",
    tags: ["Followed plan"]
  });
  const [submitting, setSubmitting] = useState(false);

  const overview = analytics?.overview || {
    totalTrades: 0,
    wins: 0,
    losses: 0,
    netPnl: 0,
    winRate: 0
  };
  const bySetup = analytics?.bySetup || [];
  const byWeekday = analytics?.byWeekday || [];
  const byTag = analytics?.byTag || [];
  const dailyPnl = analytics?.dailyPnl || [];

  function toggleTag(tag) {
    setForm((prev) => {
      const exists = prev.tags.includes(tag);
      return {
        ...prev,
        tags: exists ? prev.tags.filter((t) => t !== tag) : [...prev.tags, tag]
      };
    });
  }

  async function handleSubmit(e) {
    e.preventDefault();
    if (!form.symbol.trim() || !form.entry || !form.exit || !form.qty) return;
    setSubmitting(true);
    try {
      await onAddTrade({
        ...form,
        symbol: form.symbol.toUpperCase().trim(),
        qty: Number(form.qty),
        entry: Number(form.entry),
        exit: Number(form.exit)
      });
      setForm((prev) => ({
        ...prev,
        symbol: "",
        entry: "",
        exit: ""
      }));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "18px" }}>
      {/* Active User Journal Isolation Strip */}
      <div
        className="op-card"
        style={{
          padding: "10px 14px",
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          flexWrap: "wrap",
          gap: "8px",
          fontSize: "12.5px"
        }}
      >
        <span style={{ display: "inline-flex", alignItems: "center", gap: "7px", fontWeight: 600 }}>
          <UserCheck size={15} color="var(--bull)" />
          <span>
            Isolated Journal Account:{" "}
            <strong style={{ color: "var(--text-primary)" }}>{userEmail}</strong>
          </span>
        </span>
        <span style={{ fontSize: "11.5px", color: "var(--text-muted)" }}>
          Trades &amp; P&amp;L stats are private to this email
        </span>
      </div>

      {/* KPI Overview Cards */}
      <div className="op-grid-kpi">
        <div className="op-card" style={{ padding: "15px 16px" }}>
          <div style={{ fontSize: "11px", fontWeight: 700, color: "var(--text-secondary)" }}>
            NET REALIZED P&amp;L
          </div>
          <div
            style={{
              fontSize: "24px",
              fontWeight: 700,
              marginTop: "6px",
              color: overview.netPnl >= 0 ? "var(--bull)" : "var(--bear)"
            }}
          >
            {overview.netPnl >= 0 ? "+" : ""}
            {formatCurrency(overview.netPnl, compactNumbers)}
          </div>
          <div style={{ fontSize: "11px", color: "var(--text-muted)", marginTop: "3px" }}>
            {overview.totalTrades} total executions
          </div>
        </div>

        <div className="op-card" style={{ padding: "15px 16px" }}>
          <div style={{ fontSize: "11px", fontWeight: 700, color: "var(--text-secondary)" }}>
            WIN RATE
          </div>
          <div style={{ fontSize: "24px", fontWeight: 700, marginTop: "6px", color: "var(--bull)" }}>
            {overview.winRate}%
          </div>
          <div style={{ fontSize: "11px", color: "var(--text-muted)", marginTop: "3px" }}>
            {overview.wins}W • {overview.losses}L
          </div>
        </div>

        <div className="op-card" style={{ padding: "15px 16px" }}>
          <div style={{ fontSize: "11px", fontWeight: 700, color: "var(--text-secondary)" }}>
            WINNING TRADES
          </div>
          <div style={{ fontSize: "24px", fontWeight: 700, marginTop: "6px", color: "var(--bull)" }}>
            {overview.wins}
          </div>
          <div style={{ fontSize: "11px", color: "var(--text-muted)", marginTop: "3px" }}>
            Positive target hits
          </div>
        </div>

        <div className="op-card" style={{ padding: "15px 16px" }}>
          <div style={{ fontSize: "11px", fontWeight: 700, color: "var(--text-secondary)" }}>
            LOSING TRADES
          </div>
          <div style={{ fontSize: "24px", fontWeight: 700, marginTop: "6px", color: "var(--bear)" }}>
            {overview.losses}
          </div>
          <div style={{ fontSize: "11px", color: "var(--text-muted)", marginTop: "3px" }}>
            Stopped / invalidated
          </div>
        </div>
      </div>

      {/* Add Trade Form */}
      <form
        onSubmit={handleSubmit}
        className="op-card"
        style={{ padding: "16px", display: "flex", flexDirection: "column", gap: "12px" }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: "8px", fontWeight: 700, fontSize: "14px" }}>
          <Plus size={17} color="var(--accent)" />
          <span>Log F&amp;O Execution</span>
        </div>

        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(130px, 1fr))",
            gap: "10px"
          }}
        >
          <input
            type="date"
            value={form.date}
            onChange={(e) => setForm({ ...form, date: e.target.value })}
            style={{
              padding: "8px 10px",
              borderRadius: "8px",
              border: "1px solid var(--border-color)",
              backgroundColor: "var(--bg-main)",
              color: "var(--text-primary)",
              fontSize: "12.5px"
            }}
          />

          <input
            type="text"
            placeholder="Symbol (SBIN)"
            value={form.symbol}
            onChange={(e) => setForm({ ...form, symbol: e.target.value })}
            required
            style={{
              padding: "8px 10px",
              borderRadius: "8px",
              border: "1px solid var(--border-color)",
              backgroundColor: "var(--bg-main)",
              color: "var(--text-primary)",
              fontSize: "13px"
            }}
          />

          <select
            value={form.side}
            onChange={(e) => setForm({ ...form, side: e.target.value })}
            style={{
              padding: "8px 10px",
              borderRadius: "8px",
              border: "1px solid var(--border-color)",
              backgroundColor: "var(--bg-main)",
              color: "var(--text-primary)",
              fontSize: "13px"
            }}
          >
            <option value="Long">Long</option>
            <option value="Short">Short</option>
          </select>

          <input
            type="number"
            placeholder="Qty"
            value={form.qty}
            onChange={(e) => setForm({ ...form, qty: e.target.value })}
            required
            style={{
              padding: "8px 10px",
              borderRadius: "8px",
              border: "1px solid var(--border-color)",
              backgroundColor: "var(--bg-main)",
              color: "var(--text-primary)",
              fontSize: "13px"
            }}
          />

          <input
            type="number"
            step="0.05"
            placeholder="Entry price"
            value={form.entry}
            onChange={(e) => setForm({ ...form, entry: e.target.value })}
            required
            style={{
              padding: "8px 10px",
              borderRadius: "8px",
              border: "1px solid var(--border-color)",
              backgroundColor: "var(--bg-main)",
              color: "var(--text-primary)",
              fontSize: "13px"
            }}
          />

          <input
            type="number"
            step="0.05"
            placeholder="Exit price"
            value={form.exit}
            onChange={(e) => setForm({ ...form, exit: e.target.value })}
            required
            style={{
              padding: "8px 10px",
              borderRadius: "8px",
              border: "1px solid var(--border-color)",
              backgroundColor: "var(--bg-main)",
              color: "var(--text-primary)",
              fontSize: "13px"
            }}
          />

          <select
            value={form.setup}
            onChange={(e) => setForm({ ...form, setup: e.target.value })}
            style={{
              padding: "8px 10px",
              borderRadius: "8px",
              border: "1px solid var(--border-color)",
              backgroundColor: "var(--bg-main)",
              color: "var(--text-primary)",
              fontSize: "13px"
            }}
          >
            <option value="Order Block">Order Block</option>
            <option value="Breakout">Breakout</option>
            <option value="Momentum">Momentum</option>
            <option value="Pullback">Pullback</option>
          </select>
        </div>

        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "10px" }}>
          <div style={{ display: "flex", gap: "6px", flexWrap: "wrap", alignItems: "center" }}>
            <Tag size={13} color="var(--text-muted)" />
            {AVAILABLE_TAGS.map((tag) => {
              const active = form.tags.includes(tag);
              return (
                <button
                  key={tag}
                  type="button"
                  onClick={() => toggleTag(tag)}
                  style={{
                    padding: "4px 9px",
                    borderRadius: "999px",
                    border: "1px solid var(--border-color)",
                    fontSize: "11.5px",
                    fontWeight: 600,
                    cursor: "pointer",
                    backgroundColor: active ? "var(--accent-bg)" : "transparent",
                    color: active ? "var(--accent)" : "var(--text-secondary)"
                  }}
                >
                  {tag}
                </button>
              );
            })}
          </div>

          <button
            type="submit"
            disabled={submitting}
            style={{
              padding: "8px 16px",
              borderRadius: "8px",
              border: "none",
              backgroundColor: "var(--bull)",
              color: "#ffffff",
              fontWeight: 700,
              fontSize: "13px",
              cursor: "pointer"
            }}
          >
            {submitting ? "Saving..." : "Save Trade"}
          </button>
        </div>
      </form>

      {/* Daily P&L Calendar Heatmap */}
      <DailyPnlHeatmap dailyPnl={dailyPnl} compactNumbers={compactNumbers} />

      {/* Analytics Grid: By Setup, By Weekday, By Habit Tag */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))",
          gap: "14px"
        }}
      >
        <div className="op-card" style={{ padding: "15px" }}>
          <div style={{ display: "flex", alignItems: "center", gap: "6px", fontWeight: 700, fontSize: "13px", marginBottom: "10px" }}>
            <TrendingUp size={15} color="var(--bull)" />
            <span>Performance by Setup</span>
          </div>
          <div style={{ display: "flex", flexDirection: "column", gap: "7px", fontSize: "12.5px" }}>
            {bySetup.map((item) => (
              <div key={item.setup} style={{ display: "flex", justifyContent: "space-between", padding: "6px 8px", borderRadius: "7px", backgroundColor: "var(--bg-main)" }}>
                <span><strong>{item.setup}</strong> ({item.wins}/{item.trades})</span>
                <span style={{ fontWeight: 700, color: item.pnl >= 0 ? "var(--bull)" : "var(--bear)" }}>
                  {item.pnl >= 0 ? "+" : ""}{formatCurrency(item.pnl, compactNumbers)}
                </span>
              </div>
            ))}
          </div>
        </div>

        <div className="op-card" style={{ padding: "15px" }}>
          <div style={{ display: "flex", alignItems: "center", gap: "6px", fontWeight: 700, fontSize: "13px", marginBottom: "10px" }}>
            <BookOpen size={15} color="var(--accent)" />
            <span>Performance by Weekday</span>
          </div>
          <div style={{ display: "flex", flexDirection: "column", gap: "7px", fontSize: "12.5px" }}>
            {byWeekday.map((item) => (
              <div key={item.day} style={{ display: "flex", justifyContent: "space-between", padding: "6px 8px", borderRadius: "7px", backgroundColor: "var(--bg-main)" }}>
                <span><strong>{item.day}</strong> ({item.trades} trades)</span>
                <span style={{ fontWeight: 700, color: item.pnl >= 0 ? "var(--bull)" : "var(--bear)" }}>
                  {item.pnl >= 0 ? "+" : ""}{formatCurrency(item.pnl, compactNumbers)}
                </span>
              </div>
            ))}
          </div>
        </div>

        <div className="op-card" style={{ padding: "15px" }}>
          <div style={{ display: "flex", alignItems: "center", gap: "6px", fontWeight: 700, fontSize: "13px", marginBottom: "10px" }}>
            <Tag size={15} color="#f59e0b" />
            <span>Discipline &amp; Habit Tags</span>
          </div>
          <div style={{ display: "flex", flexDirection: "column", gap: "7px", fontSize: "12.5px" }}>
            {byTag.map((item) => (
              <div key={item.tag} style={{ display: "flex", justifyContent: "space-between", padding: "6px 8px", borderRadius: "7px", backgroundColor: "var(--bg-main)" }}>
                <span><strong>{item.tag}</strong> ({item.trades})</span>
                <span style={{ fontWeight: 700, color: item.pnl >= 0 ? "var(--bull)" : "var(--bear)" }}>
                  {item.pnl >= 0 ? "+" : ""}{formatCurrency(item.pnl, compactNumbers)}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Filters & Trade Log Table */}
      <div className="op-card" style={{ padding: "16px" }}>
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            flexWrap: "wrap",
            gap: "10px",
            marginBottom: "14px"
          }}
        >
          <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
            {["All", "Long", "Short"].map((side) => {
              const active = sideFilter === side;
              return (
                <button
                  key={side}
                  type="button"
                  onClick={() => onSideFilterChange(side)}
                  style={{
                    padding: "6px 12px",
                    borderRadius: "8px",
                    border: "1px solid var(--border-color)",
                    cursor: "pointer",
                    fontSize: "12px",
                    fontWeight: 600,
                    backgroundColor: active ? "var(--accent)" : "transparent",
                    color: active ? "#ffffff" : "var(--text-secondary)"
                  }}
                >
                  {side}
                </button>
              );
            })}

            <select
              value={setupFilter}
              onChange={(e) => onSetupFilterChange(e.target.value)}
              style={{
                padding: "6px 10px",
                borderRadius: "8px",
                border: "1px solid var(--border-color)",
                backgroundColor: "var(--bg-main)",
                color: "var(--text-primary)",
                fontSize: "12px"
              }}
            >
              <option value="All">All Setups</option>
              <option value="Order Block">Order Block</option>
              <option value="Breakout">Breakout</option>
              <option value="Momentum">Momentum</option>
              <option value="Pullback">Pullback</option>
            </select>
          </div>

          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: "7px",
              padding: "6px 11px",
              borderRadius: "8px",
              border: "1px solid var(--border-color)",
              backgroundColor: "var(--bg-main)",
              minWidth: "190px"
            }}
          >
            <Search size={14} color="var(--text-secondary)" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder="Filter symbol..."
              style={{
                border: "none",
                outline: "none",
                background: "transparent",
                color: "var(--text-primary)",
                fontSize: "12.5px",
                width: "100%"
              }}
            />
          </div>
        </div>

        <div className="op-table-wrap">
          <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "13px", minWidth: "680px" }}>
            <thead>
              <tr style={{ borderBottom: "1px solid var(--border-color)", color: "var(--text-secondary)", textAlign: "left", fontSize: "11.5px" }}>
                <th style={{ padding: "9px 8px" }}>Date</th>
                <th style={{ padding: "9px 8px" }}>Symbol</th>
                <th style={{ padding: "9px 8px" }}>Side</th>
                <th style={{ padding: "9px 8px" }}>Qty</th>
                <th style={{ padding: "9px 8px" }}>Entry / Exit</th>
                <th style={{ padding: "9px 8px" }}>Setup &amp; Tags</th>
                <th style={{ padding: "9px 8px", textAlign: "right" }}>P&amp;L</th>
                {onDeleteTrade && <th style={{ padding: "9px 8px", textAlign: "right" }}>Action</th>}
              </tr>
            </thead>
            <tbody>
              {trades.length === 0 && (
                <tr>
                  <td
                    colSpan={onDeleteTrade ? 8 : 7}
                    style={{
                      padding: "22px 8px",
                      textAlign: "center",
                      color: "var(--text-muted)",
                      fontSize: "13px"
                    }}
                  >
                    No trades logged for <strong>{userEmail}</strong> yet. Add your first execution above!
                  </td>
                </tr>
              )}
              {trades.map((t) => {
                const pnl = computeTradePnl(t);
                const isLong = t.side === "Long";
                return (
                  <tr key={t.id} style={{ borderBottom: "1px solid var(--border-color)" }}>
                    <td style={{ padding: "10px 8px", color: "var(--text-secondary)", fontSize: "12px" }}>{t.date}</td>
                    <td style={{ padding: "10px 8px", fontWeight: 700 }}>{t.symbol}</td>
                    <td style={{ padding: "10px 8px" }}>
                      <span
                        style={{
                          padding: "2px 8px",
                          borderRadius: "6px",
                          fontSize: "11px",
                          fontWeight: 700,
                          backgroundColor: isLong ? "var(--bull-bg)" : "var(--bear-bg)",
                          color: isLong ? "var(--bull)" : "var(--bear)"
                        }}
                      >
                        {t.side}
                      </span>
                    </td>
                    <td style={{ padding: "10px 8px" }}>{t.qty}</td>
                    <td style={{ padding: "10px 8px", fontSize: "12.5px" }}>
                      {t.entry} → {t.exit}
                    </td>
                    <td style={{ padding: "10px 8px" }}>
                      <div style={{ fontWeight: 600, fontSize: "12.5px" }}>{t.setup}</div>
                      <div style={{ fontSize: "11px", color: "var(--text-muted)" }}>
                        {(t.tags || []).join(", ")}
                      </div>
                    </td>
                    <td
                      style={{
                        padding: "10px 8px",
                        textAlign: "right",
                        fontWeight: 700,
                        color: pnl >= 0 ? "var(--bull)" : "var(--bear)"
                      }}
                    >
                      {pnl >= 0 ? "+" : ""}
                      {formatCurrency(pnl, compactNumbers)}
                    </td>
                    {onDeleteTrade && (
                      <td style={{ padding: "10px 8px", textAlign: "right" }}>
                        <button
                          type="button"
                          onClick={() => onDeleteTrade(t.id)}
                          aria-label={`Delete ${t.symbol} trade`}
                          style={{
                            border: "1px solid var(--border-color)",
                            backgroundColor: "var(--bg-main)",
                            color: "var(--text-secondary)",
                            borderRadius: "6px",
                            padding: "5px 7px",
                            cursor: "pointer"
                          }}
                        >
                          <Trash2 size={13} />
                        </button>
                      </td>
                    )}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}