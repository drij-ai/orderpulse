import { useState, useEffect, useCallback, useRef } from "react";
import { RefreshCw } from "lucide-react";
import Navbar from "./components/Navbar";
import LandingHero from "./components/LandingHero";
import HomeView from "./components/HomeView";
import ScannerView from "./components/ScannerView";
import JournalView from "./components/JournalView";
import {
  CommunityView,
  FeedbackView
} from "./components/CommunityFeedbackViews";
import {
  BacktestView,
  AlertsView,
  LearningVideosView,
  SettingsView
} from "./components/SecondaryViews";
import { playAlertChime } from "./utils/helpers";
import AuthGateView from "./components/AuthGateView";
import ErrorBoundary from "./components/ErrorBoundary";
import {
  fetchMarketOverview,
  fetchLiveTick,
  fetchOrderBlockScanner,
  fetchJournalTrades,
  fetchJournalAnalytics,
  createTradeEntry,
  deleteTradeEntry,
  fetchCommunityPosts,
  createCommunityPost,
  toggleCommunityPostLike,
  addCommunityPostComment,
  fetchFeedbackList,
  createFeedbackItem
} from "./services/api";

const DEFAULT_SETTINGS = {
  theme: "dark",
  themeMode: "dark",
  openAfterSignIn: "home",
  profileName: "Trader",
  profileEmail: "",
  profileMobile: "",
  avatarId: "leaf",
  compactNumbers: false,
  soundAlert: true,
  visualAlert: true
};

const TAB_TITLES = {
  home: {
    title: "Command Center Home",
    subtitle: "NSE F&O Order Block bias, sector pulse, journal edge & desk activity"
  },
  scanner: {
    title: "Order Block Scanner",
    subtitle: "Real-time institutional demand & supply zones across NSE F&O"
  },
  journal: {
    title: "Trading Journal & Analytics",
    subtitle: "Track P&L performance by setup, weekday, and trading discipline"
  },
  community: {
    title: "Trader Community",
    subtitle: "Share Order Block setups, discuss OI build-up, and review trade logic"
  },
  backtest: {
    title: "Strategy Backtester",
    subtitle: "Simulate Order Block setups with custom capital and R:R rules"
  },
  alerts: {
    title: "Real-Time Alerts",
    subtitle: "Instant audio and visual notifications for fresh Order Block triggers"
  },
  feedback: {
    title: "Feedback & Roadmap",
    subtitle: "Share UI/UX notes, scanner enhancements, or feature requests"
  },
  learning: {
    title: "Learning Videos",
    subtitle: "Order Block price action, OI build-up & disciplined execution lessons"
  },
  settings: {
    title: "Terminal Settings",
    subtitle: "Customize theme, number formatting, and alert behavior"
  }
};

const BACKEND_UNREACHABLE_MSG =
  "Backend service unavailable on configured API URL. Start the server and verify VITE_API_URL.";

const INITIAL_ALERTS = [
  {
    id: 1,
    symbol: "SBIN",
    side: "bull",
    message: "BULLISH_OB • LONG BUILD-UP",
    zone: "836.2 - 838.4",
    time: "09:35 IST"
  },
  {
    id: 2,
    symbol: "INFY",
    side: "bear",
    message: "BEARISH_OB • SHORT BUILD-UP",
    zone: "1606 - 1612.5",
    time: "09:35 IST"
  }
];

function readStoredJson(key, fallback) {
  try {
    const saved = localStorage.getItem(key);
    return saved ? JSON.parse(saved) : fallback;
  } catch {
    return fallback;
  }
}

function writeStoredJson(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // ignore storage quota/privacy errors
  }
}

function removeStoredKey(key) {
  try {
    localStorage.removeItem(key);
  } catch {
    // ignore storage quota/privacy errors
  }
}

