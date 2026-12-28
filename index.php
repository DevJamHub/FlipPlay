<?php

declare(strict_types=1);

// Autoloader: memuat file class secara otomatis berdasarkan namespace-nya.
// Contoh: FlipPlay\Models\Anime  ->  src/Models/Anime.php
spl_autoload_register(function (string $class): void {
    $prefix = 'FlipPlay\\';

    if (strpos($class, $prefix) !== 0) {
        return;
    }

    $relativeClass = substr($class, strlen($prefix));
    $file = __DIR__ . '/src/' . str_replace('\\', '/', $relativeClass) . '.php';

    if (file_exists($file)) {
        require_once $file;
    }
});

use FlipPlay\App\FlipPlayApp;
use FlipPlay\Models\Anime;
use FlipPlay\Models\Drama;
use FlipPlay\Models\Manga;
use FlipPlay\Models\User;
use FlipPlay\Services\MediaLibrary;
use FlipPlay\Views\ConsoleView;

$view = new ConsoleView();
$library = new MediaLibrary();

// Data awal katalog, supaya library tidak kosong saat program dibuka
$catalog = [
    new Anime('ANM-001', 'Attack on Titan', 2013, ['Action', 'Drama', 'Fantasy'], 9.0, 25, 'Wit Studio'),
    new Anime('ANM-002', "Frieren: Beyond Journey's End", 2023, ['Adventure', 'Drama', 'Fantasy'], 9.3, 28, 'Madhouse'),
    new Anime('ANM-003', 'Spy x Family', 2022, ['Action', 'Comedy', 'Slice of Life'], 8.5, 25, 'Wit Studio & CloverWorks'),
    new Drama('DRM-001', 'Crash Landing on You', 2019, ['Romance', 'Comedy', 'Drama'], 8.7, 16, 'Korea Selatan'),
    new Drama('DRM-002', 'Alice in Borderland', 2020, ['Thriller', 'Sci-Fi', 'Mystery'], 7.7, 8, 'Jepang'),
    new Manga('MNG-001', 'One Piece', 1997, ['Action', 'Adventure', 'Comedy'], 9.2, 1100, 'Eiichiro Oda'),
    new Manga('MNG-002', 'Attack on Titan', 2009, ['Action', 'Drama', 'Dark Fantasy'], 8.8, 139, 'Hajime Isayama'),
    new Manga('MNG-003', 'Vinland Saga', 2005, ['Action', 'Adventure', 'Drama'], 9.0, 210, 'Makoto Yukimura'),
];

foreach ($catalog as $media) {
    $library->addMedia($media);
}

$view->banner('FlipPlay Engine - Simulasi Backend (PHP OOP)');

$user = new User($view->askText('Masukkan nama pengguna'));

$app = new FlipPlayApp($library, $user, $view);
$app->run();
