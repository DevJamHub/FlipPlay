<?php

declare(strict_types=1);

namespace FlipPlay\Models;

// Drama adalah media video live action yang berasal dari suatu negara
class Drama extends Media
{
    private int $episodes;
    private string $country;

    /** @param string[] $genres */
    public function __construct(
        string $id,
        string $title,
        int $year,
        array $genres,
        float $rating,
        int $episodes,
        string $country
    ) {
        parent::__construct($id, $title, $year, $genres, $rating);

        $this->episodes = $episodes;
        $this->country = $country;
    }

    public function getType(): string
    {
        return 'Drama';
    }

    public function getUnitLabel(): string
    {
        return 'Episode';
    }

    public function getTotalUnits(): int
    {
        return $this->episodes;
    }

    public function getCountry(): string
    {
        return $this->country;
    }

    /** @return array<string, string> */
    public function getDetail(): array
    {
        return array_merge(parent::getDetail(), [
            'Negara Asal' => $this->country,
            'Jumlah Episode' => $this->episodes . ' episode',
        ]);
    }
}
