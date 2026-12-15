import { useState, useEffect } from "react";
import {
  FlaskConical,
  Bell,
  Volume2,
  Sparkles,
  Sun,
  Moon,
  Monitor,
  Check,
  PlayCircle,
  LogOut,
  Hash,
  LogIn,
  TrendingUp,
  TrendingDown,
  CandlestickChart,
  Zap,
  Flame,
  Rocket,
  Crown,
  Target,
  Star,
  Gem,
  Globe,
  Shield,
  Award,
  Compass,
  Anchor,
  Layers,
  Activity,
  Leaf,
  Droplet,
  Key,
  Eye
} from "lucide-react";
import { formatCurrency } from "../utils/helpers";

const AVATAR_OPTIONS = [
  { id: "bull", label: "Bull", bg: "#10b981", icon: TrendingUp },
  { id: "bear", label: "Bear", bg: "#ef4444", icon: TrendingDown },
  { id: "candles", label: "Candles", bg: "#7c69ef", icon: CandlestickChart },
  { id: "trend", label: "Uptrend", bg: "#0ea5e9", icon: TrendingUp },
  { id: "bolt", label: "Pulse", bg: "#f59e0b", icon: Zap },
  { id: "flame", label: "Momentum", bg: "#f97316", icon: Flame },
  { id: "rocket", label: "Breakout", bg: "#ec4899", icon: Rocket },
  { id: "crown", label: "Pro", bg: "#eab308", icon: Crown },
  { id: "target", label: "Zone", bg: "#ef4444", icon: Target },
  { id: "star", label: "Edge", bg: "#6366f1", icon: Star },
  { id: "diamond", label: "Alpha", bg: "#06b6d4", icon: Gem },
  { id: "moon", label: "Night", bg: "#8b5cf6", icon: Moon },
  { id: "sun", label: "Day", bg: "#f59e0b", icon: Sun },
  { id: "globe", label: "Market", bg: "#14b8a6", icon: Globe },
  { id: "shield", label: "Risk", bg: "#3b82f6", icon: Shield },
  { id: "award", label: "Win", bg: "#d97706", icon: Award },
  { id: "compass", label: "Bias", bg: "#0284c7", icon: Compass },
  { id: "anchor", label: "Base", bg: "#be185d", icon: Anchor },
  { id: "layers", label: "OB", bg: "#16a34a", icon: Layers },
  { id: "activity", label: "Flow", bg: "#7e22ce", icon: Activity },
  { id: "leaf", label: "Drij", bg: "#22c55e", icon: Leaf },
  { id: "droplet", label: "Liquidity", bg: "#0ea5e9", icon: Droplet },
  { id: "sparkles", label: "Alert", bg: "#a855f7", icon: Sparkles },
  { id: "key", label: "Access", bg: "#eab308", icon: Key },
  { id: "eye", label: "Vision", bg: "#f43f5e", icon: Eye }
];

const LEARNING_VIDEOS = [
  {
    id: "v1",
    level: "Foundation",
    duration: "11:20",
    title: "Institutional Order Blocks Explained on NSE F&O",
    summary:
      "How demand and supply zones form before impulsive price moves and how to mark valid zones without overfitting.",
    keyTakeaway: "Focus on high-displacement candles breaking structure."
  },
  {
    id: "v2",
    level: "OI & Flow",
    duration: "14:05",
    title: "Combining Price Action with Open Interest Build-Up",
    summary:
      "Distinguishing genuine Long Build-Up and Short Build-Up from short covering or unwinding traps.",
    keyTakeaway: "Confirm directional bias with sector momentum."
  },
  {
    id: "v3",
    level: "Execution",
    duration: "09:45",
    title: "Risk Sizing, Stop Placement & Journal Tagging",
    summary:
      "Using R1–R3 / S1–S2 levels, capping per-trade risk, and tagging FOMO, Revenge, or Followed plan in your journal.",
    keyTakeaway: "Consistency comes from cutting emotional mistakes early."
  }
];

function PillSwitch({ checked, onChange }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      onClick={onChange}
      style={{
        width: "44px",
        height: "24px",
        borderRadius: "999px",
        border: "none",
        padding: "2px",
        cursor: "pointer",
        backgroundColor: checked ? "var(--accent)" : "var(--border-strong)",
        display: "flex",
        alignItems: "center",
        justifyContent: checked ? "flex-end" : "flex-start",
        transition: "all 0.18s ease",
        flexShrink: 0
      }}
    >
      <span
        style={{
          width: "20px",
          height: "20px",
          borderRadius: "50%",
          backgroundColor: "#ffffff",
          display: "block"
        }}
      />
    </button>
  );
}

