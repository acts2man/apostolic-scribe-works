/**
 * The standalone demo (owner, 2026-12-19: "a link to send people, not connected to the site").
 *
 * `npm run build:demo` builds the real app with VITE_DEMO=1. In that build every request
 * the app would send to Supabase is answered inside the browser (src/demo/backend.ts) from
 * a copy of example data shipped beside the page, so the demo never reaches getministryos.com
 * or the production database. Nothing a visitor does is saved: changes live in memory until
 * the page is reloaded. The writing and study tools that call a model are switched off.
 */
export const DEMO = import.meta.env.VITE_DEMO === "1";

export const DEMO_USER_ID = "de000000-0000-4000-8000-000000000001";
export const DEMO_EMAIL = "demo@getministryos.com";

export const DEMO_TOOL_MESSAGE =
  "This is a demo, so the writing and study tools are switched off here. Everything you see was made with them. Start a free trial at getministryos.com to use them on your own work.";
