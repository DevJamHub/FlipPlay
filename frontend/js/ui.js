// Potongan tampilan yang dipakai bersama oleh semua halaman.

// Semua teks dari API dipasang lewat textContent, bukan innerHTML, supaya judul atau nama
// yang berisi <script> tampil sebagai teks biasa dan tidak dijalankan (mencegah XSS).
// Ini penting karena token ada di localStorage, yang bisa dibaca skrip apa pun di halaman.
export function el(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined && text !== null) node.textContent = text;
    return node;
}

// Menyalin isi <template id="page-..."> dari index.html
export function cloneTemplate(id) {
    return document.getElementById(id).content.cloneNode(true);
}

export function createButton(text, className, onClick) {
    const button = el('button', className, text);
    button.type = 'button';
    button.addEventListener('click', () => onClick(button));
    return button;
}

// ---------------------------------------------------------------------------
// Status daftar: loading, error (dengan tombol coba lagi), atau kosong
// ---------------------------------------------------------------------------

export function showStatus(box, type, message, onRetry) {
    box.hidden = false;
    box.className = `status status--${type}`;
    box.replaceChildren(el('p', '', message));
    if (onRetry) box.append(createButton('Coba lagi', 'btn', onRetry));
}

export function hideStatus(box) {
    box.hidden = true;
    box.replaceChildren();
}

// Tombol dimatikan selama request berjalan supaya tidak terkirim dua kali.
// Mengembalikan fungsi untuk memulihkan tombol seperti semula.
export function setBusy(button, busyText) {
    const originalText = button.textContent;
    button.disabled = true;
    button.classList.add('is-busy');
    button.textContent = busyText;

    return () => {
        button.disabled = false;
        button.classList.remove('is-busy');
        button.textContent = originalText;
    };
}

// ---------------------------------------------------------------------------
// Pesan form dan error validasi (422) per field
// ---------------------------------------------------------------------------

export function showFormMessage(form, type, message) {
    const box = form.querySelector('.form-message');
    box.className = `form-message form-message--${type}`;
    box.textContent = message;
}

// errors dari Laravel berbentuk { title: ['Judul media wajib diisi'], 'genres.0': [...] }.
// Setiap field punya elemen <p id="error-<nama field>">, jadi tinggal dicocokkan.
export function showFieldErrors(form, errors) {
    const unmatched = [];
    let firstInvalid = null;

    Object.entries(errors).forEach(([key, [message]]) => {
        const field = key.split('.')[0]; // genres.0 -> genres
        const errorEl = form.querySelector(`#error-${field}`);
        const input = form.elements.namedItem(field);

        if (!errorEl) {
            unmatched.push(message);
            return;
        }

        errorEl.textContent = message;
        input?.setAttribute('aria-invalid', 'true');
        firstInvalid ??= input;
    });

    showFormMessage(form, 'error', unmatched.join(' ') || 'Periksa lagi isian yang ditandai.');
    firstInvalid?.focus();
}

export function clearFieldError(form, field) {
    form.elements.namedItem(field)?.removeAttribute('aria-invalid');
    const errorEl = form.querySelector(`#error-${field}`);
    if (errorEl) errorEl.textContent = '';
}

export function clearFormErrors(form) {
    form.querySelectorAll('[aria-invalid]').forEach((input) => input.removeAttribute('aria-invalid'));
    form.querySelectorAll('.field__error').forEach((errorEl) => (errorEl.textContent = ''));
    showFormMessage(form, 'info', '');
}

// Dipakai semua form: 422 tampil di bawah field, error lain tampil di atas tombol
export function showFormError(form, error) {
    if (error.status === 422) {
        showFieldErrors(form, error.errors ?? {});
    } else {
        showFormMessage(form, 'error', error.message);
    }
}

// ---------------------------------------------------------------------------
// Notifikasi singkat di bawah layar
// ---------------------------------------------------------------------------

let noticeTimer;

export function notify(type, message, link) {
    const box = document.querySelector('#notice');
    box.className = `notice notice--${type}`;
    box.replaceChildren(el('p', '', message));

    if (link) {
        const anchor = el('a', 'notice__link', link.text);
        anchor.href = link.href;
        anchor.addEventListener('click', hideNotice);
        box.append(anchor);
    }

    box.append(createButton('Tutup', 'notice__close', hideNotice));
    box.hidden = false;

    // Pesan error ditampilkan lebih lama supaya sempat dibaca
    clearTimeout(noticeTimer);
    noticeTimer = setTimeout(hideNotice, type === 'error' ? 12000 : 6000);
}

export function hideNotice() {
    document.querySelector('#notice').hidden = true;
}

// ---------------------------------------------------------------------------
// Sampul media dan pagination
// ---------------------------------------------------------------------------

const TYPE_LABELS = { anime: 'Anime', drama: 'Drama', manga: 'Manga' };

// Sampul = poster dari poster_url (URL publik dari API) + pita berisi tipe dan jumlah episode.
// Media tanpa poster, atau yang posternya gagal dimuat, mendapat sampul berisi judulnya.
export function createCover(media) {
    const cover = el('div', 'cover');
    cover.dataset.type = media.type;

    const band = el('p', 'cover__band');
    band.append(el('span', 'cover__type', TYPE_LABELS[media.type]), el('span', '', `${media.total_units} ${media.unit_label}`));

    const lettering = createLettering(media.title);

    if (media.poster_url) {
        const image = el('img', 'cover__image');
        image.alt = `Poster ${media.title}`;
        image.addEventListener('error', () => {
            console.warn(`Poster gagal dimuat: ${media.poster_url}. Sudah menjalankan "php artisan storage:link"?`);
            image.replaceWith(lettering);
        });
        image.src = media.poster_url;
        cover.append(image, band);
    } else {
        cover.append(lettering, band);
    }

    return cover;
}

// Ukuran huruf judul di sampul dihitung CSS dari kata terpanjang dan panjang totalnya,
// supaya judul pendek tampil besar dan judul panjang tetap muat.
function createLettering(title) {
    const lettering = el('p', 'cover__title', title);
    lettering.setAttribute('aria-hidden', 'true'); // judul sudah dibacakan dari teks di bawah sampul
    lettering.style.setProperty('--longest', Math.max(...title.split(/\s+/).map((word) => word.length), 4));
    lettering.style.setProperty('--length', title.length);
    return lettering;
}

// meta = info pagination dari Laravel: { current_page, last_page, total, ... }
export function renderPagination(nav, meta, onChange) {
    nav.hidden = meta.last_page <= 1;

    const previous = createButton('Sebelumnya', 'btn', () => onChange(meta.current_page - 1));
    const next = createButton('Berikutnya', 'btn', () => onChange(meta.current_page + 1));
    previous.disabled = meta.current_page <= 1;
    next.disabled = meta.current_page >= meta.last_page;

    nav.replaceChildren(previous, el('span', '', `Halaman ${meta.current_page} dari ${meta.last_page}`), next);
}
