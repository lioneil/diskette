FROM --platform=linux/amd64 dunglas/frankenphp:static-builder-gnu

WORKDIR /go/src/app/dist/app
COPY . .

RUN --mount=type=secret,id=composer_auth,env=COMPOSER_AUTH rm -rf tests/ docs/ \
 && cp .env.example .env \
 && sed -i 's/^APP_ENV=.*/APP_ENV=production/; s/^APP_DEBUG=.*/APP_DEBUG=false/; s/^CACHE_STORE=.*/CACHE_STORE=array/; s/^SESSION_DRIVER=.*/SESSION_DRIVER=array/; s/^LOG_CHANNEL=.*/LOG_CHANNEL=stderr/' .env \
 && composer install --ignore-platform-reqs --no-dev -a \
 && php artisan key:generate --force

WORKDIR /go/src/app/
RUN EMBED=dist/app/ PHP_EXTENSIONS=ctype,curl,dom,fileinfo,filter,iconv,mbstring,openssl,pcntl,pdo,pdo_sqlite,phar,posix,session,sodium,sqlite3,tokenizer,xml,xmlwriter,zlib ./build-static.sh
