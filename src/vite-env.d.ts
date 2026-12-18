/// <reference types="vite/client" />

interface ImportMetaEnv {
  /** Base URL of the backend. Empty = use the mock provider. */
  readonly VITE_API_BASE_URL?: string;
  /** Testing: which vendor the backend should use ("perfectcorp" | "facepp"). Empty = server default. */
  readonly VITE_SKIN_PROVIDER?: string;
  /** "true" turns the live camera on. Anything else keeps it off (testing builds). */
  readonly VITE_CAMERA_ENABLED?: string;
  /** "memory" uses an in-memory router, for hosts that serve the app at a fixed path. */
  readonly VITE_ROUTER?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
