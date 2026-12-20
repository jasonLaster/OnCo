import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { buildIdPlugin } from "./build-id";
export default defineConfig({
  base: "/",
  build: { rollupOptions: { input: ["index.html", "review.html"] } },
  plugins: [
    react(),
    buildIdPlugin(),
    {
      name: "evaluation-reader",
      configureServer(server) {
        server.middlewares.use((req, _, next) => {
          if (/^\/review(?:[/?]|$)/.test(req.url ?? "")) req.url = "/review.html";
          next();
        });
      },
    },
  ],
});
