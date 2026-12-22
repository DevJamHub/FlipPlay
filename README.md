# FlipPlay

Katalog anime, drama, dan manga. Pengunjung bisa melihat katalog, pengguna yang login bisa menyimpan koleksi dan progresnya, dan creator bisa menambah konten beserta posternya lewat Creator Studio.

Project ini adalah Demo Modul 6 Pemrograman Web: REST API dari Demo Modul 5 (JWT, role, Creator Studio, upload file, CORS) dihubungkan dengan frontend.

| Bagian | Teknologi | Folder |
| --- | --- | --- |
| Backend | Laravel 12, MySQL, JWT (`firebase/php-jwt`) | folder utama |
| Frontend | HTML, CSS, JavaScript murni (ES Modules), Vite | [`frontend/`](frontend) |

Dokumentasi endpoint ada di [API.md](API.md).

## Yang dibutuhkan

- PHP 8.2 atau lebih baru, dan Composer
- MySQL (misalnya dari XAMPP)
- Node.js 20.19+ atau 22.12+

## Cara menjalankan

### 1. Backend

Nyalakan MySQL, buat database kosong bernama `flipplay_demo6`, lalu jalankan di folder utama:

```bash
composer install
cp .env.example .env
php artisan key:generate
php artisan jwt:secret
php artisan storage:link
php artisan migrate:fresh --seed
php artisan serve
```

`migrate:fresh` menghapus seluruh isi database `flipplay_demo6`, lalu mengisinya lagi dengan data awal.

API berjalan di `http://127.0.0.1:8000/api`. Untuk memeriksanya, buka `http://127.0.0.1:8000/api/media` di browser. Hasilnya harus berupa JSON berisi 8 media.

### 2. Frontend

Buka terminal kedua, lalu masuk ke folder `frontend` (bukan folder utama):

```bash
cd frontend
npm install
cp .env.example .env
npm run dev
```

Buka **http://localhost:5173**.

## Environment variable

**Backend (`.env`)**. Daftar lengkapnya ada di [.env.example](.env.example). Yang perlu diperhatikan:

| Variabel | Contoh | Fungsi |
| --- | --- | --- |
| `APP_URL` | `http://127.0.0.1:8000` | Alamat backend, dipakai untuk membentuk `poster_url` |
| `DB_DATABASE` | `flipplay_demo6` | Nama database |
| `JWT_SECRET` | dari `php artisan jwt:secret` | Kunci penanda tangan token. Jangan di-commit |
| `JWT_TTL` | `60` | Masa berlaku token dalam menit |
| `CORS_ALLOWED_ORIGINS` | `http://localhost:5173,http://127.0.0.1:5173` | Alamat frontend yang boleh memanggil API, dipisah koma |

**Frontend (`frontend/.env`)**, contohnya di [frontend/.env.example](frontend/.env.example):

| Variabel | Contoh | Fungsi |
| --- | --- | --- |
| `VITE_API_BASE_URL` | `http://127.0.0.1:8000/api` | Base URL API. Dibaca hanya di `frontend/js/config.js` |

Setelah mengubah `frontend/.env`, jalankan ulang `npm run dev`.

## Akun contoh

Semua akun memakai password `password123`.

| Email | Role | Keterangan |
| --- | --- | --- |
| `rina@flipplay.test` | user | Punya 2 media di koleksi |
| `budi@flipplay.test` | user | Punya 2 media di koleksi |
| `dewi@flipplay.test` | user | Koleksi kosong |
| `creator@flipplay.test` | creator | Pemilik 8 media awal |
| `creator2@flipplay.test` | creator | Belum punya media |

Pendaftaran selalu menghasilkan role `user`. Akun creator hanya dibuat lewat seeder, supaya orang tidak bisa mengangkat dirinya sendiri menjadi creator.

## Skenario pengujian

Buka DevTools tab **Network** untuk melihat request-nya. Pilih throttling **Slow 4G** kalau loading state terlalu cepat terlihat.

| No | Langkah | Hasil |
| --- | --- | --- |
| 1 | Buka beranda tanpa login | Katalog tampil. Menu hanya Beranda, Masuk, dan Daftar |
| 2 | Buka `http://localhost:5173/#/studio` tanpa login | Halaman "Creator Studio perlu login" |
| 3 | Daftar dengan nama kosong dan password `123` | Error 422 tampil di bawah tiap field |
| 4 | Daftar dengan data yang benar | Masuk sebagai role `user` dan kembali ke beranda. Token ada di Application > Local Storage > `flipplay_token` |
| 5 | Buka `#/studio` sebagai `user` | Halaman "Creator Studio khusus creator", dan menunya tidak ada |
| 6 | Tekan **Simpan ke koleksi** | 201. Request membawa header `Authorization: Bearer ...` |
| 7 | Tekan **Keluar** | `POST /api/logout` dipanggil, lalu token dihapus dari browser |
| 8 | Tekan **Simpan ke koleksi** lagi | Server menolak dengan 401 |
| 9 | Masuk sebagai `creator2@flipplay.test` | Menu **Creator Studio** muncul |
| 10 | Di Creator Studio, tekan **Simpan media** dengan form kosong | Error 422 tampil di bawah tiap field |
| 11 | Isi form, pilih `postman/files/poster-langit-nusantara.png`, lalu simpan | Dua request: `POST /studio/media` (JSON), lalu `POST /studio/media/{id}/poster` (FormData) |
| 12 | Tekan **Lihat di beranda** | Media baru tampil paling atas beserta posternya |
| 13 | Di Creator Studio, tekan **Buka file poster** | Gambar terbuka lewat URL dari API |
| 14 | Pilih `postman/files/poster-kebesaran.png` (2,3 MB) | Ditolak sebelum dikirim, dengan pesan ukuran maksimal 2 MB |

