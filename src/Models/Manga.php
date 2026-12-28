<?php

declare(strict_types=1);

namespace FlipPlay\Models;

// Manga adalah media bacaan yang dibagi per chapter
class Manga extends Media
{
    private int $chapters;
    private string $author;

    /** @param string[] $genres */
    public function __construct(
        string $id,
        string $title,
        int $year,
        array $genres,
        float $rating,
        int $chapters,
        string $author
    ) {
        parent::__construct($id, $title, $year, $genres, $rating);

        $this->chapters = $chapters;
        $this->author = $author;
    }

    public function getType(): string
    {
        return 'Manga';
    }

    public function getUnitLabel(): string
    {
        return 'Chapter';
    }

    public function getTotalUnits(): int
    {
        return $this->chapters;
    }

    public function getAuthor(): string
    {
        return $this->author;
    }

    /** @return array<string, string> */
    public function getDetail(): array
    {
        return array_merge(parent::getDetail(), [
            'Pengarang' => $this->author,
            'Jumlah Chapter' => $this->chapters . ' chapter',
        ]);
    }
}
