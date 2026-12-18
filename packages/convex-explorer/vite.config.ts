import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { buildIdPlugin } from "./build-id";
export default defineConfig({ base: "/", plugins: [react(), buildIdPlugin()] });
