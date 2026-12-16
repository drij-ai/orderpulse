import crypto from "crypto";

const BASE_URL = "https://apiconnect.angelone.in";

// Map OrderPulse symbols -> Angel One NSE symboltokens (extend with exact instrument master tokens)
export const ANGEL_NSE_TOKEN_MAP = {
  SBIN: "3045",
  AXISBANK: "5900",
  TITAN: "3506",
  RELIANCE: "2885",
  ICICIBANK: "4963",
  LT: "11483",
  BAJFINANCE: "317",
  SUNPHARMA: "3351",
  INFY: "1594",
  TCS: "11536",
  HDFCBANK: "1333",
  KOTAKBANK: "1922",
  MARUTI: "10999",
  TATAMOTORS: "3456",
  WIPRO: "3787",
  TECHM: "13538"
};

function generateTotp(secretBase32) {
  const alphabet = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";
  const clean = String(secretBase32 || "")
    .toUpperCase()
    .replace(/=+$/, "")
    .replace(/[^A-Z2-7]/g, "");

  let bits = "";
  for (const ch of clean) {
    bits += alphabet.indexOf(ch).toString(2).padStart(5, "0");
  }

  const bytes = [];
  for (let i = 0; i + 8 <= bits.length; i += 8) {
    bytes.push(parseInt(bits.slice(i, i + 8), 2));
  }
  const key = Buffer.from(bytes);

  const counter = Math.floor(Date.now() / 1000 / 30);
  const buf = Buffer.alloc(8);
  buf.writeBigUInt64BE(BigInt(counter));

  const hmac = crypto.createHmac("sha1", key).update(buf).digest();
  const offset = hmac[hmac.length - 1] & 0x0f;
  const code =
    ((hmac[offset] & 0x7f) << 24) |
    ((hmac[offset + 1] & 0xff) << 16) |
    ((hmac[offset + 2] & 0xff) << 8) |
    (hmac[offset + 3] & 0xff);

  return String(code % 1_000_000).padStart(6, "0");
}

let cachedSession = { jwtToken: null, expiresAt: 0 };

export function hasAngelCredentials() {
  return Boolean(
    (process.env.ANGEL_API_KEY || "").trim() &&
      (process.env.ANGEL_CLIENT_CODE || "").trim() &&
      (process.env.ANGEL_PIN || "").trim() &&
      (process.env.ANGEL_TOTP_SECRET || "").trim()
  );
}

export async function getAngelSession() {
  if (cachedSession.jwtToken && Date.now() < cachedSession.expiresAt) {
    return cachedSession.jwtToken;
  }

  const apiKey = (process.env.ANGEL_API_KEY || "").trim();
  const clientcode = (process.env.ANGEL_CLIENT_CODE || "").trim();
  const password = (process.env.ANGEL_PIN || "").trim();
  const totpSecret = (process.env.ANGEL_TOTP_SECRET || "").trim();

  if (!apiKey || !clientcode || !password || !totpSecret) {
    throw new Error("Missing Angel One SmartAPI credentials in server/.env.");
  }

  const totp = generateTotp(totpSecret);
  const res = await fetch(`${BASE_URL}/rest/auth/angelbroking/user/v1/loginByPassword`, {
    method: "POST",
    signal: AbortSignal.timeout(8000),
    headers: {
      "Content-Type": "application/json",
      Accept: "application/json",
      "X-UserType": "USER",
      "X-SourceID": "WEB",
      "X-ClientLocalIP": "127.0.0.1",
      "X-ClientPublicIP": "127.0.0.1",
      "X-MACAddress": "00:00:00:00:00:00",
      "X-PrivateKey": apiKey
    },
    body: JSON.stringify({ clientcode, password, totp })
  });

  const json = await res.json();
  if (!res.ok || !json?.status || !json?.data?.jwtToken) {
    cachedSession = { jwtToken: null, expiresAt: 0 };
    throw new Error(`Angel One login failed: ${json?.message || res.statusText}`);
  }

  cachedSession = {
    jwtToken: json.data.jwtToken,
    expiresAt: Date.now() + 4 * 60 * 60 * 1000
  };
  return cachedSession.jwtToken;
}

export async function fetchAngelMarketQuote(exchangeTokens, mode = "FULL") {
  const jwtToken = await getAngelSession();
  const apiKey = (process.env.ANGEL_API_KEY || "").trim();

  const res = await fetch(`${BASE_URL}/rest/secure/angelbroking/market/v1/quote/`, {
    method: "POST",
    signal: AbortSignal.timeout(8000),
    headers: {
      "Content-Type": "application/json",
      Accept: "application/json",
      Authorization: `Bearer ${jwtToken}`,
      "X-PrivateKey": apiKey,
      "X-UserType": "USER",
      "X-SourceID": "WEB",
      "X-ClientLocalIP": "127.0.0.1",
      "X-ClientPublicIP": "127.0.0.1",
      "X-MACAddress": "00:00:00:00:00:00"
    },
    body: JSON.stringify({ mode, exchangeTokens })
  });

  const json = await res.json();
  if (!res.ok || !json?.status) {
    throw new Error(`Angel One quote error: ${json?.message || res.statusText}`);
  }
  return json.data;
}

export async function fetchNormalizedAngelQuotes(symbols = []) {
  if (!hasAngelCredentials()) {
    return null;
  }

  const tokenToSymbol = new Map();
  const tokens = [];

  for (const sym of symbols) {
    const upper = String(sym || "").toUpperCase().trim();
    const token = ANGEL_NSE_TOKEN_MAP[upper];
    if (token) {
      tokens.push(token);
      tokenToSymbol.set(token, upper);
    }
  }

  if (tokens.length === 0) {
    return null;
  }

  const data = await fetchAngelMarketQuote({ NSE: tokens }, "FULL");
  const fetchedList = Array.isArray(data?.fetched) ? data.fetched : [];
  const quoteBySymbol = new Map();

  for (const item of fetchedList) {
    const token = String(item?.symbolToken || "");
    const symbol = tokenToSymbol.get(token);
    if (!symbol) continue;

    const ltp = Number(item?.ltp);
    const prevClose = Number(item?.close);
    const changePct =
      Number.isFinite(ltp) && Number.isFinite(prevClose) && prevClose > 0
        ? Number((((ltp - prevClose) / prevClose) * 100).toFixed(2))
        : Number(item?.percentChange ?? 0);

    const oi = Number(item?.opnInterest);
    const prevOi = Number(item?.prevOpenInterest);
    const oiChangePct =
      Number.isFinite(oi) && Number.isFinite(prevOi) && prevOi > 0
        ? Number((((oi - prevOi) / prevOi) * 100).toFixed(2))
        : 0;

    const dayHigh = Number(item?.high);
    const dayLow = Number(item?.low);

    quoteBySymbol.set(symbol, {
      ltp: Number.isFinite(ltp) && ltp > 0 ? ltp : undefined,
      changePct: Number.isFinite(changePct) ? changePct : 0,
      dayHigh: Number.isFinite(dayHigh) && dayHigh > 0 ? dayHigh : undefined,
      dayLow: Number.isFinite(dayLow) && dayLow > 0 ? dayLow : undefined,
      oiChangePct: Number.isFinite(oiChangePct) ? oiChangePct : 0,
      volume: Number.isFinite(Number(item?.tradeVolume)) ? Number(item.tradeVolume) : undefined
    });
  }

  return quoteBySymbol.size > 0 ? quoteBySymbol : null;
}