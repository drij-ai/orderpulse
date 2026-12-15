import { useState, useEffect } from "react";
import {
  Search,
  TrendingUp,
  TrendingDown,
  Layers,
  X,
  ArrowUpRight,
  ArrowDownRight,
  BarChart3,
  Activity,
  ShieldAlert,
  Target
} from "lucide-react";
import { formatCurrency } from "../utils/helpers";
import CandlestickChart from "./CandlestickChart";

const API_BASE = "http://localhost:5000/api";

function MiniSparkline({ candles = [], isBull }) {
  const points = candles.length
    ? candles.map((c) => c.close)
    : [];
  if (!points.length) return null;

  const min = Math.min(...points);
  const max = Math.max(...points);
  const span = max - min || 1;
  const width = 96;
  const height = 28;

  const coords = points
    .map((val, idx) => {
      const x = (idx / Math.max(1, points.length - 1)) * width;
      const y = height - ((val - min) / span) * (height - 6) - 3;
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(" ");

  return (
    <svg width={width} height={height} style={{ display: "block" }}>
      <polyline
        fill="none"
        stroke={isBull ? "var(--bull)" : "var(--bear)"}
        strokeWidth="2.2"
        points={coords}
      />
    </svg>
  );
}

function renderRankDelta(delta) {
  if (!delta) {
    return <span className="op-num" style={{ color: "var(--text-muted)", fontSize: "10.5px" }}>—</span>;
  }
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

export default function ScannerView({
  scannerData,
  sideFilter,
  onSideFilterChange,
  searchQuery,
  onSearchChange,
  compactNumbers,
  flashingSymbols = [],
  onSimulateOrder
}) {
  const [selectedStock, setSelectedStock] = useState(null);
  const [stockDetail, setStockDetail] = useState(null);
  const [loadingDetail, setLoadingDetail] = useState(false);

  const counts = scannerData?.counts || { total: 0, bullish: 0, bearish: 0 };
  const topBullish = scannerData?.bullishBoard?.length
    ? scannerData.bullishBoard
    : scannerData?.topBullish || [];
  const topBearish = scannerData?.bearishBoard?.length
    ? scannerData.bearishBoard
    : scannerData?.topBearish || [];
  const sectors = scannerData?.sectors || [];
  const results = scannerData?.results || [];

  useEffect(() => {
    let active = true;
    async function loadDetail() {
      if (!selectedStock?.symbol) {
        setStockDetail(null);
        return;
      }
      setLoadingDetail(true);
      try {
        const res = await fetch(`${API_BASE}/stocks/${selectedStock.symbol}/detail`);
        if (res.ok && active) {
          const data = await res.json();
          setStockDetail(data);
        }
      } catch {
        // Fallback to summary stock object
      } finally {
        if (active) setLoadingDetail(false);
      }
    }
    loadDetail();
    return () => {
      active = false;
    };
  }, [selectedStock]);

  const activeStock = stockDetail || selectedStock;

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "18px" }}>
      {/* Top KPI Strip */}
      <div className="op-grid-kpi">
        <div className="op-card" style={{ padding: "15px 16px" }}>
          <div style={{ fontSize: "11px", fontWeight: 700, color: "var(--text-secondary)" }}>
            SCANNED F&amp;O STOCKS
          </div>
          <div className="op-num" style={{ fontSize: "24px", fontWeight: 700, marginTop: "6px" }}>
            {counts.total}
          </div>
          <div style={{ fontSize: "11px", color: "var(--text-muted)", marginTop: "3px" }}>
            {scannerData?.marketStatus || "Active NSE F&O universe"}
          </div>
        </div>

        <div className="op-card" style={{ padding: "15px 16px", borderColor: "var(--bull-border)" }}>
          <div style={{ fontSize: "11px", fontWeight: 700, color: "var(--text-secondary)" }}>
            BULLISH ORDER BLOCKS
          </div>
          <div className="op-num" style={{ fontSize: "24px", fontWeight: 700, marginTop: "6px", color: "var(--bull)" }}>
            {counts.bullish}
          </div>
          <div style={{ fontSize: "11px", color: "var(--bull)", marginTop: "3px" }}>
            Demand zones + Long OI
          </div>
        </div>

        <div className="op-card" style={{ padding: "15px 16px", borderColor: "var(--bear-border)" }}>
          <div style={{ fontSize: "11px", fontWeight: 700, color: "var(--text-secondary)" }}>
            BEARISH ORDER BLOCKS
          </div>
          <div className="op-num" style={{ fontSize: "24px", fontWeight: 700, marginTop: "6px", color: "var(--bear)" }}>
            {counts.bearish}
          </div>
          <div style={{ fontSize: "11px", color: "var(--bear)", marginTop: "3px" }}>
            Supply zones + Short OI
          </div>
        </div>

        <div className="op-card" style={{ padding: "15px 16px" }}>
          <div style={{ fontSize: "11px", fontWeight: 700, color: "var(--text-secondary)" }}>
            FILTERED SETUPS
          </div>
          <div className="op-num" style={{ fontSize: "24px", fontWeight: 700, marginTop: "6px", color: "var(--accent)" }}>
            {results.length}
          </div>
          <div style={{ fontSize: "11px", color: "var(--text-muted)", marginTop: "3px" }}>
            Click row for OB &amp; liquidity levels
          </div>
        </div>
      </div>

      {/* Sector Performance Strip */}
      {sectors.length > 0 && (
        <div className="op-card" style={{ padding: "12px 16px" }}>
          <div style={{ display: "flex", gap: "10px", flexWrap: "wrap", alignItems: "center" }}>
            <span style={{ fontSize: "11px", fontWeight: 700, color: "var(--text-muted)", marginRight: "4px" }}>
              SECTOR FLOW:
            </span>
            {sectors.map((sec) => {
              const pos = sec.avgChangePct >= 0;
              return (
                <div
                  key={sec.sector}
                  style={{
                    backgroundColor: "var(--bg-main)",
                    border: `1px solid ${pos ? "var(--bull-border)" : "var(--bear-border)"}`,
                    borderRadius: "8px",
                    padding: "7px 12px",
                    display: "flex",
                    alignItems: "center",
                    gap: "8px",
                    fontSize: "12.5px"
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
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Ranked Bullish & Bearish Boards */}
      <div className="op-grid-2">
        <div className="op-card" style={{ padding: "16px" }}>
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              marginBottom: "12px"
            }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: "8px", fontWeight: 700, fontSize: "14px", color: "var(--bull)" }}>
              <TrendingUp size={17} />
              <span>Ranked Bullish Order Blocks</span>
            </div>
            <span style={{ fontSize: "11px", color: "var(--text-muted)" }}>DEMAND OB</span>
          </div>

          {topBullish.length === 0 ? (
            <div style={{ fontSize: "13px", color: "var(--text-secondary)" }}>
              No bullish setups right now.
            </div>
          ) : (
            <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
              {topBullish.map((stock, idx) => {
                const isFlashing = flashingSymbols.includes(stock.symbol);
                return (
                  <div
                    key={stock.symbol}
                    onClick={() => setSelectedStock(stock)}
                    className={isFlashing ? "flash-bull" : ""}
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                      padding: "10px 12px",
                      borderRadius: "9px",
                      backgroundColor: "var(--bg-main)",
                      border: "1px solid var(--border-color)",
                      cursor: "pointer",
                      gap: "10px"
                    }}
                  >
                    <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
                      <span className="op-num" style={{ width: "22px", fontSize: "12px", fontWeight: 700, color: "var(--text-muted)" }}>
                        {String(idx + 1).padStart(2, "0")}
                      </span>
                      <div>
                        <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
                          <span style={{ fontWeight: 700, fontSize: "14px" }}>{stock.symbol}</span>
                          {renderRankDelta(stock.rankDelta)}
                          <span style={{ fontSize: "11px", color: "var(--text-muted)", fontWeight: 500 }}>
                            {stock.sector}
                          </span>
                        </div>
                        <div className="op-num" style={{ fontSize: "11.5px", color: "var(--text-secondary)" }}>
                          OB: <strong>{stock.orderBlock?.label}</strong> • {stock.buildUp} ({stock.oiChangePct > 0 ? "+" : ""}{stock.oiChangePct}% OI)
                        </div>
                      </div>
                    </div>
                    <div className="op-num" style={{ textAlign: "right" }}>
                      <div style={{ fontWeight: 700 }}>
                        {formatCurrency(stock.ltp, compactNumbers)}
                      </div>
                      <div style={{ fontSize: "12px", color: "var(--bull)", fontWeight: 700 }}>
                        +{stock.changePct}%
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        <div className="op-card" style={{ padding: "16px" }}>
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              marginBottom: "12px"
            }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: "8px", fontWeight: 700, fontSize: "14px", color: "var(--bear)" }}>
              <TrendingDown size={17} />
              <span>Ranked Bearish Order Blocks</span>
            </div>
            <span style={{ fontSize: "11px", color: "var(--text-muted)" }}>SUPPLY OB</span>
          </div>

          {topBearish.length === 0 ? (
            <div style={{ fontSize: "13px", color: "var(--text-secondary)" }}>
              No bearish setups right now.
            </div>
          ) : (
            <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
              {topBearish.map((stock, idx) => {
                const isFlashing = flashingSymbols.includes(stock.symbol);
                return (
                  <div
                    key={stock.symbol}
                    onClick={() => setSelectedStock(stock)}
                    className={isFlashing ? "flash-bear" : ""}
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                      padding: "10px 12px",
                      borderRadius: "9px",
                      backgroundColor: "var(--bg-main)",
                      border: "1px solid var(--border-color)",
                      cursor: "pointer",
                      gap: "10px"
                    }}
                  >
                    <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
                      <span className="op-num" style={{ width: "22px", fontSize: "12px", fontWeight: 700, color: "var(--text-muted)" }}>
                        {String(idx + 1).padStart(2, "0")}
                      </span>
                      <div>
                        <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
                          <span style={{ fontWeight: 700, fontSize: "14px" }}>{stock.symbol}</span>
                          {renderRankDelta(stock.rankDelta)}
                          <span style={{ fontSize: "11px", color: "var(--text-muted)", fontWeight: 500 }}>
                            {stock.sector}
                          </span>
                        </div>
                        <div className="op-num" style={{ fontSize: "11.5px", color: "var(--text-secondary)" }}>
                          OB: <strong>{stock.orderBlock?.label}</strong> • {stock.buildUp} ({stock.oiChangePct}%)
                        </div>
                      </div>
                    </div>
                    <div className="op-num" style={{ textAlign: "right" }}>
                      <div style={{ fontWeight: 700 }}>
                        {formatCurrency(stock.ltp, compactNumbers)}
                      </div>
                      <div style={{ fontSize: "12px", color: "var(--bear)", fontWeight: 700 }}>
                        {stock.changePct}%
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Filters & Scanner Table */}
      <div className="op-card" style={{ padding: "16px" }}>
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            flexWrap: "wrap",
            gap: "12px",
            marginBottom: "14px"
          }}
        >
          <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
            {[
              { id: "all", label: "All Setups" },
              { id: "bull", label: "Bullish OB" },
              { id: "bear", label: "Bearish OB" }
            ].map((tab) => {
              const active = sideFilter === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => onSideFilterChange(tab.id)}
                  style={{
                    padding: "7px 13px",
                    borderRadius: "8px",
                    border: "1px solid var(--border-color)",
                    cursor: "pointer",
                    fontSize: "12.5px",
                    fontWeight: 600,
                    backgroundColor: active ? "var(--accent)" : "transparent",
                    color: active ? "#ffffff" : "var(--text-secondary)"
                  }}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>

          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: "8px",
              padding: "7px 12px",
              borderRadius: "8px",
              border: "1px solid var(--border-color)",
              backgroundColor: "var(--bg-main)",
              minWidth: "210px",
              flex: "0 1 260px"
            }}
          >
            <Search size={15} color="var(--text-secondary)" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder="Search symbol or sector..."
              style={{
                border: "none",
                outline: "none",
                background: "transparent",
                color: "var(--text-primary)",
                fontSize: "13px",
                width: "100%"
              }}
            />
          </div>
        </div>

        <div className="op-table-wrap">
          <table className="op-num" style={{ width: "100%", borderCollapse: "collapse", fontSize: "13px", minWidth: "660px" }}>
            <thead>
              <tr
                style={{
                  borderBottom: "1px solid var(--border-color)",
                  color: "var(--text-secondary)",
                  textAlign: "left",
                  fontSize: "11.5px"
                }}
              >
                <th style={{ padding: "10px 8px" }}>Symbol</th>
                <th style={{ padding: "10px 8px" }}>Bias &amp; OI</th>
                <th style={{ padding: "10px 8px" }}>LTP</th>
                <th style={{ padding: "10px 8px" }}>Change</th>
                <th style={{ padding: "10px 8px" }}>Order Block Zone</th>
                <th style={{ padding: "10px 8px" }}>Liquidity</th>
                <th style={{ padding: "10px 8px" }}>Trend</th>
              </tr>
            </thead>
            <tbody>
              {results.map((row) => {
                const isBull = row.side === "bull";
                const isFlashing = flashingSymbols.includes(row.symbol);
                return (
                  <tr
                    key={row.symbol}
                    onClick={() => setSelectedStock(row)}
                    className={isFlashing ? (isBull ? "flash-bull" : "flash-bear") : ""}
                    style={{
                      borderBottom: "1px solid var(--border-color)",
                      cursor: "pointer"
                    }}
                  >
                    <td style={{ padding: "11px 8px" }}>
                      <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
                        <span style={{ fontWeight: 700 }}>{row.symbol}</span>
                        {renderRankDelta(row.rankDelta)}
                      </div>
                      <div style={{ fontSize: "11px", color: "var(--text-muted)" }}>
                        {row.sector}
                      </div>
                    </td>
                    <td style={{ padding: "11px 8px" }}>
                      <span
                        style={{
                          padding: "3px 8px",
                          borderRadius: "6px",
                          fontSize: "11px",
                          fontWeight: 700,
                          backgroundColor: isBull ? "var(--bull-bg)" : "var(--bear-bg)",
                          color: isBull ? "var(--bull)" : "var(--bear)"
                        }}
                      >
                        {row.buildUp}
                      </span>
                      <div style={{ fontSize: "11px", color: "var(--text-secondary)", marginTop: "2px" }}>
                        OI {row.oiChangePct > 0 ? "+" : ""}{row.oiChangePct}%
                      </div>
                    </td>
                    <td style={{ padding: "11px 8px", fontWeight: 700 }}>
                      {formatCurrency(row.ltp, compactNumbers)}
                    </td>
                    <td
                      style={{
                        padding: "11px 8px",
                        fontWeight: 700,
                        color: row.changePct >= 0 ? "var(--bull)" : "var(--bear)"
                      }}
                    >
                      {row.changePct >= 0 ? "+" : ""}
                      {row.changePct}%
                    </td>
                    <td style={{ padding: "11px 8px", fontWeight: 600 }}>
                      {row.orderBlock?.label}
                    </td>
                    <td style={{ padding: "11px 8px", fontWeight: 600, color: "var(--text-secondary)" }}>
                      {row.levels?.liquidity ?? "—"}
                    </td>
                    <td style={{ padding: "11px 8px" }}>
                      <MiniSparkline candles={row.candles} isBull={isBull} />
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Stock Detail & Liquidity Zone Popup Drawer */}
      {activeStock && (
        <div
          onClick={() => {
            setSelectedStock(null);
            setStockDetail(null);
          }}
          style={{
            position: "fixed",
            inset: 0,
            backgroundColor: "rgba(0, 0, 0, 0.68)",
            display: "flex",
            justifyContent: "flex-end",
            zIndex: 70
          }}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="op-num"
            style={{
              width: "100%",
              maxWidth: "560px",
              backgroundColor: "var(--bg-sidebar)",
              borderLeft: "1px solid var(--border-color)",
              height: "100%",
              padding: "20px",
              overflowY: "auto",
              display: "flex",
              flexDirection: "column",
              justifyContent: "space-between",
              gap: "18px"
            }}
          >
            <div>
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  paddingBottom: "14px",
                  borderBottom: "1px solid var(--border-color)"
                }}
              >
                <div>
                  <div style={{ fontSize: "20px", fontWeight: 700 }}>
                    {activeStock.symbol}{" "}
                    <span style={{ fontSize: "13px", color: activeStock.changePct >= 0 ? "var(--bull)" : "var(--bear)" }}>
                      ({activeStock.changePct >= 0 ? "+" : ""}{activeStock.changePct}%)
                    </span>
                  </div>
                  <div style={{ fontSize: "12px", color: "var(--text-secondary)" }}>
                    {activeStock.sector} • Lot {activeStock.lotSize || 1} • LTP {formatCurrency(activeStock.ltp, compactNumbers)}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setSelectedStock(null);
                    setStockDetail(null);
                  }}
                  style={{
                    background: "var(--bg-card)",
                    border: "1px solid var(--border-color)",
                    color: "var(--text-primary)",
                    borderRadius: "8px",
                    padding: "6px",
                    cursor: "pointer"
                  }}
                >
                  <X size={18} />
                </button>
              </div>

              <div style={{ marginTop: "16px", display: "grid", gap: "12px" }}>
                <div className="op-card" style={{ padding: "14px" }}>
                  <div style={{ display: "flex", alignItems: "center", gap: "7px", fontSize: "11.5px", color: "var(--text-secondary)" }}>
                    <Layers size={15} />
                    <span>DETECTED ORDER BLOCK &amp; LIQUIDITY</span>
                  </div>
                  <div style={{ fontSize: "17px", fontWeight: 700, marginTop: "6px" }}>
                    {activeStock.orderBlock?.label} ({activeStock.orderBlock?.type})
                  </div>
                  <div style={{ fontSize: "12px", color: "var(--text-secondary)", marginTop: "4px" }}>
                    {activeStock.buildUp} • OI {activeStock.oiChangePct > 0 ? "+" : ""}{activeStock.oiChangePct}% • R:R <strong>{activeStock.levels?.rrRatio || "1 : 2.0"}</strong>
                  </div>
                </div>

                <div className="op-card" style={{ padding: "14px" }}>
                  <div style={{ display: "flex", alignItems: "center", gap: "7px", fontSize: "11.5px", color: "var(--text-secondary)", marginBottom: "8px" }}>
                    <Activity size={15} />
                    <span>KEY MARKET STRUCTURE LEVELS</span>
                  </div>
                  <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "10px", fontSize: "13px" }}>
                    <div>
                      <span style={{ color: "var(--bull)", fontWeight: 600, display: "inline-flex", alignItems: "center", gap: "4px" }}>
                        <Target size={13} /> Resistance:
                      </span>{" "}
                      <strong>{activeStock.levels?.resistance ?? "—"}</strong>
                    </div>
                    <div>
                      <span style={{ color: "var(--bear)", fontWeight: 600, display: "inline-flex", alignItems: "center", gap: "4px" }}>
                        <ShieldAlert size={13} /> Liquidity:
                      </span>{" "}
                      <strong>{activeStock.levels?.liquidity ?? "—"}</strong>
                    </div>
                    <div>
                      <span style={{ color: "var(--text-secondary)", fontWeight: 600 }}>Support:</span>{" "}
                      <strong>{activeStock.levels?.support ?? "—"}</strong>
                    </div>
                    <div>
                      <span style={{ color: "var(--text-muted)", fontWeight: 600 }}>Score:</span>{" "}
                      <strong>{activeStock.strengthScore}</strong>
                    </div>
                  </div>
                </div>

                {/* Interactive 15m Candlestick + Shaded Order Block Chart */}
                <div className="op-card" style={{ padding: "14px" }}>
                  <div style={{ display: "flex", alignItems: "center", gap: "7px", fontSize: "11.5px", color: "var(--text-secondary)", marginBottom: "8px" }}>
                    <BarChart3 size={15} />
                    <span>15M CANDLESTICK &amp; ORDER BLOCK CHART {loadingDetail ? "(Syncing...)" : ""}</span>
                  </div>
                  <CandlestickChart stock={activeStock} height={230} />
                </div>

                {/* Intraday Candles Table */}
                <div className="op-card" style={{ padding: "14px" }}>
                  <div style={{ display: "flex", alignItems: "center", gap: "7px", fontSize: "11.5px", color: "var(--text-secondary)", marginBottom: "8px" }}>
                    <BarChart3 size={15} />
                    <span>INTRADAY 15M CANDLES {loadingDetail ? "(Syncing...)" : ""}</span>
                  </div>
                  <div className="op-table-wrap">
                    <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "12px" }}>
                      <thead>
                        <tr style={{ color: "var(--text-muted)", borderBottom: "1px solid var(--border-color)", textAlign: "left" }}>
                          <th style={{ padding: "5px 4px" }}>Time</th>
                          <th style={{ padding: "5px 4px" }}>O</th>
                          <th style={{ padding: "5px 4px" }}>H</th>
                          <th style={{ padding: "5px 4px" }}>L</th>
                          <th style={{ padding: "5px 4px" }}>C</th>
                        </tr>
                      </thead>
                      <tbody>
                        {(activeStock.candles || []).slice(-10).map((c) => {
                          const candleBull = c.close >= c.open;
                          return (
                            <tr key={`${c.time}-${c.close}`} style={{ borderBottom: "1px solid var(--border-color)" }}>
                              <td style={{ padding: "5px 4px", color: "var(--text-secondary)" }}>{c.time}</td>
                              <td style={{ padding: "5px 4px" }}>{c.open}</td>
                              <td style={{ padding: "5px 4px" }}>{c.high}</td>
                              <td style={{ padding: "5px 4px" }}>{c.low}</td>
                              <td style={{ padding: "5px 4px", fontWeight: 700, color: candleBull ? "var(--bull)" : "var(--bear)" }}>
                                {c.close}
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            </div>

            {onSimulateOrder && (
              <button
                type="button"
                onClick={() => {
                  onSimulateOrder(activeStock);
                  setSelectedStock(null);
                  setStockDetail(null);
                }}
                style={{
                  width: "100%",
                  padding: "12px",
                  borderRadius: "9px",
                  border: "none",
                  backgroundColor: activeStock.side === "bull" ? "var(--bull)" : "var(--bear)",
                  color: "#ffffff",
                  fontWeight: 700,
                  fontSize: "13.5px",
                  cursor: "pointer",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  gap: "6px"
                }}
              >
                {activeStock.side === "bull" ? (
                  <ArrowUpRight size={17} />
                ) : (
                  <ArrowDownRight size={17} />
                )}
                <span>
                  Log {activeStock.side === "bull" ? "Long" : "Short"} Setup in Journal
                </span>
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}