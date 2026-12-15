import {
  createUserKeyring,
  getPayAddressFromKeyring,
  isValidPayAddress,
  decodePayAddress,
  toUserKeyringJson,
  fromUserKeyringJson,
} from "@anomaorg/anoma-app-sdk";
import QRCode from "qrcode";
import {
  createIntent,
  encodeIntentLink,
  decodeIntentLink,
  intentStatus,
  keyFingerprint,
} from "./intent.js";

const $ = (id) => document.getElementById(id);
const SESSION_KEY = "veilpay.keyring.json"; // sessionStorage only, per SDK guidance
let payAddress = null;

function showIdentity(address) {
  payAddress = address;
  $("identity-out").classList.remove("hidden");
  $("pay-address").value = address;
  const fp = keyFingerprint(decodePayAddress(address));
  $("fingerprint").textContent = `fingerprint ${fp}`;
  QRCode.toDataURL(address, { width: 360, margin: 1 }).then((url) => {
    $("qr").src = url;
  });
}

$("btn-identity").addEventListener("click", () => {
  const stored = sessionStorage.getItem(SESSION_KEY);
  const keyring = stored ? fromUserKeyringJson(stored) : createUserKeyring();
  if (!stored) sessionStorage.setItem(SESSION_KEY, toUserKeyringJson(keyring));
  showIdentity(getPayAddressFromKeyring(keyring));
  $("btn-identity").textContent = "Pay Address ready ✓ (this tab only)";
});

$("btn-copy-address").addEventListener("click", () =>
  navigator.clipboard.writeText($("pay-address").value),
);

$("btn-link").addEventListener("click", () => {
  if (!payAddress) {
    alert("Create your Pay Address first (step 1).");
    return;
  }
  const intent = createIntent({
    payAddress,
    amount: $("amount").value,
    token: $("token").value,
    memo: $("memo").value,
  });
  const link = encodeIntentLink(location.href, intent);
  $("link-out").classList.remove("hidden");
  $("pay-link").value = link;
  $("open-link").href = link;
});

$("btn-copy-link").addEventListener("click", () =>
  navigator.clipboard.writeText($("pay-link").value),
);

// Payer view: someone opened a #pay=... link.
function renderPayerView() {
  const intent = decodeIntentLink(location.hash);
  if (!intent) return;
  const valid = isValidPayAddress(intent.to);
  const status = intentStatus(intent);
  const fp = valid ? keyFingerprint(decodePayAddress(intent.to)) : "—";
  $("pay-view").classList.remove("hidden");
  $("pay-body").innerHTML = `
    <p class="amount">${intent.amount} ${intent.token}
      <span class="muted">on BNB Smart Chain</span></p>
    ${intent.memo ? `<p>Memo: ${intent.memo.replace(/</g, "&lt;")}</p>` : ""}
    <p>Receiver Pay Address: <strong>${valid ? "valid ✓" : "INVALID ✗"}</strong>
       · fingerprint <span class="mono">${fp}</span></p>
    <p class="muted">Status: ${status} · expires ${new Date(intent.expiresAt).toLocaleString()}</p>
    <p class="muted">Paying settles as a shielded AnomaPay transfer to this
    Pay Address — the receiver's wallet and the amount stay off the public
    chain record. Compare the fingerprint with the person who sent you this
    link before paying.</p>
    <button id="btn-intent-json" class="ghost">Download intent JSON</button>`;
  $("btn-intent-json").addEventListener("click", () => {
    const blob = new Blob([JSON.stringify(intent, null, 2)], { type: "application/json" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = "veilpay-intent.json";
    a.click();
  });
  $("pay-view").scrollIntoView({ behavior: "smooth" });
}

renderPayerView();
addEventListener("hashchange", renderPayerView);
