import { getCollection, removeFromCollection, updateProgress } from '../api.js';
import { cloneTemplate, createButton, createCover, el, hideStatus, notify, setBusy, showStatus } from '../ui.js';

// Koleksi pribadi. Pemilik koleksi dikenali server dari token, jadi frontend
// tidak pernah mengirim id pengguna.

export function renderCollection(root) {
    root.append(cloneTemplate('page-collection'));

    const status = root.querySelector('#collection-status');
    const list = root.querySelector('#collection-list');

    async function load() {
        showStatus(status, 'loading', 'Memuat koleksi…');

        try {
            const { data } = await getCollection();
            list.replaceChildren(...data.map((media) => createRow(media, load)));

            if (data.length === 0) showStatus(status, 'empty', 'Koleksimu masih kosong. Buka beranda, lalu pilih “Simpan ke koleksi” pada judul yang kamu ikuti.');
            else hideStatus(status);
        } catch (error) {
            list.replaceChildren();
            showStatus(status, 'error', error.message, load);
        }
    }

    load();
}

function createRow(media, reload) {
    const row = el('li', 'row');
    const body = el('div', 'row__body');
    const facts = el('p', 'facts');
    facts.append(el('span', '', media.collection.progress_label), el('span', '', media.collection.status));

    const form = el('form', 'progress');
    form.noValidate = true;
    const label = el('label', '', `Sampai ${media.unit_label} ke`);
    const input = el('input');
    const errorEl = el('p', 'field__error');
    const submit = el('button', 'btn', 'Simpan progres');
    input.type = 'number';
    input.name = 'progress';
    input.id = `progress-${media.id}`;
    input.value = media.collection.progress;
    label.htmlFor = input.id;
    errorEl.id = `error-progress-${media.id}`;
    input.setAttribute('aria-describedby', errorEl.id);

    form.append(label, input, submit);
    form.addEventListener('submit', async (event) => {
        event.preventDefault();
        errorEl.textContent = '';
        const restore = setBusy(submit, 'Menyimpan…');

        try {
            const { data } = await updateProgress(media.id, input.value);
            facts.replaceChildren(el('span', '', data.collection.progress_label), el('span', '', data.collection.status));
            notify('success', `Progres “${media.title}” tersimpan.`);
        } catch (error) {
            errorEl.textContent = error.errors.progress?.[0] ?? error.message;
        } finally {
            restore();
        }
    });

    const remove = createButton('Hapus dari koleksi', 'btn btn--quiet', async (button) => {
        const restore = setBusy(button, 'Menghapus…');

        try {
            await removeFromCollection(media.id);
            notify('success', `“${media.title}” dihapus dari koleksi.`);
            await reload();
        } catch (error) {
            restore();
            notify('error', error.message);
        }
    });

    body.append(el('h2', 'row__title', media.title), facts, form, errorEl, remove);
    row.append(createCover(media), body);
    return row;
}