export default function App() {
  const [activeTab, setActiveTab] = useState("home");
  const [showAuthModal, setShowAuthModal] = useState(false);
  const [liveFeedEnabled, setLiveFeedEnabled] = useState(true);
  const [lastSyncedAt, setLastSyncedAt] = useState("");

  const [settings, setSettings] = useState(() => ({
    ...DEFAULT_SETTINGS,
    ...readStoredJson("orderpulse_settings", {})
  }));

  const [authSession, setAuthSession] = useState(() =>
    readStoredJson("orderpulse_auth_session", null)
  );

  const [overviewData, setOverviewData] = useState(null);
  const [scannerData, setScannerData] = useState(null);
  const [scannerSide, setScannerSide] = useState("all");
  const [scannerSearch, setScannerSearch] = useState("");
  const [loadingScanner, setLoadingScanner] = useState(false);

  const [trades, setTrades] = useState([]);
  const [analytics, setAnalytics] = useState(null);
  const [journalSide, setJournalSide] = useState("All");
  const [journalSetup, setJournalSetup] = useState("All");
  const [journalSearch, setJournalSearch] = useState("");

  const [posts, setPosts] = useState([]);
  const [communitySide, setCommunitySide] = useState("all");
  const [communitySearch, setCommunitySearch] = useState("");
  const [feedbackItems, setFeedbackItems] = useState([]);

  const [alerts, setAlerts] = useState(INITIAL_ALERTS);
  const [flashingSymbols, setFlashingSymbols] = useState([]);
  const [errorMsg, setErrorMsg] = useState("");
  const prevTopSymbolRef = useRef(null);
  const alertedBreakoutsRef = useRef(new Set());

  useEffect(() => {
    const activeTheme = settings.theme || settings.themeMode || "dark";
    document.documentElement.setAttribute("data-theme", activeTheme);
    writeStoredJson("orderpulse_settings", settings);
  }, [settings]);

  const triggerFlashAndSound = useCallback(
    (symbols) => {
      if (settings.soundAlert) {
        playAlertChime();
      }
      if (settings.visualAlert && symbols.length > 0) {
        setFlashingSymbols(symbols);
        setTimeout(() => {
          setFlashingSymbols([]);
        }, 1400);
      }
    },
    [settings.soundAlert, settings.visualAlert]
  );

  const activeUserEmail = (authSession?.email || "guest").trim().toLowerCase();

  const fetchOverview = useCallback(
    async (force = false) => {
      try {
        const data = await fetchMarketOverview(activeUserEmail, force);
        setOverviewData(data);
        setErrorMsg("");
      } catch {
        setErrorMsg(BACKEND_UNREACHABLE_MSG);
      }
    },
    [activeUserEmail]
  );

  const fetchScanner = useCallback(
    async (withAlert = false, force = false) => {
      setLoadingScanner(true);
      try {
        const data = await fetchOrderBlockScanner({
          side: scannerSide,
          search: scannerSearch,
          force
        });
        setScannerData(data);
        setErrorMsg("");

        if (withAlert && data.results?.length > 0) {
          const top = data.results[0];
          triggerFlashAndSound([top.symbol]);
          setAlerts((prev) => [
            {
              id: Date.now(),
              symbol: top.symbol,
              side: top.side,
              message: `${top.orderBlock?.type} • ${top.buildUp}`,
              zone: top.orderBlock?.label || "-",
              time: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })
            },
            ...prev
          ]);
        }
      } catch {
        setErrorMsg(BACKEND_UNREACHABLE_MSG);
      } finally {
        setLoadingScanner(false);
      }
    },
    [scannerSide, scannerSearch, triggerFlashAndSound]
  );

  const fetchJournal = useCallback(async () => {
    try {
      const [tradesJson, analyticsJson] = await Promise.all([
        fetchJournalTrades({
          side: journalSide,
          setup: journalSetup,
          symbol: journalSearch,
          userEmail: activeUserEmail
        }),
        fetchJournalAnalytics(activeUserEmail)
      ]);

      setTrades(tradesJson.trades || []);
      setAnalytics(analyticsJson);
      setErrorMsg("");
    } catch {
      setErrorMsg(BACKEND_UNREACHABLE_MSG);
    }
  }, [journalSide, journalSetup, journalSearch, activeUserEmail]);

  const fetchCommunity = useCallback(async () => {
    try {
      const data = await fetchCommunityPosts({
        side: communitySide,
        search: communitySearch
      });
      setPosts(data.posts || []);
      setErrorMsg("");
    } catch {
      setErrorMsg(BACKEND_UNREACHABLE_MSG);
    }
  }, [communitySide, communitySearch]);

  const fetchFeedback = useCallback(async () => {
    try {
      const data = await fetchFeedbackList();
      setFeedbackItems(data.feedback || []);
      setErrorMsg("");
    } catch {
      setErrorMsg(BACKEND_UNREACHABLE_MSG);
    }
  }, []);

  useEffect(() => {
    fetchOverview();
  }, [fetchOverview]);

  useEffect(() => {
    fetchScanner(false);
  }, [fetchScanner]);

  useEffect(() => {
    fetchJournal();
  }, [fetchJournal]);

  useEffect(() => {
    fetchCommunity();
  }, [fetchCommunity]);

  useEffect(() => {
    fetchFeedback();
  }, [fetchFeedback]);

  const evaluateLiveAlerts = useCallback(
    (ticks = []) => {
      if (!Array.isArray(ticks) || ticks.length === 0) return;

      const sortedTicks = [...ticks].sort(
        (a, b) => (Number(a.rank) || 999) - (Number(b.rank) || 999)
      );
      const topTick = sortedTicks[0];
      if (!topTick?.symbol) return;

      // Seed initial leader without firing a false alert on first load
      if (!prevTopSymbolRef.current) {
        prevTopSymbolRef.current = topTick.symbol;
        for (const t of sortedTicks.slice(0, 3)) {
          if (Math.abs(Number(t.changePct) || 0) >= 1.5) {
            const side = Number(t.changePct) >= 0 ? "bull" : "bear";
            alertedBreakoutsRef.current.add(`${t.symbol}:${side}`);
          }
        }
        return;
      }

      const stockLookup = new Map();
      for (const s of scannerData?.results || []) stockLookup.set(s.symbol, s);
      for (const s of overviewData?.bullishBoard || []) stockLookup.set(s.symbol, s);
      for (const s of overviewData?.bearishBoard || []) stockLookup.set(s.symbol, s);

      const newAlerts = [];
      const flashList = [];
      const nowTime = new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });

      if (topTick.symbol !== prevTopSymbolRef.current) {
        const meta = stockLookup.get(topTick.symbol);
        const side = (Number(topTick.changePct) || 0) >= 0 ? "bull" : "bear";
        const chg = Number(topTick.changePct) || 0;
        flashList.push(topTick.symbol);
        newAlerts.push({
          id: Date.now(),
          symbol: topTick.symbol,
          side,
          message: `#1 Rank Jump (${chg >= 0 ? "+" : ""}${chg}%) • ${
            meta?.orderBlock?.type || (side === "bull" ? "BULLISH_OB" : "BEARISH_OB")
          }`,
          zone: meta?.orderBlock?.label || `LTP ${topTick.ltp}`,
          time: nowTime
        });
        prevTopSymbolRef.current = topTick.symbol;
      }

      for (const t of sortedTicks.slice(0, 3)) {
        const chg = Number(t.changePct) || 0;
        if (Math.abs(chg) < 1.5) continue;
        const side = chg >= 0 ? "bull" : "bear";
        const sig = `${t.symbol}:${side}`;
        if (alertedBreakoutsRef.current.has(sig)) continue;

        alertedBreakoutsRef.current.add(sig);
        if (!flashList.includes(t.symbol)) {
          const meta = stockLookup.get(t.symbol);
          flashList.push(t.symbol);
          newAlerts.push({
            id: Date.now() + newAlerts.length + 1,
            symbol: t.symbol,
            side,
            message: `Strong Breakout (${chg >= 0 ? "+" : ""}${chg}%) • ${
              meta?.buildUp || (side === "bull" ? "LONG BUILD-UP" : "SHORT BUILD-UP")
            }`,
            zone: meta?.orderBlock?.label || `LTP ${t.ltp}`,
            time: nowTime
          });
        }
      }

      if (newAlerts.length > 0) {
        triggerFlashAndSound(flashList);
        setAlerts((prev) => [...newAlerts, ...prev].slice(0, 30));
      }
    },
    [scannerData, overviewData, triggerFlashAndSound]
  );

  useEffect(() => {
    if (!liveFeedEnabled) return;

    const timer = setInterval(async () => {
      try {
        const tickJson = await fetchLiveTick();
        setLastSyncedAt(
          tickJson.updatedAt || new Date().toLocaleTimeString("en-IN", { hour12: false })
        );
        evaluateLiveAlerts(tickJson.ticks);

        if (activeTab === "home") {
          fetchOverview();
        } else if (activeTab === "scanner") {
          fetchScanner(false);
        }
      } catch {
        // retain current terminal snapshot on transient network hiccup
      }
    }, 6000);

    return () => clearInterval(timer);
  }, [liveFeedEnabled, activeTab, fetchOverview, fetchScanner, evaluateLiveAlerts]);

  function handleAuthenticated(sessionData) {
    setAuthSession(sessionData);
    writeStoredJson("orderpulse_auth_session", sessionData);
    setSettings((prev) => ({
      ...prev,
      profileName: sessionData.name || prev.profileName,
      profileEmail: sessionData.email || prev.profileEmail
    }));
    if (settings.openAfterSignIn === "scanner") {
      setActiveTab("scanner");
    }
  }

  function handleSignOut() {
    setAuthSession(null);
    setActiveTab("home");
    removeStoredKey("orderpulse_auth_session");
  }

  async function handleAddTrade(payload) {
    await createTradeEntry({ ...payload, userEmail: activeUserEmail });
    await Promise.all([fetchJournal(), fetchOverview()]);
  }

  async function handleDeleteTrade(tradeId) {
    await deleteTradeEntry(tradeId, activeUserEmail);
    await Promise.all([fetchJournal(), fetchOverview()]);
  }

  async function handleSimulateOrderFromScanner(stock) {
    const isBull = stock.side === "bull";
    const entry = stock.ltp;
    const exit = Number((isBull ? entry * 1.012 : entry * 0.988).toFixed(2));

    await handleAddTrade({
      date: new Date().toISOString().slice(0, 10),
      symbol: stock.symbol,
      side: isBull ? "Long" : "Short",
      qty: 50,
      entry,
      exit,
      setup: "Order Block",
      tags: ["Followed plan", "Disciplined"]
    });
    setActiveTab("journal");
  }

  async function handleCreatePost(payload) {
    await createCommunityPost(payload);
    await Promise.all([fetchCommunity(), fetchOverview()]);
  }

  async function handleToggleLike(postId) {
    await toggleCommunityPostLike(postId);
    await fetchCommunity();
  }

  async function handleAddComment(postId, payload) {
    await addCommunityPostComment(postId, payload);
    await fetchCommunity();
  }

  async function handleSubmitFeedback(payload) {
    await createFeedbackItem(payload);
    await Promise.all([fetchFeedback(), fetchOverview()]);
  }

  function handleTestAlert() {
    const sample = scannerData?.results?.[0] || {
      symbol: "SBIN",
      side: "bull",
      buildUp: "LONG BUILD-UP",
      orderBlock: { type: "BULLISH_OB", label: "836.2 - 838.4" }
    };
    triggerFlashAndSound([sample.symbol]);
    setAlerts((prev) => [
      {
        id: Date.now(),
        symbol: sample.symbol,
        side: sample.side,
        message: `${sample.orderBlock?.type} • ${sample.buildUp}`,
        zone: sample.orderBlock?.label || "-",
        time: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })
      },
      ...prev
    ]);
  }

  async function handleRefreshAll() {
    await Promise.all([
      fetchScanner(true, true),
      fetchOverview(true),
      fetchJournal(),
      fetchCommunity()
    ]);
  }

  const currentHeader = TAB_TITLES[activeTab] || TAB_TITLES.home;
  const activeTheme = settings.theme || settings.themeMode || "dark";
  const isSignedIn = Boolean(authSession);
  const activeFeedSource = overviewData?.feedSource || scannerData?.feedSource || "";
  const isRealLiveFeed = Boolean(activeFeedSource && activeFeedSource !== "Fallback");

  const handleToggleTheme = () =>
    setSettings((prev) => {
      const nextTheme = (prev.theme || prev.themeMode || "dark") === "dark" ? "light" : "dark";
      return {
        ...prev,
        theme: nextTheme,
        themeMode: nextTheme
      };
    });

  if (showAuthModal) {
    return (
      <AuthGateView
        isOpen={showAuthModal}
        onClose={() => setShowAuthModal(false)}
        onAuthenticated={handleAuthenticated}
        defaultEmail={authSession?.email || ""}
        theme={activeTheme}
        onToggleTheme={handleToggleTheme}
      />
    );
  }

  return (
    <div className={`${isSignedIn ? "op-shell-sidebar" : "op-shell-top"} ob-grid-bg`}>
      <Navbar
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        alertCount={alerts.length}
        theme={activeTheme}
        onToggleTheme={handleToggleTheme}
        liveFeedEnabled={liveFeedEnabled}
        onToggleLiveFeed={() => setLiveFeedEnabled((prev) => !prev)}
        onRefreshAll={handleRefreshAll}
        loadingScanner={loadingScanner}
        authSession={authSession}
        onOpenSignIn={() => setShowAuthModal(true)}
        onSignOut={handleSignOut}
      />

      <main className={isSignedIn ? "op-main-sidebar" : "op-main-wide"}>
        <ErrorBoundary onReset={() => setActiveTab("home")}>
          {!isSignedIn ? (
            <LandingHero
              overview={overviewData}
              onOpenSignIn={() => setShowAuthModal(true)}
              onOpenScanner={() => setShowAuthModal(true)}
            />
          ) : (
            <>
              <div className="op-subhead-strip">
                <div>
                  <h1 className="op-subhead-title">{currentHeader.title}</h1>
                  <p className="op-subhead-subtitle">
                    {currentHeader.subtitle}
                    {liveFeedEnabled && lastSyncedAt ? ` • Live sync: ${lastSyncedAt}` : ""}
                  </p>
                </div>

                <div className="op-subhead-actions">
                  {activeFeedSource && (
                    <span
                      className="op-market-badge"
                      title="Active live market data feed"
                      style={
                        isRealLiveFeed
                          ? {
                              backgroundColor: "var(--bull-bg)",
                              borderColor: "var(--bull-border)",
                              color: "var(--bull)"
                            }
                          : undefined
                      }
                    >
                      {activeFeedSource}
                    </span>
                  )}
                  <span className="op-market-badge">
                    {overviewData?.marketStatus || scannerData?.marketStatus || "Market open"}
                  </span>
                  <button
                    type="button"
                    onClick={handleRefreshAll}
                    disabled={loadingScanner}
                    className="op-refresh-btn"
                  >
                    <RefreshCw size={14} className={loadingScanner ? "ob-spin" : ""} />
                    <span>{loadingScanner ? "Scanning..." : "Refresh Scan"}</span>
                  </button>
                </div>
              </div>

              {errorMsg && (
                <div className="op-error-banner" role="alert">
                  {errorMsg}
                </div>
              )}

              {activeTab === "home" && (
                <HomeView
                  overview={overviewData}
                  compactNumbers={settings.compactNumbers}
                  onNavigateTab={setActiveTab}
                />
              )}

              {activeTab === "scanner" && (
                <ScannerView
                  scannerData={scannerData}
                  sideFilter={scannerSide}
                  onSideFilterChange={setScannerSide}
                  searchQuery={scannerSearch}
                  onSearchChange={setScannerSearch}
                  compactNumbers={settings.compactNumbers}
                  flashingSymbols={flashingSymbols}
                  onSimulateOrder={handleSimulateOrderFromScanner}
                />
              )}

              {activeTab === "journal" && (
                <JournalView
                  trades={trades}
                  analytics={analytics}
                  userEmail={activeUserEmail}
                  sideFilter={journalSide}
                  onSideFilterChange={setJournalSide}
                  setupFilter={journalSetup}
                  onSetupFilterChange={setJournalSetup}
                  searchQuery={journalSearch}
                  onSearchChange={setJournalSearch}
                  onAddTrade={handleAddTrade}
                  onDeleteTrade={handleDeleteTrade}
                  compactNumbers={settings.compactNumbers}
                />
              )}

              {activeTab === "community" && (
                <CommunityView
                  posts={posts}
                  sideFilter={communitySide}
                  onSideFilterChange={setCommunitySide}
                  searchQuery={communitySearch}
                  onSearchChange={setCommunitySearch}
                  onCreatePost={handleCreatePost}
                  onToggleLike={handleToggleLike}
                  onAddComment={handleAddComment}
                />
              )}

              {activeTab === "backtest" && (
                <BacktestView compactNumbers={settings.compactNumbers} />
              )}

              {activeTab === "alerts" && (
                <AlertsView
                  alerts={alerts}
                  onTriggerTestAlert={handleTestAlert}
                  onClearAlerts={() => setAlerts([])}
                />
              )}

              {activeTab === "feedback" && (
                <FeedbackView
                  items={feedbackItems}
                  onSubmitFeedback={handleSubmitFeedback}
                />
              )}

              {activeTab === "learning" && (
                <LearningVideosView onNavigateTab={setActiveTab} />
              )}

              {activeTab === "settings" && (
                <SettingsView
                  settings={settings}
                  onUpdateSettings={setSettings}
                  onSignOut={handleSignOut}
                  onOpenAuth={() => setShowAuthModal(true)}
                  isSignedIn={isSignedIn}
                />
              )}
            </>
          )}
        </ErrorBoundary>
      </main>
    </div>
  );
}