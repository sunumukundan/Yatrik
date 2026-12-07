/// <reference types="vite/client" />

/**
 * The base URL for the API.
 *
 * Empty by default, because in development Vite proxies these paths to the gateway
 * on :8080 (see vite.config.ts) and the browser sees a single origin. Set
 * VITE_API_BASE_URL when the dashboard is deployed separately from the gateway.
 */
interface ImportMetaEnv {
  readonly VITE_API_BASE_URL?: string
  readonly VITE_TURNSTILE_SITE_KEY?: string
}

interface ImportMeta {
  readonly env: ImportMetaEnv
}
