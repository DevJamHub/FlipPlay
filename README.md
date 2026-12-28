# FlipPlay Engine: Simulasi Backend PHP OOP

Prototipe engine backend FlipPlay yang dijalankan lewat terminal dengan menu interaktif. FlipPlay menggabungkan media video (anime, drama) dan media bacaan (manga) dalam satu katalog, dan setiap pengguna punya koleksi pribadi dengan progres tonton/baca.

## Cara Menjalankan

```bash
php index.php
```

Butuh PHP 7.4 ke atas (disarankan PHP 8.x). Saat program dibuka, library sudah berisi 8 media contoh dan pengguna diminta mengisi nama.

## Struktur Proyek

```text
Demo/
├── index.php                  # Entry point: autoloader, data awal, lalu menjalankan app
├── README.md                  # Dokumentasi ini
├── penjelasan.pdf             # Penjelasan lengkap: alur, kode per file, kamus sintaks, tanya jawab
└── src/
    ├── App/
    │   └── FlipPlayApp.php    # alur simulasi: menu dan aksi tiap menu
    ├── Models/
    │   ├── Media.php          # abstract class induk semua media
    │   ├── Anime.php          # extends Media (+ studio, episode)
    │   ├── Drama.php          # extends Media (+ negara asal, episode)
    │   ├── Manga.php          # extends Media (+ pengarang, chapter)
    │   ├── User.php           # pengguna + koleksi media
    │   └── CollectionItem.php # satu media di koleksi + progresnya
    ├── Services/
    │   └── MediaLibrary.php   # katalog: tambah, daftar, cari, detail, buat ID
    └── Views/
        └── ConsoleView.php    # input & output terminal (tabel, pesan, validasi input)
```

| Namespace           | Isi                                                            |
| ------------------- | -------------------------------------------------------------- |
| `FlipPlay\App`      | Pengatur alur simulasi: FlipPlayApp                            |
| `FlipPlay\Models`   | Data/entitas: Media, Anime, Drama, Manga, User, CollectionItem |
| `FlipPlay\Services` | Logika katalog: MediaLibrary                                   |
| `FlipPlay\Views`    | Input & output terminal: ConsoleView                           |

## Menu Simulasi

| Menu | Aksi | Proses di soal |
| ---- | ---- | -------------- |
| 1 | Tambah media ke library (pilih tipe, isi data, ID dibuat otomatis) | Menambahkan media ke dalam library |
| 2 | Lihat daftar media | Menampilkan daftar media yang tersedia |
| 3 | Cari media berdasarkan judul (tidak membedakan huruf besar/kecil) | Mencari media berdasarkan judul |
| 4 | Lihat detail media berdasarkan ID | Menampilkan informasi detail suatu media |
| 5 | Tambah media ke koleksi saya | (pendukung) Mengisi koleksi yang ditampilkan di menu 7 |
| 6 | Update progres tonton/baca | (tambahan) |
| 7 | Lihat koleksi saya beserta progres dan status | Menampilkan koleksi media milik pengguna |
| 0 | Keluar | |

Semua input divalidasi. Input kosong, angka di luar batas (misalnya rating 11 atau menu 9), ID yang tidak ada, dan media yang dimasukkan dua kali ke koleksi akan memunculkan pesan `[!]` tanpa membuat program berhenti.

## Contoh Skenario Saat Demo

1. Isi nama pengguna, lalu pilih **2** untuk melihat 8 media awal.
2. Pilih **1**, tambahkan anime baru, misalnya `Jujutsu Kaisen`, `2020`, `Action, Supernatural`, `8.6`, `24`, `MAPPA`. Hasilnya mendapat ID `ANM-004`.
3. Pilih **3** dan cari `attack`. Ada 2 hasil (anime dan manga) karena pencarian mencakup semua tipe media.
4. Pilih **4** dan buka `ANM-002`, lalu `MNG-001`. Detail anime menampilkan *Studio*, sedangkan manga menampilkan *Pengarang*.
5. Pilih **5** beberapa kali (`ANM-002`, `MNG-001`, lalu `ANM-002` lagi untuk menunjukkan penolakan duplikat).
6. Pilih **6** untuk mengisi progres, lalu **7** untuk melihat koleksi beserta statusnya.
7. Pilih **0** untuk keluar.

## Pemetaan ke Ketentuan Demo

