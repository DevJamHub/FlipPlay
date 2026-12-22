// Sesi pengguna yang sedang login.
//
// Token disimpan di localStorage supaya tetap login setelah halaman di-refresh.
// Data pengguna (termasuk role) SENGAJA hanya di memori: selalu diambil dari server lewat
// response login/register atau GET /api/me. Kalau role ikut disimpan di localStorage,
// siapa pun bisa mengubahnya jadi "creator" lewat DevTools.

export const TOKEN_KEY = 'flipplay_token';

let currentUser = null;

export function getToken() {
    return localStorage.getItem(TOKEN_KEY);
}

export function getUser() {
    return currentUser;
}

export function setUser(user) {
    currentUser = user;
}

export function saveSession(token, user) {
    localStorage.setItem(TOKEN_KEY, token);
    currentUser = user;
}

export function clearSession() {
    localStorage.removeItem(TOKEN_KEY);
    currentUser = null;
}

export function isCreator() {
    return currentUser?.role === 'creator';
}
