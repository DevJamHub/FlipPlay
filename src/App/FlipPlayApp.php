<?php

declare(strict_types=1);

namespace FlipPlay\App;

use FlipPlay\Models\Anime;
use FlipPlay\Models\Drama;
use FlipPlay\Models\Manga;
use FlipPlay\Models\Media;
use FlipPlay\Models\User;
use FlipPlay\Services\MediaLibrary;
use FlipPlay\Views\ConsoleView;

// Pengatur alur simulasi: menampilkan menu, membaca pilihan pengguna,
// lalu memanggil library, user, dan view sesuai pilihan tersebut.
class FlipPlayApp
{
    private const MENU = [
        1 => 'Tambah media ke library',
        2 => 'Lihat daftar media',
        3 => 'Cari media berdasarkan judul',
        4 => 'Lihat detail media',
        5 => 'Tambah media ke koleksi saya',
        6 => 'Update progres tonton/baca',
        7 => 'Lihat koleksi saya',
        0 => 'Keluar',
    ];

    private MediaLibrary $library;
    private User $user;
    private ConsoleView $view;

    public function __construct(MediaLibrary $library, User $user, ConsoleView $view)
    {
        $this->library = $library;
        $this->user = $user;
        $this->view = $view;
    }

    public function run(): void
    {
        $this->view->success("Selamat datang di FlipPlay, {$this->user->getUsername()}!");

        while (true) {
            $status = sprintf(
                'Pengguna: %s | Library: %d media | Koleksi: %d media',
                $this->user->getUsername(),
                $this->library->count(),
                count($this->user->getCollection())
            );

            $this->view->menu($status, self::MENU);
            $choice = $this->view->askInt('Pilih menu', 0, 7);

            if ($choice === 0) {
                break;
            }

            $this->handleMenu($choice);
            $this->view->pause();
        }

        echo PHP_EOL;
        $this->view->banner('Terima kasih sudah memakai FlipPlay. Sampai jumpa!');
    }

    private function handleMenu(int $choice): void
    {
        $this->view->heading(self::MENU[$choice]);

        switch ($choice) {
            case 1:
                $this->addMedia();
                break;
            case 2:
                $this->listMedia();
                break;
            case 3:
                $this->searchMedia();
                break;
            case 4:
                $this->showMediaDetail();
                break;
            case 5:
                $this->addToCollection();
                break;
            case 6:
                $this->updateProgress();
                break;
            case 7:
                $this->showCollection();
                break;
        }
    }

    // ===== 1. Menambahkan media ke dalam library =====
    private function addMedia(): void
    {
        $type = $this->view->askInt('Tipe media (1 = Anime, 2 = Drama, 3 = Manga)', 1, 3);

        $title = $this->view->askText('Judul');
        $year = $this->view->askInt('Tahun rilis', 1900, 2100);
        $genres = $this->parseGenres($this->view->askText('Genre (pisahkan dengan koma)'));
        $rating = $this->view->askFloat('Rating (0 - 10)', 0, 10);

        // Data khusus tiap tipe ditanyakan terakhir, lalu objek dibuat sesuai class-nya
        if ($type === 1) {
            $episodes = $this->view->askInt('Jumlah episode', 1, 9999);
            $studio = $this->view->askText('Studio');
            $media = new Anime($this->library->generateId('ANM'), $title, $year, $genres, $rating, $episodes, $studio);
        } elseif ($type === 2) {
            $episodes = $this->view->askInt('Jumlah episode', 1, 9999);
            $country = $this->view->askText('Negara asal');
            $media = new Drama($this->library->generateId('DRM'), $title, $year, $genres, $rating, $episodes, $country);
        } else {
            $chapters = $this->view->askInt('Jumlah chapter', 1, 9999);
            $author = $this->view->askText('Pengarang');
            $media = new Manga($this->library->generateId('MNG'), $title, $year, $genres, $rating, $chapters, $author);
        }

        echo PHP_EOL;

        if ($this->library->addMedia($media)) {
            $this->view->success("{$media->getType()} \"{$media->getTitle()}\" ditambahkan dengan ID {$media->getId()}");
        } else {
            $this->view->warning("ID {$media->getId()} sudah dipakai, media gagal ditambahkan");
        }
    }

