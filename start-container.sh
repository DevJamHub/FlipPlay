#!/bin/bash
# Skrip startup container di Railway (Railpack memakai file ini menggantikan skrip bawaannya).
# Isinya sama dengan start-container.laravel.sh milik Railpack, ditambah seeding data contoh
# yang hanya jalan sekali: saat tabel users masih kosong (deploy pertama).
# Tidak dipakai saat menjalankan project di laptop (php artisan serve).

set -e

php artisan optimize:clear

if [ "$RAILPACK_SKIP_MIGRATIONS" != "true" ]; then
    echo "Menjalankan migrasi database ..."
    php artisan migrate --force

    if php artisan tinker --execute='echo App\Models\User::query()->exists() ? "ADA" : "KOSONG";' | grep -q "KOSONG"; then
        echo "Tabel users kosong, menjalankan seeder ..."
        php artisan db:seed --force
    fi
fi

# public/storage -> storage/app/public (volume Railway), supaya poster bisa dibuka lewat URL
php artisan storage:link

php artisan optimize

echo "Menjalankan server Laravel ..."
docker-php-entrypoint --config /Caddyfile --adapter caddyfile 2>&1
