import { addToCollection, getMedia } from '../api.js';
import { cloneTemplate, createButton, createCover, el, hideStatus, notify, renderPagination, setBusy, showStatus } from '../ui.js';

// Beranda: katalog dari GET /api/media. Media terbaru tampil besar di atas,
// jadi konten yang baru dibuat di Creator Studio langsung terlihat di sini.

export function renderHome(root) {
    root.append(cloneTemplate('page-home'));

    const feature = root.querySelector('#feature');
    const status = root.querySelector('#media-status');
    const list = root.querySelector('#media-list');
    const pagination = root.querySelector('#media-pagination');
    const typeFilter = root.querySelector('#type-filter');
    const search = root.querySelector('#search');

    const filter = { type: '', search: '', page: 1 };
    let lastRequest = 0;

    async function load() {
        // Saat mengetik cepat, balasan pencarian lama bisa datang belakangan.
        // Hanya balasan dari request terakhir yang ditampilkan.
        const request = ++lastRequest;
        showStatus(status, 'loading', 'Memuat katalog…');
        list.setAttribute('aria-busy', 'true');

        try {
            const { data, meta } = await getMedia(filter);
            if (request !== lastRequest) return;

            const isFrontPage = !filter.type && !filter.search && filter.page === 1;
            const [newest, ...others] = data;

            feature.hidden = !(isFrontPage && newest);
            if (!feature.hidden) renderFeature(feature, newest);

            list.replaceChildren(...(isFrontPage ? others : data).map(createCard));
            renderPagination(pagination, meta, (page) => {
                filter.page = page;
                load();
                window.scrollTo(0, 0);
            });

            if (data.length === 0) {
                const isFiltered = filter.type || filter.search;
                showStatus(status, 'empty', isFiltered ? 'Tidak ada media yang cocok. Coba kata kunci atau tipe lain.' : 'Katalog masih kosong. Creator bisa menambahkan media lewat Creator Studio.');
            } else {
                hideStatus(status);
            }
        } catch (error) {
            if (request !== lastRequest) return;
            feature.hidden = true;
            pagination.hidden = true;
            list.replaceChildren();
            showStatus(status, 'error', error.message, load);
        } finally {
            if (request === lastRequest) list.removeAttribute('aria-busy');
        }
    }

    typeFilter.addEventListener('click', (event) => {
        const chip = event.target.closest('.chip');
        if (!chip) return;

        typeFilter.querySelectorAll('.chip').forEach((item) => item.setAttribute('aria-pressed', String(item === chip)));
        Object.assign(filter, { type: chip.dataset.value, page: 1 });
        load();
    });

    // Tunggu 300 ms setelah ketikan terakhir, supaya tidak mengirim request untuk setiap huruf
    let typingTimer;
    search.addEventListener('input', () => {
        clearTimeout(typingTimer);
        typingTimer = setTimeout(() => {
            Object.assign(filter, { search: search.value.trim(), page: 1 });
            load();
        }, 300);
    });

    load();
}

function renderFeature(feature, media) {
    const inner = el('div', 'feature__inner');
    const body = el('div', 'feature__body');

    body.append(
        el('p', 'feature__note', media.creator ? `Terbaru dari ${media.creator.name}` : 'Terbaru di FlipPlay'),
        el('h2', 'feature__title', media.title),
        el('p', 'feature__synopsis', media.synopsis),
        createFacts(media),
        createSaveButton(media, 'btn btn--primary'),
    );
    inner.append(createCover(media), body);

    feature.dataset.type = media.type; // warna latar mengikuti tipe, lihat [data-type] di style.css
    feature.replaceChildren(inner);
}

function createCard(media) {
    const card = el('li', 'card');
    card.append(createCover(media), el('h2', 'card__title', media.title), createFacts(media), createSaveButton(media, 'btn'));
    return card;
}

function createFacts(media) {
    const facts = el('p', 'facts');
    facts.append(el('span', '', media.release_year));
    if (media.rating !== null) facts.append(el('span', '', `Rating ${media.rating.toLocaleString('id-ID')}`));
    facts.append(el('span', '', media.studio ?? media.country ?? media.author));
    return facts;
}

// Tombol tetap tampil untuk pengunjung yang belum login. Requestnya benar-benar dikirim dan
// server yang menolak dengan 401, karena server-lah penentu hak akses, bukan tombolnya.
function createSaveButton(media, className) {
    return createButton('Simpan ke koleksi', className, async (button) => {
        const restore = setBusy(button, 'Menyimpan…');

        try {
            await addToCollection(media.id);
            notify('success', `“${media.title}” tersimpan di koleksimu.`, { text: 'Buka koleksi', href: '#/koleksi' });
        } catch (error) {
            // 409: media memang sudah ada di koleksi, jadi tombolnya tetap berakhir "Tersimpan"
            if (error.status !== 409) {
                restore();
                if (error.status === 401) {
                    notify('error', 'Server menolak permintaan ini (401) karena kamu belum masuk.', { text: 'Masuk', href: '#/masuk' });
                } else {
                    notify('error', error.message);
                }
                return;
            }
            notify('success', `“${media.title}” sudah ada di koleksimu.`, { text: 'Buka koleksi', href: '#/koleksi' });
        }

        restore();
        button.disabled = true;
        button.textContent = 'Tersimpan';
    });
}
