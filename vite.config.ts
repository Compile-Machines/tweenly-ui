import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

// In `npm run dev`, /api and /v1 are proxied to the BFF (only the BFF, never a microservice directly).
const bff = { target: process.env.API_PROXY_TARGET ?? "http://localhost:5000", changeOrigin: true };

export default defineConfig({
  plugins: [react(), tailwindcss()],
  // Two pages, one build: index.html = the app (/interpolate), docs.html = the landing page (/docs)
  build: { rolldownOptions: { input: ["index.html", "docs.html"] } },
  server: {
    port: 5173,
    proxy: { "/api": bff, "/v1": bff },
  },
});