Menyembunyikan menu hanya mengatur tampilan. Untuk membuktikan server tetap menjaga aksesnya, login sebagai role `user`, lalu jalankan ini di Console:

```js
fetch('http://127.0.0.1:8000/api/studio/media', {
    headers: { Accept: 'application/json', Authorization: `Bearer ${localStorage.getItem('flipplay_token')}` },
}).then((response) => console.log(response.status)); // 403
```

## Cara kerja frontend

```text
frontend/
├── index.html            kerangka halaman, tiap halaman berupa <template>
├── css/style.css
├── .env.example          VITE_API_BASE_URL
├── vite.config.js        port dikunci ke 5173 agar cocok dengan CORS
└── js/
    ├── config.js         satu-satunya tempat base URL API dibaca
    ├── session.js        menyimpan dan menghapus token, data pengguna yang login
    ├── api.js            apiFetch: melampirkan token, menangani error, daftar endpoint
    ├── ui.js             loading, pesan error, notifikasi, sampul media
    ├── app.js            daftar halaman dan hak aksesnya, menu sesuai role, logout
    └── pages/            auth.js, home.js, collection.js, studio.js
```

- **Token** disimpan di `localStorage`. **Role tidak ikut disimpan**: saat halaman di-refresh, role diambil lagi dari `GET /api/me`, jadi tidak bisa diubah lewat DevTools.
- **Semua request** lewat `apiFetch` di `api.js`. Token yang ditolak server (401) otomatis menghapus sesi dan mengarahkan ke halaman login.
- **Upload poster memakai dua request**, karena API memisahkan data media dan file. Kalau data tersimpan tetapi posternya gagal, form berpindah ke mode ubah supaya percobaan berikutnya tidak membuat media ganda.
- **Teks dari API** dipasang lewat `textContent`, bukan `innerHTML`, untuk mencegah XSS.

Perubahan backend dari Modul 5: parameter `?sort=newest` untuk daftar media, dan pesan validasi yang sebelumnya masih berbahasa Inggris.

## Pemenuhan ketentuan

| Ketentuan | Letaknya |
| --- | --- |
| Halaman register dan login | `frontend/js/pages/auth.js` |
| Menyimpan token dari respons login | `saveSession()` di `session.js` |
| Logout memanggil endpoint dan menghapus token | `handleLogout()` di `app.js` |
| Token dilampirkan ke protected route | `apiFetch()` di `api.js` |
| Creator Studio sesuai role | `renderNav()` dan `renderPage()` di `app.js` |
| Upload file dengan FormData | `uploadPoster()` di `api.js`, form di `pages/studio.js` |
| Menampilkan file lewat URL dari API | `createCover()` di `ui.js` |
| Loading state | `showStatus()` dan `setBusy()` di `ui.js` |
| Pesan error dan error validasi | `ApiError` di `api.js`, `showFormError()` di `ui.js` |
| Base URL dari environment variable | `frontend/.env` dan `config.js` |
| Dokumentasi endpoint | [API.md](API.md) |
| Postman Collection | `postman/FlipPlay-Demo-Modul6.postman_collection.json` |

## Postman

1. Import `postman/FlipPlay-Demo-Modul6.postman_collection.json` (55 request, semuanya berisi test).
2. Di **Settings > General > Working directory**, pilih folder `postman/` supaya file uji upload terbaca.
3. Jalankan `php artisan migrate:fresh --seed`, lalu jalankan seluruh collection lewat Collection Runner.

Token tersimpan otomatis saat request login dijalankan.

## Kalau ada masalah

| Gejala | Penyebab dan solusi |
| --- | --- |
| "Tidak bisa terhubung ke API" | `php artisan serve` belum jalan, atau alamat frontend belum ada di `CORS_ALLOWED_ORIGINS`. Setelah mengubah `.env`, jalankan `php artisan config:clear` |
| "The route api/media could not be found" | Port 8000 sedang dipakai project Laravel lain. Hentikan server itu, lalu jalankan `php artisan serve` di folder ini |
| `php artisan serve` jalan di port 8001 | Port 8000 terpakai. Hentikan server lama, atau sesuaikan `APP_URL` dan `VITE_API_BASE_URL` dengan port yang baru |
| Poster tidak tampil, URL-nya 404 | Jalankan `php artisan storage:link`. Kalau folder project ini hasil salinan, pakai `php artisan storage:link --force`, karena link lama masih menunjuk ke folder asalnya |
| "Port 5173 is already in use" | Hentikan server Vite lain. Port sengaja dikunci karena hanya 5173 yang terdaftar di CORS |
| Login creator gagal | Data awal belum ada. Jalankan `php artisan migrate:fresh --seed` |

## Deployment (opsional)

Project ini belum di-deploy. Yang perlu disesuaikan kalau nanti di-deploy:

- **Backend**: `APP_ENV=production`, `APP_DEBUG=false`, `APP_URL` berisi URL publik backend, `CORS_ALLOWED_ORIGINS` berisi URL publik frontend, serta `APP_KEY` dan `JWT_SECRET` yang baru. Jalankan `php artisan migrate --seed --force` dan `php artisan storage:link`.
- **Penyimpanan poster**: folder `storage/app/public` harus berada di volume permanen. Di banyak platform, file yang diunggah hilang setiap kali deploy ulang.
- **Frontend**: root directory `frontend`, perintah build `npm run build`, folder hasil `dist`, dan `VITE_API_BASE_URL` diisi sebelum build.
