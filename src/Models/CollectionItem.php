<?php

declare(strict_types=1);

namespace FlipPlay\Models;

// Satu media di koleksi pengguna, lengkap dengan progres tonton/bacanya
class CollectionItem
{
    private Media $media;
    private int $progress = 0;

    public function __construct(Media $media)
    {
        $this->media = $media;
    }

    public function getMedia(): Media
    {
        return $this->media;
    }

    public function getProgress(): int
    {
        return $this->progress;
    }

    // Progres dibatasi antara 0 sampai total episode/chapter
    public function updateProgress(int $progress): void
    {
        $this->progress = max(0, min($progress, $this->media->getTotalUnits()));
    }

    public function getProgressPercent(): int
    {
        $total = $this->media->getTotalUnits();

        return $total === 0 ? 0 : (int) round($this->progress / $total * 100);
    }

    // Contoh hasil: "Episode 12/28 (43%)"
    public function getProgressLabel(): string
    {
        return sprintf(
            '%s %d/%d (%d%%)',
            $this->media->getUnitLabel(),
            $this->progress,
            $this->media->getTotalUnits(),
            $this->getProgressPercent()
        );
    }

    public function getStatus(): string
    {
        if ($this->progress === 0) {
            return 'Belum mulai';
        }

        return $this->progress >= $this->media->getTotalUnits() ? 'Selesai' : 'Sedang berjalan';
    }
}