export function BacktestView({ compactNumbers }) {
  const [strategy, setStrategy] = useState("BULLISH_OB");
  const [capital, setCapital] = useState(100000);
  const [riskPct, setRiskPct] = useState(1.5);
  const [rrTarget, setRrTarget] = useState(2.2);
  const [btResult, setBtResult] = useState(null);
  const [running, setRunning] = useState(false);

  useEffect(() => {
    let active = true;
    async function executeBacktest() {
      setRunning(true);
      try {
        const res = await fetch("http://localhost:5000/api/backtest/run", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            strategy,
            capital: Number(capital) || 100000,
            riskPct: Number(riskPct) || 1.5,
            rrTarget: Number(rrTarget) || 2.2
          })
        });
        if (!res.ok) throw new Error("Backtest request failed");
        const data = await res.json();
        if (active && data && typeof data === "object") {
          setBtResult(data);
        }
      } catch {
        if (active) setBtResult(null);
      } finally {
        if (active) setRunning(false);
      }
    }
    executeBacktest();
    return () => {
      active = false;
    };
  }, [strategy, capital, riskPct, rrTarget]);

  const safeCapital = Math.max(0, Number(capital) || 0);
  const safeRiskPct = Math.max(0, Number(riskPct) || 0);
  const safeRr = Math.max(0, Number(rrTarget) || 0);

  const sampleTrades = Number(btResult?.totalTrades) || 28;
  const winRate =
    Number(btResult?.winRate) || (strategy === "BULLISH_OB" ? 64.3 : 60.7);
  const wins = Number(btResult?.wins) || Math.round((sampleTrades * winRate) / 100);
  const losses = Number(btResult?.losses) || Math.max(0, sampleTrades - wins);
  const riskPerTrade = (safeCapital * safeRiskPct) / 100;
  const computedNetProfit = Math.round(
    wins * riskPerTrade * safeRr - losses * riskPerTrade
  );
  const netProfit =
    typeof btResult?.netPnl === "number" ? btResult.netPnl : computedNetProfit;
  const finalCapital =
    typeof btResult?.finalCapital === "number"
      ? btResult.finalCapital
      : safeCapital + netProfit;

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "18px" }}>
      <div className="op-card" style={{ padding: "18px" }}>
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            flexWrap: "wrap",
            gap: "8px",
            marginBottom: "14px"
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: "8px", fontWeight: 700 }}>
            <FlaskConical size={18} color="var(--accent)" />
            <span>Order Block Strategy Backtester (90-Day NSE F&amp;O Simulation)</span>
          </div>
          <span style={{ fontSize: "11.5px", color: "var(--text-secondary)" }}>
            {running ? "Simulating..." : "Engine Ready"}
          </span>
        </div>

        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(175px, 1fr))",
            gap: "12px"
          }}
        >
          <label
            style={{
              display: "flex",
              flexDirection: "column",
              gap: "6px",
              fontSize: "12px",
              color: "var(--text-secondary)"
            }}
          >
            <span>Setup Type</span>
            <select
              value={strategy}
              onChange={(e) => setStrategy(e.target.value)}
              style={{
                padding: "9px 10px",
                borderRadius: "8px",
                border: "1px solid var(--border-color)",
                backgroundColor: "var(--bg-main)",
                color: "var(--text-primary)"
              }}
            >
              <option value="BULLISH_OB">Bullish Order Block + Long Build-Up</option>
              <option value="BEARISH_OB">Bearish Order Block + Short Build-Up</option>
            </select>
          </label>

          <label
            style={{
              display: "flex",
              flexDirection: "column",
              gap: "6px",
              fontSize: "12px",
              color: "var(--text-secondary)"
            }}
          >
            <span>Starting Capital (₹)</span>
            <input
              type="number"
              value={capital}
              onChange={(e) => setCapital(e.target.value)}
              style={{
                padding: "9px 10px",
                borderRadius: "8px",
                border: "1px solid var(--border-color)",
                backgroundColor: "var(--bg-main)",
                color: "var(--text-primary)"
              }}
            />
          </label>

          <label
            style={{
              display: "flex",
              flexDirection: "column",
              gap: "6px",
              fontSize: "12px",
              color: "var(--text-secondary)"
            }}
          >
            <span>Risk Per Trade (%)</span>
            <input
              type="number"
              step="0.5"
              value={riskPct}
              onChange={(e) => setRiskPct(e.target.value)}
              style={{
                padding: "9px 10px",
                borderRadius: "8px",
                border: "1px solid var(--border-color)",
                backgroundColor: "var(--bg-main)",
                color: "var(--text-primary)"
              }}
            />
          </label>

          <label
            style={{
              display: "flex",
              flexDirection: "column",
              gap: "6px",
              fontSize: "12px",
              color: "var(--text-secondary)"
            }}
          >
            <span>Target R:R Multiple</span>
            <input
              type="number"
              step="0.2"
              value={rrTarget}
              onChange={(e) => setRrTarget(e.target.value)}
              style={{
                padding: "9px 10px",
                borderRadius: "8px",
                border: "1px solid var(--border-color)",
                backgroundColor: "var(--bg-main)",
                color: "var(--text-primary)"
              }}
            />
          </label>
        </div>
      </div>

      <div className="op-grid-kpi">
        <div className="op-card" style={{ padding: "16px" }}>
          <div style={{ fontSize: "12px", color: "var(--text-secondary)" }}>SIMULATED NET PROFIT</div>
          <div
            style={{
              fontSize: "23px",
              fontWeight: 700,
              marginTop: "6px",
              color: netProfit >= 0 ? "var(--bull)" : "var(--bear)"
            }}
          >
            {netProfit >= 0 ? "+" : ""}
            {formatCurrency(netProfit, compactNumbers)}
          </div>
        </div>

        <div className="op-card" style={{ padding: "16px" }}>
          <div style={{ fontSize: "12px", color: "var(--text-secondary)" }}>PROJECTED EQUITY</div>
          <div style={{ fontSize: "23px", fontWeight: 700, marginTop: "6px" }}>
            {formatCurrency(finalCapital, compactNumbers)}
          </div>
        </div>

        <div className="op-card" style={{ padding: "16px" }}>
          <div style={{ fontSize: "12px", color: "var(--text-secondary)" }}>ESTIMATED WIN RATE</div>
          <div style={{ fontSize: "23px", fontWeight: 700, marginTop: "6px", color: "var(--bull)" }}>
            {winRate}%
          </div>
        </div>

        <div className="op-card" style={{ padding: "16px" }}>
          <div style={{ fontSize: "12px", color: "var(--text-secondary)" }}>SAMPLE SETUPS</div>
          <div style={{ fontSize: "23px", fontWeight: 700, marginTop: "6px" }}>
            {wins}W / {losses}L
          </div>
        </div>
      </div>
    </div>
  );
}

