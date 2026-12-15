import { useEffect, useState } from "react";
import {
  Sun,
  Moon,
  Menu,
  X,
  RefreshCw,
  Bell,
  LayoutDashboard,
  Radar,
  BookOpen,
  Users,
  FlaskConical,
  MessageSquarePlus,
  Settings,
  LogOut
} from "lucide-react";

const PUBLIC_NAV_ITEMS = [
  { id: "ob-how-it-works", label: "Features" },
  { id: "ob-pricing", label: "Pricing" },
  { id: "ob-blog", label: "Blog" },
  { id: "ob-updates", label: "Updates" },
  { id: "ob-testimonials", label: "Testimonials" }
];

const NAV_ITEMS = [
  { id: "home", label: "Home", icon: LayoutDashboard },
  { id: "scanner", label: "Scanner", icon: Radar, badge: "LIVE" },
  { id: "journal", label: "Journal", icon: BookOpen },
  { id: "community", label: "Community", icon: Users },
  { id: "backtest", label: "Backtest", icon: FlaskConical },
  { id: "alerts", label: "Alerts", icon: Bell },
  { id: "feedback", label: "Feedback", icon: MessageSquarePlus },
  { id: "settings", label: "Settings", icon: Settings }
];

export function OrderBlockLogo({ size = 24 }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 28 28"
      fill="none"
      aria-hidden="true"
      className="ob-logo-mark"
      style={{ flexShrink: 0 }}
    >
      <rect x="3" y="4" width="20" height="4.5" rx="2.25" fill="#10b981" />
      <rect x="3" y="11.75" width="14" height="4.5" rx="2.25" fill="#ef4444" />
      <rect x="3" y="19.5" width="22" height="4.5" rx="2.25" fill="#7c69ef" />
    </svg>
  );
}

