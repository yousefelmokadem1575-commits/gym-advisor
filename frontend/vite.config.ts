import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// In dev the browser talks only to :5173; these paths are forwarded to the FastAPI backend on :8000.
const target = process.env.BACKEND_URL || "http://127.0.0.1:8000";
const paths = ["/auth", "/profile", "/workouts", "/exercises", "/nutrition", "/advisor-chat", "/export-pdf", "/programs", "/citations", "/health"];
const proxy = Object.fromEntries(paths.map((p) => [p, { target, changeOrigin: true }]));

export default defineConfig({ plugins: [react()], server: { port: 5173, proxy } });
