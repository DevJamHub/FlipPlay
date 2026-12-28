import { login, register } from '../api.js';
import { saveSession } from '../session.js';
import { clearFieldError, clearFormErrors, cloneTemplate, notify, setBusy, showFormError } from '../ui.js';

// Login dan register sama-sama dibalas API dengan { access_token, user },
// jadi keduanya memakai alur yang sama. Bedanya hanya template dan endpoint.

export function renderLogin(root, { navigate }) {
    root.append(cloneTemplate('page-login'));
    setupForm(root.querySelector('#login-form'), {
        busyText: 'Memeriksa akun…',
        send: login,
        onSuccess: (user) => {
            notify('success', `Selamat datang, ${user.name}.`);
            navigate('#/');
        },
    });
}

export function renderRegister(root, { navigate }) {
    root.append(cloneTemplate('page-register'));
    setupForm(root.querySelector('#register-form'), {
        busyText: 'Membuat akun…',
        send: register,
        onSuccess: (user) => {
            notify('success', `Akun dibuat. Kamu masuk sebagai ${user.name}.`);
            navigate('#/');
        },
    });
}

function setupForm(form, { busyText, send, onSuccess }) {
    form.addEventListener('input', (event) => clearFieldError(form, event.target.name));

    form.addEventListener('submit', async (event) => {
        event.preventDefault();
        clearFormErrors(form);
        const restore = setBusy(form.querySelector('[type="submit"]'), busyText);

        try {
            // name="email" -> { email: '...' }, dikirim sebagai JSON
            const result = await send(Object.fromEntries(new FormData(form)));
            saveSession(result.access_token, result.user);
            onSuccess(result.user);
        } catch (error) {
            restore();
            showFormError(form, error);
        }
    });

    form.querySelector('input').focus();
}
