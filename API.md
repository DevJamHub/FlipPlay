# Dokumentasi Endpoint API FlipPlay

Base URL lokal: `http://127.0.0.1:8000/api`

Base URL production (Railway): `https://api-production-332661c6.up.railway.app/api`

## Ringkasan endpoint

Kolom **Auth**: `Bearer` berarti wajib mengirim header `Authorization: Bearer <token>`.
Kolom **Role**: `pemilik` berarti media itu harus dibuat oleh creator yang sedang login.

| Method | Endpoint | Auth | Role | Deskripsi | Sukses | Gagal |
| --- | --- | --- | --- | --- | --- | --- |
| POST | `/api/register` | Tidak | Semua | Membuat akun baru. Role selalu `user`, token langsung diberikan | 201 | 422 |
| POST | `/api/login` | Tidak | Semua | Login dan mendapat token JWT beserta data pengguna | 200 | 401, 422 |
| GET | `/api/me` | Bearer | user, creator | Profil dan role pemilik token | 200 | 401 |
| POST | `/api/logout` | Bearer | user, creator | Memasukkan token ke blacklist sehingga tidak bisa dipakai lagi | 200 | 401 |
| GET | `/api/media` | Tidak | Semua | Katalog media, 10 per halaman | 200 | |
| GET | `/api/media/{media}` | Tidak | Semua | Detail satu media | 200 | 404 |
| GET | `/api/me/collection` | Bearer | user, creator | Koleksi milik sendiri beserta progresnya | 200 | 401 |
| POST | `/api/me/collection` | Bearer | user, creator | Menambah media ke koleksi | 201 | 401, 409, 422 |
| PATCH | `/api/me/collection/{media}` | Bearer | user, creator | Mengubah progres tonton/baca | 200 | 401, 404, 422 |
| DELETE | `/api/me/collection/{media}` | Bearer | user, creator | Menghapus media dari koleksi | 200 | 401, 404 |
| GET | `/api/studio/media` | Bearer | creator | Daftar media buatan sendiri, 10 per halaman | 200 | 401, 403 |
| POST | `/api/studio/media` | Bearer | creator | Menambah media baru | 201 | 401, 403, 422 |
| GET | `/api/studio/media/{media}` | Bearer | creator (pemilik) | Detail media beserta siapa saja yang mengoleksi | 200 | 401, 403, 404 |
| PATCH | `/api/studio/media/{media}` | Bearer | creator (pemilik) | Mengubah media, cukup kirim field yang diubah | 200 | 401, 403, 404, 422 |
| DELETE | `/api/studio/media/{media}` | Bearer | creator (pemilik) | Menghapus media beserta file posternya | 200 | 401, 403, 404 |
| POST | `/api/studio/media/{media}/poster` | Bearer | creator (pemilik) | Mengunggah atau mengganti poster (`multipart/form-data`) | 200 | 401, 403, 404, 422 |

## Header

| Header | Kapan dikirim |
| --- | --- |
| `Accept: application/json` | Selalu |
| `Authorization: Bearer <token>` | Endpoint dengan Auth `Bearer` |
| `Content-Type: application/json` | Request dengan body JSON. **Jangan** diisi manual untuk upload file, karena browser menambahkan `boundary` sendiri |

## Autentikasi

### POST /api/register

| Field | Aturan |
| --- | --- |
| `name` | Wajib, maksimal 100 karakter |
| `email` | Wajib, format email, belum terdaftar |
| `password` | Wajib, minimal 8 karakter |
| `password_confirmation` | Wajib, sama dengan `password` |

### POST /api/login

Body: `email` dan `password`. Response register dan login berbentuk sama:

```json
{
  "message": "Login berhasil",
  "access_token": "eyJ0eXAiOiJKV1Qi...",
  "token_type": "Bearer",
  "expires_in": 3600,
  "user": { "id": 5, "name": "Nusantara Animation", "email": "creator2@flipplay.test", "role": "creator" }
}
```

`expires_in` dalam detik dan mengikuti `JWT_TTL` (menit) di `.env`.

## Katalog

### GET /api/media

