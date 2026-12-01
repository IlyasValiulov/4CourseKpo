# Rental Service

REST API сервиса аренды жилья.

## Технологии

- Java 21
- Spring Boot 3.4.4
- Spring Data JPA
- Spring Security
- JWT
- PostgreSQL
- Maven
- Swagger / OpenAPI

## Основные возможности

- Регистрация и авторизация пользователей.
- Создание и редактирование объявлений.
- Загрузка изображений объявлений.
- Поиск и фильтрация жилья.
- Проверка доступности жилья на выбранные даты.
- Бронирование и отмена бронирований.
- Календарь занятых дат.
- Отзывы после завершения аренды.
- Личный кабинет пользователя.
- Просмотр публичного профиля владельца объявления.

## Запуск

Перед запуском необходимо настроить подключение к PostgreSQL.

Параметры подключения задаются через переменные окружения:

| Переменная | Назначение |
|---|---|
| DB_URL | JDBC URL базы данных |
| DB_USERNAME | Пользователь PostgreSQL |
| DB_PASSWORD | Пароль PostgreSQL |
| JWT_SECRET | Секретный ключ JWT |
| JWT_EXPIRATION | Время жизни JWT в миллисекундах |
| UPLOAD_DIR | Каталог хранения изображений |

## Swagger

После запуска приложения:

`http://localhost:8080/swagger-ui.html`

OpenAPI JSON:

`http://localhost:8080/v3/api-docs`

## API

### Авторизация

| Метод | Endpoint | Назначение |
|---|---|---|
| POST | /api/auth/register | Регистрация |
| POST | /api/auth/login | Авторизация |

### Объявления

| Метод | Endpoint | Назначение |
|---|---|---|
| GET | /api/properties | Поиск объявлений |
| GET | /api/properties/{id} | Получение объявления |
| POST | /api/properties | Создание объявления |
| GET | /api/properties/my | Мои объявления |
| PUT | /api/properties/{id} | Редактирование объявления |
| DELETE | /api/properties/{id} | Архивация объявления |

### Изображения

| Метод | Endpoint | Назначение |
|---|---|---|
| POST | /api/properties/{propertyId}/images | Загрузка изображения |
| GET | /api/properties/{propertyId}/images | Список изображений |
| GET | /api/images/{imageId}/file | Получение файла |
| DELETE | /api/images/{imageId} | Удаление изображения |

### Бронирования

| Метод | Endpoint | Назначение |
|---|---|---|
| POST | /api/properties/{propertyId}/bookings | Создание бронирования |
| GET | /api/properties/{propertyId}/bookings/calendar | Календарь занятости |
| GET | /api/bookings/my | Мои бронирования |
| GET | /api/bookings/received | Полученные бронирования |
| PATCH | /api/bookings/{bookingId}/cancel | Отмена бронирования |

### Отзывы

| Метод | Endpoint | Назначение |
|---|---|---|
| GET | /api/properties/{propertyId}/reviews | Список отзывов |
| POST | /api/properties/{propertyId}/reviews | Создание отзыва |
| DELETE | /api/reviews/{reviewId} | Удаление отзыва |

### Пользователи

| Метод | Endpoint | Назначение |
|---|---|---|
| GET | /api/users/me | Мой профиль |
| PUT | /api/users/me | Изменение профиля |
| PATCH | /api/users/me/password | Изменение пароля |
| GET | /api/users/public/{userId} | Публичный профиль |

## Авторизация запросов

Для защищённых endpoint необходимо передавать JWT:

`Authorization: Bearer <token>`

## Хранение изображений

Файлы сохраняются в локальном каталоге, указанном через `UPLOAD_DIR`.

Метаданные изображений хранятся в PostgreSQL.

## База данных

Для автоматического обновления структуры таблиц используется Hibernate:

`spring.jpa.hibernate.ddl-auto=update`
