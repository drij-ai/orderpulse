import { useState } from "react";
import {
  LayoutDashboard,
  Radar,
  FlaskConical,
  BookOpen,
  Users,
  Bell,
  MessageSquarePlus,
  Settings,
  Activity,
  Menu,
  X
} from "lucide-react";

const NAV_ITEMS = [
  { id: "home", label: "Home", shortLabel: "Home", icon: LayoutDashboard, badge: null },
  { id: "scanner", label: "Order Block Scanner", shortLabel: "Scanner", icon: Radar, badge: "LIVE" },
  { id: "journal", label: "Trading Journal", shortLabel: "Journal", icon: BookOpen, badge: null },
  { id: "community", label: "Community", shortLabel: "Community", icon: Users, badge: null },
  { id: "backtest", label: "Backtest", shortLabel: "Backtest", icon: FlaskConical, badge: null },
  { id: "alerts", label: "Alerts", shortLabel: "Alerts", icon: Bell, badge: null },
  { id: "feedback", label: "Feedback", shortLabel: "Feedback", icon: MessageSquarePlus, badge: null },
  { id: "settings", label: "Settings", shortLabel: "Settings", icon: Settings, badge: null }
];

const BOTTOM_ITEMS = ["home", "scanner", "journal", "community", "alerts"];

