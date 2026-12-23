# PLATIVO

> A wood-fired pizzeria menu you can spin.

![PHP](https://img.shields.io/badge/PHP-8.2%2B-777BB4?logo=php&logoColor=white)
![Symfony](https://img.shields.io/badge/Symfony-7.4-000000?logo=symfony&logoColor=white)
![Three.js](https://img.shields.io/badge/Three.js-0.187-000000?logo=threedotjs&logoColor=white)
![GSAP](https://img.shields.io/badge/GSAP-3.15-0AE448?logo=greensock&logoColor=black)

![The PLATIVO table with the Marinara at the front](docs/screenshots/table.jpg)

## Table of Contents

- [Overview](#overview)
- [Project Objectives](#project-objectives)
- [Features](#features)
- [Technologies Used](#technologies-used)
- [UI/UX Design](#uiux-design)
- [Project Architecture](#project-architecture)
- [Installation](#installation)
- [Getting Started](#getting-started)
- [Project Structure](#project-structure)
- [Configuration](#configuration)
- [Screenshots & Preview](#screenshots--preview)
- [Video Presentation](#video-presentation)
- [Performance & Optimization](#performance--optimization)
- [Responsive Design](#responsive-design)
- [Security](#security)
- [Future Improvements](#future-improvements)
- [Author](#author)
- [License](#license)

## Overview

PLATIVO turns a restaurant menu into a place. Six pizzas sit on a round wooden table; scrolling, dragging or pressing an arrow key spins it, and each pizza arrives with its own fresh ingredients around it. Opening a pizza brings the camera closer and shows its ingredients, allergens, sizes and price. Further down, the visitor watches a pizza bake in a wood-fired oven, browses the full menu and books a table.

Everything in the scene is a real-time 3D model generated in code. The project ships no 3D model files, no food photography and no video. PLATIVO is a concept restaurant: orders and reservations are validated and stored by the application, but no payment is taken.

## Project Objectives

- Replace the static PDF menu with one that people enjoy opening.
- Keep the practical information (ingredients, allergens, prices) one tap away from the spectacle.
- Render convincing food in the browser without downloading heavy assets.
- Stay usable on phones, with a keyboard, with reduced motion and without WebGL.
- Keep prices and validation on the server, in a small and readable Symfony codebase.

## Features

| Area | What it does |
| --- | --- |
| **The table** | Six pizzas on a turning wheel, driven by scroll, drag or flick, arrow keys, dots and buttons. The wheel always settles on a pizza. |
| **Garnishes** | Basil, tomatoes on the vine, chillies, mushrooms, olives, garlic and pistachios gather around the active pizza. |
| **Dish sheet** | Ingredients, allergens and two sizes. Choosing *Large* enlarges the 3D pizza, tapping an ingredient isolates it above the base, and dragging turns the pizza. |
| **The oven** | A brick oven with live fire. Scrolling slides the pizza in and bakes it from raw dough to charred rim over ninety seconds. |
| **Full menu** | Fourteen dishes in three sections, filtered by vegetarian or by allergen. Pizza thumbnails are rendered from the 3D models. |
| **Order** | Quantities, table or pick-up, and a note for the kitchen. The basket survives a page reload. |
| **Reservations** | Opening days and hours are checked by the server. Changing the number of guests lays the 3D table with plates, glasses, cutlery and stools. |

## Technologies Used

| Layer | Technology |
| --- | --- |
| Language | PHP 8.2+, modern JavaScript (ES modules), GLSL, CSS |
| Back end | Symfony 7.4 (FrameworkBundle, Twig, AssetMapper) |
| 3D | Three.js 0.187 |
| Animation | GSAP 3.15 with ScrollTrigger |
| Smooth scrolling | Lenis 1.3 |
| Fonts | Bricolage Grotesque and JetBrains Mono, self-hosted under the SIL Open Font License |
| Tests | PHPUnit 11.5, Symfony BrowserKit |
| Storage | JSON files, no database required |

There is no Node.js build step: AssetMapper serves the JavaScript modules directly.

## UI/UX Design

- **One dominant object.** The pizza leads, and the text sits on the shaded side of the table.
- **Colour from the subject.** Charcoal and cream come from the oven, and tomato red is reserved for actions and the current position.

| Token | Value | Use |
| --- | --- | --- |
| `--night` | `#15110e` | Page background |
| `--coal` | `#1e1815` | Panel base tone |
| `--cream` | `#f6ecdc` | Main text |
| `--soft` | `#cbbfae` | Secondary text |
| `--tomato` | `#cf352a` | Buttons and active states |

- **Motion with a purpose.** Titles follow the direction of the wheel, a pizza jumps when it is ordered, and the camera moves only between meaningful places.
- **Accessible controls.** Native dialogs, visible keyboard focus, labelled controls, live status messages, a skip link and support for `prefers-reduced-motion`.

## Project Architecture

```mermaid
flowchart LR
    M[(data/menu.json)] --> R[MenuRepository]
    R --> T[Twig page]
    R --> O[OrderFactory]
    T --> UI[UI modules]
    UI --> W[3D World]
    UI -- JSON --> A[ApiController]
    A --> O
    A --> V[ReservationFactory]
    A --> S[(var/storage)]
```

`data/menu.json` is the single source for the page, the API, the prices and the order of the wheel. The browser sends dish identifiers and quantities only, and the server works out the total.

| Method | Path | Purpose |
| --- | --- | --- |
| `GET` | `/` | The complete experience |
| `GET` | `/api/menu` | The menu as JSON |
| `POST` | `/api/orders` | Validates, prices and stores an order |
| `POST` | `/api/reservations` | Validates and stores a reservation |

On the client, `World` owns the renderer and the scene, `CameraRig` moves the camera along a track of five stations, and the modules in `ui/` handle the interface. Scroll position is the single source of truth for the wheel, so every input stays in sync.

## Installation

**Requirements:** PHP 8.2 or later with the `ctype`, `iconv` and `mbstring` extensions, [Composer](https://getcomposer.org/), and a browser with WebGL 2.

From the project directory:

```bash
composer install
```

This also downloads the JavaScript libraries. To fetch them again later:

```bash
php bin/console importmap:install
```

## Getting Started

Start PHP's built-in server with the bundled router:

```bash
php -S 127.0.0.1:5240 -t public config/dev-router.php
```

Then open <http://127.0.0.1:5240>. In development every module is served through Symfony, so the first load can take several seconds.

| Task | Command |
| --- | --- |
| Run the tests | `php bin/phpunit` |
| Check the templates | `php bin/console lint:twig templates` |
| List the routes | `php bin/console debug:router` |
| Compile the assets | `php bin/console asset-map:compile` |

**Production:** set `APP_ENV=prod` and a private `APP_SECRET` in `.env.local` or in the server environment, then run:

```bash
composer install --no-dev --optimize-autoloader
php bin/console asset-map:compile
php bin/console cache:clear
```

Compiled files in `public/assets/` take priority over the sources. Delete that folder before going back to development.

## Project Structure

```text
plativo/
├── assets/
│   ├── app.js                 Entry point
│   ├── fonts/                 Self-hosted fonts and their licences
│   ├── images/                Logo
│   ├── js/
│   │   ├── core/              Quality tiers, order store, API client, helpers
│   │   ├── scene/             World, camera, wheel, oven, garnishes, steam
│   │   │   └── food/          Dough, ingredients, recipes, painted textures
│   │   └── ui/                Carousel, journey, sheets, menu, reservation
│   └── styles/                Base, table, sections, sheets
├── config/                    Symfony configuration and development router
├── data/menu.json             Dishes, prices, sizes and allergens
├── docs/screenshots/          Images used in this file
├── public/                    Web root
├── src/
│   ├── Controller/            Page and JSON API
│   ├── EventListener/         Security headers and validation responses
│   ├── Http/                  Request decoding and CSP nonce
│   ├── Menu/                  Menu repository
│   ├── Order/                 Order validation and pricing
│   ├── Reservation/           Opening hours and booking rules
│   ├── Storage/               JSON line storage
│   └── Twig/                  Price and nonce helpers
├── templates/                 Twig templates
└── tests/                     Functional and unit tests
```

## Configuration

| What | Where |
| --- | --- |
| Environment and secret | `APP_ENV` and `APP_SECRET` in `.env.local` |
| Restaurant time zone | `APP_TIMEZONE` in `.env` (default `Europe/Rome`) |
| Dishes, prices, sizes, currency | `data/menu.json` (prices in cents) |
| How a pizza is dressed | `assets/js/scene/food/recipes.js` |
| Opening days and time slots | `src/Reservation/OpeningHours.php` |
| Rendering budget per device | `assets/js/core/quality.js` |

To add a pizza to the wheel, set `"wheel": true` on its entry in `menu.json` and add a recipe with the same identifier in `recipes.js`. A test checks that the two files agree.

Orders and reservations are appended to `var/storage/<environment>/`, which is excluded from version control.

## Screenshots & Preview

| Dish sheet, with one ingredient isolated | Wood-fired oven |
| --- | --- |
| ![Diavola with its salami lifted above the base](docs/screenshots/sheet.jpg) | ![Pizza baking beside the fire](docs/screenshots/oven.jpg) |

| Full menu | Reservation |
| --- | --- |
| ![The full menu with dietary filters](docs/screenshots/menu.jpg) | ![The whole table laid for four guests](docs/screenshots/reserve.jpg) |

| Mobile: table | Mobile: oven | Mobile: reservation |
| --- | --- | --- |
| ![Table on a phone](docs/screenshots/mobile-table.jpg) | ![Oven on a phone](docs/screenshots/mobile-oven.jpg) | ![Reservation on a phone](docs/screenshots/mobile-reserve.jpg) |

## Video Presentation

No video presentation is available yet. To see the experience in motion, run the project locally by following [Getting Started](#getting-started).

## Performance & Optimization

- **Generated textures.** Dough, sauce, cheese, wood and brick are drawn once on the GPU at start-up, sharing one compiled shader per surface.
- **Instancing.** Each scattered ingredient is a single draw call per pizza, however many pieces it has.
- **Three quality tiers.** Texture size, shadow resolution, mesh density and pixel ratio follow the device.
- **Adaptive resolution.** If frames take too long, the pixel ratio drops while the content stays the same.
- **Work only when needed.** Off-screen pizzas and the hidden oven are skipped, shadows refresh every other frame when the wheel is still, and rendering pauses behind the full menu and in background tabs.
- **Stable light count.** Lights are never hidden, which avoids shader recompilation during scrolling.

## Responsive Design

| Layout | Behaviour |
| --- | --- |
| Desktop and landscape tablet | Text beside the pizza, sheets slide in from the right |
| Phone and portrait tablet | Pizza above the text, sheets rise from the bottom, dots move below the price |
| Landscape phone | Secondary text is removed so that the pizza keeps its space |

The camera reframes for each aspect ratio instead of cropping the desktop view. On touch screens, horizontal swipes turn the wheel while vertical swipes scroll the page. The layouts were checked in Chrome at 1440×900, 1280×800, 1024×768, 820×1180, 844×390, 390×844 and 375×667, with mobile sizes emulated.

If WebGL is unavailable, the menu, orders and reservations keep working without the 3D scene.

## Security

- Prices come from the server; amounts sent by the browser are ignored.
- Every field is checked for type, length and range, and request bodies are limited to 16 KB.
- The API accepts JSON only, which makes browsers block cross-site submissions through CORS preflight.
- A Content Security Policy with a per-request nonce allows first-party resources only.
- `X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy` and `Permissions-Policy` are set on every response.
- Twig escapes output, and the interface inserts user text as text, never as HTML.
- Stored records live outside the web root.

The API has no rate limiting or authentication. Add both before any public deployment.

## Future Improvements

- Rate limiting on the order and reservation endpoints
- A protected kitchen view for incoming orders and bookings
- Table capacity, so that a time slot can be fully booked
- Database storage and confirmation emails
- Online payment
- Translations of the menu and the interface
- Automated browser tests for the 3D interactions

## Author

Dhia Eddine Saied - Full Stack Developer and UI/UX Designer

* GitHub: [@dhiasaied](https://github.com/dhiasaied)
* LinkedIn: [saied-dhia](https://www.linkedin.com/in/saied-dhia)
* TikTok: [@devdhia](https://www.tiktok.com/@devdhia)

## License

© Dhia Eddine Saied — All Rights Reserved.
