<?php

declare(strict_types=1);

namespace FlipPlay\Services;

use FlipPlay\Models\Media;

// Katalog utama FlipPlay: menyimpan dan mencari semua media
class MediaLibrary
{
    // Key = ID media. Bisa berisi Anime, Drama, maupun Manga karena semuanya turunan Media
    /** @var array<string, Media> */
    private array $items = [];

    // Mengembalikan false jika ID media sudah dipakai
    public function addMedia(Media $media): bool
    {
        if (isset($this->items[$media->getId()])) {
            return false;
        }

        $this->items[$media->getId()] = $media;

        return true;
    }

    // Membuat ID berikutnya yang belum dipakai, contoh: generateId('ANM') -> "ANM-004"
    public function generateId(string $prefix): string
    {
        $number = 1;

        do {
            $id = sprintf('%s-%03d', $prefix, $number);
            $number++;
        } while (isset($this->items[$id]));

        return $id;
    }

    /** @return Media[] */
    public function getAll(): array
    {
        return array_values($this->items);
    }

    public function count(): int
    {
        return count($this->items);
    }

    // ?Media artinya bisa mengembalikan objek Media atau null jika tidak ditemukan
    public function findById(string $id): ?Media
    {
        return $this->items[$id] ?? null;
    }

    /** @return Media[] */
    public function searchByTitle(string $keyword): array
    {
        $results = [];

        foreach ($this->items as $media) {
            if ($media->matchesTitle($keyword)) {
                $results[] = $media;
            }
        }

        return $results;
    }
}
