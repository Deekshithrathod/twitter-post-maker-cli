import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import path from "path";

// The Web UI imports the SAME isomorphic template code the backend uses
// (render + validate + registry), so the live preview is pixel-identical to
// the server-rendered export. That code lives outside this app's root, so we
// alias it and allow Vite to read the parent directory.
export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      "@shared": path.resolve(__dirname, "../src/templates"),
    },
  },
  server: {
    fs: { allow: [path.resolve(__dirname, ".."), __dirname] },
    proxy: {
      "/api": "http://localhost:3001",
    },
  },
});
