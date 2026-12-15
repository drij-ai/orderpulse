import { useEffect, useRef, useState } from "react";
import {
  ArrowRight,
  PlayCircle,
  CandlestickChart,
  Crosshair,
  CheckCircle2,
  MonitorSmartphone,
  TrendingUp,
  ShieldCheck,
  Zap,
  Check,
  Sparkles,
  Quote,
  BookOpen,
  X
} from "lucide-react";

const SAMPLE_BULL = [
  { symbol: "SBIN", change: "+1.84%", zone: "836.2 - 838.4", rr: "1 : 2.7" },
  { symbol: "AXISBANK", change: "+1.42%", zone: "1158.0 - 1163.5", rr: "1 : 3.1" },
  { symbol: "TECHM", change: "+1.18%", zone: "1671.4 - 1678.0", rr: "1 : 2.4" },
  { symbol: "HDFCBANK", change: "+0.92%", zone: "1731.5 - 1736.8", rr: "1 : 2.9" }
];

const SAMPLE_BEAR = [
  { symbol: "MARICO", change: "-1.36%", zone: "648.0 - 651.2", rr: "1 : 2.2" },
  { symbol: "INFY", change: "-1.15%", zone: "1606.0 - 1612.5", rr: "1 : 2.5" },
  { symbol: "WIPRO", change: "-0.88%", zone: "296.4 - 298.1", rr: "1 : 1.9" }
];

const PRICING_PLANS = [
  {
    id: "demo",
    name: "Free Demo Pass",
    price: "₹0",
    period: "forever",
    desc: "Explore OrderPulse layout, sample scanner boards, and Guest Journal analytics.",
    cta: "Start Free Demo",
    highlight: false,
    features: [
      "Market Breadth & Sector Flow preview",
      "Sample Order Block zone & R:R levels",
      "Guest Trading Journal & Backtester",
      "Dark & Light institutional themes"
    ]
  },
  {
    id: "daily",
    name: "Daily Pass",
    price: "₹22",
    period: "/ day",
    desc: "Pay-as-you-trade full session access for intraday NSE F&O expiries and active days.",
    cta: "Get Daily Pass",
    highlight: false,
    features: [
      "Live 15m NSE Yahoo Finance feed",
      "Interactive Candlestick + OB Zone charts",
      "Liquidity sweep, Support & Resistance lines",
      "Multi-user Email OTP sign-in access"
    ]
  },
  {
    id: "pro",
    name: "Pro Monthly",
    price: "₹499",
    period: "/ month",
    badge: "MOST POPULAR",
    desc: "Complete institutional terminal for daily F&O traders, journaling, and discipline.",
    cta: "Unlock Pro Terminal",
    highlight: true,
    features: [
      "Everything in Daily Pass, unlimited days",
      "Private per-user Trading Journal & 90-day Heatmap",
      "Audio & visual Order Block breakout alerts",
      "Strategy Backtester + Community Setups feed"
    ]
  }
];

const CHANGELOG_UPDATES = [
  {
    version: "v2.1",
    date: "Latest Release",
    tag: "LIVE DATA",
    title: "Live NSE 15m Feed & Interactive Candlestick OB Charts",
    summary:
      "Added interactive SVG candlestick charts inside stock detail popups with shaded Demand/Supply Order Block zones, liquidity sweep lines, and hover OHLC crosshairs."
  },
  {
    version: "v2.0",
    date: "Auth Upgrade",
    tag: "SECURITY",
    title: "Multi-User Email OTP Authentication",
    summary:
      "Passwordless 6-digit Email OTP verification over SMTP so every trader signs in with their own inbox and session."
  },
  {
    version: "v1.9",
    date: "Journal Engine",
    tag: "ANALYTICS",
    title: "Per-User Journal Isolation & 90-Day P&L Heatmap",
    summary:
      "Isolated executions by user email and added a 90-day Daily P&L Calendar Heatmap plus setup, weekday, and habit-tag breakdowns."
  }
];

