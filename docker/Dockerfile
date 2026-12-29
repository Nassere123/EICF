FROM php:8.2-apache

RUN docker-php-ext-install pdo pdo_mysql \
    && a2enmod rewrite headers deflate expires

# Autoriser .htaccess et découpler /api et /uploads pour éviter les conflits de build Next.js
RUN printf 'Alias /api /var/www/api\nAlias /uploads /var/www/uploads\n\n<Directory /var/www/html>\n    Options -Indexes +FollowSymLinks\n    AllowOverride All\n    Require all granted\n</Directory>\n\n<Directory /var/www/api>\n    Options -Indexes\n    AllowOverride All\n    Require all granted\n</Directory>\n\n<Directory /var/www/uploads>\n    Options -Indexes\n    AllowOverride All\n    Require all granted\n</Directory>\n' > /etc/apache2/conf-available/eicf-override.conf \
    && a2enconf eicf-override

# Limites d'upload adaptées aux PDF (15 Mo) et CV (5 Mo)
RUN printf 'upload_max_filesize = 16M\npost_max_size = 20M\nmemory_limit = 256M\nmax_execution_time = 60\n' > /usr/local/etc/php/conf.d/eicf-uploads.ini

WORKDIR /var/www/html
