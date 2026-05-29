import path from "path"
import { defineConfig } from "vite"
import react from "@vitejs/plugin-react"
import tailwindcss from "@tailwindcss/vite"

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
  },
  server: {
    // Super-admin app. Port is fixed because the backend's CORS allow-list only
    // permits 5173/5174/5175 — strictPort makes Vite fail loudly instead of
    // silently moving to another (non-allowed) port.
    port: 5173,
    strictPort: true,
  },
})
