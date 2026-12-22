import { createMedia, deleteMedia, getStudioMedia, updateMedia, uploadPoster } from '../api.js';
import {
    clearFieldError,
    clearFormErrors,
    cloneTemplate,
    createButton,
    createCover,
    el,
    hideStatus,
    notify,
    renderPagination,
    setBusy,
    showFieldErrors,
    showFormError,
    showFormMessage,
    showStatus,
} from '../ui.js';

// Field khusus tiap tipe, sama seperti Media::DETAIL_FIELDS di Laravel
const DETAIL_FIELDS = { anime: 'studio', drama: 'country', manga: 'author' };

const POSTER_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
const POSTER_MAX_BYTES = 2 * 1024 * 1024; // sama dengan UploadPosterRequest::MAX_KB (2048 KB)

export function renderStudio(root) {
    root.append(cloneTemplate('page-studio'));

    const form = root.querySelector('#media-form');
    const formTitle = root.querySelector('#studio-form-title');
    const submitButton = root.querySelector('#media-submit');
    const cancelButton = root.querySelector('#cancel-edit');
    const preview = root.querySelector('#poster-preview');
    const status = root.querySelector('#studio-status');
    const list = root.querySelector('#studio-list');
    const pagination = root.querySelector('#studio-pagination');

    let editing = null; // media yang sedang diubah, atau null saat menambah media baru
    let currentPage = 1;

    // -----------------------------------------------------------------------
    // Daftar media milik creator
    // -----------------------------------------------------------------------

    async function loadList(page = currentPage) {
        showStatus(status, 'loading', 'Memuat media…');

        try {
            const { data, meta } = await getStudioMedia(page);

            // Halaman terakhir jadi kosong setelah item terakhirnya dihapus: mundur satu halaman
            if (data.length === 0 && page > 1) return loadList(meta.last_page);

            currentPage = meta.current_page;
            list.replaceChildren(...data.map(createRow));
            renderPagination(pagination, meta, loadList);

            if (data.length === 0) showStatus(status, 'empty', 'Kamu belum punya media. Isi formulir untuk menambahkan yang pertama.');
            else hideStatus(status);
        } catch (error) {
            list.replaceChildren();
            pagination.hidden = true;
            showStatus(status, 'error', error.message, () => loadList(page));
        }
    }

    function createRow(media) {
        const row = el('li', 'row');
        const body = el('div', 'row__body');
        const facts = el('p', 'facts');
        const actions = el('div', 'actions');

        facts.append(el('span', '', media.release_year), el('span', '', `Dikoleksi ${media.collectors_count} pengguna`));

        if (media.poster_url) {
            // URL publik dari API, bisa dibuka siapa saja tanpa token
            const link = el('a', '', 'Buka file poster');
            link.href = media.poster_url;
            link.target = '_blank';
            link.rel = 'noopener';
            facts.append(link);
        } else {
            facts.append(el('span', '', 'Belum ada poster'));
        }

        actions.append(
            createButton('Ubah', 'btn', () => startEdit(media)),
            createButton('Hapus', 'btn btn--quiet', (button) => handleDelete(button, media)),
        );
        body.append(el('h3', 'row__title', media.title), facts, actions);
        row.append(createCover(media), body);
        return row;
    }

    async function handleDelete(button, media) {
        if (!window.confirm(`Hapus “${media.title}”? Poster dan data koleksi penggunanya ikut terhapus.`)) return;

        const restore = setBusy(button, 'Menghapus…');
        try {
            await deleteMedia(media.id);
            notify('success', `“${media.title}” dihapus.`);
            if (editing?.id === media.id) resetForm();
            await loadList();
        } catch (error) {
            restore();
            notify('error', error.message);
        }
    }

    // -----------------------------------------------------------------------
    // Form tambah / ubah
    // -----------------------------------------------------------------------

    // Studio, negara asal, dan pengarang bergantian tampil mengikuti tipe
    function syncTypeFields() {
        const type = form.elements.type.value;
        form.querySelectorAll('[data-detail]').forEach((field) => (field.hidden = field.dataset.detail !== type));
        form.querySelector('#units-label').textContent = type === 'manga' ? 'Jumlah chapter' : 'Jumlah episode';
    }

    function showPreview(url) {
        if (preview.src.startsWith('blob:')) URL.revokeObjectURL(preview.src);
        preview.hidden = !url;
        if (url) preview.src = url;
        else preview.removeAttribute('src');
    }

    function resetForm() {
        editing = null;
        form.reset();
        clearFormErrors(form);
        showPreview(null);
        syncTypeFields();
        formTitle.textContent = 'Tambah media';
        submitButton.textContent = 'Simpan media';
        cancelButton.hidden = true;
    }

    function startEdit(media) {
        resetForm();
        editing = media;

        ['type', 'title', 'synopsis', 'release_year', 'total_units', 'rating', DETAIL_FIELDS[media.type]].forEach((field) => {
            form.elements[field].value = media[field] ?? '';
        });
        form.elements.genres.value = media.genres.join(', ');

        showPreview(media.poster_url);
        syncTypeFields();
        formTitle.textContent = `Ubah “${media.title}”`;
        submitButton.textContent = 'Simpan perubahan';
        cancelButton.hidden = false;
        form.scrollIntoView({ block: 'nearest' });
        form.elements.title.focus();
    }

    function readForm() {
        const { type, title, synopsis, release_year, total_units, rating, genres } = form.elements;
        const detailField = DETAIL_FIELDS[type.value];

        return {
            type: type.value,
            title: title.value,
            synopsis: synopsis.value,
            release_year: release_year.value,
            total_units: total_units.value,
            rating: rating.value,
            genres: genres.value.split(',').map((genre) => genre.trim()).filter(Boolean),
            // Hanya field milik tipe ini yang dikirim, karena API menolak field tipe lain
            [detailField]: form.elements[detailField].value,
        };
    }

    // Menyimpan media terdiri dari DUA request, karena API memisahkan data dan file:
    // 1. POST /api/studio/media (atau PATCH saat mengubah), body JSON
    // 2. POST /api/studio/media/{id}/poster, body FormData, hanya kalau ada file yang dipilih
    async function handleSubmit(event) {
        event.preventDefault();
        clearFormErrors(form);

        // Diperiksa sebelum request pertama supaya file yang jelas salah tidak perlu diunggah.
        // Server tetap memeriksa ulang isi file (UploadPosterRequest).
        const file = form.elements.poster.files[0];
        const fileError = file && checkPoster(file);
        if (fileError) {
            showFieldErrors(form, { poster: [fileError] });
            return;
        }

        const restore = setBusy(submitButton, 'Menyimpan data…');
        list.inert = true; // cegah "Ubah"/"Hapus" ditekan di tengah proses simpan
        let saved = null;

        try {
            const data = readForm();
            const result = editing ? await updateMedia(editing.id, data) : await createMedia(data);
            saved = result.data;

            if (file) {
                submitButton.textContent = 'Mengunggah poster…';
                await uploadPoster(saved.id, file);
            }

            restore();
            resetForm();
            notify('success', `“${saved.title}” tersimpan dan sudah tampil di beranda.`, { text: 'Lihat di beranda', href: '#/' });
        } catch (error) {
            restore();

            if (saved) {
                // Data sudah tersimpan, hanya posternya yang gagal. Form pindah ke mode ubah supaya
                // percobaan berikutnya memperbarui media ini, bukan membuat media kedua.
                startEdit(saved);
                showFieldErrors(form, { poster: [error.errors.poster?.[0] ?? error.message] });
                showFormMessage(form, 'error', `“${saved.title}” sudah tersimpan, tetapi posternya gagal diunggah. Pilih file lagi, lalu simpan perubahan.`);
                form.querySelector('.form-message').scrollIntoView({ block: 'center' });
            } else {
                showFormError(form, error);
            }
        } finally {
            list.inert = false;
        }

        if (saved) loadList(1);
    }

    form.addEventListener('submit', handleSubmit);
    form.addEventListener('input', (event) => clearFieldError(form, event.target.name));
    form.elements.type.addEventListener('change', syncTypeFields);
    form.elements.poster.addEventListener('change', (event) => {
        const file = event.target.files[0];
        const fileError = file && checkPoster(file);

        showPreview(file && !fileError ? URL.createObjectURL(file) : editing?.poster_url);
        if (fileError) showFieldErrors(form, { poster: [fileError] });
    });
    cancelButton.addEventListener('click', resetForm);

    syncTypeFields();
    loadList();
}

// Mengembalikan pesan error, atau null kalau file boleh diunggah
function checkPoster(file) {
    if (!POSTER_TYPES.includes(file.type)) return 'Poster harus berupa gambar JPG, PNG, atau WEBP';
    if (file.size > POSTER_MAX_BYTES) return `Ukuran poster maksimal 2 MB, file ini ${(file.size / 1024 / 1024).toLocaleString('id-ID', { maximumFractionDigits: 1 })} MB`;
    return null;
}
