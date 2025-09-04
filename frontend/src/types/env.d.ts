/**
 * Environment Variables Type Definitions
 * Next.js environment variables için TypeScript tipleri
 */

declare namespace NodeJS {
  interface ProcessEnv {
    // Next.js built-in environment variables
    NODE_ENV: "development" | "production" | "test";
    NEXT_PUBLIC_VERCEL_URL?: string;

    // Custom environment variables
    NEXT_PUBLIC_API_URL: string;
    NEXT_PUBLIC_WS_URL?: string;
    NEXT_PUBLIC_APP_NAME?: string;
    NEXT_PUBLIC_APP_VERSION?: string;

    // Development/Debug flags
    NEXT_PUBLIC_DEBUG?: string;
    NEXT_PUBLIC_ENABLE_DEVTOOLS?: string;

    // Analytics/Tracking
    NEXT_PUBLIC_GA_ID?: string;
    NEXT_PUBLIC_SENTRY_DSN?: string;

    // Feature flags
    NEXT_PUBLIC_ENABLE_NOTIFICATIONS?: string;
    NEXT_PUBLIC_ENABLE_WEBSOCKETS?: string;
  }
}
