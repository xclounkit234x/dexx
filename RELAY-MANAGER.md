# Smart relay manager

The static client now ships with a 16-endpoint Wisp pool. The first endpoint in `relay-manager.js` is the configured primary; the other 15 are optional fallbacks.

## Behavior

- Initial connection tries relays in learned preference order, with the primary winning ties.
- A WebSocket reachability probe runs before attempting to activate a Wisp relay transport.
- Transport setup failures are recorded locally and trigger exponential cooldown (15 seconds up to 15 minutes).
- Relay ranking uses recent success/failure counts and an exponentially weighted latency estimate.
- The active relay is checked periodically; loss of connectivity triggers failover.
- The browser's `online` event triggers a recovery attempt.
- Users can pin a relay from the home-screen selector or return to automatic selection.

## Privacy and network awareness

Only aggregate per-relay outcome counts, latency estimates, and cooldown timestamps are stored in localStorage. No public IP, private IP, IP hash, browsing URL, or request content is collected by this manager.

The browser does not expose a reliable identifier for an individual Wi-Fi network. The manager groups its local history by the browser's coarse Network Information API class when available (for example, effective connection type), and adapts to observed failures. This is not a claim that it can identify a particular Wi-Fi SSID or uniquely recognize a network.

## Probe limitations

A successful WebSocket opening proves that the endpoint accepted a WebSocket connection from this browser at that moment; it does not by itself prove that every proxied HTTP request will succeed. Actual transport setup errors are also recorded. Relay availability and behavior can vary by network and over time.

## Optional non-Wisp transports

The bundled libcurl and Epoxy transports both use Wisp. A browser-native `fetch()` transport and public CORS-proxy transport are separate adapters with different security, CORS, streaming, header, and WebSocket limitations. They are not silently substituted for Wisp and are not represented as supported until their adapter contracts and provider endpoints are implemented and tested. In particular, native fetch is direct browser networking and does not bypass cross-origin restrictions; public CORS proxies should be explicitly selected and trusted by the user.
