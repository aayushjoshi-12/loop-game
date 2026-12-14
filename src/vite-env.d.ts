/// <reference types="vite/client" />

interface ImportMetaEnv {
  /** GameAnalytics keys (public in the client by design). Empty = analytics off in production. */
  readonly VITE_GA_GAME_KEY?: string;
  readonly VITE_GA_SECRET_KEY?: string;
  /** Build label sent with analytics, e.g. web-1.0.0. */
  readonly VITE_BUILD?: string;
}
