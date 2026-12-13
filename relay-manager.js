// Smart Wisp relay pool for Scramjet STATIC.
// Privacy: only aggregate relay outcomes are stored. No IP address or IP hash is collected.
export const DEFAULT_RELAYS = [
  "wss://hurt-agata-liventcord-api-7072e9a6.koyeb.app/",
  "wss://definitelyscience.com/wisp/",
  "wss://mages.io/wisp/",
  "wss://lichology.com/wisp/",
  "wss://motor-cycle-part.org/wisp/",
  "wss://wisp.terbiumon.top/wisp/",
  "wss://anura.pro/",
  "wss://nebulaproxy.io/wisp/",
  "wss://invisiproxy.com/wisp/",
  "wss://english.algebra.teacher.vocabulary.homework.forwardersoft.com/wisp/",
  "wss://dash.goip.de/wisp/",
  "wss://wisp.rhw.one/wisp/",
  "wss://area.forwardersoft.com/wisp/",
  "wss://truf.the-nest.at/wisp/",
  "wss://thoughts.forwardersoft.com/wisp/",
  "wss://wisp.mercurywork.shop/"
];

const STORE = "scramjet-relay-health-v1";
const PRIMARY = DEFAULT_RELAYS[0];
const MAX_BACKOFF = 15 * 60 * 1000;

function networkClass() {
  const c = navigator.connection || navigator.mozConnection || navigator.webkitConnection;
  return [c?.type || "unknown", c?.effectiveType || "unknown"].join(":");
}
function readStore() {
  try { return JSON.parse(localStorage.getItem(STORE) || "{}"); } catch { return {}; }
}
function writeStore(value) {
  try { localStorage.setItem(STORE, JSON.stringify(value)); } catch {}
}
function freshStat() {
  return { successes: 0, failures: 0, ewmaLatency: 0, streak: 0, cooldownUntil: 0, lastOutcome: 0 };
}

export class RelayManager {
  constructor({ relays = DEFAULT_RELAYS, primary = PRIMARY, onChange = () => {} } = {}) {
    this.relays = [...new Set([primary, ...relays].filter(Boolean))];
    this.primary = primary;
    this.active = null;
    this.transport = "libcurl";
    this.onChange = onChange;
    this.profile = networkClass();
    this.store = readStore();
    this.stats = this.store[this.profile] || {};
    this.manual = false;
  }

  stat(url) {
    return this.stats[url] || (this.stats[url] = freshStat());
  }

  snapshot() {
    return this.relays.map(url => ({ url, primary: url === this.primary, active: url === this.active,
      ...this.stat(url), coolingDown: this.stat(url).cooldownUntil > Date.now() }));
  }

  emit() { this.onChange({ active: this.active, transport: this.transport, relays: this.snapshot() }); }

  record(url, ok, latency = 0) {
    const s = this.stat(url);
    s.lastOutcome = Date.now();
    if (ok) {
      s.successes++;
      s.streak = 0;
      s.cooldownUntil = 0;
      s.ewmaLatency = s.ewmaLatency ? s.ewmaLatency * 0.7 + latency * 0.3 : latency;
    } else {
      s.failures++;
      s.streak++;
      const penalty = Math.min(MAX_BACKOFF, 15000 * (2 ** Math.min(s.streak - 1, 6)));
      s.cooldownUntil = Date.now() + penalty;
    }
    this.store[this.profile] = this.stats;
    writeStore(this.store);
    this.emit();
  }

  rank() {
    const now = Date.now();
    return [...this.relays].sort((a, b) => {
      const x = this.stat(a), y = this.stat(b);
      const xa = x.cooldownUntil > now ? 1 : 0, ya = y.cooldownUntil > now ? 1 : 0;
      if (xa !== ya) return xa - ya;
      // Keep the configured primary first until there is evidence against it.
      const score = s => (s.failures * 3) - (s.successes * 0.35) + (s.ewmaLatency ? s.ewmaLatency / 1000 : 0);
      const diff = score(x) - score(y);
      if (Math.abs(diff) > 0.05) return diff;
      return a === this.primary ? -1 : b === this.primary ? 1 : 0;
    });
  }

