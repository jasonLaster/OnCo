import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { buildIdPlugin } from "./build-id";
export default defineConfig({
  base: "/",
  build: { rollupOptions: { input: ["index.html", "review.html", "evidence.html"] } },
  plugins: [
    react(),
    buildIdPlugin(),
    {
      name: "standalone-readers",
      configureServer(server) {
        server.middlewares.use((req, _, next) => {
          if (/^\/review(?:[/?]|$)/.test(req.url ?? "")) req.url = "/review.html";
          else if (/^\/(?:evidence|entities)(?:[/?]|$)/.test(req.url ?? "")) req.url = "/evidence.html";
          next();
        });
      },
    },
  ],
});
