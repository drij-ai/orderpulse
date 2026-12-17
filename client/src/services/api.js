const rawApiUrl =
  (typeof import.meta !== "undefined" && import.meta.env?.VITE_API_URL) ||
  "http://localhost:5000/api";

const normalizedRoot = rawApiUrl.replace(/\/+$/, "");
export const API_BASE = normalizedRoot.endsWith("/api")
  ? normalizedRoot
  : `${normalizedRoot}/api`;

async function requestJson(path, options = {}) {
  const { headers: customHeaders, ...restOptions } = options;
  const res = await fetch(`${API_BASE}${path}`, {
    ...restOptions,
    headers: {
      "Content-Type": "application/json",
      ...(customHeaders || {})
    }
  });

  if (!res.ok) {
    let message = `Request failed (${res.status})`;
    try {
      const errData = await res.json();
      if (errData?.error || errData?.message) {
        message = errData.error || errData.message;
      }
    } catch {
      // ignore non-JSON error body
    }
    throw new Error(message);
  }

  return res.json();
}

export function sendOtpCode(email) {
  return requestJson("/auth/send-otp", {
    method: "POST",
    body: JSON.stringify({ email })
  });
}

export function verifyOtpCode(email, otp) {
  return requestJson("/auth/verify-otp", {
    method: "POST",
    body: JSON.stringify({ email, otp })
  });
}

export function fetchMarketOverview(userEmail = "guest", force = false) {
  const params = new URLSearchParams({ userEmail });
  if (force) params.set("force", "1");
  return requestJson(`/market/overview?${params.toString()}`);
}

export function fetchLiveTick() {
  return requestJson("/market/live-tick");
}

export function fetchOrderBlockScanner({ side = "all", search = "", force = false } = {}) {
  const params = new URLSearchParams({ side, search });
  if (force) params.set("force", "1");
  return requestJson(`/scanner/order-blocks?${params.toString()}`);
}

export function fetchJournalTrades({
  side = "All",
  setup = "All",
  symbol = "",
  userEmail = "guest"
} = {}) {
  const params = new URLSearchParams({ side, setup, symbol, userEmail });
  return requestJson(`/trades?${params.toString()}`);
}

export function fetchJournalAnalytics(userEmail = "guest") {
  const params = new URLSearchParams({ userEmail });
  return requestJson(`/journal/analytics?${params.toString()}`);
}

export function createTradeEntry(payload) {
  return requestJson("/trades", {
    method: "POST",
    body: JSON.stringify(payload)
  });
}

export function deleteTradeEntry(tradeId, userEmail = "guest") {
  const params = new URLSearchParams({ userEmail });
  return requestJson(`/trades/${encodeURIComponent(tradeId)}?${params.toString()}`, {
    method: "DELETE"
  });
}

export function fetchCommunityPosts({ side = "all", search = "" } = {}) {
  const params = new URLSearchParams({ side, search });
  return requestJson(`/community/posts?${params.toString()}`);
}

export function createCommunityPost(payload) {
  return requestJson("/community/posts", {
    method: "POST",
    body: JSON.stringify(payload)
  });
}

export function toggleCommunityPostLike(postId) {
  return requestJson(`/community/posts/${encodeURIComponent(postId)}/like`, {
    method: "POST"
  });
}

export function addCommunityPostComment(postId, payload) {
  return requestJson(`/community/posts/${encodeURIComponent(postId)}/comments`, {
    method: "POST",
    body: JSON.stringify(payload)
  });
}

export function fetchFeedbackList() {
  return requestJson("/feedback");
}

export function createFeedbackItem(payload) {
  return requestJson("/feedback", {
    method: "POST",
    body: JSON.stringify(payload)
  });
}

export function fetchStockDetail(symbol) {
  return requestJson(`/stocks/${encodeURIComponent(symbol)}/detail`);
}

export function runStrategyBacktest(payload) {
  return requestJson("/backtest/run", {
    method: "POST",
    body: JSON.stringify(payload)
  });
}