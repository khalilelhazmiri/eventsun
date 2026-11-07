#!/bin/sh
# Prepares the Symfony app on container start so `docker compose up` is enough.
set -e

if [ ! -f vendor/autoload_runtime.php ]; then
    composer install --no-interaction --prefer-dist
fi

if [ ! -f config/jwt/private.pem ]; then
    php bin/console lexik:jwt:generate-keypair --skip-if-exists
fi

echo "Waiting for the database..."
until php bin/console dbal:run-sql -q "SELECT 1" >/dev/null 2>&1; do
    sleep 2
done

php bin/console doctrine:migrations:migrate --no-interaction --allow-no-migration

if [ "${LOAD_FIXTURES:-0}" = "1" ] && [ "$(php bin/console dbal:run-sql 'SELECT COUNT(*) AS n FROM user' | grep -Eo '[0-9]+' | tail -1)" = "0" ]; then
    php bin/console doctrine:fixtures:load --no-interaction
fi

exec "$@"
