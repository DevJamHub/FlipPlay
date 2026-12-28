import { defineConfig } from 'vite';

// Port dikunci ke 5173 karena origin inilah yang terdaftar di CORS_ALLOWED_ORIGINS (.env Laravel).
// strictPort: kalau 5173 sedang dipakai, Vite berhenti dengan pesan error. Tanpa ini Vite diam-diam
// pindah ke 5174, lalu semua request ditolak CORS.
const port = { port: 5173, strictPort: true };

export default defineConfig({
    server: port,
    preview: port,
});
