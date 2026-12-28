/// <reference types="vitest/config" />
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

export default defineConfig({
  plugins: [react()],
  test: {
    environment: "jsdom", // simulated browser
    setupFiles: "./src/test/setup.js", // runs before every test file
    include: ["src/**/*.test.{js,jsx}"],
  },
});