| Query | Contoh | Keterangan |
| --- | --- | --- |
| `search` | `?search=attack` | Mencari di judul |
| `type` | `?type=manga` | `anime`, `drama`, atau `manga` |
| `sort` | `?sort=newest` | Media terbaru lebih dulu. Tanpa ini, urut dari yang paling lama |
| `page` | `?page=2` | Nomor halaman |

`GET /api/studio/media` menerima query yang sama.

```json
{
  "data": [
    {
      "id": 9,
      "type": "anime",
      "title": "Langit Nusantara",
      "synopsis": "Dua sahabat dari Flores menjelajahi pulau-pulau terapung.",
      "release_year": 2026,
      "genres": ["Adventure", "Fantasy"],
      "rating": 8.7,
      "total_units": 12,
      "unit_label": "episode",
      "studio": "Nusantara Animation",
      "poster_url": "http://127.0.0.1:8000/storage/posters/AbC123.png",
      "creator": { "id": 5, "name": "Nusantara Animation" },
      "collectors_count": 0
    }
  ],
  "meta": { "current_page": 1, "last_page": 1, "per_page": 10, "total": 9 }
}
```

Contoh di atas dipersingkat. `poster_url` bernilai `null` kalau poster belum diunggah. URL poster bersifat publik dan bisa dibuka tanpa token.

## Koleksi

| Request | Body |
| --- | --- |
| `POST /api/me/collection` | `{ "media_id": 3 }` |
| `PATCH /api/me/collection/{media}` | `{ "progress": 12 }`, dari 0 sampai `total_units` media itu |

Pemilik koleksi dikenali dari token, jadi id pengguna tidak pernah dikirim.

## Creator Studio

### POST dan PATCH /api/studio/media

Body JSON. Untuk PATCH semua field opsional.

| Field | Aturan |
| --- | --- |
| `type` | Wajib: `anime`, `drama`, atau `manga` |
| `title` | Wajib, maksimal 255 karakter, unik untuk tipe yang sama |
| `release_year` | Wajib, 1900 sampai tahun depan |
| `total_units` | Wajib, 1 sampai 5000 (jumlah episode atau chapter) |
| `studio` | Wajib untuk `anime`, ditolak untuk tipe lain |
| `country` | Wajib untuk `drama`, ditolak untuk tipe lain |
| `author` | Wajib untuk `manga`, ditolak untuk tipe lain |
| `synopsis` | Opsional, maksimal 2000 karakter |
| `genres` | Opsional, array berisi maksimal 5 teks, masing-masing maksimal 30 karakter |
| `rating` | Opsional, 0 sampai 10 |

### POST /api/studio/media/{media}/poster

Body `multipart/form-data` dengan satu key, `poster`, berupa file JPG, JPEG, PNG, atau WEBP maksimal 2 MB. Isi file ikut diperiksa, jadi file teks yang diganti namanya menjadi `.png` tetap ditolak. Poster lama otomatis terhapus.

```js
const formData = new FormData();
formData.append('poster', file);

await fetch(`${API_BASE_URL}/studio/media/9/poster`, {
    method: 'POST',
    headers: { Accept: 'application/json', Authorization: `Bearer ${token}` },
    body: formData,
});
```

Response berisi data media dengan `poster_url` yang baru.

## Format error

Semua error berbentuk JSON dengan `message`. Khusus 422 ada tambahan `errors` berisi pesan per field:

```json
{
  "message": "Judul media wajib diisi (and 1 more error)",
  "errors": {
    "title": ["Judul media wajib diisi"],
    "studio": ["Studio wajib diisi untuk anime"]
  }
}
```

| Status | Arti |
| --- | --- |
| 401 | Belum login, token salah, kedaluwarsa, atau sudah logout. Juga untuk email/password yang salah |
| 403 | Sudah login, tetapi role tidak sesuai atau media milik creator lain |
| 404 | Data atau endpoint tidak ditemukan |
| 405 | Method tidak didukung, misalnya `POST /api/media` |
| 409 | Media sudah ada di koleksi |
| 422 | Validasi gagal |