  async probe(url, timeout = 4500) {
    if (!navigator.onLine) return { ok: false, latency: 0, reason: "offline" };
    const started = performance.now();
    return new Promise(resolve => {
      let settled = false;
      let ws;
      const finish = (ok, reason) => {
        if (settled) return;
        settled = true;
        clearTimeout(timer);
        try { ws?.close(); } catch {}
        resolve({ ok, latency: Math.round(performance.now() - started), reason });
      };
      const timer = setTimeout(() => finish(false, "timeout"), timeout);
      try {
        ws = new WebSocket(url);
        ws.addEventListener("open", () => finish(true, "websocket-open"), { once: true });
        ws.addEventListener("error", () => finish(false, "websocket-error"), { once: true });
        ws.addEventListener("close", () => { if (!settled) finish(false, "closed-before-open"); }, { once: true });
      } catch (e) { finish(false, e.message || "invalid-url"); }
    });
  }

  async applyCandidate(url, conn, transportPath, transport = this.transport) {
    const started = performance.now();
    try {
      const probe = await this.probe(url);
      if (!probe.ok) throw new Error("WebSocket " + probe.reason);
      await Promise.race([
        conn.setTransport(transportPath(transport), [{ wisp: url }]),
        new Promise((_, reject) => setTimeout(() => reject(new Error("transport setup timed out")), 12000))
      ]);
      this.record(url, true, Math.round(performance.now() - started));
      this.active = url;
      this.transport = transport;
      this.manual = false;
      this.emit();
      return url;
    } catch (error) {
      this.record(url, false);
      console.warn("[Scramjet] Relay failed:", url, error);
      throw error;
    }
  }

  async connect(conn, transportPath, transport = this.transport) {
    const candidates = this.rank();
    const errors = [];
    for (const url of candidates) {
      if (this.stat(url).cooldownUntil > Date.now() && candidates.some(x => this.stat(x).cooldownUntil <= Date.now())) continue;
      try { return await this.applyCandidate(url, conn, transportPath, transport); }
      catch (e) { errors.push(url + ": " + e.message); }
    }
    // Last-chance pass ignores cooldowns, so recovery is still possible.
    for (const url of candidates) {
      if (errors.some(e => e.startsWith(url + ":"))) continue;
      try { return await this.applyCandidate(url, conn, transportPath, transport); }
      catch (e) { errors.push(url + ": " + e.message); }
    }
    throw new Error("No Wisp relay could be activated. " + errors.join(" | "));
  }

  async select(url, conn, transportPath, transport = this.transport) {
    if (!this.relays.includes(url)) this.relays.unshift(url);
    const result = await this.applyCandidate(url, conn, transportPath, transport);
    this.manual = true;
    return result;
  }

  async switchTransport(transport, conn, transportPath) {
    const candidates = this.active ? [this.active, ...this.rank().filter(x => x !== this.active)] : this.rank();
    const errors = [];
    for (const url of candidates) {
      try { return await this.applyCandidate(url, conn, transportPath, transport); }
      catch (e) { errors.push(e.message); }
    }
    throw new Error("Transport switch failed across relay pool: " + errors.join("; "));
  }


  startMonitoring(conn, transportPath) {
    if (this.monitorTimer) clearInterval(this.monitorTimer);
    this.monitorTimer = setInterval(async () => {
      if (!navigator.onLine || !conn || this.manual || this.monitorBusy) return;
      this.monitorBusy = true;
      try {
        if (this.active) {
          // This is a reachability check only, not proof of a successful Wisp
          // handshake or proxied request. Do not count periodic opens as user
          // traffic successes (that would bias relay ranking).
          const result = await this.probe(this.active, 3500);
          if (!result.ok) {
            this.record(this.active, false);
            await this.connect(conn, transportPath, this.transport);
          }
        }
      } catch (e) {
        console.warn("[Scramjet] Scheduled relay recovery failed:", e);
      } finally { this.monitorBusy = false; }
    }, 45000);
  }

  async recover(conn, transportPath) {
    if (this.manual || !conn || !navigator.onLine) return;
    const current = this.active;
    if (current) {
      const check = await this.probe(current, 3000);
      if (check.ok) return;
      this.record(current, false);
    }
    try { await this.connect(conn, transportPath, this.transport); }
    catch (e) { console.warn("[Scramjet] Automatic relay recovery failed:", e); }
  }
}
