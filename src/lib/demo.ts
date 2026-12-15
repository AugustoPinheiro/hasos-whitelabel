import type { HasosApi, HasosCall } from "./hasos";
import type { AbacatePayApi } from "./abacatepay";
import { appUrl } from "./config";

/**
 * Demo mode (`npm run demo`): the whole app with fake Hasos and AbacatePay, to
 * see the screens without any key. It only exists in development: in a
 * production build NODE_ENV is "production" and this is always false, so a
 * demo checkout can never activate a real number.
 */
export const DEMO = process.env.NODE_ENV !== "production" && process.env.DEMO === "1";

const ago = (min: number) => new Date(Date.now() - min * 60_000).toISOString();
const PEERS = ["5511987654321", "5521998877665", "5531991234567", "5541995551234", "5511976543210", "5511933332222", "5585988776655", "5511912345678"];

function callsFor(seed: number): HasosCall[] {
  return Array.from({ length: 9 }, (_, i) => {
    const k = (seed * 7 + i * 3) % PEERS.length;
    const missed = (seed + i) % 4 === 3;
    return {
      id: `call_${seed}_${i}`,
      direction: (seed + i) % 3 === 0 ? "INCOMING" : "OUTGOING",
      peerPhone: PEERS[k],
      startedAt: ago(14 + i * 97 + seed * 31),
      durationSec: missed ? 0 : 35 + ((seed * 53 + i * 71) % 760),
      status: "ENDED",
    } as HasosCall;
  });
}

export function demoHasos(): HasosApi {
  let n = 100;
  return {
    async createInstance() { return { id: `demo_inst_${++n}` }; },
    async deleteInstance() {},
    // Instances seeded as "demo_inst_on_<phone>" show as connected.
    async instance(id) {
      const phone = id.startsWith("demo_inst_on_") ? id.slice("demo_inst_on_".length) : "";
      return { status: phone ? "CONNECTED" : "CONNECTING", phone };
    },
    async qr() { return { qr: `demo-${Date.now() >> 15}`, status: "CONNECTING", error: null }; },
    async listTokens() { return ["demo-token"]; },
    async issueToken() { return "demo-token"; },
    async revokeToken() {},
    async calls(id) { return id.startsWith("demo_inst_on_") ? callsFor(Number(id.slice(-2))) : []; },
    async recording() { return { url: null, status: "DEMO" }; },
    async restart() {},
    async resellerWallet() {
      return {
        enabled: true, balanceCents: 18_420, activeNumbers: 5, unitCents: 2990, monthlyCommitCents: 14_950, trialNumbers: 1,
        runway: { dueNext30DaysCents: 17_940, shortfallCents: 0, runsOutAt: new Date(Date.now() + 31 * 86_400_000).toISOString(), daysLeft: 31, needsTopup: false },
        autoRecharge: { enabled: true, amountCents: 17_940, card: { brand: "visa", last4: "4242" } },
      };
    },
  };
}

export function demoAbacatePay(): AbacatePayApi {
  return {
    devMode: true,
    async ensureProduct({ externalId }) { return `prod_demo_${externalId}`; },
    async createCustomer() { return "cust_demo"; },
    // The "checkout" is a local demo page that pretends to be AbacatePay.
    async createCheckout({ externalId }) {
      const id = `bill_demo_${externalId}`;
      return { id, url: `${appUrl()}/demo/checkout?numero=${externalId}`, status: "PENDING" };
    },
    async subscriptionOf() { return null; },
    async cancelSubscription() {},
    async portalUrl() { return `${appUrl()}/painel/assinatura`; },
  };
}
