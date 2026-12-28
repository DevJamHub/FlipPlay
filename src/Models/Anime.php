<?php

declare(strict_types=1);

namespace FlipPlay\Models;

// Anime adalah media video yang dibuat oleh sebuah studio animasi
class Anime extends Media
{
    // private: hanya dipakai di dalam class Anime
    private int $episodes;
    private string $studio;

    /** @param string[] $genres */
    public function __construct(string $id, string $title, int $year, array $genres, float $rating, int $episodes, string $studio) {
        // Property umum (id, judul, dst.) diisi oleh constructor milik Media
        parent::__construct($id, $title, $year, $genres, $rating);
        $this->episodes = $episodes;
        $this->studio = $studio;
    }

    public function getType(): string
    {
        return 'Anime';
    }

    public function getUnitLabel(): string
    {
        return 'Episode';
    }

    public function getTotalUnits(): int
    {
        return $this->episodes;
    }

    public function getStudio(): string
    {
        return $this->studio;
    }

    // Override: detail dari Media ditambah informasi khusus anime
    /** @return array<string, string> */
    public function getDetail(): array
    {
        return array_merge(parent::getDetail(), [
            'Studio' => $this->studio,
            'Jumlah Episode' => $this->episodes . ' episode',
        ]);
    }
}
