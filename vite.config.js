import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  plugins: [react()],
  // Важно для Telegram Mini App — относительные пути к ассетам,
  // чтобы приложение работало независимо от того, на каком под-пути
  // его открывает Telegram WebView.
  base: "./",
});
