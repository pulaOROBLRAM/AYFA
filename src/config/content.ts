// Copy that the design still marks as a placeholder. Replace these in one place.
export const APP_NAME = '[App name]';
export const BRAND_NAME = 'AmeriYoung';
export const PATIENT_NAME = '[Patient name]';
export const PATIENT_INITIALS = 'PT';
export const PLACEHOLDER_PRODUCT = '[Product name]';
export const PLACEHOLDER_PRICE = '[Price]';

/**
 * The analyzing screen plays a short step-by-step animation. Even if the
 * backend answers faster, we hold the screen this long so it never flashes.
 */
export const MIN_ANALYZE_MS = 3400;

/**
 * The live camera is turned off for now, for testing. The capture screen says so
 * inside the camera box and offers a photo upload instead.
 * Set VITE_CAMERA_ENABLED=true to turn it back on.
 */
export const CAMERA_ENABLED = import.meta.env.VITE_CAMERA_ENABLED === 'true';
