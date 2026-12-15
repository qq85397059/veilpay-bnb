import { test } from "node:test";
import assert from "node:assert/strict";
import {
  createUserKeyring,
  getPayAddressFromKeyring,
  isValidPayAddress,
  decodePayAddress,
  toUserKeyringJson,
  fromUserKeyringJson,
} from "@anomaorg/anoma-app-sdk";
import {
  createIntent,
  encodeIntentLink,
  decodeIntentLink,
  intentStatus,
  keyFingerprint,
} from "../src/intent.js";

test("AnomaPay keyring -> Pay Address validates and round-trips", () => {
  const keyring = createUserKeyring();
  const payAddress = getPayAddressFromKeyring(keyring);
  assert.equal(isValidPayAddress(payAddress), true);
  assert.equal(isValidPayAddress(payAddress.slice(0, -3) + "xxx"), false);
  const restored = fromUserKeyringJson(toUserKeyringJson(keyring));
  assert.equal(getPayAddressFromKeyring(restored), payAddress);
  const keys = decodePayAddress(payAddress);
  assert.ok(keys.authorityPublicKey && keys.encryptionPublicKey);
});

test("payment intent link round-trips through the URL fragment", () => {
  const payAddress = getPayAddressFromKeyring(createUserKeyring());
  const intent = createIntent({ payAddress, amount: "25.5", token: "USDT", memo: "Invoice #1042" });
  assert.equal(intent.chainId, 56);
  const link = encodeIntentLink("https://example.github.io/veilpay-bnb/", intent);
  const decoded = decodeIntentLink(new URL(link).hash);
  assert.deepEqual(decoded, intent);
  assert.equal(intentStatus(decoded), "open");
  assert.equal(isValidPayAddress(decoded.to), true);
});

test("expired and malformed intents are rejected", () => {
  const payAddress = getPayAddressFromKeyring(createUserKeyring());
  const intent = createIntent({ payAddress, amount: 1, token: "BNB", expiresInHours: -1 });
  assert.equal(intentStatus(intent), "expired");
  assert.equal(decodeIntentLink("#pay=not-valid!!!"), null);
  assert.equal(decodeIntentLink("#other=1"), null);
  assert.throws(() => createIntent({ payAddress, amount: 0, token: "USDT" }));
  assert.throws(() => createIntent({ payAddress, amount: 1, token: "DOGE" }));
});

test("fingerprint is stable per receiver and differs across receivers", () => {
  const a = getPayAddressFromKeyring(createUserKeyring());
  const b = getPayAddressFromKeyring(createUserKeyring());
  const fa = keyFingerprint(decodePayAddress(a));
  assert.equal(fa, keyFingerprint(decodePayAddress(a)));
  assert.notEqual(fa, keyFingerprint(decodePayAddress(b)));
  assert.match(fa, /^[0-9A-F]{8}(-[0-9A-F]{8}){3}$/);
});
