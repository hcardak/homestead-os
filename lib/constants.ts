export const APP_NAME = "Homestead";
export const APP_DESCRIPTION = "A Next.js 14 application";

export const ROUTES = {
  HOME: "/",
  API: {
    HEALTH: "/api/health",
  },
} as const;

export const BREAKPOINTS = {
  SM: 640,
  MD: 768,
  LG: 1024,
  XL: 1280,
  "2XL": 1536,
} as const;
