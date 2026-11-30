import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import path from "path";

export default defineConfig({
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "src"),
      "@/components": path.resolve(__dirname, "src/components"),
      "@/components/ui": path.resolve(__dirname, "src/components/ui"),
      "@/lib": path.resolve(__dirname, "src/lib"),
    },
  },
  build: {
    rollupOptions: {
      output: {
        // Libraries change far less often than app code, so keep them in their own long-cached
        // files; a deploy then only invalidates the app chunks for returning visitors
        manualChunks: {
          react: ["react", "react-dom", "react-router-dom"],
          state: ["@reduxjs/toolkit", "react-redux", "axios"],
          motion: ["framer-motion"],
          realtime: ["socket.io-client"],
        },
      },
    },
  },
  server:{
      host:"0.0.0.0",
      port:5173
    }
});