# Eventsun frontend

React 19 + TypeScript SPA for Eventsun. See the [root README](../README.md) for setup.

```bash
npm install
npm run dev     # http://localhost:5173, proxies /api to http://127.0.0.1:8000
npm run lint
npm run build
```

Environment: `VITE_API_URL` (default `/api`), `VITE_CURRENCY` (default `MAD`), `API_PROXY_TARGET` (dev proxy target).