export default function Navbar({
  activeTab,
  onSelectTab,
  alertCount = 0,
  theme = "dark",
  onToggleTheme,
  liveFeedEnabled = true,
  onToggleLiveFeed,
  onRefreshAll,
  loadingScanner = false,
  authSession = null,
  onOpenSignIn,
  onSignOut
}) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const handleSelect = (id) => {
    onSelectTab(id);
    setMobileMenuOpen(false);
  };

  const handlePublicScroll = (sectionId) => {
    setMobileMenuOpen(false);
    if (sectionId === "ob-hero") {
      window.scrollTo({ top: 0, behavior: "smooth" });
      return;
    }
    const el = document.getElementById(sectionId);
    if (el) el.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    if (!mobileMenuOpen) return;
    const onKeyDown = (e) => {
      if (e.key === "Escape") setMobileMenuOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [mobileMenuOpen]);

  const isSignedIn = Boolean(authSession);

  return (
    <>
      {/* Desktop Left Sidebar (Signed-In Terminal) */}
      {isSignedIn && (
        <aside className="ob-desktop-sidebar" aria-label="Terminal sidebar navigation">
          <div className="ob-sidebar-top">
            <button
              type="button"
              onClick={() => handleSelect("home")}
              className="ob-brand-btn"
              aria-label="OrderPulse Home"
            >
              <OrderBlockLogo size={24} />
              <span className="ob-brand-text">OrderPulse</span>
            </button>
          </div>

          <nav className="ob-sidebar-nav">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const isActive = activeTab === item.id;
              const showAlertCount = item.id === "alerts" && alertCount > 0;

              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleSelect(item.id)}
                  className={`ob-sidebar-link ${isActive ? "is-active" : ""}`}
                >
                  <Icon size={17} />
                  <span style={{ flex: 1, textAlign: "left" }}>{item.label}</span>
                  {item.badge && <span className="ob-nav-pill-live">{item.badge}</span>}
                  {showAlertCount && <span className="ob-nav-pill-count">{alertCount}</span>}
                </button>
              );
            })}
          </nav>

          <div className="ob-sidebar-bottom">
            <div className="ob-sidebar-controls">
              <button
                type="button"
                onClick={onToggleLiveFeed}
                className={`ob-status-btn ${liveFeedEnabled ? "is-live" : ""}`}
                style={{ flex: 1, justifyContent: "center" }}
                title="Toggle live NSE tick polling"
              >
                <span className="ob-status-dot" />
                <span>{liveFeedEnabled ? "Live" : "Paused"}</span>
              </button>

              <button
                type="button"
                onClick={onRefreshAll}
                disabled={loadingScanner}
                className="ob-icon-btn"
                title="Refresh scan"
                aria-label="Refresh scan"
              >
                <RefreshCw size={15} className={loadingScanner ? "ob-spin" : ""} />
              </button>

              <div className="ob-theme-pill" role="group" aria-label="Theme switcher">
                <button
                  type="button"
                  onClick={() => theme !== "light" && onToggleTheme()}
                  className={`ob-theme-btn ${theme === "light" ? "is-selected" : ""}`}
                  aria-label="Light mode"
                  title="Light mode"
                >
                  <Sun size={14} />
                </button>
                <button
                  type="button"
                  onClick={() => theme !== "dark" && onToggleTheme()}
                  className={`ob-theme-btn ${theme === "dark" ? "is-selected" : ""}`}
                  aria-label="Dark mode"
                  title="Dark mode"
                >
                  <Moon size={14} />
                </button>
              </div>
            </div>

            <div className="ob-sidebar-user">
              <button
                type="button"
                onClick={() => handleSelect("settings")}
                className="ob-user-chip"
                style={{ flex: 1, minWidth: 0, justifyContent: "flex-start" }}
                title={authSession.email}
              >
                <span className="ob-user-avatar">
                  {(authSession.name || "T").slice(0, 1).toUpperCase()}
                </span>
                <span
                  style={{
                    overflow: "hidden",
                    textOverflow: "ellipsis",
                    whiteSpace: "nowrap"
                  }}
                >
                  {authSession.name}
                </span>
              </button>

              <button
                type="button"
                onClick={onSignOut}
                className="ob-icon-btn"
                title="Sign out"
                aria-label="Sign out"
              >
                <LogOut size={14} />
              </button>
            </div>
          </div>
        </aside>
      )}

      {/* Top Header (Public Landing always; Signed-in only on tablet/mobile <= 1024px) */}
      <header className={`ob-navbar ${isSignedIn ? "ob-mobile-only-header" : ""}`}>
        <div className="ob-navbar-inner">
          <div className="ob-navbar-left">
            <button
              type="button"
              onClick={() => (isSignedIn ? handleSelect("home") : handlePublicScroll("ob-hero"))}
              className="ob-brand-btn"
              aria-label="OrderPulse Home"
            >
              <OrderBlockLogo size={24} />
              <span className="ob-brand-text">OrderPulse</span>
            </button>

            {!isSignedIn && (
              <nav className="ob-nav-links" aria-label="Landing navigation">
                {PUBLIC_NAV_ITEMS.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handlePublicScroll(item.id)}
                    className="ob-nav-link ob-nav-animated"
                  >
                    <span>{item.label}</span>
                  </button>
                ))}
              </nav>
            )}
          </div>

          <div className="ob-navbar-right">
            {isSignedIn && (
              <>
                <button
                  type="button"
                  onClick={onToggleLiveFeed}
                  className={`ob-status-btn ${liveFeedEnabled ? "is-live" : ""}`}
                  title="Toggle live NSE tick polling"
                >
                  <span className="ob-status-dot" />
                  <span className="ob-hide-sm">{liveFeedEnabled ? "Live" : "Paused"}</span>
                </button>

                <button
                  type="button"
                  onClick={onRefreshAll}
                  disabled={loadingScanner}
                  className="ob-icon-btn ob-hide-sm"
                  title="Refresh scan"
                  aria-label="Refresh scan"
                >
                  <RefreshCw size={15} className={loadingScanner ? "ob-spin" : ""} />
                </button>
              </>
            )}

            <div className="ob-theme-pill" role="group" aria-label="Theme switcher">
              <button
                type="button"
                onClick={() => theme !== "light" && onToggleTheme()}
                className={`ob-theme-btn ${theme === "light" ? "is-selected" : ""}`}
                aria-label="Light mode"
                title="Light mode"
              >
                <Sun size={14} />
              </button>
              <button
                type="button"
                onClick={() => theme !== "dark" && onToggleTheme()}
                className={`ob-theme-btn ${theme === "dark" ? "is-selected" : ""}`}
                aria-label="Dark mode"
                title="Dark mode"
              >
                <Moon size={14} />
              </button>
            </div>

            {authSession ? (
              <div className="ob-user-actions">
                <button
                  type="button"
                  onClick={() => handleSelect("settings")}
                  className="ob-user-chip"
                  title={authSession.email}
                >
                  <span className="ob-user-avatar">
                    {(authSession.name || "T").slice(0, 1).toUpperCase()}
                  </span>
                  <span className="ob-hide-sm">{authSession.name}</span>
                </button>
                <button
                  type="button"
                  onClick={onSignOut}
                  className="ob-icon-btn ob-hide-sm"
                  title="Sign out"
                  aria-label="Sign out"
                >
                  <LogOut size={14} />
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={onOpenSignIn}
                className="ob-signin-btn ob-btn-lift"
              >
                Sign in
              </button>
            )}

            <button
              type="button"
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              className="ob-mobile-menu-btn"
              aria-label="Toggle navigation menu"
              aria-expanded={mobileMenuOpen}
            >
              {mobileMenuOpen ? <X size={18} /> : <Menu size={18} />}
            </button>
          </div>
        </div>
      </header>

      {/* Mobile Side Drawer (Slides in from right side) */}
      {mobileMenuOpen && (
        <div
          className="ob-side-drawer-backdrop"
          onClick={() => setMobileMenuOpen(false)}
          role="presentation"
        >
          <aside
            className="ob-side-drawer"
            aria-label="Mobile navigation drawer"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="ob-side-drawer-header">
              <div className="ob-brand-btn" style={{ cursor: "default" }}>
                <OrderBlockLogo size={22} />
                <span className="ob-brand-text" style={{ fontSize: "15.5px" }}>
                  OrderPulse
                </span>
              </div>
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                className="ob-icon-btn"
                aria-label="Close navigation menu"
              >
                <X size={16} />
              </button>
            </div>

            {isSignedIn ? (
              <>
                <div className="ob-side-drawer-list">
                  {NAV_ITEMS.map((item) => {
                    const Icon = item.icon;
                    const isActive = activeTab === item.id;
                    const showAlertCount = item.id === "alerts" && alertCount > 0;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => handleSelect(item.id)}
                        className={`ob-side-drawer-item ${isActive ? "is-active" : ""}`}
                      >
                        <Icon size={17} />
                        <span style={{ flex: 1, textAlign: "left" }}>{item.label}</span>
                        {item.badge && <span className="ob-nav-pill-live">{item.badge}</span>}
                        {showAlertCount && (
                          <span className="ob-nav-pill-count">{alertCount}</span>
                        )}
                      </button>
                    );
                  })}
                </div>

                <div className="ob-side-drawer-footer">
                  <button
                    type="button"
                    onClick={() => {
                      onRefreshAll();
                      setMobileMenuOpen(false);
                    }}
                    className="ob-drawer-secondary-btn"
                  >
                    <RefreshCw size={14} />
                    <span>Refresh</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      onSignOut();
                      setMobileMenuOpen(false);
                    }}
                    className="ob-drawer-secondary-btn"
                  >
                    <LogOut size={14} />
                    <span>Sign out</span>
                  </button>
                </div>
              </>
            ) : (
              <>
                <div className="ob-side-drawer-list">
                  {PUBLIC_NAV_ITEMS.map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => handlePublicScroll(item.id)}
                      className="ob-side-drawer-item"
                    >
                      <span style={{ flex: 1, textAlign: "left" }}>{item.label}</span>
                    </button>
                  ))}
                </div>

                <div className="ob-side-drawer-footer">
                  <button
                    type="button"
                    onClick={() => {
                      setMobileMenuOpen(false);
                      onOpenSignIn();
                    }}
                    className="ob-signin-btn ob-btn-lift"
                    style={{ width: "100%", minHeight: "42px" }}
                  >
                    Sign in
                  </button>
                </div>
              </>
            )}
          </aside>
        </div>
      )}

      {/* Mobile Bottom Quick Bar (Signed-In Terminal Only) */}
      {isSignedIn && (
        <nav className="op-mobile-bottombar" aria-label="Quick mobile navigation">
          {NAV_ITEMS.slice(0, 5).map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleSelect(item.id)}
                style={{
                  display: "flex",
                  flexDirection: "column",
                  alignItems: "center",
                  justifyContent: "center",
                  gap: "3px",
                  border: "none",
                  background: "transparent",
                  color: isActive ? "var(--accent)" : "var(--text-secondary)",
                  fontSize: "10.5px",
                  fontWeight: isActive ? 700 : 500,
                  cursor: "pointer",
                  padding: "4px 6px"
                }}
              >
                <Icon size={17} />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>
      )}
    </>
  );
}