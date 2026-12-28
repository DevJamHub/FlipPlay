<?php

declare(strict_types=1);

namespace FlipPlay\Views;

use FlipPlay\Models\Media;
use FlipPlay\Models\User;

// Semua urusan input dan output terminal dikumpulkan di sini,
// supaya class Models dan Services hanya mengurus data.
class ConsoleView
{
    private const LINE_WIDTH = 64;

    // ============================== OUTPUT ==============================

    public function banner(string $title): void
    {
        echo str_repeat('=', self::LINE_WIDTH) . PHP_EOL;
        echo '  ' . $title . PHP_EOL;
        echo str_repeat('=', self::LINE_WIDTH) . PHP_EOL;
    }

    public function heading(string $title): void
    {
        echo PHP_EOL . $title . PHP_EOL;
        echo str_repeat('-', self::LINE_WIDTH) . PHP_EOL;
    }

    // $options berisi pasangan nomor => label, contoh: [1 => 'Lihat daftar media']
    /** @param array<int, string> $options */
    public function menu(string $status, array $options): void
    {
        $this->heading('MENU UTAMA');
        echo '  ' . $status . PHP_EOL . PHP_EOL;

        foreach ($options as $number => $label) {
            echo "  {$number}. {$label}" . PHP_EOL;
        }

        echo PHP_EOL;
    }

    public function success(string $message): void
    {
        echo '  [+] ' . $message . PHP_EOL;
    }

    public function warning(string $message): void
    {
        echo '  [!] ' . $message . PHP_EOL;
    }

    public function info(string $message): void
    {
        echo '  [i] ' . $message . PHP_EOL;
    }

    /** @param Media[] $mediaList */
    public function mediaTable(array $mediaList): void
    {
        if (count($mediaList) === 0) {
            $this->warning('Tidak ada media yang cocok.');
            return;
        }

        $rows = [];
        foreach ($mediaList as $media) {
            $rows[] = [
                $media->getId(),
                $media->getTitle(),
                $media->getType(),
                (string) $media->getYear(),
                number_format($media->getRating(), 1),
                $media->getTotalUnits() . ' ' . $media->getUnitLabel(),
            ];
        }

        $this->table(['ID', 'Judul', 'Tipe', 'Tahun', 'Rating', 'Konten'], $rows);
    }

    public function mediaDetail(Media $media): void
    {
        // getDetail() berbeda untuk Anime, Drama, dan Manga (polymorphism),
        // tetapi ConsoleView cukup memanggilnya tanpa perlu tahu tipenya.
        $detail = $media->getDetail();

        // Lebar label mengikuti label terpanjang, supaya tanda ":" sejajar
        $labelWidth = 0;
        foreach (array_keys($detail) as $label) {
            $labelWidth = max($labelWidth, strlen($label));
        }

        foreach ($detail as $label => $value) {
            echo '  ' . str_pad($label, $labelWidth) . ' : ' . $value . PHP_EOL;
        }
    }

    public function collection(User $user): void
    {
        $items = $user->getCollection();

        if (count($items) === 0) {
            $this->warning('Koleksi masih kosong. Tambahkan lewat menu 5.');
            return;
        }

        $rows = [];
        foreach ($items as $item) {
            $rows[] = [
                $item->getMedia()->getId(),
                $item->getMedia()->getTitle(),
                $item->getMedia()->getType(),
                $item->getProgressLabel(),
                $item->getStatus(),
            ];
        }

        $this->table(['ID', 'Judul', 'Tipe', 'Progres', 'Status'], $rows);
    }

    // ============================== INPUT ==============================

    private function ask(string $question): string
    {
        return $this->readLine("  > {$question}: ");
    }

    // Mengulang pertanyaan sampai jawabannya tidak kosong
    public function askText(string $question): string
    {
        while (true) {
            $answer = $this->ask($question);

            if ($answer !== '') {
                return $answer;
            }

            $this->warning('Input tidak boleh kosong.');
        }
    }

    // Mengulang pertanyaan sampai jawabannya bilangan bulat antara $min dan $max
    public function askInt(string $question, int $min, int $max): int
    {
        while (true) {
            $value = filter_var($this->ask($question), FILTER_VALIDATE_INT, [
                'options' => ['min_range' => $min, 'max_range' => $max],
            ]);

            if ($value !== false) {
                return $value;
            }

            $this->warning("Masukkan angka {$min} sampai {$max}.");
        }
    }

    // Seperti askInt(), tetapi untuk angka desimal. Koma juga diterima (8,5 = 8.5)
    public function askFloat(string $question, float $min, float $max): float
    {
        while (true) {
            $answer = str_replace(',', '.', $this->ask($question));
            $value = filter_var($answer, FILTER_VALIDATE_FLOAT, [
                'options' => ['min_range' => $min, 'max_range' => $max],
            ]);

            if ($value !== false) {
                return $value;
            }

            $this->warning("Masukkan angka {$min} sampai {$max}, contoh: 8.5");
        }
    }

    public function pause(): void
    {
        echo PHP_EOL;
        $this->readLine('  Tekan Enter untuk kembali ke menu...');
    }

    // ============================== HELPER ==============================
    // Helper internal: hanya dipakai oleh method di class ini, jadi dibuat private

    private function readLine(string $prompt): string
    {
        echo $prompt;
        $line = fgets(STDIN);

        // fgets() bernilai false jika input berakhir (misalnya Ctrl+D), program ditutup dengan rapi
        if ($line === false) {
            echo PHP_EOL;
            exit(0);
        }

        return trim($line);
    }

    /**
     * @param string[]   $headers Judul kolom
     * @param string[][] $rows    Setiap baris berisi teks untuk tiap kolom
     */
    private function table(array $headers, array $rows): void
    {
        // Lebar setiap kolom mengikuti teks terpanjang di kolom tersebut
        $widths = [];
        foreach ($headers as $i => $header) {
            $widths[$i] = strlen($header);

            foreach ($rows as $row) {
                $widths[$i] = max($widths[$i], strlen($row[$i]));
            }
        }

        $separator = '  +';
        foreach ($widths as $width) {
            $separator .= str_repeat('-', $width + 2) . '+';
        }

        echo $separator . PHP_EOL;
        echo $this->formatRow($headers, $widths) . PHP_EOL;
        echo $separator . PHP_EOL;

        foreach ($rows as $row) {
            echo $this->formatRow($row, $widths) . PHP_EOL;
        }

        echo $separator . PHP_EOL;
    }

    /**
     * @param string[] $cells  Teks tiap kolom pada satu baris
     * @param int[]    $widths Lebar tiap kolom
     */
    private function formatRow(array $cells, array $widths): string
    {
        $line = '  |';
        foreach ($cells as $i => $cell) {
            $line .= ' ' . str_pad($cell, $widths[$i]) . ' |';
        }

        return $line;
    }
}
