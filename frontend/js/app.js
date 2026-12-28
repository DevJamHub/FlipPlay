import { getMe, logout } from './api.js';
import { clearSession, getToken, getUser, isCreator, setUser, TOKEN_KEY } from './session.js';
import { cloneTemplate, createButton, el, hideNotice, notify, setBusy, showStatus } from './ui.js';
import { renderCollection } from './pages/collection.js';
import { renderHome } from './pages/home.js';
import { renderLogin, renderRegister } from './pages/auth.js';
import { renderStudio } from './pages/studio.js';

const pageEl = document.querySelector('#page');
const navEl = document.querySelector('#nav');

// ---------------------------------------------------------------------------
// Daftar halaman dan hak aksesnya
// ---------------------------------------------------------------------------

// access: tidak diisi = semua orang, 'guest' = hanya yang belum login,
//         'user' = semua yang sudah login, 'creator' = hanya role creator
const routes = {
    '#/': { title: 'Beranda', render: renderHome },
    '#/masuk': { title: 'Masuk', render: renderLogin, access: 'guest' },
    '#/daftar': { title: 'Daftar akun', render: renderRegister, access: 'guest' },
    '#/koleksi': { title: 'Koleksi saya', render: renderCollection, access: 'user' },
    '#/studio': { title: 'Creator Studio', render: renderStudio, access: 'creator' },
};

let isReady = false; // true setelah sesi selesai diperiksa di start()

function navigate(hash) {
    // Kalau alamatnya sama, event hashchange tidak terjadi, jadi halaman digambar ulang langsung
    if (window.location.hash === hash) renderPage();
    else window.location.hash = hash;
}

function renderPage() {
    if (!isReady) return;

    const hash = window.location.hash || '#/';
    const route = routes[hash];

    if (route?.access === 'guest' && getUser()) {
        navigate('#/');
        return;
    }

    renderNav(hash);
    pageEl.replaceChildren();
    window.scrollTo(0, 0);
    document.title = route ? `${route.title} | FlipPlay` : 'FlipPlay';

    // Penjaga halaman. Ini hanya mengatur TAMPILAN. Pengamanan sebenarnya ada di Laravel:
    // middleware auth:api (401), role:creator (403), dan policy can:manage,media (403).
    if (!route) {
        renderDenied('Halaman tidak ditemukan', 'Alamat ini tidak ada di FlipPlay.', [['Ke beranda', '#/']]);
    } else if (route.access === 'user' && !getUser()) {
        renderDenied(`${route.title} perlu login`, 'Masuk dulu untuk membuka halaman ini.', [['Masuk', '#/masuk'], ['Daftar', '#/daftar']]);
    } else if (route.access === 'creator' && !getUser()) {
        renderDenied('Creator Studio perlu login', 'Masuk dengan akun creator untuk membuka halaman ini.', [['Masuk', '#/masuk']]);
    } else if (route.access === 'creator' && !isCreator()) {
        renderDenied(
            'Creator Studio khusus creator',
            `Akun ${getUser().name} terdaftar dengan role ${getUser().role}, jadi tidak bisa membuka halaman ini.`,
            [['Ke beranda', '#/']],
        );
    } else {
        route.render(pageEl, { navigate });
    }
}

function renderDenied(title, text, links) {
    pageEl.append(cloneTemplate('page-denied'));
    pageEl.querySelector('#denied-title').textContent = title;
    pageEl.querySelector('#denied-text').textContent = text;
    pageEl.querySelector('#denied-actions').append(...links.map(([label, href]) => createLink(label, href, 'btn')));
}

// ---------------------------------------------------------------------------
// Menu sesuai role
// ---------------------------------------------------------------------------

function renderNav(currentHash) {
    const user = getUser();
    const pages = el('div', 'nav__pages');
    const account = el('div', 'nav__account');

    pages.append(createLink('Beranda', '#/'));

    if (user) {
        pages.append(createLink('Koleksi saya', '#/koleksi'));

        // Untuk selain creator, menu ini tidak pernah dibuat (bukan sekadar disembunyikan dengan CSS)
        if (isCreator()) pages.append(createLink('Creator Studio', '#/studio'));

        const identity = el('p', 'nav__user', user.name);
        identity.append(el('span', 'nav__role', user.role));
        account.append(identity, createButton('Keluar', 'btn', handleLogout));
    } else {
        account.append(createLink('Masuk', '#/masuk'), createLink('Daftar', '#/daftar', 'btn btn--primary'));
    }

    navEl.replaceChildren(pages, account);
    navEl.querySelector(`a[href="${CSS.escape(currentHash)}"]`)?.setAttribute('aria-current', 'page');
}

function createLink(text, href, className = 'nav__link') {
    const link = el('a', className, text);
    link.href = href;
    return link;
}

// ---------------------------------------------------------------------------
// Logout dan sesi
// ---------------------------------------------------------------------------

// Endpoint logout dipanggil DULU selagi token masih ada, supaya server memasukkan token ke
// blacklist. Kalau hanya dihapus dari browser, salinan token itu masih berlaku sampai kedaluwarsa.
async function handleLogout(button) {
    setBusy(button, 'Keluar…');

    try {
        await logout();
        notify('success', 'Kamu sudah keluar dan token lama tidak berlaku lagi.');
    } catch (error) {
        // 401 berarti token memang sudah tidak berlaku, jadi hasil akhirnya sama
        if (error.status === 401) notify('success', 'Kamu sudah keluar.');
        else notify('error', `Kamu keluar dari browser ini, tetapi server belum mencabut token. ${error.message}`);
    } finally {
        clearSession();
        navigate('#/');
    }
}

// Dikirim apiFetch saat server menolak token yang tersimpan (401)
window.addEventListener('session:expired', () => {
    notify('error', 'Sesi kamu sudah berakhir. Masuk lagi untuk melanjutkan.');
    navigate('#/masuk');
});

// Login/logout di tab lain: muat ulang supaya menu dan role di tab ini ikut sesuai
window.addEventListener('storage', (event) => {
    if (event.key === TOKEN_KEY || event.key === null) window.location.reload();
});

// Notifikasi lama ditutup saat form dikirim supaya tidak menutupi pesan error form yang baru.
// true = tahap capture, jadi berjalan sebelum handler submit di tiap halaman.
document.addEventListener('submit', hideNotice, true);

window.addEventListener('hashchange', () => {
    renderPage();
    pageEl.focus({ preventScroll: true });
});

// Saat halaman dibuka atau di-refresh: kalau ada token, tanyakan ke server siapa pemiliknya.
// Role untuk menu dan Creator Studio berasal dari jawaban ini.
async function start() {
    if (getToken()) {
        const status = el('div', 'status');
        pageEl.replaceChildren(status);
        showStatus(status, 'loading', 'Memeriksa sesi…');

        try {
            const { data } = await getMe();
            setUser(data);
        } catch (error) {
            // Selain 401, token belum tentu salah (misalnya server mati), jadi jangan dihapus
            if (error.status !== 401) {
                showStatus(status, 'error', error.message, start);
                return;
            }
        }
    }

    isReady = true;
    renderPage();
}

start();