| No | Ketentuan | Bukti di kode |
| -- | --------- | ------------- |
| 1 | Minimal tiga class | 9 class: `Media`, `Anime`, `Drama`, `Manga`, `User`, `CollectionItem`, `MediaLibrary`, `ConsoleView`, `FlipPlayApp` |
| 2 | Constructor `__construct` | Ada di `Media`, `Anime`, `Drama`, `Manga`, `User`, `CollectionItem`, `FlipPlayApp`. Class turunan memanggil `parent::__construct(...)` |
| 3 | Property dan method | Contoh: `MediaLibrary` punya property `$items` dan method `addMedia()`, `getAll()`, `searchByTitle()`, `findById()`, `generateId()` |
| 4 | Access modifier tepat | `protected` di `Media` (dipakai class turunan), `private` untuk property class lain (diakses lewat getter), `public` untuk method yang dipanggil dari luar, `private` untuk method internal seperti `FlipPlayApp::addMedia()`, `ConsoleView::ask()`, dan `ConsoleView::table()` |
| 5 | Inheritance / struktur rapi | `Anime`, `Drama`, `Manga` `extends Media`. `Media` adalah abstract class dengan 3 method abstract. `getDetail()` di-override dan memanggil `parent::getDetail()`. Class dipisah per tanggung jawab: App, Models, Services, Views |
| 6 | Type hinting dan return type | Semua parameter dan return bertipe, misalnya `addMedia(Media $media): bool`, `findById(string $id): ?Media`, `askInt(string $question, int $min, int $max): int`. Method tanpa nilai kembali memakai `: void`. Isi array ditulis lewat PHPDoc, misalnya `@var array<string, Media>` dan `@return string[]`. Semua file memakai `declare(strict_types=1)` |
| 7 | Namespace | `FlipPlay\App`, `FlipPlay\Models`, `FlipPlay\Services`, `FlipPlay\Views`. Struktur folder `src/` mengikuti namespace dan dimuat oleh `spl_autoload_register` |
| 8 | `index.php` sebagai entry point | [index.php](index.php) |

## Konsep yang Sering Ditanyakan

- **Kenapa `Media` dibuat abstract?** "Media" terlalu umum. Yang ada di katalog selalu anime, drama, atau manga. `new Media(...)` akan error, dan setiap turunan wajib mengisi `getType()`, `getUnitLabel()`, `getTotalUnits()`.
- **Polymorphism.** `MediaLibrary` dan `ConsoleView` memperlakukan semua item sebagai `Media`. Saat `getDetail()` atau `getUnitLabel()` dipanggil, PHP menjalankan versi milik class aslinya (Anime → "Episode", Manga → "Chapter").
- **`protected` vs `private`.** Property di `Media` memakai `protected` agar bisa dibaca class turunan. Property di `Anime` (`$studio`, `$episodes`) memakai `private` karena tidak ada class lain yang mewarisinya.
- **`?Media` dan `?CollectionItem`.** Return type nullable: `findById()` dan `getCollectionItem()` mengembalikan objek atau `null` jika tidak ditemukan, sehingga pemanggilnya wajib mengecek `=== null`.
- **Kenapa ada komentar `/** @return string[] */`?** PHP hanya bisa menulis tipe `array`, tidak bisa `array berisi string`. PHPDoc melengkapi informasi itu: `string[]` artinya array berisi string, `array<string, Media>` artinya key berupa string (ID) dan value berupa objek `Media`. PHP tidak mengeceknya saat program berjalan, tetapi editor dan analyzer seperti PHPStan memakainya untuk mendeteksi kesalahan tipe.
- **Kenapa `__construct` tidak punya return type?** PHP melarang return type pada constructor karena constructor tidak mengembalikan nilai. Tugasnya hanya mengisi property objek yang sedang dibuat.
- **Autoloader.** `spl_autoload_register` mengubah nama class menjadi path file (`FlipPlay\Models\Anime` → `src/Models/Anime.php`), jadi tidak perlu `require_once` satu per satu.
- **Kenapa ada `FlipPlayApp`?** Agar `index.php` tetap pendek (hanya menyiapkan objek) dan setiap menu punya method sendiri. `FlipPlayApp` menerima `MediaLibrary`, `User`, dan `ConsoleView` lewat constructor.
- **Kenapa ada `ConsoleView`?** Agar class data (`Models`, `Services`) tidak berisi `echo` atau `fgets`. Jika nanti FlipPlay dijadikan web, cukup ganti bagian tampilannya.
- **Bagaimana input dibaca?** `fgets(STDIN)` membaca satu baris dari keyboard. `askInt()` dan `askFloat()` memakai `filter_var()` untuk memvalidasi angka dan batasnya, lalu mengulang pertanyaan jika input salah.
