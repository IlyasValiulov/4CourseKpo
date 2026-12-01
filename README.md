# Rental System

Веб-система аренды жилья. Репозиторий содержит REST API и клиентское веб-приложение

## Технологии

### Backend

- Java 21
- Spring Boot 3.4.4
- Spring Web
- Spring Data JPA
- Spring Security и JWT
- PostgreSQL
- Maven
- Swagger / OpenAPI

### Frontend

- React 19
- TypeScript 5.8
- Vite 6
- Redux Toolkit
- React Router
- Material UI
- Axios
- npm

## Требования для запуска

- JDK 21.
- Maven 3.9 или совместимая версия (либо Maven Wrapper, если он будет добавлен позднее).
- Node.js и npm.
- PostgreSQL.

## Запуск backend

1. Создать базу данных PostgreSQL, например `rental_db`.
2. Перейти в каталог `rental-service`.
3. Настроить переменные окружения.
4. Запустить приложение:

```bash
mvn spring-boot:run
```

Backend запускается на `http://localhost:8080`.

### Swagger / OpenAPI

После запуска backend:

- Swagger UI: `http://localhost:8080/swagger-ui.html`
- OpenAPI JSON: `http://localhost:8080/v3/api-docs`

## Запуск frontend

1. Перейти в каталог `rest-front`.
2. Установить зависимости:

```bash
npm ci
```

3. Запустить режим разработки:

```bash
npm run dev
```

Vite использует адрес `http://localhost:5173`.

Для указания другого адреса backend задайте переменную окружения `VITE_API_URL`. Если она не задана, frontend обращается к `http://localhost:8080`.

### Сборка frontend

```bash
npm run build
```
