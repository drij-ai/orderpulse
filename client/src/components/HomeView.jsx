import { useState } from "react";
import {
  TrendingUp,
  TrendingDown,
  Radar,
  BookOpen,
  Users,
  ArrowUpRight,
  Layers,
  X,
  ShieldAlert,
  Target,
  Activity
} from "lucide-react";
import { formatCurrency } from "../utils/helpers";
import CandlestickChart from "./CandlestickChart";

export default function HomeView({
  overview,
  compactNumbers,
  onNavigateTab
}) {
  const [selectedStock, setSelectedStock] = useState(null);

  const counts = overview?.scannerCounts || { total: 16, bullish: 8, bearish: 8 };
  const breadth = overview?.breadth || {
    bullishCount: counts.bullish,
    bearishCount: counts.bearish,
    bullishPct: 50,
    bearishPct: 50,
    totalSymbols: counts.total
  };
  const journal = overview?.journalOverview || {
    totalTrades: 0,
    wins: 0,
    losses: 0,
    netPnl: 0,
    winRate: 0
  };

  const sectors = overview?.sectors || [];
  const topBullish = overview?.bullishBoard?.length
    ? overview.bullishBoard
    : overview?.topBullish || [];
  const topBearish = overview?.bearishBoard?.length
    ? overview.bearishBoard
    : overview?.topBearish || [];
  const topSetups = overview?.topSetups || [];
  const recentCommunity = overview?.recentCommunity || [];

  const isBullBias = overview?.marketBias === "BULLISH BIAS";
  const isBearBias = overview?.marketBias === "BEARISH BIAS";

  function renderRankDelta(delta) {
    if (!delta) return <span style={{ color: "var(--text-muted)", fontSize: "10.5px" }}>—</span>;
    if (delta > 0) {
      return (
        <span className="op-num" style={{ color: "var(--bull)", fontSize: "10.5px", fontWeight: 700 }}>
          ▲{delta}
        </span>
      );
    }
    return (
      <span className="op-num" style={{ color: "var(--bear)", fontSize: "10.5px", fontWeight: 700 }}>
        ▼{Math.abs(delta)}
      </span>
    );
  }

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
      {/* Terminal Hero & Market Session Strip */}
      <div
        className="op-card"
        style={{
          padding: "16px 20px",
          background:
            "linear-gradient(135deg, var(--bg-card-elevated) 0%, var(--bg-card) 100%)",
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          flexWrap: "wrap",
          gap: "14px"
        }}
      >
        <div style={{ display: "flex", flexDirection: "column", gap: "6px" }}>
          <div style={{ display: "flex", alignItems: "center", gap: "8px", flexWrap: "wrap" }}>
            <span
              style={{
                fontSize: "11px",
                fontWeight: 700,
                padding: "3px 9px",
                borderRadius: "999px",
                backgroundColor: isBullBias
                  ? "var(--bull-bg)"
                  : isBearBias
                  ? "var(--bear-bg)"
                  : "var(--accent-bg)",
                color: isBullBias ? "var(--bull)" : isBearBias ? "var(--bear)" : "var(--accent)",
                border: `1px solid ${
                  isBullBias
                    ? "var(--bull-border)"
                    : isBearBias
                    ? "var(--bear-border)"
                    : "var(--border-strong)"
                }`
              }}
            >
              {overview?.marketBias || "BULLISH BIAS"}
            </span>
            <span style={{ fontSize: "12px", color: "var(--text-secondary)" }}>
              {overview?.marketStatus || "Market open • Live NSE"}
              {overview?.updatedAt ? ` • Synced ${overview.updatedAt}` : ""}
            </span>
          </div>
          <div style={{ fontSize: "17px", fontWeight: 700, letterSpacing: "-0.02em" }}>
            Institutional Order Blocks, Liquidity Pools &amp; Sector Flow
          </div>
        </div>

        <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
          <button
            type="button"
            onClick={() => onNavigateTab("scanner")}
            style={{
              display: "flex",
              alignItems: "center",
              gap: "6px",
              padding: "9px 14px",
              borderRadius: "8px",
              border: "none",
              backgroundColor: "var(--accent)",
              color: "#ffffff",
              fontWeight: 600,
              fontSize: "13px",
              cursor: "pointer"
            }}
          >
            <Radar size={15} />
            <span>Open Scanner</span>
          </button>

          <button
            type="button"
            onClick={() => onNavigateTab("journal")}
            style={{
              display: "flex",
              alignItems: "center",
              gap: "6px",
              padding: "9px 14px",
              borderRadius: "8px",
              border: "1px solid var(--border-strong)",
              backgroundColor: "var(--bg-main)",
              color: "var(--text-primary)",
              fontWeight: 600,
              fontSize: "13px",
              cursor: "pointer"
            }}
          >
            <BookOpen size={15} />
            <span>Journal</span>
          </button>

          <button
            type="button"
            onClick={() => onNavigateTab("community")}
            style={{
              display: "flex",
              alignItems: "center",
              gap: "6px",
              padding: "9px 14px",
              borderRadius: "8px",
              border: "1px solid var(--border-strong)",
              backgroundColor: "var(--bg-main)",
              color: "var(--text-primary)",
              fontWeight: 600,
              fontSize: "13px",
              cursor: "pointer"
            }}
          >
            <Users size={15} />
            <span>Community</span>
          </button>
        </div>
      </div>

      {/* Market Breadth Bar (order-block.com style) */}
      <div className="op-card" style={{ padding: "14px 18px" }}>
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            flexWrap: "wrap",
            gap: "8px",
            marginBottom: "10px",
            fontSize: "12px"
          }}
        >
          <span style={{ fontWeight: 700, color: "var(--text-secondary)", letterSpacing: "0.04em" }}>
            F&amp;O MARKET BREADTH ({breadth.totalSymbols || counts.total} STOCKS)
          </span>
          <div className="op-num" style={{ display: "flex", gap: "14px", fontWeight: 700 }}>
            <span style={{ color: "var(--bull)" }}>
              Advancing {breadth.bullishCount} ({breadth.bullishPct}%)
            </span>
            <span style={{ color: "var(--bear)" }}>
              Declining {breadth.bearishCount} ({breadth.bearishPct}%)
            </span>
          </div>
        </div>
        <div
          style={{
            height: "7px",
            width: "100%",
            borderRadius: "999px",
            backgroundColor: "var(--bg-main)",
            overflow: "hidden",
            display: "flex",
            border: "1px solid var(--border-color)"
          }}
        >
          <div
            style={{
              width: `${Math.max(5, Math.min(95, breadth.bullishPct || 50))}%`,
              backgroundColor: "var(--bull)",
              transition: "width 0.35s ease"
            }}
          />
          <div
            style={{
              flex: 1,
              backgroundColor: "var(--bear)",
              transition: "width 0.35s ease"
            }}
          />
        </div>
      </div>

      {/* 4 Core KPI Cards */}
      <div className="op-grid-kpi">
        <div className="op-card" style={{ padding: "15px 16px" }}>
          <div style={{ fontSize: "11px", fontWeight: 600, color: "var(--text-secondary)" }}>
            SCANNED UNIVERSE
          </div>
          <div className="op-num" style={{ fontSize: "24px", fontWeight: 700, marginTop: "6px" }}>
            {counts.total}{" "}
            <span style={{ fontSize: "12px", color: "var(--text-secondary)", fontWeight: 500 }}>
              F&amp;O
            </span>
          </div>
          <div className="op-num" style={{ fontSize: "11.5px", color: "var(--text-muted)", marginTop: "4px" }}>
            <span style={{ color: "var(--bull)", fontWeight: 600 }}>{counts.bullish} Bull</span> •{" "}
            <span style={{ color: "var(--bear)", fontWeight: 600 }}>{counts.bearish} Bear</span>
          </div>
        </div>

        <div className="op-card" style={{ padding: "15px 16px" }}>
          <div style={{ fontSize: "11px", fontWeight: 600, color: "var(--text-secondary)" }}>
            JOURNAL NET P&amp;L
          </div>
          <div
            className="op-num"
            style={{
              fontSize: "24px",
              fontWeight: 700,
              marginTop: "6px",
              color: journal.netPnl >= 0 ? "var(--bull)" : "var(--bear)"
            }}
          >
            {journal.netPnl >= 0 ? "+" : ""}
            {formatCurrency(journal.netPnl, compactNumbers)}
          </div>
          <div className="op-num" style={{ fontSize: "11.5px", color: "var(--text-muted)", marginTop: "4px" }}>
            {journal.totalTrades} logged trades
          </div>
        </div>

        <div className="op-card" style={{ padding: "15px 16px" }}>
          <div style={{ fontSize: "11px", fontWeight: 600, color: "var(--text-secondary)" }}>
            WIN EFFICIENCY
          </div>
          <div className="op-num" style={{ fontSize: "24px", fontWeight: 700, marginTop: "6px" }}>
            {journal.winRate}%
          </div>
          <div className="op-num" style={{ fontSize: "11.5px", color: "var(--text-muted)", marginTop: "4px" }}>
            <span style={{ color: "var(--bull)" }}>{journal.wins}W</span> /{" "}
            <span style={{ color: "var(--bear)" }}>{journal.losses}L</span>
          </div>
        </div>

        <div className="op-card" style={{ padding: "15px 16px" }}>
          <div style={{ fontSize: "11px", fontWeight: 600, color: "var(--text-secondary)" }}>
            DESK ACTIVITY
          </div>
          <div className="op-num" style={{ fontSize: "24px", fontWeight: 700, marginTop: "6px" }}>
            {overview?.communityCount ?? 0}
          </div>
          <div className="op-num" style={{ fontSize: "11.5px", color: "var(--text-muted)", marginTop: "4px" }}>
            Posts • {overview?.feedbackCount ?? 0} feedback notes
          </div>
        </div>
      </div>

      {/* Sector Flow Strip */}
      {sectors.length > 0 && (
        <div className="op-card" style={{ padding: "14px 16px" }}>
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              gap: "7px",
              fontSize: "12px",
              fontWeight: 700,
              color: "var(--text-secondary)",
              marginBottom: "10px"
            }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: "7px" }}>
              <Layers size={14} />
              <span>SECTOR FLOW MATRIX</span>
            </div>
            <span style={{ fontSize: "11px", fontWeight: 500, color: "var(--text-muted)" }}>
              Click sector to inspect scanner
            </span>
          </div>
          <div style={{ display: "flex", gap: "10px", flexWrap: "wrap" }}>
            {sectors.map((sec) => {
              const pos = sec.avgChangePct >= 0;
              return (
                <div
                  key={sec.sector}
                  onClick={() => onNavigateTab("scanner")}
                  style={{
                    padding: "9px 14px",
                    borderRadius: "9px",
                    backgroundColor: "var(--bg-main)",
                    border: `1px solid ${pos ? "var(--bull-border)" : "var(--bear-border)"}`,
                    display: "flex",
                    alignItems: "center",
                    gap: "10px",
                    cursor: "pointer",
                    fontSize: "13px"
                  }}
                >
                  <span style={{ fontWeight: 700 }}>{sec.sector}</span>
                  <span
                    className="op-num"
                    style={{
                      fontWeight: 700,
                      color: pos ? "var(--bull)" : "var(--bear)"
                    }}
                  >
                    {pos ? "+" : ""}
                    {sec.avgChangePct}%
                  </span>
                  <span className="op-num" style={{ fontSize: "11px", color: "var(--text-muted)" }}>
                    ({sec.stockCount ?? (sec.bullish + sec.bearish)})
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Ranked Bullish & Bearish Boards (Click any row for Zone & Liquidity Popup) */}
      <div className="op-grid-2">
        <div className="op-card" style={{ padding: "16px" }}>
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              marginBottom: "12px"
            }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: "7px", fontWeight: 700, color: "var(--bull)" }}>
              <TrendingUp size={17} />
              <span>Bullish Order Block Rankings</span>
            </div>
            <button
              type="button"
              onClick={() => onNavigateTab("scanner")}
              style={{
                background: "transparent",
                border: "none",
                color: "var(--text-secondary)",
                fontSize: "12px",
                cursor: "pointer",
                display: "flex",
                alignItems: "center",
                gap: "2px"
              }}
            >
              <span>Full scanner</span>
              <ArrowUpRight size={14} />
            </button>
          </div>

          <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
            {topBullish.map((s, index) => (
              <div
                key={s.symbol}
                onClick={() => setSelectedStock(s)}
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  padding: "10px 12px",
                  borderRadius: "9px",
                  backgroundColor: "var(--bg-main)",
                  border: "1px solid var(--border-color)",
                  cursor: "pointer"
                }}
              >
                <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
                  <span
                    className="op-num"
                    style={{
                      width: "24px",
                      fontSize: "12px",
                      fontWeight: 700,
                      color: "var(--text-muted)"
                    }}
                  >
                    {String(index + 1).padStart(2, "0")}
                  </span>
                  <div>
                    <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
                      <span style={{ fontWeight: 700, fontSize: "13.5px" }}>{s.symbol}</span>
                      {renderRankDelta(s.rankDelta)}
                      <span style={{ fontSize: "11px", color: "var(--text-secondary)" }}>
                        {s.sector}
                      </span>
                    </div>
                    <div className="op-num" style={{ fontSize: "11.5px", color: "var(--text-secondary)" }}>
                      OB: {s.orderBlock?.label} • Score {s.strengthScore}
                    </div>
                  </div>
                </div>
                <div className="op-num" style={{ textAlign: "right" }}>
                  <div style={{ fontWeight: 700, fontSize: "13.5px" }}>
                    {formatCurrency(s.ltp, compactNumbers)}
                  </div>
                  <div style={{ fontSize: "12px", fontWeight: 700, color: "var(--bull)" }}>
                    +{s.changePct}%
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="op-card" style={{ padding: "16px" }}>
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              marginBottom: "12px"
            }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: "7px", fontWeight: 700, color: "var(--bear)" }}>
              <TrendingDown size={17} />
              <span>Bearish Order Block Rankings</span>
            </div>
            <button
              type="button"
              onClick={() => onNavigateTab("scanner")}
              style={{
                background: "transparent",
                border: "none",
                color: "var(--text-secondary)",
                fontSize: "12px",
                cursor: "pointer",
                display: "flex",
                alignItems: "center",
                gap: "2px"
              }}
            >
              <span>Full scanner</span>
              <ArrowUpRight size={14} />
            </button>
          </div>

          <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
            {topBearish.map((s, index) => (
              <div
                key={s.symbol}
                onClick={() => setSelectedStock(s)}
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  padding: "10px 12px",
                  borderRadius: "9px",
                  backgroundColor: "var(--bg-main)",
                  border: "1px solid var(--border-color)",
                  cursor: "pointer"
                }}
              >
                <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
                  <span
                    className="op-num"
                    style={{
                      width: "24px",
                      fontSize: "12px",
                      fontWeight: 700,
                      color: "var(--text-muted)"
                    }}
                  >
                    {String(index + 1).padStart(2, "0")}
                  </span>
                  <div>
                    <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
                      <span style={{ fontWeight: 700, fontSize: "13.5px" }}>{s.symbol}</span>
                      {renderRankDelta(s.rankDelta)}
                      <span style={{ fontSize: "11px", color: "var(--text-secondary)" }}>
                        {s.sector}
                      </span>
                    </div>
                    <div className="op-num" style={{ fontSize: "11.5px", color: "var(--text-secondary)" }}>
                      OB: {s.orderBlock?.label} • Score {s.strengthScore}
                    </div>
                  </div>
                </div>
                <div className="op-num" style={{ textAlign: "right" }}>
                  <div style={{ fontWeight: 700, fontSize: "13.5px" }}>
                    {formatCurrency(s.ltp, compactNumbers)}
                  </div>
                  <div style={{ fontSize: "12px", fontWeight: 700, color: "var(--bear)" }}>
                    {s.changePct}%
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Setup Leaders & Recent Community Setups */}
      <div className="op-grid-2">
        <div className="op-card" style={{ padding: "16px" }}>
          <div style={{ fontWeight: 700, fontSize: "14px", marginBottom: "12px" }}>
            Setup Edge Snapshot
          </div>
          <div style={{ display: "flex", flexDirection: "column", gap: "9px" }}>
            {topSetups.map((st) => (
              <div
                key={st.setup}
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  padding: "9px 12px",
                  borderRadius: "8px",
                  backgroundColor: "var(--bg-main)",
                  border: "1px solid var(--border-color)",
                  fontSize: "13px"
                }}
              >
                <div>
                  <span style={{ fontWeight: 600 }}>{st.setup}</span>
                  <span className="op-num" style={{ fontSize: "11.5px", color: "var(--text-secondary)", marginLeft: "8px" }}>
                    {st.wins}/{st.trades} wins
                  </span>
                </div>
                <span
                  className="op-num"
                  style={{
                    fontWeight: 700,
                    color: st.pnl >= 0 ? "var(--bull)" : "var(--bear)"
                  }}
                >
                  {st.pnl >= 0 ? "+" : ""}
                  {formatCurrency(st.pnl, compactNumbers)}
                </span>
              </div>
            ))}
          </div>
        </div>

        <div className="op-card" style={{ padding: "16px" }}>
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              marginBottom: "12px"
            }}
          >
            <span style={{ fontWeight: 700, fontSize: "14px" }}>Latest Community Setups</span>
            <button
              type="button"
              onClick={() => onNavigateTab("community")}
              style={{
                background: "transparent",
                border: "none",
                color: "var(--accent)",
                fontSize: "12px",
                fontWeight: 600,
                cursor: "pointer"
              }}
            >
              Open Feed
            </button>
          </div>
          <div style={{ display: "flex", flexDirection: "column", gap: "9px" }}>
            {recentCommunity.map((post) => (
              <div
                key={post.id}
                onClick={() => onNavigateTab("community")}
                style={{
                  padding: "9px 12px",
                  borderRadius: "8px",
                  backgroundColor: "var(--bg-main)",
                  border: "1px solid var(--border-color)",
                  cursor: "pointer"
                }}
              >
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "8px" }}>
                  <span style={{ fontWeight: 700, fontSize: "12.5px" }}>
                    {post.symbol} •{" "}
                    <span style={{ color: post.side === "bull" ? "var(--bull)" : "var(--bear)" }}>
                      {post.side === "bull" ? "BULLISH" : "BEARISH"}
                    </span>
                  </span>
                  <span style={{ fontSize: "11px", color: "var(--text-muted)" }}>{post.author}</span>
                </div>
                <div
                  style={{
                    fontSize: "12.5px",
                    color: "var(--text-secondary)",
                    marginTop: "3px",
                    whiteSpace: "nowrap",
                    overflow: "hidden",
                    textOverflow: "ellipsis"
                  }}
                >
                  {post.title}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Order Block & Liquidity Zone Popup Modal */}
      {selectedStock && (
        <div
          onClick={() => setSelectedStock(null)}
          style={{
            position: "fixed",
            inset: 0,
            zIndex: 990,
            backgroundColor: "rgba(4, 6, 10, 0.76)",
            backdropFilter: "blur(6px)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            padding: "16px"
          }}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="op-card op-modal-pop op-num"
            style={{
              width: "100%",
              maxWidth: "600px",
              maxHeight: "90vh",
              overflowY: "auto",
              padding: "22px",
              position: "relative",
              display: "flex",
              flexDirection: "column",
              gap: "14px"
            }}
          >
            <button
              type="button"
              onClick={() => setSelectedStock(null)}
              aria-label="Close zone details"
              style={{
                position: "absolute",
                top: "16px",
                right: "16px",
                width: "30px",
                height: "30px",
                borderRadius: "8px",
                border: "1px solid var(--border-color)",
                backgroundColor: "var(--bg-main)",
                color: "var(--text-secondary)",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                cursor: "pointer"
              }}
            >
              <X size={15} />
            </button>

            <div>
              <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                <Activity size={16} color={selectedStock.side === "bull" ? "var(--bull)" : "var(--bear)"} />
                <span style={{ fontSize: "18px", fontWeight: 700 }}>{selectedStock.symbol}</span>
                <span
                  style={{
                    fontSize: "11px",
                    fontWeight: 700,
                    padding: "2px 8px",
                    borderRadius: "6px",
                    backgroundColor: selectedStock.side === "bull" ? "var(--bull-bg)" : "var(--bear-bg)",
                    color: selectedStock.side === "bull" ? "var(--bull)" : "var(--bear)"
                  }}
                >
                  {selectedStock.orderBlock?.type}
                </span>
              </div>
              <div style={{ fontSize: "12px", color: "var(--text-secondary)", marginTop: "4px" }}>
                {selectedStock.sector} • {selectedStock.buildUp} • Lot {selectedStock.lotSize || 1}
              </div>
            </div>

            <div
              style={{
                display: "grid",
                gridTemplateColumns: "1fr 1fr",
                gap: "10px",
                padding: "12px",
                borderRadius: "10px",
                backgroundColor: "var(--bg-main)",
                border: "1px solid var(--border-color)",
                fontSize: "12.5px"
              }}
            >
              <div>
                <div style={{ color: "var(--text-muted)", fontSize: "11px" }}>LTP &amp; CHANGE</div>
                <div
                  style={{
                    fontWeight: 700,
                    fontSize: "14px",
                    color: selectedStock.changePct >= 0 ? "var(--bull)" : "var(--bear)"
                  }}
                >
                  {formatCurrency(selectedStock.ltp, compactNumbers)} ({selectedStock.changePct >= 0 ? "+" : ""}
                  {selectedStock.changePct}%)
                </div>
              </div>

              <div>
                <div style={{ color: "var(--text-muted)", fontSize: "11px" }}>ORDER BLOCK ZONE</div>
                <div style={{ fontWeight: 700, fontSize: "14px" }}>
                  {selectedStock.orderBlock?.label}
                </div>
              </div>

              <div>
                <div style={{ color: "var(--text-muted)", fontSize: "11px", display: "flex", alignItems: "center", gap: "4px" }}>
                  <Target size={12} /> RESISTANCE / SUPPORT
                </div>
                <div style={{ fontWeight: 600 }}>
                  R: {selectedStock.levels?.resistance ?? "—"} / S: {selectedStock.levels?.support ?? "—"}
                </div>
              </div>

              <div>
                <div style={{ color: "var(--text-muted)", fontSize: "11px", display: "flex", alignItems: "center", gap: "4px" }}>
                  <ShieldAlert size={12} /> LIQUIDITY &amp; R:R
                </div>
                <div style={{ fontWeight: 600 }}>
                  Liq: {selectedStock.levels?.liquidity ?? "—"} • {selectedStock.levels?.rrRatio ?? "1 : 2.0"}
                </div>
              </div>
            </div>

            <CandlestickChart stock={selectedStock} height={220} />

            <div style={{ display: "flex", justifyContent: "flex-end", gap: "8px" }}>
              <button
                type="button"
                onClick={() => {
                  setSelectedStock(null);
                  onNavigateTab("scanner");
                }}
                style={{
                  padding: "9px 14px",
                  borderRadius: "8px",
                  border: "none",
                  backgroundColor: "var(--accent)",
                  color: "#ffffff",
                  fontWeight: 600,
                  fontSize: "12.5px",
                  cursor: "pointer"
                }}
              >
                Inspect in Scanner
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}