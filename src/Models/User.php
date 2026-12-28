<?php

declare(strict_types=1);

namespace FlipPlay\Models;

// Pengguna FlipPlay yang punya koleksi media pribadi
class User
{
    private string $username;

    // Koleksi disimpan dengan key = ID media, supaya mudah dicek dan tidak dobel
    /** @var array<string, CollectionItem> */
    private array $collection = [];

    public function __construct(string $username)
    {
        $this->username = $username;
    }

    public function getUsername(): string
    {
        return $this->username;
    }

    public function hasInCollection(string $mediaId): bool
    {
        return isset($this->collection[$mediaId]);
    }

    // Mengembalikan false jika media sudah ada di koleksi
    public function addToCollection(Media $media): bool
    {
        if ($this->hasInCollection($media->getId())) {
            return false;
        }

        $this->collection[$media->getId()] = new CollectionItem($media);

        return true;
    }

    // Mengembalikan null jika media belum ada di koleksi
    public function getCollectionItem(string $mediaId): ?CollectionItem
    {
        return $this->collection[$mediaId] ?? null;
    }

    /** @return CollectionItem[] */
    public function getCollection(): array
    {
        return array_values($this->collection);
    }
}
