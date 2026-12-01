import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    // 0.0.0.0 : accessible depuis l'aperçu hébergé (et le réseau local)
    host: true,
    port: 5173,
    // Le proxy d'aperçu présente un nom d'hôte différent : on l'autorise.
    allowedHosts: true,
    proxy: {
      "/api": {
        target: "http://127.0.0.1:4000",
        changeOrigin: false,
      },
    },
  },
  preview: {
    host: true,
    port: 4173,
    allowedHosts: true,
    proxy: {
      "/api": "http://127.0.0.1:4000",
    },
  },
});
