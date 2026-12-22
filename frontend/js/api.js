import { API_BASE_URL } from './config.js';
import { clearSession, getToken } from './session.js';

// ---------------------------------------------------------------------------
// apiFetch: satu-satunya pintu ke API. Semua request lewat sini, jadi base URL,
// token, dan penanganan error cukup ditulis satu kali.
// ---------------------------------------------------------------------------

// Error dengan informasi tambahan dari API:
// status = kode HTTP (0 kalau request tidak sampai ke server)
// errors = pesan validasi per field dari Laravel (hanya terisi saat 422)
export class ApiError extends Error {
    constructor(message, status = 0, errors = {}) {
        super(message);
        this.status = status;
        this.errors = errors;
    }
}

async function apiFetch(path, { method = 'GET', json, formData } = {}) {
    if (!API_BASE_URL) {
        throw new ApiError(
            'VITE_API_BASE_URL belum diisi. Salin frontend/.env.example menjadi frontend/.env, lalu jalankan ulang "npm run dev".',
        );
    }

    // Accept: application/json memastikan Laravel membalas error dalam bentuk JSON, bukan HTML
    const headers = { Accept: 'application/json' };

    // Token dilampirkan otomatis ke setiap request selama pengguna login
    const token = getToken();
    if (token) headers.Authorization = `Bearer ${token}`;

    // Content-Type hanya diisi untuk JSON. Untuk FormData dibiarkan kosong, karena browser
    // yang mengisinya sendiri lengkap dengan "boundary" pemisah antar bagian.
    if (json) headers['Content-Type'] = 'application/json';

    let response;
    try {
        response = await fetch(`${API_BASE_URL}${path}`, {
            method,
            headers,
            body: json ? JSON.stringify(json) : formData,
        });
    } catch {
        // fetch hanya melempar error kalau request gagal total. Browser tidak memberi tahu
        // apakah penyebabnya server mati atau CORS, jadi keduanya disebut.
        throw new ApiError(
            `Tidak bisa terhubung ke API di ${API_BASE_URL}. Pastikan "php artisan serve" berjalan dan ` +
                `${window.location.origin} terdaftar di CORS_ALLOWED_ORIGINS (.env Laravel).`,
        );
    }

    const result = await response.json().catch(() => null);

    // fetch TIDAK melempar error untuk status 4xx/5xx, jadi response.ok wajib dicek sendiri
    if (response.ok) {
        if (result === null) {
            throw new ApiError(`Balasan dari ${API_BASE_URL} bukan JSON. Periksa VITE_API_BASE_URL di frontend/.env.`, response.status);
        }
        return result;
    }

    // 401 padahal token dikirim: token kedaluwarsa atau sudah dicabut. Sesi lokal dihapus dan
    // app.js diberi tahu lewat event. Dibandingkan dengan token sekarang supaya balasan yang
    // terlambat dari sesi lama tidak menghapus sesi yang baru login.
    if (response.status === 401 && token && token === getToken()) {
        clearSession();
        window.dispatchEvent(new CustomEvent('session:expired'));
    }

    const message =
        response.status >= 500
            ? `Server sedang bermasalah (status ${response.status}). Coba lagi sebentar lagi.`
            : (result?.message ?? `Permintaan ditolak server dengan status ${response.status}.`);

    throw new ApiError(message, response.status, result?.errors);
}

// ---------------------------------------------------------------------------
// Daftar endpoint yang dipakai frontend
// ---------------------------------------------------------------------------

// Autentikasi
export const register = (data) => apiFetch('/register', { method: 'POST', json: data });
export const login = (data) => apiFetch('/login', { method: 'POST', json: data });
export const logout = () => apiFetch('/logout', { method: 'POST' });
export const getMe = () => apiFetch('/me');

// Katalog publik. sort=newest supaya konten yang baru dibuat ada di urutan pertama.
export const getMedia = (filter) => apiFetch(`/media?${toQuery({ sort: 'newest', ...filter })}`);

// Koleksi pribadi (wajib login)
export const getCollection = () => apiFetch('/me/collection');
export const addToCollection = (mediaId) => apiFetch('/me/collection', { method: 'POST', json: { media_id: mediaId } });
export const updateProgress = (mediaId, progress) => apiFetch(`/me/collection/${mediaId}`, { method: 'PATCH', json: { progress } });
export const removeFromCollection = (mediaId) => apiFetch(`/me/collection/${mediaId}`, { method: 'DELETE' });

// Creator Studio (wajib login dengan role creator)
export const getStudioMedia = (page) => apiFetch(`/studio/media?${toQuery({ sort: 'newest', page })}`);
export const createMedia = (data) => apiFetch('/studio/media', { method: 'POST', json: data });
export const updateMedia = (id, data) => apiFetch(`/studio/media/${id}`, { method: 'PATCH', json: data });
export const deleteMedia = (id) => apiFetch(`/studio/media/${id}`, { method: 'DELETE' });

// File tidak bisa dikirim sebagai JSON, jadi poster dibungkus FormData.
// Key "poster" harus sama dengan nama field di UploadPosterRequest (Laravel).
export function uploadPoster(id, file) {
    const formData = new FormData();
    formData.append('poster', file);

    return apiFetch(`/studio/media/${id}/poster`, { method: 'POST', formData });
}

// { search: 'one', type: '', page: 1 } -> "search=one&page=1" (nilai kosong dibuang)
function toQuery(params) {
    return new URLSearchParams(Object.entries(params).filter(([, value]) => value));
}