export function AlertsView({ alerts = [], onTriggerTestAlert, onClearAlerts }) {
  return (
    <div className="op-card" style={{ padding: "18px", display: "flex", flexDirection: "column", gap: "14px" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "10px" }}>
        <div style={{ display: "flex", alignItems: "center", gap: "8px", fontWeight: 700 }}>
          <Bell size={18} color="var(--bull)" />
          <span>Live Order Block Alerts ({alerts.length})</span>
        </div>

        <div style={{ display: "flex", gap: "8px" }}>
          <button
            type="button"
            onClick={onTriggerTestAlert}
            style={{
              padding: "7px 13px",
              borderRadius: "8px",
              border: "none",
              backgroundColor: "var(--accent)",
              color: "#ffffff",
              fontWeight: 600,
              fontSize: "12.5px",
              cursor: "pointer"
            }}
          >
            Test Alert Chime &amp; Flash
          </button>

          {alerts.length > 0 && (
            <button
              type="button"
              onClick={onClearAlerts}
              style={{
                padding: "7px 13px",
                borderRadius: "8px",
                border: "1px solid var(--border-color)",
                backgroundColor: "transparent",
                color: "var(--text-secondary)",
                fontWeight: 600,
                fontSize: "12.5px",
                cursor: "pointer"
              }}
            >
              Clear
            </button>
          )}
        </div>
      </div>

      {alerts.length === 0 ? (
        <div style={{ fontSize: "13px", color: "var(--text-secondary)", padding: "12px 0" }}>
          No new alerts yet. Click &ldquo;Test Alert Chime &amp; Flash&rdquo; or refresh scanner to detect new Order Block entries.
        </div>
      ) : (
        <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
          {alerts.map((a) => {
            const isBull = a.side === "bull";
            return (
              <div
                key={a.id}
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  padding: "12px 14px",
                  borderRadius: "10px",
                  border: "1px solid var(--border-color)",
                  backgroundColor: "var(--bg-main)"
                }}
              >
                <div>
                  <div style={{ fontWeight: 700, fontSize: "14px" }}>
                    {a.symbol} •{" "}
                    <span style={{ color: isBull ? "var(--bull)" : "var(--bear)" }}>
                      {a.message}
                    </span>
                  </div>
                  <div style={{ fontSize: "12px", color: "var(--text-secondary)", marginTop: "2px" }}>
                    Zone: {a.zone}
                  </div>
                </div>
                <div style={{ fontSize: "11.5px", color: "var(--text-secondary)" }}>
                  {a.time}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

export function LearningVideosView({ onNavigateTab }) {
  const [selectedVideo, setSelectedVideo] = useState(LEARNING_VIDEOS[0]);

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "18px" }}>
      <div className="op-card" style={{ padding: "18px", display: "flex", flexDirection: "column", gap: "12px" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "8px" }}>
          <span
            style={{
              fontSize: "11px",
              fontWeight: 700,
              padding: "3px 9px",
              borderRadius: "999px",
              backgroundColor: "var(--accent-bg)",
              color: "var(--accent)"
            }}
          >
            {selectedVideo.level} • {selectedVideo.duration}
          </span>
          <button
            type="button"
            onClick={() => onNavigateTab("scanner")}
            style={{
              padding: "6px 12px",
              borderRadius: "8px",
              border: "1px solid var(--border-color)",
              backgroundColor: "var(--bg-main)",
              color: "var(--text-primary)",
              fontSize: "12px",
              fontWeight: 600,
              cursor: "pointer"
            }}
          >
            Practice in Scanner →
          </button>
        </div>

        <div style={{ fontSize: "17px", fontWeight: 700 }}>{selectedVideo.title}</div>
        <p style={{ fontSize: "13px", color: "var(--text-secondary)" }}>{selectedVideo.summary}</p>
        <div
          style={{
            padding: "10px 12px",
            borderRadius: "8px",
            backgroundColor: "var(--bg-main)",
            border: "1px solid var(--bull-border)",
            fontSize: "12.5px",
            color: "var(--bull)",
            fontWeight: 600
          }}
        >
          Key Takeaway: {selectedVideo.keyTakeaway}
        </div>
      </div>

      <div className="op-grid-2">
        {LEARNING_VIDEOS.map((vid) => {
          const active = selectedVideo.id === vid.id;
          return (
            <div
              key={vid.id}
              onClick={() => setSelectedVideo(vid)}
              className="op-card"
              style={{
                padding: "16px",
                cursor: "pointer",
                borderColor: active ? "var(--accent)" : "var(--border-color)",
                display: "flex",
                flexDirection: "column",
                gap: "8px"
              }}
            >
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <span style={{ fontSize: "11.5px", fontWeight: 700, color: "var(--accent)" }}>
                  {vid.level}
                </span>
                <span style={{ fontSize: "11.5px", color: "var(--text-muted)" }}>{vid.duration}</span>
              </div>
              <div style={{ display: "flex", alignItems: "flex-start", gap: "8px" }}>
                <PlayCircle size={18} color="var(--bull)" style={{ flexShrink: 0, marginTop: "2px" }} />
                <div style={{ fontWeight: 700, fontSize: "14px" }}>{vid.title}</div>
              </div>
              <p style={{ fontSize: "12.5px", color: "var(--text-secondary)" }}>{vid.summary}</p>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export function SettingsView({
  settings,
  onUpdateSettings,
  onSignOut,
  onOpenAuth,
  isSignedIn = false
}) {
  const [profileForm, setProfileForm] = useState({
    name: settings.profileName || "Drij",
    email: settings.profileEmail || "drijsavaj234@gmail.com",
    mobile: settings.profileMobile || "99041 43142",
    avatarId: settings.avatarId || "trend"
  });
  const [savedNotice, setSavedNotice] = useState("");
  const [showPlans, setShowPlans] = useState(false);

  const selectedAvatar =
    AVATAR_OPTIONS.find((a) => a.id === profileForm.avatarId) || AVATAR_OPTIONS[3];
  const HeroAvatarIcon = selectedAvatar.icon;

  const displayName = (settings.profileName || profileForm.name || "Drij").trim() || "Drij";
  const displayEmail = (settings.profileEmail || profileForm.email || "drijsavaj234@gmail.com").trim();
  const memberSince = settings.memberSince || "Member since Dec 2026";

  const toggleSetting = (key) => {
    onUpdateSettings((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  function handleNameChange(e) {
    const cleaned = e.target.value.replace(/[^a-zA-Z\s]/g, "").slice(0, 20);
    setProfileForm((prev) => ({ ...prev, name: cleaned }));
  }

  function handleSaveProfile(e) {
    e.preventDefault();
    const finalName = profileForm.name.trim() || "Drij";
    onUpdateSettings((prev) => ({
      ...prev,
      profileName: finalName,
      profileEmail: profileForm.email.trim(),
      profileMobile: profileForm.mobile.trim(),
      avatarId: profileForm.avatarId
    }));
    setSavedNotice("Profile saved");
    setTimeout(() => setSavedNotice(""), 2000);
  }

  function handleSessionAction() {
    if (isSignedIn) {
      onSignOut?.();
      setSavedNotice("Signed out");
      setTimeout(() => setSavedNotice(""), 2000);
    } else if (onOpenAuth) {
      onOpenAuth();
    } else {
      setSavedNotice("Session reset to Guest");
      setTimeout(() => setSavedNotice(""), 2000);
    }
  }

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "18px", maxWidth: "820px" }}>
      {/* Top Profile Summary Hero */}
      <div
        className="op-card"
        style={{
          padding: "18px 20px",
          display: "flex",
          alignItems: "center",
          gap: "16px",
          flexWrap: "wrap"
        }}
      >
        <div
          style={{
            width: "62px",
            height: "62px",
            borderRadius: "50%",
            backgroundColor: selectedAvatar.bg,
            border: "2px solid var(--border-strong)",
            boxShadow: `0 0 0 3px ${selectedAvatar.bg}33`,
            color: "#ffffff",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            flexShrink: 0
          }}
        >
          <HeroAvatarIcon size={28} />
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: "2px" }}>
          <div style={{ fontSize: "19px", fontWeight: 700, letterSpacing: "-0.01em" }}>
            {displayName}
          </div>
          <div style={{ fontSize: "13px", color: "var(--text-secondary)" }}>
            {displayEmail}
          </div>
          <div style={{ fontSize: "11.5px", color: "var(--text-muted)", marginTop: "2px" }}>
            {memberSince} • {isSignedIn ? "Verified session" : "Public guest mode"}
          </div>
        </div>
      </div>

      {/* Plan Card */}
      <div className="op-card" style={{ padding: "20px", display: "flex", flexDirection: "column", gap: "14px" }}>
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            flexWrap: "wrap",
            gap: "12px"
          }}
        >
          <div style={{ display: "flex", gap: "36px", flexWrap: "wrap", alignItems: "baseline" }}>
            <span style={{ fontWeight: 700, fontSize: "15px", color: "var(--text-secondary)" }}>
              Plan
            </span>
            <div>
              <div style={{ display: "flex", alignItems: "center", gap: "8px", flexWrap: "wrap" }}>
                <span style={{ fontWeight: 700, fontSize: "16px" }}>
                  {settings.activePlan || "No plan yet"}
                </span>
                <span
                  style={{
                    fontSize: "11px",
                    fontWeight: 600,
                    padding: "2px 8px",
                    borderRadius: "6px",
                    backgroundColor: "var(--bg-main)",
                    border: "1px solid var(--border-color)",
                    color: "var(--text-secondary)"
                  }}
                >
                  Free account
                </span>
              </div>
              <div style={{ fontSize: "12.5px", color: "var(--text-secondary)", marginTop: "3px" }}>
                Choose a plan to unlock the live Order Block terminal
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setShowPlans((prev) => !prev)}
            style={{
              display: "flex",
              alignItems: "center",
              gap: "6px",
              padding: "9px 15px",
              borderRadius: "9px",
              border: "none",
              backgroundColor: "var(--accent)",
              color: "#ffffff",
              fontWeight: 700,
              fontSize: "13px",
              cursor: "pointer"
            }}
          >
            <Zap size={15} />
            <span>{showPlans ? "Hide plans" : "See plans"}</span>
          </button>
        </div>

        {showPlans && (
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))",
              gap: "10px",
              paddingTop: "8px",
              borderTop: "1px solid var(--border-color)"
            }}
          >
            {[
              { name: "Daily Pass", price: "₹22 / day", desc: "Full scanner + journal + alerts" },
              { name: "Pro Monthly", price: "₹499 / mo", desc: "Unlimited backtests + priority feeds" }
            ].map((p) => (
              <div
                key={p.name}
                style={{
                  padding: "12px",
                  borderRadius: "9px",
                  backgroundColor: "var(--bg-main)",
                  border: "1px solid var(--border-color)",
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  gap: "8px"
                }}
              >
                <div>
                  <div style={{ fontWeight: 700, fontSize: "13.5px" }}>{p.name}</div>
                  <div style={{ fontSize: "11.5px", color: "var(--text-secondary)" }}>{p.desc}</div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    onUpdateSettings((prev) => ({ ...prev, activePlan: p.name }));
                    setShowPlans(false);
                    setSavedNotice(`${p.name} selected`);
                    setTimeout(() => setSavedNotice(""), 2000);
                  }}
                  style={{
                    padding: "6px 10px",
                    borderRadius: "7px",
                    border: "none",
                    backgroundColor: "var(--bull)",
                    color: "#ffffff",
                    fontSize: "11.5px",
                    fontWeight: 700,
                    cursor: "pointer"
                  }}
                >
                  {p.price}
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Profile Card */}
      <form
        onSubmit={handleSaveProfile}
        className="op-card"
        style={{ padding: "20px", display: "flex", flexDirection: "column", gap: "16px" }}
      >
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "8px" }}>
          <div>
            <div style={{ fontWeight: 700, fontSize: "16px" }}>Profile</div>
            <div style={{ fontSize: "12px", color: "var(--text-secondary)" }}>
              Other members only see your picture and profile name
            </div>
          </div>
          {savedNotice && (
            <span style={{ fontSize: "12px", fontWeight: 700, color: "var(--bull)" }}>
              ✓ {savedNotice}
            </span>
          )}
        </div>

        <div>
          <div style={{ display: "flex", justifyContent: "space-between", fontSize: "12px", color: "var(--text-secondary)", marginBottom: "10px" }}>
            <span>Profile picture</span>
            <span style={{ fontWeight: 600, color: "var(--text-primary)" }}>{selectedAvatar.label}</span>
          </div>
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fill, minmax(42px, 1fr))",
              gap: "8px"
            }}
          >
            {AVATAR_OPTIONS.map((av) => {
              const IconComp = av.icon;
              const selected = profileForm.avatarId === av.id;
              return (
                <button
                  key={av.id}
                  type="button"
                  title={av.label}
                  onClick={() => setProfileForm((prev) => ({ ...prev, avatarId: av.id }))}
                  style={{
                    width: "42px",
                    height: "42px",
                    borderRadius: "50%",
                    border: selected ? "2.5px solid #ffffff" : "1px solid transparent",
                    outline: selected ? "2px solid var(--accent)" : "none",
                    backgroundColor: av.bg,
                    color: "#ffffff",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    cursor: "pointer",
                    position: "relative"
                  }}
                >
                  <IconComp size={18} />
                </button>
              );
            })}
          </div>
        </div>

        <div>
          <div style={{ display: "flex", justifyContent: "space-between", fontSize: "12px", marginBottom: "6px" }}>
            <span style={{ fontWeight: 600 }}>Profile name</span>
            <span style={{ color: "var(--text-muted)" }}>{profileForm.name.length}/20</span>
          </div>
          <input
            type="text"
            value={profileForm.name}
            onChange={handleNameChange}
            placeholder="Drij"
            style={{
              width: "100%",
              padding: "10px 12px",
              borderRadius: "8px",
              border: "1px solid var(--border-color)",
              backgroundColor: "var(--bg-main)",
              color: "var(--text-primary)",
              fontSize: "13.5px"
            }}
          />
          <div style={{ fontSize: "11.5px", color: "var(--text-muted)", marginTop: "4px" }}>
            Letters only • up to 20 • shown on your community posts
          </div>
        </div>

        <div className="op-grid-2">
          <div>
            <label style={{ display: "block", fontSize: "12px", fontWeight: 600, marginBottom: "6px" }}>
              Email
            </label>
            <input
              type="email"
              value={profileForm.email}
              onChange={(e) => setProfileForm((prev) => ({ ...prev, email: e.target.value }))}
              style={{
                width: "100%",
                padding: "10px 12px",
                borderRadius: "8px",
                border: "1px solid var(--border-color)",
                backgroundColor: "var(--bg-main)",
                color: "var(--text-primary)",
                fontSize: "13px"
              }}
            />
          </div>

          <div>
            <label style={{ display: "block", fontSize: "12px", fontWeight: 600, marginBottom: "6px" }}>
              Mobile • optional
            </label>
            <div style={{ display: "flex", gap: "8px" }}>
              <span
                style={{
                  padding: "10px 11px",
                  borderRadius: "8px",
                  border: "1px solid var(--border-color)",
                  backgroundColor: "var(--bg-main)",
                  color: "var(--text-secondary)",
                  fontSize: "13px"
                }}
              >
                +91
              </span>
              <input
                type="text"
                value={profileForm.mobile}
                onChange={(e) => setProfileForm((prev) => ({ ...prev, mobile: e.target.value }))}
                style={{
                  flex: 1,
                  padding: "10px 12px",
                  borderRadius: "8px",
                  border: "1px solid var(--border-color)",
                  backgroundColor: "var(--bg-main)",
                  color: "var(--text-primary)",
                  fontSize: "13px"
                }}
              />
            </div>
          </div>
        </div>

        <div style={{ display: "flex", justifyContent: "flex-end" }}>
          <button
            type="submit"
            style={{
              display: "flex",
              alignItems: "center",
              gap: "6px",
              padding: "9px 16px",
              borderRadius: "8px",
              border: "none",
              backgroundColor: "var(--accent)",
              color: "#ffffff",
              fontWeight: 700,
              fontSize: "13px",
              cursor: "pointer"
            }}
          >
            <Check size={15} />
            <span>Save profile</span>
          </button>
        </div>
      </form>

      {/* Preferences Card */}
      <div className="op-card" style={{ padding: "20px", display: "flex", flexDirection: "column", gap: "14px" }}>
        <div>
          <div style={{ fontWeight: 700, fontSize: "16px" }}>Preferences</div>
          <div style={{ fontSize: "12px", color: "var(--text-secondary)" }}>
            {settings.theme === "dark" ? "Dark" : "Light"} theme • opens {settings.openAfterSignIn === "scanner" ? "Order Block" : "Home"} •{" "}
            {settings.visualAlert ? "visual alerts" : "standard alerts"}
          </div>
        </div>

        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            flexWrap: "wrap",
            gap: "10px",
            padding: "12px 0",
            borderBottom: "1px solid var(--border-color)"
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
            <Sun size={17} color="#f59e0b" />
            <span style={{ fontWeight: 600, fontSize: "13.5px" }}>Theme</span>
          </div>

          <div
            style={{
              display: "flex",
              gap: "4px",
              backgroundColor: "var(--bg-main)",
              padding: "4px",
              borderRadius: "9px",
              border: "1px solid var(--border-color)"
            }}
          >
            {[
              { id: "light", label: "Light", icon: Sun },
              { id: "dark", label: "Dark", icon: Moon },
              { id: "system", label: "System", icon: Monitor }
            ].map((mode) => {
              const Icon = mode.icon;
              const active = settings.themeMode === mode.id;
              return (
                <button
                  key={mode.id}
                  type="button"
                  onClick={() => {
                    const resolved =
                      mode.id === "system"
                        ? window.matchMedia?.("(prefers-color-scheme: dark)").matches
                          ? "dark"
                          : "light"
                        : mode.id;
                    onUpdateSettings((prev) => ({
                      ...prev,
                      themeMode: mode.id,
                      theme: resolved
                    }));
                  }}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: "5px",
                    padding: "6px 11px",
                    borderRadius: "7px",
                    border: "none",
                    cursor: "pointer",
                    fontSize: "12px",
                    fontWeight: 600,
                    backgroundColor: active ? "var(--bg-card-elevated)" : "transparent",
                    color: active ? "var(--text-primary)" : "var(--text-secondary)"
                  }}
                >
                  <Icon size={13} />
                  <span>{mode.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            flexWrap: "wrap",
            gap: "10px",
            padding: "12px 0",
            borderBottom: "1px solid var(--border-color)"
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
            <LogIn size={17} color="var(--accent)" />
            <span style={{ fontWeight: 600, fontSize: "13.5px" }}>Open after sign-in</span>
          </div>

          <div
            style={{
              display: "flex",
              gap: "4px",
              backgroundColor: "var(--bg-main)",
              padding: "4px",
              borderRadius: "9px",
              border: "1px solid var(--border-color)"
            }}
          >
            {[
              { id: "home", label: "Home" },
              { id: "scanner", label: "Order Block" }
            ].map((opt) => {
              const active = settings.openAfterSignIn === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => onUpdateSettings((prev) => ({ ...prev, openAfterSignIn: opt.id }))}
                  style={{
                    padding: "6px 12px",
                    borderRadius: "7px",
                    border: "none",
                    cursor: "pointer",
                    fontSize: "12px",
                    fontWeight: 600,
                    backgroundColor: active ? "var(--bg-card-elevated)" : "transparent",
                    color: active ? "var(--text-primary)" : "var(--text-secondary)"
                  }}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>
        </div>

        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            gap: "12px",
            padding: "12px 0",
            borderBottom: "1px solid var(--border-color)"
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
            <Volume2 size={17} color="var(--bull)" />
            <div>
              <div style={{ fontWeight: 600, fontSize: "13.5px" }}>Sound alert</div>
              <div style={{ fontSize: "12px", color: "var(--text-secondary)" }}>
                Chime when a new stock enters the top picks
              </div>
            </div>
          </div>
          <PillSwitch checked={settings.soundAlert} onChange={() => toggleSetting("soundAlert")} />
        </div>

        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            gap: "12px",
            padding: "12px 0",
            borderBottom: "1px solid var(--border-color)"
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
            <Sparkles size={17} color="var(--accent)" />
            <div>
              <div style={{ fontWeight: 600, fontSize: "13.5px" }}>Visual alert</div>
              <div style={{ fontSize: "12px", color: "var(--text-secondary)" }}>
                Flash the row of a new top pick
              </div>
            </div>
          </div>
          <PillSwitch checked={settings.visualAlert} onChange={() => toggleSetting("visualAlert")} />
        </div>

        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            gap: "12px",
            padding: "12px 0"
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
            <Hash size={17} color="var(--text-secondary)" />
            <div>
              <div style={{ fontWeight: 600, fontSize: "13.5px" }}>Compact numbers</div>
              <div style={{ fontSize: "12px", color: "var(--text-secondary)" }}>
                ₹1.2L instead of ₹1,20,000
              </div>
            </div>
          </div>
          <PillSwitch checked={settings.compactNumbers} onChange={() => toggleSetting("compactNumbers")} />
        </div>
      </div>

      {/* Session / Sign Out Card */}
      <div
        className="op-card"
        style={{
          padding: "18px 20px",
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          flexWrap: "wrap",
          gap: "12px"
        }}
      >
        <div>
          <div style={{ fontWeight: 700, fontSize: "15px" }}>
            {isSignedIn ? "Sign out" : "Sign in to your account"}
          </div>
          <div style={{ fontSize: "12px", color: "var(--text-secondary)" }}>
            {isSignedIn
              ? "Ends your session on this device"
              : "Open email OTP sign-in to sync your account session"}
          </div>
        </div>
        <button
          type="button"
          onClick={handleSessionAction}
          style={{
            display: "flex",
            alignItems: "center",
            gap: "7px",
            padding: "8px 14px",
            borderRadius: "8px",
            border: isSignedIn ? "1px solid var(--bear-border)" : "none",
            backgroundColor: isSignedIn ? "var(--bear-bg)" : "var(--accent)",
            color: isSignedIn ? "var(--bear)" : "#ffffff",
            fontWeight: 600,
            fontSize: "13px",
            cursor: "pointer"
          }}
        >
          {isSignedIn ? <LogOut size={15} /> : <LogIn size={15} />}
          <span>{isSignedIn ? "Sign out" : "Sign in"}</span>
        </button>
      </div>
    </div>
  );
}