const TESTIMONIALS = [
  {
    initials: "RS",
    name: "Rohan Sharma",
    role: "NSE BankNifty & Stock F&O Trader",
    quote:
      "Filtering out choppy stocks automatically at 09:20 IST saves me from opening 20 charts. I just check the top Bullish/Bearish Order Block zones and wait for the retest."
  },
  {
    initials: "NP",
    name: "Neha Patel",
    role: "Intraday Momentum & OB Trader",
    quote:
      "Seeing the liquidity sweep line right beneath the Demand OB makes stop-loss placement obvious. The 90-day P&L calendar immediately showed where my FOMO entries hurt."
  },
  {
    initials: "AK",
    name: "Arjun Kulkarni",
    role: "Part-Time Swing & F&O Trader",
    quote:
      "Works smoothly on my phone and laptop with the same dark grid terminal. Logging executions straight from the scanner popup keeps my journal consistent."
  }
];

const BLOG_POSTS = [
  {
    id: "ob-origin",
    tag: "Order Blocks",
    readTime: "4 min read",
    title: "How Institutional Origin Candles Define High-Probability Zones",
    excerpt:
      "Why the last opposing candle before sharp displacement acts as an institutional footprint—and how to avoid weak mid-range zones.",
    body: "Institutional Order Blocks form where large participants absorb resting liquidity before driving price impulsively out of equilibrium. In OrderPulse, the scanner inspects recent 15-minute intraday candles to locate the last bearish origin candle before an upward surge (Demand OB) or the last bullish candle before a selloff (Supply OB), pairing it with sector bias and R:R projection."
  },
  {
    id: "liquidity-traps",
    tag: "Liquidity",
    readTime: "5 min read",
    title: "Spotting Stop-Hunt Liquidity Sweeps Before Entry",
    excerpt:
      "Understanding why breakouts fail right below support or above resistance—and how to use liquidity levels for cleaner invalidation.",
    body: "Retail stop-losses cluster just beyond obvious swing highs and lows. Smart money frequently sweeps those clusters to fill orders before reversing into the true trend. By marking the Liquidity level alongside Support, Resistance, and the Order Block box on the 15m chart, you can wait for the sweep instead of getting trapped on the wrong side."
  },
  {
    id: "journal-edge",
    tag: "Psychology",
    readTime: "3 min read",
    title: "Using Setup Tags & Daily P&L Heatmaps to Cut Revenge Trades",
    excerpt:
      "How tagging executions as Followed Plan, FOMO, or Early Exit reveals which setups actually pay your account.",
    body: "Most traders know their total P&L, but few measure how much money goes to emotional entries versus A+ Order Block setups. OrderPulse isolates each trader's journal by email and maps daily net P&L on a 90-day calendar heatmap alongside behavioral tag stats so you can double down on disciplined setups."
  }
];

