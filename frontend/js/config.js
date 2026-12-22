// Konfigurasi terpusat frontend.
// Base URL API diambil dari environment variable VITE_API_BASE_URL (file frontend/.env).
// File lain tidak pernah menulis alamat API sendiri, jadi saat backend pindah ke server
// production cukup ganti isi .env tanpa menyentuh kode JavaScript.

export const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL ?? '').replace(/\/+$/, '');