export default function Sidebar({
  activeTab,
  onSelectTab,
  alertCount = 0,
  marketStatus = "Market open"
}) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const handleSelect = (id) => {
    onSelectTab(id);
    setMobileMenuOpen(false);
  };

  const renderNavList = () => (
    <nav style={{ display: "flex", flexDirection: "column", gap: "4px" }}>
      {NAV_ITEMS.map((item) => {
        const Icon = item.icon;
        const isActive = activeTab === item.id;
        const showAlertBadge = item.id === "alerts" && alertCount > 0;

        return (
          <button
            key={item.id}
            type="button"
            onClick={() => handleSelect(item.id)}
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              width: "100%",
              padding: "10px 12px",
              borderRadius: "8px",
              border: "none",
              cursor: "pointer",
              fontSize: "13.5px",
              fontWeight: isActive ? 600 : 500,
              color: isActive ? "#ffffff" : "var(--text-secondary)",
              backgroundColor: isActive ? "var(--accent)" : "transparent",
              transition: "all 0.15s ease",
              textAlign: "left"
            }}
          >
            <span style={{ display: "flex", alignItems: "center", gap: "10px" }}>
              <Icon size={17} />
              <span>{item.label}</span>
            </span>

            {item.badge && (
              <span
                style={{
                  fontSize: "10px",
                  fontWeight: 700,
                  padding: "2px 6px",
                  borderRadius: "999px",
                  backgroundColor: isActive ? "rgba(255,255,255,0.22)" : "var(--bull-bg)",
                  color: isActive ? "#ffffff" : "var(--bull)"
                }}
              >
                {item.badge}
              </span>
            )}

            {showAlertBadge && (
              <span
                style={{
                  fontSize: "11px",
                  fontWeight: 700,
                  padding: "1px 7px",
                  borderRadius: "999px",
                  backgroundColor: isActive ? "rgba(255,255,255,0.22)" : "var(--bull)",
                  color: "#ffffff"
                }}
              >
                {alertCount}
              </span>
            )}
          </button>
        );
      })}
    </nav>
  );

  const renderBrand = () => (
    <div
      style={{
        display: "flex",
        alignItems: "center",
        gap: "10px",
        padding: "6px 8px 18px",
        borderBottom: "1px solid var(--border-color)",
        marginBottom: "12px"
      }}
    >
      <div
        style={{
          width: "34px",
          height: "34px",
          borderRadius: "9px",
          background: "linear-gradient(135deg, #10b981, #7c69ef)",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          color: "#ffffff",
          flexShrink: 0
        }}
      >
        <Activity size={18} />
      </div>
      <div>
        <div style={{ fontWeight: 700, fontSize: "16px", letterSpacing: "-0.02em" }}>
          OrderPulse
        </div>
        <div style={{ fontSize: "11px", color: "var(--text-secondary)" }}>
          F&amp;O Liquidity Terminal
        </div>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop Sidebar */}
      <aside className="op-sidebar-desktop">
        <div>
          {renderBrand()}
          {renderNavList()}
        </div>

        <div
          style={{
            padding: "12px",
            borderRadius: "10px",
            backgroundColor: "var(--bg-card)",
            border: "1px solid var(--border-color)",
            fontSize: "12px"
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: "7px", fontWeight: 600 }}>
            <span
              style={{
                width: "8px",
                height: "8px",
                borderRadius: "50%",
                backgroundColor: "var(--bull)",
                display: "inline-block"
              }}
            />
            <span>{marketStatus}</span>
          </div>
          <div style={{ color: "var(--text-secondary)", marginTop: "4px", fontSize: "11px" }}>
            NSE F&amp;O • Persistent v2.0
          </div>
        </div>
      </aside>

      {/* Mobile Top Header */}
      <div className="op-mobile-topbar">
        <div style={{ display: "flex", alignItems: "center", gap: "9px" }}>
          <div
            style={{
              width: "28px",
              height: "28px",
              borderRadius: "8px",
              background: "linear-gradient(135deg, #10b981, #7c69ef)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              color: "#ffffff"
            }}
          >
            <Activity size={15} />
          </div>
          <span style={{ fontWeight: 700, fontSize: "15px" }}>OrderPulse</span>
          <span
            style={{
              fontSize: "10px",
              fontWeight: 700,
              padding: "2px 6px",
              borderRadius: "999px",
              backgroundColor: "var(--bull-bg)",
              color: "var(--bull)"
            }}
          >
            {marketStatus}
          </span>
        </div>

        <button
          type="button"
          onClick={() => setMobileMenuOpen((prev) => !prev)}
          aria-label="Toggle Menu"
          style={{
            backgroundColor: "var(--bg-card)",
            border: "1px solid var(--border-color)",
            color: "var(--text-primary)",
            borderRadius: "8px",
            padding: "7px",
            cursor: "pointer",
            display: "flex",
            alignItems: "center",
            justifyContent: "center"
          }}
        >
          {mobileMenuOpen ? <X size={18} /> : <Menu size={18} />}
        </button>
      </div>

      {/* Mobile Slide-Over Drawer */}
      {mobileMenuOpen && (
        <div
          onClick={() => setMobileMenuOpen(false)}
          style={{
            position: "fixed",
            inset: 0,
            backgroundColor: "rgba(0, 0, 0, 0.65)",
            zIndex: 60,
            display: "flex"
          }}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            style={{
              width: "260px",
              maxWidth: "82vw",
              height: "100%",
              backgroundColor: "var(--bg-sidebar)",
              borderRight: "1px solid var(--border-color)",
              padding: "18px 14px",
              overflowY: "auto",
              display: "flex",
              flexDirection: "column",
              justifyContent: "space-between"
            }}
          >
            <div>
              {renderBrand()}
              {renderNavList()}
            </div>
            <div style={{ fontSize: "11px", color: "var(--text-secondary)", paddingTop: "14px" }}>
              OrderPulse v2.0 • Mobile Terminal
            </div>
          </div>
        </div>
      )}

      {/* Mobile Bottom Quick Nav */}
      <div className="op-mobile-bottombar">
        {NAV_ITEMS.filter((item) => BOTTOM_ITEMS.includes(item.id)).map((item) => {
          const Icon = item.icon;
          const isActive = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => handleSelect(item.id)}
              style={{
                flex: 1,
                background: "transparent",
                border: "none",
                cursor: "pointer",
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                justifyContent: "center",
                gap: "3px",
                color: isActive ? "var(--accent)" : "var(--text-secondary)",
                fontSize: "10.5px",
                fontWeight: isActive ? 700 : 500,
                position: "relative"
              }}
            >
              <Icon size={17} />
              <span>{item.shortLabel}</span>
              {item.id === "alerts" && alertCount > 0 && (
                <span
                  style={{
                    position: "absolute",
                    top: "2px",
                    right: "22%",
                    fontSize: "9px",
                    fontWeight: 700,
                    padding: "0 4px",
                    borderRadius: "999px",
                    backgroundColor: "var(--bull)",
                    color: "#ffffff"
                  }}
                >
                  {alertCount}
                </span>
              )}
            </button>
          );
        })}
      </div>
    </>
  );
}