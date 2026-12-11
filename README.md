# ReelReview

A web application to browse, rate and review movies. Built with React, Express and MongoDB, all in TypeScript.

![Home page](docs/screenshots/01-home.png)

**Quick start** (needs [Docker Desktop](https://www.docker.com/products/docker-desktop/)):

```bash
git clone https://github.com/dinissilvaaa/reelreview.git
cd reelreview
docker compose up --build
```

Then open http://localhost:8080 and log in with one of the demo accounts:

| Role | Email | Password |
|---|---|---|
| Admin | `admin@reelreview.com` | `Admin123!` |
| User | `demo@reelreview.com` | `Demo1234!` |
| User | `critic@reelreview.com` | `Critic1234!` |

To run it without Docker, see [section 12](#12-deployment--execution).

## Contents

1. [Project Title](#1-project-title)
2. [Project Overview](#2-project-overview)
3. [Target Users](#3-target-users)
4. [Core Functionalities](#4-core-functionalities)
5. [Non-Functional Requirements](#5-non-functional-requirements)
6. [Technology Stack](#6-technology-stack)
7. [System Architecture](#7-system-architecture)
8. [Data Model](#8-data-model)
9. [API Scope](#9-api-scope)
10. [Project Management Plan](#10-project-management-plan)
11. [Testing](#11-testing)
12. [Deployment & Execution](#12-deployment--execution)
13. [Final Documentation](#13-final-documentation)

## 1. Project Title

**ReelReview: Movie Browsing, Rating and Review Platform**

## 2. Project Overview

ReelReview is a web application that helps people decide what to watch. It keeps a movie catalogue, star ratings and written reviews in one place. Anyone can browse, search and filter the movies, and registered users can rate each movie from 1 to 5 stars and write a review. An administrator manages the catalogue, the reviews and the user accounts from an admin panel.

## 3. Target Users

- **Visitors**: anyone looking for a movie. They can browse and read reviews without an account.
- **Registered users**: movie fans who want to rate movies and write reviews.
- **Administrators**: the people who maintain the catalogue, moderate reviews and manage accounts.

## 4. Core Functionalities

1. User can register, log in and log out.
2. Visitor can browse all movies, page by page.
3. Visitor can search movies by title or director.
4. Visitor can filter movies by genre and sort them.
5. Visitor can open a movie and see its details, average rating and reviews.
6. User can rate a movie from 1 to 5 stars and write one review per movie.
7. User can edit or delete their own reviews and see them all in "My reviews".
8. Admin can add, edit and delete movies, including uploading a poster.
9. Admin can delete any review.
10. Admin can list users, change their role and delete accounts.

Wireframes of the main pages:

![Wireframes](docs/mockups.png)

## 5. Non-Functional Requirements

| Requirement | How it is met |
|---|---|
| Language | TypeScript in strict mode, frontend and backend |
| Readable, maintainable code | Backend split into routes, controllers and models; small React components; linter (oxlint) |
| Input validation | In the form, again in the API, and in the Mongoose schemas |
| Error handling | `try/catch` in the async controllers, one central error handler, correct HTTP status codes, clear messages in the UI |
| Responsive UI | Tailwind CSS, from phones (2 columns and a menu button) to desktop (6 columns) |
| Basic security | Passwords hashed with bcrypt, JWT, role checks, Helmet, CORS, login rate limit, secrets kept in `.env` |
| Docker support | `docker compose up --build` starts the database, the API and the web app |
| GitHub repository | https://github.com/dinissilvaaa/reelreview |
| Documentation | This README, the report and a Postman collection in [`docs/`](docs/) |

## 6. Technology Stack

| Layer | Technology |
|---|---|
| Frontend | React 19, Vite, Tailwind CSS, React Router, Axios |
| Backend | Node.js 24, Express 5, JWT, Multer (file uploads) |
| Database | MongoDB 8 with Mongoose |
| Testing | Vitest, Supertest, React Testing Library, Puppeteer, Postman |
| DevOps | Docker, Docker Compose, nginx |

## 7. System Architecture

```mermaid
flowchart LR
    U["Browser<br/>React SPA"] -- "HTTP" --> N["nginx<br/>port 8080"]
    N -- "/api, /uploads" --> B["Express API<br/>port 5000"]
    B -- "Mongoose" --> M[("MongoDB")]
    B --> F[("Poster images")]
```

- **Frontend**: a single-page application. React Router switches pages without reloading, and Axios calls the API.
- **Backend**: a REST API that exchanges JSON. Each request goes through a route, then middleware (login, role, upload), then a controller that uses the models.
- **Database**: three MongoDB collections: `users`, `movies` and `reviews`.
- **Authentication**: after login the API returns a JWT that is valid for 7 days. The frontend stores it in `localStorage` and sends it in the `Authorization: Bearer <token>` header. The API loads the user on every protected request, so role changes apply immediately.
- **Deployment**: three Docker containers (MongoDB, API, nginx with the built frontend).

```
reelreview/
├── backend/
│   ├── src/
│   │   ├── config/        environment variables, database connection
│   │   ├── models/        User, Movie, Review
│   │   ├── controllers/   logic of each endpoint
│   │   ├── routes/        URL -> controller
│   │   ├── middleware/    auth, errors, upload, rate limit
│   │   ├── utils/         validation, JWT, average rating
│   │   └── seed/          demo data
│   └── tests/
├── frontend/
│   └── src/
│       ├── api/           calls to the backend
│       ├── components/    Navbar, MovieCard, StarRating, ...
│       ├── context/       logged-in user
│       ├── pages/         Home, MovieDetails, Login, Register, MyReviews, Admin
│       └── utils/         form validation, formatting
├── e2e/                   browser test
├── docs/                  report, wireframes, screenshots, Postman collection
└── docker-compose.yml
```

## 8. Data Model

```mermaid
erDiagram
    USER ||--o{ REVIEW : writes
    MOVIE ||--o{ REVIEW : receives

    USER {
        ObjectId _id
        string username "unique"
        string email "unique"
        string password "bcrypt hash"
        string role "user or admin"
    }
    MOVIE {
        ObjectId _id
        string title
        string description
        string director
        number releaseYear
        number durationMinutes "optional"
        string[] genres "1 to 5"
        string posterUrl "optional"
        number averageRating
        number reviewCount
        ObjectId createdBy "admin user"
    }
    REVIEW {
        ObjectId _id
        ObjectId movie
        ObjectId user
        number rating "1 to 5"
        string comment "optional"
    }
```

All documents also have `createdAt` and `updatedAt`. A unique index on `movie` + `user` guarantees one review per user per movie. `averageRating` and `reviewCount` are recalculated every time a review is created, edited or deleted, so the movie list can be sorted without reading all the reviews.

## 9. API Scope

Base URL: `http://localhost:5000/api`

| Method | Endpoint | Access | Description |
|---|---|---|---|
| POST | `/auth/register` | Public | Create an account |
| POST | `/auth/login` | Public | Log in, returns a token |
| GET | `/auth/me` | User | Current user |
| GET | `/movies?search=&genre=&sort=&page=&limit=` | Public | List, search, filter and sort movies |
| GET | `/movies/genres` | Public | List of genres |
| GET | `/movies/:id` | Public | One movie |
| POST | `/movies` | Admin | Add a movie |
| PUT | `/movies/:id` | Admin | Edit a movie |
| DELETE | `/movies/:id` | Admin | Delete a movie and its reviews |
| GET | `/movies/:movieId/reviews` | Public | Reviews of a movie |
| POST | `/movies/:movieId/reviews` | User | Write a review |
| GET | `/reviews/me` | User | My reviews |
| PUT | `/reviews/:id` | Author | Edit a review |
| DELETE | `/reviews/:id` | Author or admin | Delete a review |
| GET | `/users` | Admin | List users |
| PATCH | `/users/:id/role` | Admin | Change a user's role |
| DELETE | `/users/:id` | Admin | Delete a user and their reviews |
| GET | `/health` | Public | Check that the API is running |

`sort` accepts `newest`, `rating`, `popular`, `year` or `title`. Status codes used: 200, 201, 400, 401, 403, 404, 409, 413, 429 and 500.

Example: write a review

```http
POST /api/movies/6af6ea2afce2f62f67d4e16f/reviews
Authorization: Bearer <token>
Content-Type: application/json

{ "rating": 4, "comment": "Great soundtrack." }
```

Response (201):

```json
{
  "review": {
    "_id": "...",
    "movie": "6af6ea2afce2f62f67d4e16f",
    "user": { "_id": "...", "username": "moviefan" },
    "rating": 4,
    "comment": "Great soundtrack."
  }
}
```

Example: invalid data (400)

```json
{ "message": "Validation failed", "errors": ["Rating must be a whole number between 1 and 5"] }
```

The [Postman collection](docs/ReelReview.postman_collection.json) has requests for all endpoints.

## 10. Project Management Plan

- **Repository**: https://github.com/dinissilvaaa/reelreview
- **Project board** (Todo, In Progress, Done): https://github.com/users/dinissilvaaa/projects/3/views/2
- **Branches**: `main` has the version to deliver and `develop` the work in progress. Changes are made in a separate branch and merged with a pull request.

| Milestone | Tasks |
|---|---|
| Lecture 1: concept | Idea, requirements, technology stack, repository and first commit (C0) |
| Lecture 2: backend | Models, REST API, authentication, validation, demo data, API tests |
| Lecture 3: frontend | Pages, search and filters, reviews, admin panel, connection to the API |
| Final delivery | Docker, browser test, screenshots, documentation |

## 11. Testing

| Type | Tools | Where | Tests |
|---|---|---|---|
| Backend (unit and API) | Vitest, Supertest, in-memory MongoDB | `backend/tests` | 58 |
| Frontend (unit and components) | Vitest, React Testing Library | `frontend/src/**/*.test.ts(x)` | 18 |
| End-to-end, in a real browser | Puppeteer | `e2e/smoke-test.cjs` | 14 checks |
| Manual API tests | Postman | `docs/` | 33 requests |

```bash
cd backend && npm test      # the first run downloads a temporary MongoDB
cd frontend && npm test
cd e2e && npm install && npm test   # the app must be running on port 8080
```

Some test cases:

| Test | Expected result |
|---|---|
| Register with an email that already exists | 409 |
| Log in with a wrong password | 401, "Invalid email or password" |
| Normal user tries to add a movie | 403 |
| Add a movie without a title | 400, "Title is required" |
| Filter by `genre=Horror` | Only horror movies |
| Two reviews with 5 and 4 stars | Average rating is 4.5 |
| Same user reviews the same movie twice | 409 |
| Edit another user's review | 403 |
| Open the site on a 390 px wide screen | No horizontal scroll |

## 12. Deployment & Execution

### With Docker (recommended)

1. Install [Docker Desktop](https://www.docker.com/products/docker-desktop/) and [Git](https://git-scm.com/downloads). On Windows you can use PowerShell, then restart the PC:
   ```powershell
   winget install --id Git.Git -e
   winget install --id Docker.DockerDesktop -e
   ```
2. Open Docker Desktop and wait for "Engine running".
3. Run:
   ```bash
   git clone https://github.com/dinissilvaaa/reelreview.git
   cd reelreview
   docker compose up --build
   ```
4. Open http://localhost:8080. The demo movies and accounts are created on the first start.

Stop with `docker compose down`. Add `-v` to also delete the data.

### Without Docker

You need [Node.js](https://nodejs.org/) 20.19 or newer and a MongoDB database: [MongoDB Community Server](https://www.mongodb.com/try/download/community) on your PC or a free [MongoDB Atlas](https://www.mongodb.com/atlas) cluster (put its connection string in `MONGO_URI`).

Terminal 1, backend:

```bash
cd backend
npm install
cp .env.example .env
npm run dev
```

Terminal 2, frontend:

```bash
cd frontend
npm install
npm run dev
```

Open http://localhost:5173.

### Environment variables

They go in `backend/.env` (copy `backend/.env.example`). With Docker the defaults in `docker-compose.yml` are enough.

| Variable | Default | Description |
|---|---|---|
| `PORT` | `5000` | API port |
| `MONGO_URI` | `mongodb://127.0.0.1:27017/reelreview` | Database connection |
| `JWT_SECRET` | development value | Secret that signs the tokens, required in production |
| `JWT_EXPIRES_IN` | `7d` | How long a login lasts |
| `CLIENT_URL` | `http://localhost:5173` | Frontend address allowed by CORS |
| `SEED_ON_START` | `false` (`true` in `.env.example`) | Add the demo data if the database is empty |
| `ADMIN_EMAIL`, `ADMIN_PASSWORD` | see the demo accounts | First admin account |

### Common problems

| Problem | Solution |
|---|---|
| "Cannot connect to the Docker daemon" | Open Docker Desktop and wait for "Engine running" |
| "WSL 2 installation is incomplete" | PowerShell as administrator: `wsl --install`, then restart |
| "running scripts is disabled on this system" | PowerShell: `Set-ExecutionPolicy -Scope CurrentUser RemoteSigned` |
| `ECONNREFUSED 127.0.0.1:27017` | MongoDB is not running |
| Port already in use | Close the other program or change the port in `docker-compose.yml` |

### Deployment target

The app is delivered as Docker containers, so it runs on any machine with Docker.

## 13. Final Documentation

**Purpose and features**: see sections [2](#2-project-overview) and [4](#4-core-functionalities). **Architecture**: section [7](#7-system-architecture). **Installation and configuration**: section [12](#12-deployment--execution). **API**: section [9](#9-api-scope).

### Screenshots

| Movie page | Login with validation |
|---|---|
| ![Movie page](docs/screenshots/02-movie-details.png) | ![Login](docs/screenshots/03-login.png) |

| Admin: movies | Admin: users |
|---|---|
| ![Admin movies](docs/screenshots/04-admin-movies.png) | ![Admin users](docs/screenshots/06-admin-users.png) |

| Admin: add movie | Mobile |
|---|---|
| <img src="docs/screenshots/05-admin-movie-form.png" alt="Add movie form" width="400"> | <img src="docs/screenshots/07-mobile.png" alt="Mobile view" width="250"> |

### User manual

1. **Find a movie**: search by title or director, choose a genre or change the order. Click a movie to open it.
2. **Create an account**: click *Sign up*. The password needs at least 8 characters, with a letter and a number.
3. **Write a review**: open a movie, choose the stars, write a comment if you want and click *Publish review*. You can edit or delete it later.
4. **Admin**: log in as admin and open *Admin panel*. The *Movies* tab adds, edits and deletes movies; the *Users* tab manages accounts.

### Limitations

- The login token is stored in `localStorage`, which is less safe than an `httpOnly` cookie.
- There is no password reset or email verification.
- Posters are saved on the server's disk, so the app runs on a single server.
- Movies are added by hand.
- The posters of the demo movies are loaded from Wikipedia, so they need an internet connection. Without it, the app shows a coloured placeholder.

### Future improvements

- Import movies and posters from an external API such as TMDB
- Watchlist and favourite movies
- Likes and replies on reviews
- Password reset by email

## License

[MIT](LICENSE). The movie posters belong to their owners and are only used for this university project.
