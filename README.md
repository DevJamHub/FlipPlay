# FlipPlay

Katalog anime, drama, dan manga. Pengunjung bisa melihat katalog, pengguna yang login bisa menyimpan koleksi dan progresnya, dan creator bisa menambah konten beserta posternya lewat Creator Studio.

Project ini dikembangkan bertahap selama satu semester Praktikum Pemrograman Web, dari landing page (Modul 1) sampai REST API Laravel yang terhubung dengan frontend (Modul 6).

Langsung ke: [Cara menjalankan](#cara-menjalankan) | [Fitur dan cara penggunaan](#fitur-dan-cara-penggunaan) | [Dokumentasi endpoint](API.md)

| Bagian | Teknologi | Folder |
| --- | --- | --- |
| Backend | Laravel 12, MySQL, JWT (`firebase/php-jwt`) | folder utama |
| Frontend | HTML, CSS, JavaScript murni (ES Modules), Vite | [`frontend/`](frontend) |

Versi online (lihat bagian [Deployment](#deployment)):

- Frontend (Vercel): https://flipplay-modul6.vercel.app
- Backend (Railway): https://api-production-332661c6.up.railway.app/api

## Branch per modul

Branch `main` berisi versi akhir (Modul 6). Demo tiap modul ada di branch-nya masing-masing:

| Branch | Isi |
| --- | --- |
| [`modul1`](https://github.com/DevJamHub/FlipPlay/tree/modul1) | Landing page FlipPlay dengan HTML dan Tailwind CSS |
| [`modul2`](https://github.com/DevJamHub/FlipPlay/tree/modul2) | Landing page Modul 1 ditambah The Vibe Grid (JavaScript dan Fetch API) |
| [`modul3`](https://github.com/DevJamHub/FlipPlay/tree/modul3) | Simulasi backend PHP OOP di terminal |
| [`modul4`](https://github.com/DevJamHub/FlipPlay/tree/modul4) | REST API Laravel: CRUD media dan koleksi |
| [`modul5`](https://github.com/DevJamHub/FlipPlay/tree/modul5) | JWT, role, Creator Studio, upload poster, CORS |
| [`modul6`](https://github.com/DevJamHub/FlipPlay/tree/modul6) | Frontend yang terhubung ke API |

## Yang dibutuhkan

- PHP 8.4 atau lebih baru, dan Composer (paket di `composer.lock` butuh minimal PHP 8.4.1)
- MySQL (misalnya dari XAMPP)
- Node.js 20.19+ atau 22.12+

## Cara menjalankan

### 1. Backend

Nyalakan MySQL, lalu buat database kosong bernama `flipplay_demo6` (misalnya lewat phpMyAdmin). Setelah itu jalankan:

```bash
git clone https://github.com/DevJamHub/FlipPlay.git
cd FlipPlay
composer install
cp .env.example .env
```

Isi `.env` sudah cocok untuk XAMPP bawaan (user `root` tanpa password). Kalau pengaturan MySQL-mu berbeda, sesuaikan `DB_PORT`, `DB_USERNAME`, dan `DB_PASSWORD` dulu, baru lanjutkan:

```bash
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

## Fitur dan cara penggunaan

Jalankan backend dan frontend dulu, lalu buka http://localhost:5173. Untuk mencoba fitur yang butuh login, pakai salah satu [akun contoh](#akun-contoh).

### Semua pengunjung (tanpa login)

| Fitur | Cara menggunakan |
| --- | --- |
| Melihat katalog | Buka **Beranda**. Media terbaru tampil besar di atas, sisanya di bawahnya. Kalau media lebih dari 10, pindah halaman dengan **Sebelumnya** dan **Berikutnya** |
| Menyaring berdasarkan tipe | Tekan **Semua**, **Anime**, **Drama**, atau **Manga** di atas katalog |
| Mencari judul | Ketik di kolom **Cari judul**. Hasilnya muncul sendiri tanpa menekan Enter, dan bisa digabung dengan filter tipe |
| Membuat akun | Tekan **Daftar**, isi nama, email, dan password (minimal 8 karakter, diketik dua kali). Setelah berhasil, kamu langsung masuk dengan role `user` |
| Masuk | Tekan **Masuk**, lalu isi email dan password |

### Pengguna yang sudah login (`user` dan `creator`)

| Fitur | Cara menggunakan |
| --- | --- |
| Menyimpan media ke koleksi | Di Beranda, tekan **Simpan ke koleksi** pada media yang diinginkan. Media yang sama tidak bisa tersimpan dua kali |
| Melihat koleksi | Buka menu **Koleksi saya** |
| Mencatat progres tonton atau baca | Di **Koleksi saya**, isi nomor episode atau chapter terakhir, lalu tekan **Simpan progres**. Statusnya berubah otomatis: Belum mulai, Sedang berjalan, atau Selesai |
| Menghapus dari koleksi | Di **Koleksi saya**, tekan **Hapus dari koleksi** |
| Keluar | Tekan **Keluar**. Token langsung dicabut di server, jadi tidak bisa dipakai lagi |

### Khusus creator (Creator Studio)

Masuk dengan `creator@flipplay.test` atau `creator2@flipplay.test`, lalu buka menu **Creator Studio**. Menu ini tidak muncul untuk role `user`, dan servernya juga menolak permintaan dari role tersebut (403).

| Fitur | Cara menggunakan |
| --- | --- |
| Menambah media | Isi form **Tambah media**, lalu tekan **Simpan media**. Kolom khusus mengikuti tipe: studio untuk anime, negara asal untuk drama, pengarang untuk manga. Media baru langsung tampil paling atas di Beranda |
| Mengunggah poster | Pilih gambar di kolom **Poster** sebelum menyimpan (JPG, PNG, atau WEBP, maksimal 2 MB). Pratinjaunya tampil di form |
| Membuka file poster | Di daftar **Media buatanmu**, tekan **Buka file poster**. URL-nya publik, jadi bisa dibuka tanpa login |
| Mengubah media atau mengganti poster | Tekan **Ubah**, perbaiki isinya, lalu tekan **Simpan perubahan** |
| Menghapus media | Tekan **Hapus**, lalu konfirmasi. Poster dan data koleksi yang terkait ikut terhapus |

Creator hanya bisa mengubah dan menghapus media buatannya sendiri.

### REST API

Semua fitur di atas juga bisa dipakai tanpa frontend, misalnya lewat Postman. Daftar endpoint beserta hak aksesnya ada di [API.md](API.md), dan cara mengimpor collection-nya ada di bagian [Postman](#postman).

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
| Deployment (nilai tambah) | Backend di Railway, frontend di Vercel, CORS hanya untuk domain Vercel. Lihat [Deployment](#deployment) |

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

## Deployment

Backend di-deploy ke **Railway**, frontend ke **Vercel**.

| Bagian | URL publik |
| --- | --- |
| Frontend | https://flipplay-modul6.vercel.app |
| Backend (base URL API) | https://api-production-332661c6.up.railway.app/api |

Akun contoh di bagian [Akun contoh](#akun-contoh) juga berlaku di versi online.

### Backend di Railway

Isi project Railway:

- Service **MySQL** (template database Railway)
- Service **api**: kode Laravel ini, di-build otomatis oleh Railpack (FrankenPHP, PHP 8.4)
- Volume yang dipasang di `/app/storage/app/public`, supaya poster yang diunggah tidak hilang saat deploy ulang
- Domain publik dari menu Networking > Generate Domain

Variabel environment service **api**:

| Variabel | Nilai |
| --- | --- |
| `APP_ENV` / `APP_DEBUG` | `production` / `false` |
| `APP_KEY` | hasil `php artisan key:generate --show`, dibuat baru khusus production |
| `APP_URL` | `https://${{RAILWAY_PUBLIC_DOMAIN}}`. Dipakai untuk membentuk `poster_url` |
| `DB_CONNECTION` | `mysql` |
| `DB_HOST`, `DB_PORT`, `DB_DATABASE`, `DB_USERNAME`, `DB_PASSWORD` | referensi ke service MySQL: `${{MySQL.MYSQLHOST}}`, `${{MySQL.MYSQLPORT}}`, `${{MySQL.MYSQLDATABASE}}`, `${{MySQL.MYSQLUSER}}`, `${{MySQL.MYSQLPASSWORD}}` |
| `JWT_SECRET` / `JWT_TTL` | string acak baru (minimal 32 karakter) / `60` |
| `CORS_ALLOWED_ORIGINS` | `https://flipplay-modul6.vercel.app`. Hanya domain frontend, tanpa garis miring di akhir |
| `LOG_CHANNEL` | `stderr`, supaya log tampil di Railway |
| `RAILPACK_PHP_EXTENSIONS` | `pdo_mysql` |
| `RAILWAY_RUN_UID` | `0`, supaya aplikasi bisa menulis ke volume |

Setiap kali container dijalankan, [`start-container.sh`](start-container.sh) mengerjakan langkah berikut:

1. Menjalankan migrasi
2. Menjalankan seeder, tapi **hanya kalau tabel `users` masih kosong** (artinya hanya pada deploy pertama)
3. Membuat link `public/storage` ke volume
4. Membuat cache konfigurasi, lalu menyalakan server

File ini menggantikan skrip startup bawaan Railpack, yang hanya menjalankan migrasi tanpa seeder.

`bootstrap/app.php` juga memasang `trustProxies`. Railway menerima HTTPS lalu meneruskannya ke Laravel sebagai HTTP, jadi tanpa ini link pagination dari API akan tertulis `http://`.

Deploy ulang dari folder project:

```bash
railway up --service api
```

### Frontend di Vercel

- Project Vercel ditautkan ke folder `frontend/`. Framework Vite terdeteksi otomatis, dengan perintah build `npm run build` dan folder hasil `dist`.
- Environment variable **Production**: `VITE_API_BASE_URL=https://api-production-332661c6.up.railway.app/api`. Nilai ini ditanam ke file JavaScript saat build, jadi setelah diubah, frontend harus di-deploy ulang.
- [`frontend/.vercelignore`](frontend/.vercelignore) mencegah `.env` lokal, `node_modules`, dan `dist` ikut terunggah, karena Vercel CLI tidak membaca `.gitignore`.
- Routing memakai hash (`#/studio`), jadi tidak perlu aturan rewrite.

Deploy ulang dari folder `frontend`:

```bash
vercel deploy --prod
```

### Kalau domain frontend berganti

Ubah `CORS_ALLOWED_ORIGINS` di Railway ke domain yang baru. Kalau tidak, browser menolak semua request dari frontend dengan pesan CORS. Request dari Postman tetap berhasil, karena aturan CORS hanya diterapkan browser.
