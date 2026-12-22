# Warsaw Salon Explorer

[![CI](https://github.com/MiroCoder/warsaw-salon-explorer/actions/workflows/ci.yml/badge.svg)](https://github.com/MiroCoder/warsaw-salon-explorer/actions/workflows/ci.yml)

A full-stack beauty directory for exploring hair and beauty salons in Warsaw. Built with Java 21, Spring Boot, React and PostgreSQL.

![Warsaw Salon Explorer — home](screenshots/home.png)

## Preview

| Directory | Salon details |
| --- | --- |
| ![Directory](screenshots/directory.png) | ![Salon details](screenshots/details.png) |

| Admin editing | Mobile layout |
| --- | --- |
| ![Admin editor](screenshots/admin.png) | ![Mobile](screenshots/mobile.png) |

The screenshots are actual Chromium renders of the frontend using a 12-record subset of the repository's salon dataset and a mocked API. The full application loads the database through the Spring Boot API. The screenshot environment could not load external photos, so the hero uses its built-in monochrome fallback.

## Features

- Browse the 50-record Warsaw salon dataset, with search, district filtering, sorting and pagination-style loading.
- View services, addresses, contact information, prices and ratings in a single-page interface.
- Create or edit salon records via authenticated admin requests.
- Responsive desktop and mobile layouts, loading and error states.

## Stack

Java 21 · Spring Boot · Spring Data JPA · Spring Security · PostgreSQL · React · Vite · CSS · JUnit · Mockito

## Run locally

Requirements: Java 21, Maven, PostgreSQL, Node.js (compatible with the repository's Vite version) and npm.

```bash
git clone https://github.com/MiroCoder/warsaw-salon-explorer.git
cd warsaw-salon-explorer
```

Create a PostgreSQL database:

```sql
CREATE DATABASE beauty_of_warsaw;
```

Configure the database connection and admin account using the existing backend environment variables: `DB_URL`, `DB_USERNAME`, `DB_PASSWORD`, `ADMIN_USERNAME`, `ADMIN_PASSWORD`. Do not commit credentials.

Start the backend:

```bash
mvn spring-boot:run
```

In another terminal:

```bash
cd frontend
npm ci
npm run dev
```

Open http://localhost:5173. Vite proxies `/api` requests to the backend at http://localhost:8080.

For a production build, run `npm run build` in `frontend`. Serve the static `dist` output over HTTPS with a same-origin `/api` reverse proxy to Spring Boot. Alternatively, set `VITE_API_BASE_URL` before building and configure backend CORS for that frontend origin. Basic authentication must only be used over HTTPS outside local development.

## API

| Method | Endpoint | Access |
| --- | --- | --- |
| GET | `/api/salons` | Public |
| GET | `/api/salons?district=Mokotów` | Public |
| GET | `/api/salons/{id}` | Public |
| POST | `/api/salons` | Admin |
| PUT | `/api/salons/{id}` | Admin |

The existing backend and model are unchanged. The frontend fetches all salon records and filters them locally. Select **Manage** to reveal editing controls. Admin credentials are supplied for each write request and are not persisted by the frontend.

## Verification

```bash
mvn test
cd frontend
npm run build
npm run lint
```

Frontend smoke-tested in Chromium using the same JSX/CSS and an offline React runtime, with mocked GET/POST/PUT requests. Search, filtering, pagination, details, rejected credentials, create/update, empty states and mobile overflow were exercised. GitHub Actions verifies the Maven build and service tests, the Vite production build and lint, and a live Spring Boot/PostgreSQL API request through the Vite development proxy. The browser interaction checks above used mock API responses, not the live database.

## Data and imagery

Original seed data: `src/main/resources/data/salons.json`. Prices and ratings are dataset values, not live verified listings. Missing information is displayed as unavailable. No salon photos or booking functions are fabricated.

Hero photograph: [2019 Warszawa widok z PKiN na zachód, 2.jpg](https://commons.wikimedia.org/wiki/File:2019_Warszawa_widok_z_PKiN_na_zach%C3%B3d,_2.jpg) by Cybularny, CC0 1.0, sourced from Wikimedia Commons. The UI uses a grayscale treatment and falls back to a CSS background if the external image is unavailable. The visual direction was inspired by Axera; no template code or imagery was copied.

## Author

[Miroslav Nekhaev — MiroCoder](https://github.com/MiroCoder)
