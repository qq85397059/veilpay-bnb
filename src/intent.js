// VeilPay BNB — private payment intent links for BNB Chain, built on AnomaPay.
// An intent is encoded entirely in the URL fragment (#...), which browsers
// never send to a server. The receiver is an AnomaPay Pay Address (public
// keys only) — no EVM wallet address is exposed in the link.

export const BSC = {
  chainId: 56,
  name: "BNB Smart Chain",
  network: "bsc",
  explorer: "https://bscscan.com",
};

export const TOKENS = ["USDT", "USDC", "BNB"];

const b64urlEncode = (str) =>
  btoa(String.fromCharCode(...new TextEncoder().encode(str)))
    .replaceAll("+", "-")
    .replaceAll("/", "_")
    .replaceAll("=", "");

const b64urlDecode = (str) => {
  const b64 = str.replaceAll("-", "+").replaceAll("_", "/");
  const padded = b64 + "=".repeat((4 - (b64.length % 4)) % 4);
  const bytes = Uint8Array.from(atob(padded), (c) => c.charCodeAt(0));
  return new TextDecoder().decode(bytes);
};

// Node has no btoa/atob globals before v16; polyfill for tests.
if (typeof globalThis.btoa === "undefined") {
  globalThis.btoa = (s) => Buffer.from(s, "binary").toString("base64");
  globalThis.atob = (s) => Buffer.from(s, "base64").toString("binary");
}

export function createIntent({ payAddress, amount, token, memo = "", expiresInHours = 72 }) {
  if (!payAddress || typeof payAddress !== "string") throw new Error("payAddress required");
  const amt = Number(amount);
  if (!Number.isFinite(amt) || amt <= 0) throw new Error("amount must be a positive number");
  if (!TOKENS.includes(token)) throw new Error(`token must be one of ${TOKENS.join("/")}`);
  const now = Date.now();
  return {
    v: 1,
    kind: "veilpay.private-payment-intent",
    chain: BSC.network,
    chainId: BSC.chainId,
    to: payAddress,
    amount: String(amount),
    token,
    memo: String(memo).slice(0, 140),
    createdAt: new Date(now).toISOString(),
    expiresAt: new Date(now + expiresInHours * 3600_000).toISOString(),
  };
}

export function encodeIntentLink(baseUrl, intent) {
  const payload = b64urlEncode(JSON.stringify(intent));
  return `${baseUrl.split("#")[0]}#pay=${payload}`;
}

export function decodeIntentLink(hash) {
  const m = String(hash).match(/[#&]pay=([A-Za-z0-9_-]+)/);
  if (!m) return null;
  let intent;
  try {
    intent = JSON.parse(b64urlDecode(m[1]));
  } catch {
    return null;
  }
  if (intent?.kind !== "veilpay.private-payment-intent" || intent.v !== 1) return null;
  return intent;
}

export function intentStatus(intent, now = Date.now()) {
  if (!intent) return "invalid";
  if (Date.parse(intent.expiresAt) < now) return "expired";
  return "open";
}

// Short human fingerprint of the receiver's public keys, so payer and payee
// can confirm out-of-band that the link was not swapped.
export function keyFingerprint(publicKeys) {
  const parts = [
    publicKeys.authorityPublicKey,
    publicKeys.discoveryPublicKey,
    publicKeys.encryptionPublicKey,
    publicKeys.nullifierKeyCommitment,
  ].map((k) => {
    const bytes = k instanceof Uint8Array ? k : new Uint8Array(Object.values(k ?? {}));
    return [...bytes.slice(0, 4)].map((b) => b.toString(16).padStart(2, "0")).join("");
  });
  return parts.join("-").toUpperCase();
}
