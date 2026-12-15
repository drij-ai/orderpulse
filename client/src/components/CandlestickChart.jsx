import { useState, useMemo } from "react";

export default function CandlestickChart({ stock, height = 240 }) {
  const [hoverIndex, setHoverIndex] = useState(null);

  const candles = useMemo(() => {
    const raw = Array.isArray(stock?.candles) ? stock.candles : [];
    return raw.slice(-24);
  }, [stock]);

  const obLow = stock?.orderBlock?.low;
  const obHigh = stock?.orderBlock?.high;
  const isBullOb = stock?.side === "bull" || stock?.orderBlock?.type === "BULLISH_OB";
  const resistance = stock?.levels?.resistance;
  const support = stock?.levels?.support;
  const liquidity = stock?.levels?.liquidity;

  const bounds = useMemo(() => {
    const values = [];
    for (const c of candles) {
      if (Number.isFinite(c.high)) values.push(c.high);
      if (Number.isFinite(c.low)) values.push(c.low);
    }
    if (Number.isFinite(obLow)) values.push(obLow);
    if (Number.isFinite(obHigh)) values.push(obHigh);
    if (Number.isFinite(resistance)) values.push(resistance);
    if (Number.isFinite(support)) values.push(support);
    if (Number.isFinite(liquidity)) values.push(liquidity);

    if (!values.length) return { min: 0, max: 100 };
    const rawMin = Math.min(...values);
    const rawMax = Math.max(...values);
    const pad = Math.max((rawMax - rawMin) * 0.12, rawMax * 0.002);
    return {
      min: rawMin - pad,
      max: rawMax + pad
    };
  }, [candles, obLow, obHigh, resistance, support, liquidity]);

  if (!candles.length) {
    return (
      <div
        style={{
          padding: "24px",
          borderRadius: "10px",
          border: "1px dashed var(--border-color)",
          textAlign: "center",
          fontSize: "12.5px",
          color: "var(--text-muted)"
        }}
      >
        Intraday 15m OHLC candles are syncing...
      </div>
    );
  }

  const width = 560;
  const padLeft = 10;
  const padRight = 62;
  const padTop = 14;
  const padBottom = 24;
  const plotW = width - padLeft - padRight;
  const plotH = height - padTop - padBottom;
  const range = Math.max(0.01, bounds.max - bounds.min);

  const yForPrice = (p) => padTop + ((bounds.max - p) / range) * plotH;
  const slotW = plotW / Math.max(1, candles.length);
  const candleW = Math.max(5, Math.min(14, slotW * 0.62));

  const yTicks = [0, 0.25, 0.5, 0.75, 1].map((t) => {
    const val = bounds.max - t * range;
    return { y: padTop + t * plotH, label: val.toFixed(1) };
  });

  const activeIndex = hoverIndex != null ? Math.min(candles.length - 1, Math.max(0, hoverIndex)) : null;
  const activeCandle = activeIndex != null ? candles[activeIndex] : candles[candles.length - 1];

  const obTopY = Number.isFinite(obHigh) ? yForPrice(obHigh) : null;
  const obBotY = Number.isFinite(obLow) ? yForPrice(obLow) : null;

  const levelLines = [
    { label: "RES", value: resistance, color: "#10b981" },
    { label: "LIQ", value: liquidity, color: "#f59e0b" },
    { label: "SUP", value: support, color: "#ef4444" }
  ].filter((l) => Number.isFinite(l.value));

  function handlePointerMove(e) {
    const rect = e.currentTarget.getBoundingClientRect();
    if (!rect.width) return;
    const relX = ((e.clientX - rect.left) / rect.width) * width - padLeft;
    const idx = Math.floor(relX / slotW);
    if (idx >= 0 && idx < candles.length) {
      setHoverIndex(idx);
    }
  }

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
      {/* Hover OHLC HUD */}
      <div
        className="op-num"
        style={{
          display: "flex",
          flexWrap: "wrap",
          justifyContent: "space-between",
          alignItems: "center",
          gap: "8px",
          padding: "7px 10px",
          borderRadius: "8px",
          backgroundColor: "var(--bg-main)",
          border: "1px solid var(--border-color)",
          fontSize: "11.5px"
        }}
      >
        <span style={{ fontWeight: 700, color: "var(--text-primary)" }}>
          {activeCandle.time} IST
        </span>
        <div style={{ display: "flex", gap: "10px", flexWrap: "wrap", color: "var(--text-secondary)" }}>
          <span>
            O <strong>{activeCandle.open}</strong>
          </span>
          <span>
            H <strong>{activeCandle.high}</strong>
          </span>
          <span>
            L <strong>{activeCandle.low}</strong>
          </span>
          <span
            style={{
              color: activeCandle.close >= activeCandle.open ? "var(--bull)" : "var(--bear)",
              fontWeight: 700
            }}
          >
            C {activeCandle.close}
          </span>
        </div>
      </div>

      {/* Responsive SVG Chart */}
      <div
        style={{
          borderRadius: "10px",
          border: "1px solid var(--border-color)",
          backgroundColor: "var(--bg-main)",
          padding: "6px 4px 2px",
          overflow: "hidden"
        }}
      >
        <svg
          viewBox={`0 0 ${width} ${height}`}
          style={{ width: "100%", height: "auto", display: "block", touchAction: "pan-y" }}
          onMouseMove={handlePointerMove}
          onMouseLeave={() => setHoverIndex(null)}
        >
          {/* Horizontal Grid + Right Price Axis */}
          {yTicks.map((tick, i) => (
            <g key={i}>
              <line
                x1={padLeft}
                y1={tick.y}
                x2={width - padRight}
                y2={tick.y}
                stroke="var(--border-color)"
                strokeOpacity="0.65"
                strokeWidth="1"
              />
              <text
                x={width - padRight + 6}
                y={tick.y + 3.5}
                fill="var(--text-muted)"
                fontSize="10"
                fontWeight="600"
              >
                {tick.label}
              </text>
            </g>
          ))}

          {/* Shaded Order Block Zone */}
          {obTopY != null && obBotY != null && (
            <g>
              <rect
                x={padLeft}
                y={Math.min(obTopY, obBotY)}
                width={plotW}
                height={Math.max(4, Math.abs(obBotY - obTopY))}
                fill={isBullOb ? "rgba(16, 185, 129, 0.18)" : "rgba(239, 68, 68, 0.18)"}
                stroke={isBullOb ? "#10b981" : "#ef4444"}
                strokeOpacity="0.55"
                strokeWidth="1"
              />
              <text
                x={padLeft + 6}
                y={Math.min(obTopY, obBotY) + 11}
                fill={isBullOb ? "#34d399" : "#f87171"}
                fontSize="9.5"
                fontWeight="800"
              >
                {isBullOb ? "DEMAND OB" : "SUPPLY OB"} ({obLow}–{obHigh})
              </text>
            </g>
          )}

          {/* Resistance, Liquidity Sweep & Support Dashed Lines */}
          {levelLines.map((lvl) => {
            const y = yForPrice(lvl.value);
            return (
              <g key={lvl.label}>
                <line
                  x1={padLeft}
                  y1={y}
                  x2={width - padRight}
                  y2={y}
                  stroke={lvl.color}
                  strokeDasharray="4 4"
                  strokeWidth="1.2"
                  strokeOpacity="0.85"
                />
                <rect
                  x={width - padRight + 3}
                  y={y - 8}
                  width={56}
                  height={16}
                  rx={4}
                  fill={lvl.color}
                  fillOpacity="0.18"
                />
                <text
                  x={width - padRight + 6}
                  y={y + 3}
                  fill={lvl.color}
                  fontSize="9"
                  fontWeight="700"
                >
                  {lvl.label} {lvl.value.toFixed(0)}
                </text>
              </g>
            );
          })}

          {/* Hover Crosshair */}
          {activeIndex != null && (
            <g>
              <line
                x1={padLeft + activeIndex * slotW + slotW / 2}
                y1={padTop}
                x2={padLeft + activeIndex * slotW + slotW / 2}
                y2={height - padBottom}
                stroke="var(--accent)"
                strokeDasharray="3 3"
                strokeWidth="1"
              />
              <line
                x1={padLeft}
                y1={yForPrice(activeCandle.close)}
                x2={width - padRight}
                y2={yForPrice(activeCandle.close)}
                stroke="var(--accent)"
                strokeDasharray="3 3"
                strokeWidth="1"
                strokeOpacity="0.7"
              />
            </g>
          )}

          {/* OHLC Candlesticks */}
          {candles.map((c, idx) => {
            const cx = padLeft + idx * slotW + slotW / 2;
            const yHigh = yForPrice(c.high);
            const yLow = yForPrice(c.low);
            const yOpen = yForPrice(c.open);
            const yClose = yForPrice(c.close);
            const isBull = c.close >= c.open;
            const color = isBull ? "#10b981" : "#ef4444";
            const bodyTop = Math.min(yOpen, yClose);
            const bodyH = Math.max(2, Math.abs(yClose - yOpen));
            const isHovered = activeIndex === idx;

            return (
              <g key={`${c.time}-${idx}`}>
                <line
                  x1={cx}
                  y1={yHigh}
                  x2={cx}
                  y2={yLow}
                  stroke={color}
                  strokeWidth={isHovered ? "2" : "1.4"}
                />
                <rect
                  x={cx - candleW / 2}
                  y={bodyTop}
                  width={candleW}
                  height={bodyH}
                  rx={1.5}
                  fill={color}
                  fillOpacity={isHovered ? 1 : 0.9}
                  stroke={isHovered ? "#ffffff" : "none"}
                  strokeWidth={isHovered ? "0.8" : "0"}
                />
              </g>
            );
          })}

          {/* Bottom Time Labels */}
          {candles.map((c, idx) => {
            const step = Math.max(1, Math.floor(candles.length / 5));
            if (idx % step !== 0 && idx !== candles.length - 1) return null;
            const cx = padLeft + idx * slotW + slotW / 2;
            return (
              <text
                key={`t-${idx}`}
                x={cx}
                y={height - 6}
                textAnchor="middle"
                fill="var(--text-muted)"
                fontSize="9.5"
                fontWeight="600"
              >
                {c.time}
              </text>
            );
          })}
        </svg>
      </div>

      {/* Legend */}
      <div
        style={{
          display: "flex",
          flexWrap: "wrap",
          gap: "12px",
          fontSize: "11px",
          color: "var(--text-secondary)"
        }}
      >
        <span style={{ display: "inline-flex", alignItems: "center", gap: "5px" }}>
          <span
            style={{
              width: "10px",
              height: "10px",
              borderRadius: "2px",
              background: isBullOb ? "rgba(16, 185, 129, 0.35)" : "rgba(239, 68, 68, 0.35)",
              border: `1px solid ${isBullOb ? "#10b981" : "#ef4444"}`
            }}
          />
          {isBullOb ? "Demand OB Zone" : "Supply OB Zone"}
        </span>
        <span style={{ display: "inline-flex", alignItems: "center", gap: "5px" }}>
          <span style={{ width: "12px", borderTop: "2px dashed #f59e0b" }} />
          Liquidity Sweep
        </span>
        <span style={{ display: "inline-flex", alignItems: "center", gap: "5px" }}>
          <span style={{ width: "12px", borderTop: "2px dashed #10b981" }} />
          Resistance
        </span>
        <span style={{ display: "inline-flex", alignItems: "center", gap: "5px" }}>
          <span style={{ width: "12px", borderTop: "2px dashed #ef4444" }} />
          Support
        </span>
      </div>
    </div>
  );
}