    // ===== 2. Menampilkan daftar media yang tersedia =====
    private function listMedia(): void
    {
        $this->view->mediaTable($this->library->getAll());
        $this->view->info('Total media di library: ' . $this->library->count());
    }

    // ===== 3. Mencari media berdasarkan judul =====
    private function searchMedia(): void
    {
        $keyword = $this->view->askText('Kata kunci judul');
        $results = $this->library->searchByTitle($keyword);

        echo PHP_EOL;
        $this->view->info("Kata kunci \"{$keyword}\" -> " . count($results) . ' hasil');
        $this->view->mediaTable($results);
    }

    // ===== 4. Menampilkan informasi detail suatu media =====
    private function showMediaDetail(): void
    {
        $media = $this->askMedia('ID media (contoh: ANM-001)');

        if ($media === null) {
            return;
        }

        echo PHP_EOL;
        $this->view->mediaDetail($media);
    }

    // ===== 5a. Menyimpan media ke koleksi pengguna =====
    private function addToCollection(): void
    {
        $media = $this->askMedia('ID media yang ingin disimpan');

        if ($media === null) {
            return;
        }

        if ($this->user->addToCollection($media)) {
            $this->view->success("\"{$media->getTitle()}\" masuk ke koleksi {$this->user->getUsername()}");
        } else {
            $this->view->warning("\"{$media->getTitle()}\" sudah ada di koleksi");
        }
    }

    // ===== 5b. Memperbarui progres tonton/baca di koleksi =====
    private function updateProgress(): void
    {
        if (count($this->user->getCollection()) === 0) {
            $this->view->warning('Koleksi masih kosong. Tambahkan lewat menu 5.');
            return;
        }

        $this->view->collection($this->user);

        $mediaId = strtoupper($this->view->askText('ID media di koleksi'));
        $item = $this->user->getCollectionItem($mediaId);

        if ($item === null) {
            $this->view->warning("Media dengan ID {$mediaId} tidak ada di koleksi");
            return;
        }

        $media = $item->getMedia();
        $question = sprintf(
            'Sudah sampai %s ke berapa (0 - %d)',
            strtolower($media->getUnitLabel()),
            $media->getTotalUnits()
        );

        $item->updateProgress($this->view->askInt($question, 0, $media->getTotalUnits()));
        $this->view->success("Progres \"{$media->getTitle()}\": {$item->getProgressLabel()} - {$item->getStatus()}");
    }

    // ===== 5c. Menampilkan koleksi media milik pengguna =====
    private function showCollection(): void
    {
        $this->view->info("Koleksi milik {$this->user->getUsername()}:");
        $this->view->collection($this->user);
    }

    // ===== Helper =====

    // Meminta ID media lalu mencarinya di library. Mengembalikan null jika tidak ditemukan.
    private function askMedia(string $question): ?Media
    {
        $mediaId = strtoupper($this->view->askText($question));
        $media = $this->library->findById($mediaId);

        if ($media === null) {
            $this->view->warning("Media dengan ID {$mediaId} tidak ditemukan. Cek ID di menu 2.");
        }

        return $media;
    }

    // "action, drama ,  fantasy" -> ['action', 'drama', 'fantasy']
    /** @return string[] */
    private function parseGenres(string $input): array
    {
        // Callback array_filter mengembalikan bool: genre kosong (contoh: "action,,drama") dibuang
        $genres = array_filter(
            array_map('trim', explode(',', $input)),
            fn (string $genre): bool => $genre !== ''
        );

        return count($genres) > 0 ? array_values($genres) : ['Lainnya'];
    }
}
