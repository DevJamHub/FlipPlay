# FlipPlay: Demo Modul 2 (JavaScript dan Fetch API)

Lanjutan landing page Modul 1, ditambah **The Vibe Grid**: 25 anime terpopuler dari [AniList GraphQL API](https://graphql.anilist.co) yang ditampilkan sebagai card.

- **Unified Search**: menyaring card berdasarkan judul setiap kali pengguna mengetik.
- **Aura-Based Discovery**: tombol aura yang menyaring anime sesuai suasana.

## Cara menjalankan

Buka `index.html` di browser. Butuh koneksi internet, karena Tailwind CSS dimuat dari CDN dan data anime diambil dari AniList.

## Yang ditambahkan dari Modul 1

| File | Perubahan |
| --- | --- |
| `index.html` | Section `#vibe-grid`, link Vibe Grid di navbar dan footer, dan tombol hero yang mengarah ke `#vibe-grid` |
| `script.js` | Ambil data, render card, pencarian, filter aura, loading, dan pesan error |

Penjelasan lengkap ada di [penjelasan.pdf](penjelasan.pdf).
