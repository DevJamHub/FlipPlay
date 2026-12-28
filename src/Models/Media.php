<?php

declare(strict_types=1);

namespace FlipPlay\Models;

/**
 * Class induk untuk semua media di FlipPlay.
 *
 * Dibuat abstract karena "media" terlalu umum untuk dibuat objeknya langsung.
 * Yang benar-benar ada di katalog adalah turunannya: Anime, Drama, dan Manga.
 */
abstract class Media
{
    // protected: bisa dipakai class turunan, tapi tidak bisa diubah dari luar class
    protected string $id;
    protected string $title;
    protected int $year;
    /** @var string[] */
    protected array $genres;
    protected float $rating;

    /** @param string[] $genres */
    public function __construct(string $id, string $title, int $year, array $genres, float $rating)
    {
        $this->id = $id;
        $this->title = $title;
        $this->year = $year;
        $this->genres = $genres;
        $this->rating = $rating;
    }

    // Method abstract wajib diisi oleh setiap class turunan

    // Jenis media, contoh: "Anime"
    abstract public function getType(): string;

    // Satuan konten, contoh: "Episode" atau "Chapter"
    abstract public function getUnitLabel(): string;

    // Jumlah episode atau chapter
    abstract public function getTotalUnits(): int;

    public function getId(): string
    {
        return $this->id;
    }

    public function getTitle(): string
    {
        return $this->title;
    }

    public function getYear(): int
    {
        return $this->year;
    }

    /** @return string[] */
    public function getGenres(): array
    {
        return $this->genres;
    }

    public function getRating(): float
    {
        return $this->rating;
    }

    // Pencarian judul tanpa membedakan huruf besar/kecil
    public function matchesTitle(string $keyword): bool
    {
        return stripos($this->title, $keyword) !== false;
    }

    // Informasi detail yang dimiliki semua media.
    // Class turunan menambah field miliknya sendiri dengan meng-override method ini.
    // Key = label, value = teks yang ditampilkan, contoh: ['Judul' => 'One Piece']
    /** @return array<string, string> */
    public function getDetail(): array
    {
        return [
            'ID' => $this->id,
            'Judul' => $this->title,
            'Tipe' => $this->getType(),
            'Tahun Rilis' => (string) $this->year,
            'Genre' => implode(', ', $this->genres),
            'Rating' => number_format($this->rating, 1) . ' / 10',
        ];
    }
}
