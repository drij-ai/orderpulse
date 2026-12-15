import { useState, useEffect } from "react";
import {
  Mail,
  KeyRound,
  ArrowRight,
  ArrowLeft,
  RefreshCw,
  ShieldCheck,
  CandlestickChart,
  Crosshair,
  CheckCircle2,
  Sun,
  Moon
} from "lucide-react";
import { OrderBlockLogo } from "./Navbar";
import { API_BASE } from "../services/api";

export default function AuthGateView({
  isOpen,
  onClose,
  onAuthenticated,
  defaultEmail = "",
  theme = "dark",
  onToggleTheme
}) {
  const [step, setStep] = useState("email");
  const [email, setEmail] = useState(defaultEmail || "");
  const [otp, setOtp] = useState("");
  const [statusMsg, setStatusMsg] = useState("");
  const [errorMsg, setErrorMsg] = useState("");
  const [loading, setLoading] = useState(false);
  const [resendCooldown, setResendCooldown] = useState(0);

  useEffect(() => {
    if (resendCooldown <= 0) return;
    const timer = setInterval(() => {
      setResendCooldown((prev) => Math.max(0, prev - 1));
    }, 1000);
    return () => clearInterval(timer);
  }, [resendCooldown]);

  if (!isOpen) return null;

  async function handleSendOtp(e) {
    if (e) e.preventDefault();
    setErrorMsg("");
    setStatusMsg("");

    const trimmed = email.trim().toLowerCase();
    if (!trimmed) {
      setErrorMsg("Enter your email address to receive a 6-digit code.");
      return;
    }

    setLoading(true);
    try {
      const res = await fetch(`${API_BASE}/auth/send-otp`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: trimmed })
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setErrorMsg(data?.error || "Could not send verification email.");
        return;
      }

      setEmail(trimmed);
      setStep("otp");
      setOtp("");
      setStatusMsg(data?.message || `6-digit OTP sent to ${trimmed}`);
      setResendCooldown(30);
    } catch {
      setErrorMsg("Unable to reach the OrderPulse API server. Please wait a few seconds and retry.");
    } finally {
      setLoading(false);
    }
  }

  async function handleVerifyOtp(e) {
    e.preventDefault();
    setErrorMsg("");
    setStatusMsg("");

    const cleanOtp = otp.replace(/\D/g, "").trim();
    if (cleanOtp.length !== 6) {
      setErrorMsg("Enter all 6 digits from your inbox.");
      return;
    }

    setLoading(true);
    try {
      const res = await fetch(`${API_BASE}/auth/verify-otp`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: email.trim().toLowerCase(), otp: cleanOtp })
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setErrorMsg(data?.error || "Invalid or expired OTP.");
        return;
      }

      onAuthenticated({
        token: data.token,
        email: data.user?.email || email.trim().toLowerCase(),
        name: data.user?.name || "Trader"
      });
      setStep("email");
      setOtp("");
      setStatusMsg("");
      onClose?.();
    } catch {
      setErrorMsg("Verification failed. Please check connection.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="ob-signin-page ob-grid-bg">
      {/* Top Minimal Auth Bar */}
      <header className="ob-signin-topbar">
        <button type="button" onClick={onClose} className="ob-back-btn">
          <ArrowLeft size={15} />
          <span>Back to OrderPulse</span>
        </button>

        {onToggleTheme && (
          <div className="ob-theme-pill" role="group" aria-label="Theme switcher">
            <button
              type="button"
              onClick={() => theme !== "light" && onToggleTheme()}
              className={`ob-theme-btn ${theme === "light" ? "is-selected" : ""}`}
              aria-label="Light mode"
            >
              <Sun size={14} />
            </button>
            <button
              type="button"
              onClick={() => theme !== "dark" && onToggleTheme()}
              className={`ob-theme-btn ${theme === "dark" ? "is-selected" : ""}`}
              aria-label="Dark mode"
            >
              <Moon size={14} />
            </button>
          </div>
        )}
      </header>

      {/* Main Split Sign-In Layout */}
      <div className="ob-signin-container">
        <div className="ob-signin-shell">
          {/* Left Brand / Benefits Column (Desktop) */}
          <div className="ob-signin-aside">
            <div className="ob-signin-brand-row">
              <OrderBlockLogo size={28} />
              <span className="ob-brand-text" style={{ fontSize: "19px" }}>
                OrderPulse
              </span>
            </div>

            <h1 className="ob-signin-aside-title">
              Access Live <span className="ob-hero-highlight">Order Block</span> &amp;{" "}
              <span className="ob-hero-liquidity">Liquidity</span> Desk
            </h1>

            <p className="ob-signin-aside-sub">
              Sign in with your own email address. Any trader can verify with a 6-digit OTP sent
              directly to their inbox.
            </p>

            <ul className="ob-signin-perks">
              <li>
                <CandlestickChart size={17} className="ob-feature-icon" />
                <span>Real-time NSE F&amp;O Demand &amp; Supply Order Blocks</span>
              </li>
              <li>
                <Crosshair size={17} className="ob-feature-icon" />
                <span>Early Liquidity Pool &amp; Stop-Hunt Identification</span>
              </li>
              <li>
                <CheckCircle2 size={17} className="ob-feature-icon" />
                <span>Personal Trading Journal, Backtester &amp; Alerts</span>
              </li>
            </ul>
          </div>

          {/* Right Sign-In Card */}
          <div className="ob-signin-card">
            <div className="ob-signin-card-accent" />

            <div className="ob-signin-card-brand-mobile">
              <OrderBlockLogo size={24} />
              <span style={{ fontWeight: 700, fontSize: "16px" }}>OrderPulse</span>
            </div>

            <div>
              <span className="ob-signin-badge">
                {step === "email" ? "EMAIL OTP ACCESS" : "VERIFY INBOX CODE"}
              </span>
              <h2 className="ob-signin-title">
                {step === "email" ? "Sign in to your desk" : "Enter 6-digit OTP"}
              </h2>
              <p className="ob-signin-subtitle">
                {step === "email"
                  ? "Enter any email address to receive a one-time 6-digit verification code."
                  : `We sent a 6-digit passcode to ${email}. Check Inbox or Spam.`}
              </p>
            </div>

            {statusMsg && (
              <div className="ob-auth-alert is-success">
                <ShieldCheck size={16} />
                <span>{statusMsg}</span>
              </div>
            )}

            {errorMsg && <div className="ob-auth-alert is-error">{errorMsg}</div>}

            {step === "email" ? (
              <form onSubmit={handleSendOtp} className="ob-auth-form">
                <label className="ob-auth-label">
                  <span>Email address</span>
                  <div className="ob-auth-input-wrap">
                    <Mail size={16} color="var(--text-secondary)" />
                    <input
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="trader@gmail.com"
                      required
                      autoFocus
                      className="ob-auth-input"
                    />
                  </div>
                </label>

                <button type="submit" disabled={loading} className="ob-cta-primary ob-auth-submit">
                  <span>{loading ? "Sending 6-Digit OTP..." : "Send 6-Digit OTP"}</span>
                  <ArrowRight size={16} />
                </button>
              </form>
            ) : (
              <form onSubmit={handleVerifyOtp} className="ob-auth-form">
                <label className="ob-auth-label">
                  <span>6-digit verification code</span>
                  <div className="ob-auth-input-wrap">
                    <KeyRound size={16} color="var(--text-secondary)" />
                    <input
                      type="text"
                      inputMode="numeric"
                      maxLength={6}
                      value={otp}
                      onChange={(e) => setOtp(e.target.value.replace(/\D/g, "").slice(0, 6))}
                      placeholder="000000"
                      required
                      autoFocus
                      className="ob-auth-input ob-auth-otp-input"
                    />
                  </div>
                </label>

                <button
                  type="submit"
                  disabled={loading}
                  className="ob-cta-primary ob-auth-submit is-verify"
                >
                  <span>{loading ? "Verifying..." : "Verify & Enter Terminal"}</span>
                  <ArrowRight size={16} />
                </button>

                <div className="ob-auth-footer-links">
                  <button
                    type="button"
                    disabled={resendCooldown > 0 || loading}
                    onClick={() => handleSendOtp()}
                    className="ob-link-btn is-accent"
                  >
                    <RefreshCw size={13} />
                    <span>{resendCooldown > 0 ? `Resend in ${resendCooldown}s` : "Resend OTP"}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setStep("email");
                      setOtp("");
                      setErrorMsg("");
                      setStatusMsg("");
                    }}
                    className="ob-link-btn"
                  >
                    Use another email
                  </button>
                </div>
              </form>
            )}

            <div className="ob-signin-note">
              No password needed. OTP expires automatically in 5 minutes.
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}