/// <reference types="vite/client" />

interface ImportMetaEnv {
  /** Base URL of the backend. Empty = use the mock provider. */
  readonly VITE_API_BASE_URL?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