export default function LandingHero({ overview, onOpenSignIn, onOpenScanner }) {
  const [selectedArticle, setSelectedArticle] = useState(null);
  const rootRef = useRef(null);

  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;

    const targets = root.querySelectorAll("[data-ob-reveal]");
    if (typeof IntersectionObserver === "undefined") {
      targets.forEach((el) => el.classList.add("is-visible"));
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-visible");
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.05, rootMargin: "0px 0px -10px 0px" }
    );

    targets.forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (!selectedArticle) return;
    const onKeyDown = (e) => {
      if (e.key === "Escape") setSelectedArticle(null);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [selectedArticle]);

  const counts = overview?.scannerCounts || { total: 16, bullish: 9, bearish: 7 };
  const bullList = (overview?.bullishBoard?.length ? overview.bullishBoard : SAMPLE_BULL).slice(0, 4);
  const bearList = (overview?.bearishBoard?.length ? overview.bearishBoard : SAMPLE_BEAR).slice(0, 3);

  return (
    <section ref={rootRef} className="ob-landing-section">
      {/* Hero Split */}
      <div className="ob-hero-grid">
        <div className="ob-hero-copy">
          <h1 className="ob-hero-title ob-anim-up" style={{ "--ob-delay": "40ms" }}>
            See Actual{" "}
            <span className="ob-hero-highlight">Order Block</span>
            <br />
            <span className="ob-hero-amp">&amp;</span>{" "}
            <span className="ob-hero-liquidity">Liquidity</span>
          </h1>

          <ul className="ob-hero-features">
            <li className="ob-anim-up" style={{ "--ob-delay": "130ms" }}>
              <CandlestickChart size={19} className="ob-feature-icon" />
              <span>Institutional Level Order Block</span>
            </li>
            <li className="ob-anim-up" style={{ "--ob-delay": "200ms" }}>
              <Crosshair size={19} className="ob-feature-icon" />
              <span>Find Liquidity Traps Early</span>
            </li>
            <li className="ob-anim-up" style={{ "--ob-delay": "270ms" }}>
              <CheckCircle2 size={19} className="ob-feature-icon" />
              <span>Confusion Free Trading</span>
            </li>
            <li className="ob-anim-up" style={{ "--ob-delay": "340ms" }}>
              <MonitorSmartphone size={19} className="ob-feature-icon" />
              <span>Works on Any Phone/Computer</span>
            </li>
          </ul>

          <div className="ob-hero-actions ob-anim-up" style={{ "--ob-delay": "420ms" }}>
            <button type="button" onClick={onOpenSignIn} className="ob-cta-primary ob-btn-lift">
              <span>Sign in</span>
              <ArrowRight size={17} />
            </button>

            <button
              type="button"
              onClick={() => {
                const el = document.getElementById("ob-how-it-works");
                if (el) el.scrollIntoView({ behavior: "smooth" });
                else onOpenScanner();
              }}
              className="ob-cta-secondary ob-btn-lift"
            >
              <PlayCircle size={18} />
              <span>See how it works</span>
            </button>
          </div>
        </div>

        {/* Dual Phone Mockup Terminal Preview */}
        <div
          className="ob-hero-phones ob-anim-up"
          style={{ "--ob-delay": "220ms" }}
          aria-label="OrderPulse mobile terminal preview"
        >
          <div className="ob-phone-frame ob-phone-back ob-float-back">
            <div className="ob-phone-notch" />
            <div className="ob-phone-screen">
              <div className="ob-phone-head">
                <span className="ob-phone-tag">LIVE ORDER BLOCKS</span>
                <span className="ob-phone-rr">R:R ENGINE</span>
              </div>
              <div className="ob-phone-cards">
                {bullList.slice(0, 3).map((item, i) => (
                  <div
                    key={item.symbol || i}
                    className="ob-mini-setup-card is-bull ob-stagger-item"
                    style={{ "--ob-delay": `${280 + i * 70}ms` }}
                  >
                    <div className="ob-mini-setup-top">
                      <strong>{item.symbol}</strong>
                      <span>{item.levels?.rrRatio || item.rr || "1 : 2.7"}</span>
                    </div>
                    <div className="ob-mini-wave" />
                    <div className="ob-mini-setup-meta">
                      <span>OB Zone: {item.orderBlock?.label || item.zone}</span>
                    </div>
                  </div>
                ))}
                {bearList.slice(0, 2).map((item, i) => (
                  <div
                    key={item.symbol || i}
                    className="ob-mini-setup-card is-bear ob-stagger-item"
                    style={{ "--ob-delay": `${490 + i * 70}ms` }}
                  >
                    <div className="ob-mini-setup-top">
                      <strong>{item.symbol}</strong>
                      <span>{item.levels?.rrRatio || item.rr || "1 : 2.2"}</span>
                    </div>
                    <div className="ob-mini-wave is-bear" />
                    <div className="ob-mini-setup-meta">
                      <span>OB Zone: {item.orderBlock?.label || item.zone}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div className="ob-phone-frame ob-phone-front ob-float-front">
            <div className="ob-phone-statusbar">
              <span>9:34</span>
              <div className="ob-phone-island" />
              <span>5G • 100%</span>
            </div>
            <div className="ob-phone-screen">
              <div className="ob-phone-topstats">
                <div>
                  <div className="ob-phone-sector">LEADING SECTOR • PSU BANK +1.4%</div>
                </div>
                <div className="ob-phone-counts">
                  <span className="is-bull">▲ BULLISH {counts.bullish}</span>
                  <span className="is-bear">▼ BEARISH {counts.bearish}</span>
                </div>
              </div>

              <div className="ob-phone-body-split">
                <div className="ob-phone-heatmap">
                  <div className="ob-heatmap-grid" />
                  <div className="ob-heatmap-zone ob-pulse-zone">
                    <span>DEMAND OB</span>
                    <strong>ACTIVE LIQUIDITY</strong>
                  </div>
                </div>

                <div className="ob-phone-rail">
                  {bullList.map((item, idx) => (
                    <div
                      key={item.symbol || idx}
                      className="ob-rail-pill is-bull ob-stagger-item"
                      style={{ "--ob-delay": `${260 + idx * 65}ms` }}
                    >
                      <span className="ob-rail-sym">{item.symbol}</span>
                      <span className="ob-rail-chg">
                        {item.changePct != null ? `+${Math.abs(item.changePct)}%` : item.change}
                      </span>
                    </div>
                  ))}
                  {bearList.map((item, idx) => (
                    <div
                      key={item.symbol || idx}
                      className="ob-rail-pill is-bear ob-stagger-item"
                      style={{ "--ob-delay": `${520 + idx * 65}ms` }}
                    >
                      <span className="ob-rail-sym">{item.symbol}</span>
                      <span className="ob-rail-chg">
                        {item.changePct != null ? `-${Math.abs(item.changePct)}%` : item.change}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Section 1: Features */}
      <div id="ob-how-it-works" data-ob-reveal className="ob-landing-block ob-reveal">
        <div className="ob-section-header">
          <span className="ob-section-pill">FEATURES</span>
          <h2>Institutional Order Flow Without Chart Clutter</h2>
          <p>
            Every core workflow from scanning NSE F&amp;O setups to logging executions lives in one fast terminal.
          </p>
        </div>

        <div className="ob-feature-strip">
          <div className="ob-feature-card ob-card-hover">
            <div className="ob-feature-card-icon is-bull">
              <TrendingUp size={18} />
            </div>
            <h3>Order Block Scanner</h3>
            <p>
              Automatically filters out choppy names and ranks high-conviction Demand &amp; Supply Order Blocks.
            </p>
          </div>

          <div className="ob-feature-card ob-card-hover">
            <div className="ob-feature-card-icon is-cyan">
              <Crosshair size={18} />
            </div>
            <h3>Liquidity Sweep Detection</h3>
            <p>
              Plots shaded OB boxes alongside Support, Resistance, and stop-hunt Liquidity levels on 15m candles.
            </p>
          </div>

          <div className="ob-feature-card ob-card-hover">
            <div className="ob-feature-card-icon is-accent">
              <Zap size={18} />
            </div>
            <h3>OI Build-Up &amp; Sector Pulse</h3>
            <p>
              Track Long Build-Up, Short Build-Up, Market Breadth, and sector momentum in real time.
            </p>
          </div>

          <div className="ob-feature-card ob-card-hover">
            <div className="ob-feature-card-icon is-bear">
              <ShieldCheck size={18} />
            </div>
            <h3>Private Trading Journal</h3>
            <p>
              Per-user isolated trade logs, behavioral habit tags, and a 90-day Daily P&amp;L Calendar Heatmap.
            </p>
          </div>
        </div>
      </div>

      {/* Section 2: Pricing */}
      <div id="ob-pricing" data-ob-reveal className="ob-landing-block ob-reveal">
        <div className="ob-section-header">
          <span className="ob-section-pill">PRICING</span>
          <h2>Simple Plans Built for Active Traders</h2>
          <p>Start free with the Demo Pass or upgrade only on the days you trade.</p>
        </div>

        <div className="ob-pricing-grid">
          {PRICING_PLANS.map((plan) => (
            <div
              key={plan.id}
              className={`ob-pricing-card ob-card-hover ${plan.highlight ? "is-featured" : ""}`}
            >
              {plan.badge && <span className="ob-pricing-badge">{plan.badge}</span>}
              <div>
                <h3 style={{ fontSize: "17px", fontWeight: 700 }}>{plan.name}</h3>
                <div className="ob-pricing-price op-num">
                  <span>{plan.price}</span>
                  <small>{plan.period}</small>
                </div>
                <p style={{ fontSize: "12.5px", color: "var(--text-secondary)", marginTop: "6px" }}>
                  {plan.desc}
                </p>
              </div>

              <ul className="ob-pricing-list">
                {plan.features.map((feat) => (
                  <li key={feat}>
                    <Check size={15} color="#34d399" style={{ flexShrink: 0 }} />
                    <span>{feat}</span>
                  </li>
                ))}
              </ul>

              <button
                type="button"
                onClick={onOpenSignIn}
                className={`${plan.highlight ? "ob-cta-primary" : "ob-pricing-btn"} ob-btn-lift`}
                style={{ width: "100%", justifyContent: "center" }}
              >
                <span>{plan.cta}</span>
                <ArrowRight size={15} />
              </button>
            </div>
          ))}
        </div>
      </div>

      {/* Section 3: Updates / Changelog */}
      <div id="ob-updates" data-ob-reveal className="ob-landing-block ob-reveal">
        <div className="ob-section-header">
          <span className="ob-section-pill">UPDATES</span>
          <h2>Platform Changelog</h2>
          <p>Continuous upgrades to live data feeds, charts, and trader analytics.</p>
        </div>

        <div className="ob-updates-grid">
          {CHANGELOG_UPDATES.map((item) => (
            <div key={item.version} className="ob-update-card ob-card-hover">
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "8px" }}>
                <span className="ob-update-version">
                  <Sparkles size={13} />
                  {item.version} • {item.date}
                </span>
                <span className="ob-update-tag">{item.tag}</span>
              </div>
              <h3 style={{ fontSize: "15px", fontWeight: 700, marginTop: "10px" }}>{item.title}</h3>
              <p style={{ fontSize: "12.5px", color: "var(--text-secondary)", marginTop: "6px" }}>
                {item.summary}
              </p>
            </div>
          ))}
        </div>
      </div>

      {/* Section 4: Trader Testimonials */}
      <div id="ob-testimonials" data-ob-reveal className="ob-landing-block ob-reveal">
        <div className="ob-section-header">
          <span className="ob-section-pill">TESTIMONIALS</span>
          <h2>Trusted by Disciplined F&amp;O Traders</h2>
          <p>Clear structure, zero guesswork, and faster morning preparation.</p>
        </div>

        <div className="ob-updates-grid">
          {TESTIMONIALS.map((t) => (
            <div key={t.name} className="ob-testimonial-card ob-card-hover">
              <Quote size={18} color="#34d399" />
              <p style={{ fontSize: "13px", color: "var(--text-secondary)", lineHeight: 1.55 }}>
                “{t.quote}”
              </p>
              <div style={{ display: "flex", alignItems: "center", gap: "10px", marginTop: "auto" }}>
                <div className="ob-testimonial-avatar">{t.initials}</div>
                <div>
                  <div style={{ fontSize: "13px", fontWeight: 700 }}>{t.name}</div>
                  <div style={{ fontSize: "11.5px", color: "var(--text-muted)" }}>{t.role}</div>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Section 5: Market Insights Blog */}
      <div id="ob-blog" data-ob-reveal className="ob-landing-block ob-reveal">
        <div className="ob-section-header">
          <span className="ob-section-pill">BLOG &amp; INSIGHTS</span>
          <h2>Order Block &amp; Liquidity Playbooks</h2>
          <p>Practical notes on reading institutional footprints and risk discipline.</p>
        </div>

        <div className="ob-updates-grid">
          {BLOG_POSTS.map((post) => (
            <article key={post.id} className="ob-blog-card ob-card-hover">
              <div style={{ display: "flex", justifyContent: "space-between", fontSize: "11px", color: "var(--text-muted)" }}>
                <span style={{ color: "#38bdf8", fontWeight: 700 }}>{post.tag}</span>
                <span>{post.readTime}</span>
              </div>
              <h3 style={{ fontSize: "15px", fontWeight: 700, marginTop: "8px" }}>{post.title}</h3>
              <p style={{ fontSize: "12.5px", color: "var(--text-secondary)", marginTop: "6px", flex: 1 }}>
                {post.excerpt}
              </p>
              <button
                type="button"
                onClick={() => setSelectedArticle(post)}
                className="ob-blog-read-btn"
              >
                <BookOpen size={14} />
                <span>Read article</span>
                <ArrowRight size={13} />
              </button>
            </article>
          ))}
        </div>
      </div>

      {/* Bottom Live Preview CTA */}
      <div
        id="ob-live-preview"
        data-ob-reveal
        className="op-card ob-reveal ob-card-hover"
        style={{
          marginTop: "36px",
          padding: "24px",
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          flexWrap: "wrap",
          gap: "16px",
          background: "linear-gradient(135deg, var(--bg-card-elevated) 0%, var(--bg-card) 100%)"
        }}
      >
        <div>
          <div style={{ fontSize: "11px", fontWeight: 700, color: "#34d399", letterSpacing: "0.08em" }}>
            {overview?.marketStatus || "LIVE NSE F&O TERMINAL"}
          </div>
          <h3 style={{ fontSize: "19px", fontWeight: 800, marginTop: "4px", letterSpacing: "-0.02em" }}>
            {counts.bullish} Bullish &amp; {counts.bearish} Bearish Order Blocks Active Now
          </h3>
          <p style={{ fontSize: "13px", color: "var(--text-secondary)", marginTop: "4px" }}>
            Sign in with your email OTP to unlock the full Scanner, Candlestick OB Charts, Journal Heatmap &amp; Backtester.
          </p>
        </div>

        <button type="button" onClick={onOpenSignIn} className="ob-cta-primary ob-btn-lift">
          <span>Sign in to Open Desk</span>
          <ArrowRight size={16} />
        </button>
      </div>

      {/* Blog Article Reader Modal */}
      {selectedArticle && (
        <div
          onClick={() => setSelectedArticle(null)}
          style={{
            position: "fixed",
            inset: 0,
            zIndex: 990,
            backgroundColor: "rgba(4, 6, 10, 0.78)",
            backdropFilter: "blur(6px)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            padding: "16px",
            overflowY: "auto"
          }}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="op-card op-modal-pop"
            style={{
              width: "100%",
              maxWidth: "540px",
              maxHeight: "90dvh",
              overflowY: "auto",
              padding: "24px",
              position: "relative",
              display: "flex",
              flexDirection: "column",
              gap: "14px"
            }}
          >
            <button
              type="button"
              onClick={() => setSelectedArticle(null)}
              aria-label="Close article"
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
            <span style={{ fontSize: "11px", fontWeight: 700, color: "#38bdf8" }}>
              {selectedArticle.tag} • {selectedArticle.readTime}
            </span>
            <h3 style={{ fontSize: "20px", fontWeight: 800, paddingRight: "30px" }}>
              {selectedArticle.title}
            </h3>
            <p style={{ fontSize: "13.5px", color: "var(--text-secondary)", lineHeight: 1.65 }}>
              {selectedArticle.body}
            </p>
            <div style={{ display: "flex", justifyContent: "flex-end", marginTop: "6px" }}>
              <button
                type="button"
                onClick={() => {
                  setSelectedArticle(null);
                  onOpenSignIn();
                }}
                className="ob-cta-primary ob-btn-lift"
              >
                <span>Open Terminal</span>
                <ArrowRight size={15} />
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}