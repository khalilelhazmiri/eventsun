FROM php:8.3-fpm

RUN apt-get update && apt-get install -y --no-install-recommends \
        git unzip libzip-dev libicu-dev \
    && docker-php-ext-install pdo_mysql intl zip opcache \
    && rm -rf /var/lib/apt/lists/*

COPY --from=composer:2 /usr/bin/composer /usr/bin/composer
COPY docker/php/entrypoint.sh /usr/local/bin/eventsun-entrypoint
RUN sed -i 's/\r$//' /usr/local/bin/eventsun-entrypoint && chmod +x /usr/local/bin/eventsun-entrypoint

WORKDIR /var/www/html

ENTRYPOINT ["eventsun-entrypoint"]
CMD ["php-fpm", "-F"]
