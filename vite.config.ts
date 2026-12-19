import { defineConfig, type Plugin } from "vite";
import react from "@vitejs/plugin-react-swc";
import path from "path";
import { componentTagger } from "lovable-tagger";

/** The demo page's own title and description; the site's manifest and share image are not part of it. */
function demoHtml(): Plugin {
  return {
    name: "ministryos-demo-html",
    transformIndexHtml(html) {
      return html
        .replace(/<title>[\s\S]*?<\/title>/, `<title>MinistryOS demo</title>\n    <meta name="robots" content="noindex">\n    <meta name="claude:search" content="A clickable demo of MinistryOS, a Bible study and sermon preparation app. Visitors open the Bible Reader with Greek and Hebrew, the Study Engine, the Message Builder, the Knowledge Base, notes and the Walk in Victory daily walk, filled with example work. Nothing is saved.">`)
        .replace(/\s*<link rel="(manifest|icon" type="image\/png" sizes="16x16)"[^>]*>/g, "")
        .replace(/\s*<meta (property|name)="(og|twitter):[^>]*>/g, "");
    },
  };
}

// https://vitejs.dev/config/
export default defineConfig(({ mode }) => ({
  // `npm run build:demo` (src/demo): the standalone demo is served from a folder, not the
  // site root, so its files are linked relatively; it ships its own data, not the site's videos.
  ...(mode === "demo"
    ? {
        base: "./",
        publicDir: "demo-public",
        build: {
          outDir: process.env.DEMO_OUT || "dist-demo",
          emptyOutDir: true,
          // One script, one stylesheet and pictures inlined: the page is hosted as a handful of
          // files, and its host lets a page show only pictures it carries inside itself.
          cssCodeSplit: false,
          assetsInlineLimit: 100_000_000,
          chunkSizeWarningLimit: 20_000,
          rollupOptions: { output: { inlineDynamicImports: true } },
        },
      }
    : {}),
  server: {
    host: "::",
    port: 8080,
    hmr: {
      overlay: false,
    },
  },
  plugins: [react(), mode === "development" && componentTagger(), mode === "demo" && demoHtml()].filter(Boolean),
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
    dedupe: ["react", "react-dom", "react/jsx-runtime", "react/jsx-dev-runtime", "@tanstack/react-query", "@tanstack/query-core"],
  },
}));
