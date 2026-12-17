import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

export default defineConfig({
  plugins: [react()],
  // In development the API runs separately, so the browser still sees a single origin.
  server: { port: 5173, proxy: { "/api": "http://localhost:4000" } },
});
