/// <reference types="vite/client" />

interface ImportMetaEnv {
  /** Base URL of the backend. Empty = use the mock provider. */
  readonly VITE_API_BASE_URL?: string;
  /** "true" turns the live camera on. Anything else keeps it off (testing builds). */
  readonly VITE_CAMERA_ENABLED?: string;
  /** "memory" uses an in-memory router, for hosts that serve the app at a fixed path. */
  readonly VITE_ROUTER?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
