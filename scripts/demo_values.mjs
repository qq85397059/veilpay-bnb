import {
  createUserKeyring,
  getPayAddressFromKeyring,
  decodePayAddress,
} from "@anomaorg/anoma-app-sdk";
import { createIntent, encodeIntentLink, keyFingerprint } from "../src/intent.js";

const payAddress = getPayAddressFromKeyring(createUserKeyring());
const intent = createIntent({ payAddress, amount: "25", token: "USDT", memo: "Invoice #1042" });
console.log(JSON.stringify({
  payAddress,
  fingerprint: keyFingerprint(decodePayAddress(payAddress)),
  link: encodeIntentLink("https://qq85397059.github.io/veilpay-bnb/", intent),
}));
