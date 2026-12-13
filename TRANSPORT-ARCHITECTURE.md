# Transport Architecture

This document defines the transport roadmap for this static Scramjet fork. It deliberately preserves the existing Scramjet 1.10 + BareMux application and its current libcurl/Epoxy Wisp transports.

## Design decisions

- Wisp remains the primary full-network transport. Keep the 16 configured Wisp relays, with the first supplied relay as the preferred default and the remainder as failover candidates.
- CORS proxy support is both manually selectable and eligible for automatic fallback, but only for HTTP(S) requests that the adapter can safely represent. A CORS proxy is not a Wisp replacement and cannot provide arbitrary TCP/UDP sockets.
- Provider discovery combines a bundled, reviewed catalog with optional runtime refresh from a configurable catalog URL. Runtime discoveries are untrusted until normalized, policy-checked, and successfully probed.
- WebTransport and WebRTC are experimental adapters behind explicit feature flags. Neither is part of the default connection path until a compatible server/protocol adapter exists and browser integration tests pass. WebTransport requires a secure context and a compatible HTTP/3 server that accepts the WebTransport extended CONNECT handshake; its streams/datagrams are not automatically wire-compatible with Wisp. WebRTC requires signaling plus ICE connectivity (often including STUN/TURN infrastructure) and a protocol adapter on the remote side.
- Native browser fetch is a direct-request adapter for destinations whose CORS policy permits access. It does not bypass browser CORS and is not a general-purpose proxy.

## Transport capabilities

| Adapter | Scope | Role |
| --- | --- | --- |
| Wisp + libcurl/Epoxy | TCP/UDP via Wisp server | Primary; automatic relay failover |
| CORS proxy | HTTP(S) request/response | Manual choice and constrained fallback |
| Native fetch | Direct CORS-permitted HTTP(S) | Optional direct mode |
| WebTransport | HTTP/3 streams/datagrams to compatible server | Experimental |
| WebRTC DataChannel | Peer/relay data channel | Experimental |

Bare HTTP transport may be evaluated as a separate HTTP proxy adapter if a compatible Bare server is available. It should not be presented as equivalent to Wisp: it has a different request model and does not supply general UDP connectivity.

## CORS provider discovery

The catalog format should be versioned JSON. Each entry should include a stable ID, display name, provider homepage, API base URL, adapter kind, supported methods, header/cookie behavior, request/response size limits when documented, rate-limit notes, probe URL, last-reviewed timestamp, and provenance.

Discovery pipeline:

1. Load the bundled catalog first so the UI works offline and on static hosts.
2. If runtime discovery is enabled, fetch a configured catalog feed with a short timeout and strict maximum response size.
3. Normalize and deduplicate by canonical provider/API URL.
4. Reject non-HTTPS endpoints, malformed URLs, unsupported adapter formats, private/local-network destinations, and entries without provenance.
5. Probe only a harmless public test resource; never send user URLs, cookies, authorization headers, or page content during provider health checks.
6. Track availability, latency, and provider-specific limits locally. Expire stale entries and retain the bundled catalog if refresh fails.
7. Require explicit user choice before sending sensitive or authenticated requests through a public third-party proxy.

Do not scrape arbitrary proxy URLs from search results and immediately trust/use them. Public lists are discovery inputs, not a trust list. Many endpoints are dead, rate-limited, restricted to selected origins, or operated by unknown parties. A runtime catalog must be treated as untrusted data.

## Scheduling and failover

- Rank candidates using recent successful request outcomes, latency EWMA, cooldowns, and adapter capability for the current request.
- Classify failures (offline, DNS/TLS, WebSocket, handshake, timeout, HTTP 403/429/5xx, CORS, unsupported method, response too large) rather than treating every failure as a dead relay.
- Retry only safe/idempotent requests by default. Do not replay POST/PUT/PATCH or requests carrying one-time tokens unless the adapter can prove the request was not delivered or the caller explicitly opts in.
- Use exponential backoff with jitter and a maximum cooldown. Keep manual transport selection sticky until the user returns to automatic mode.
- A WebSocket-open probe measures endpoint reachability only; it does not prove that the Wisp handshake or a proxied navigation works. Record end-to-end success/failure from actual transport use when that signal is available.

## Privacy

- Never collect or transmit a real IP address, IP hash, SSID, browsing history, destination URLs, cookies, or request contents for relay scoring.
- Keep aggregate health data in local browser storage only.
- Use a random local profile identifier plus coarse browser-reported connection hints, if available, to partition local learning. These hints are approximate and must not be treated as a unique network identity.
- Provide a clear control to reset local health history. Do not send telemetry to a server by default.

## Rollout gates

1. Stabilize Wisp relay management and verify existing libcurl/Epoxy switching.
2. Add a reviewed bundled CORS catalog and provider-specific HTTP adapter contracts.
3. Add optional runtime catalog refresh, validation, and stale-entry expiry.
4. Add the manual CORS UI; enable automatic CORS fallback only for compatible, safe HTTP requests.
5. Add native fetch as a direct mode with explicit CORS limitations.
6. Prototype WebTransport and WebRTC independently, with feature flags and compatibility tests.

No experimental adapter should become the default merely because its browser API exists; a compatible server and working Scramjet/BareMux integration are required.
