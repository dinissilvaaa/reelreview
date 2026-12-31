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

### Permissions by role

A logged-in user has one role, `user` or `admin`. The API checks the permissions on every request; hiding a button in the interface is only for convenience.

| Operation | Visitor | User | Admin |
|---|---|---|---|
| Browse, search and read reviews | Yes | Yes | Yes |
| Register an account | Yes, always with the role `user` | - | - |
| Write a review | No (401) | One per movie | One per movie |
| Edit a review | No (401) | Only their own | Only their own (403 for the others) |
| Delete a review | No (401) | Only their own | Any review (moderation) |
| Add, edit and delete movies | No (401) | No (403) | Yes |
| List users | No (401) | No (403) | Yes, never with passwords |
| Change a role | No (401) | No (403) | Any account except their own (400) |
| Delete an account | No (401) | No (403), not even their own | Any account except their own (400) |

### Limitations of each operation

**Editing reviews**

- Only the author can change the stars or the comment. An admin cannot rewrite what somebody else wrote.
- The movie and the author of a review can never be changed.
- There is no time limit to edit and the previous versions are not kept.

**Moderation**

- Reviews are published immediately. There is no approval queue and no "report" button.
- The only moderation action is deleting the review. It is permanent: there is no undo, no recorded reason and no message to the author.
- After a review is deleted, its author can write a new one for the same movie. To stop a user completely, the admin has to delete the account.

**Accounts and administrators**

- Registration always creates a normal user, even if the request contains a `role`. Only an admin can promote someone.
- An admin cannot delete their own account or change their own role. The ids are compared as ObjectIds, so writing the id in upper case does not avoid the rule.
- All admins have the same power: an admin can demote or delete another admin.
- Because of the rule above, the admin who makes the change always remains. The one exception is two admins demoting or deleting each other at exactly the same moment, which is not prevented. The role would then have to be fixed directly in the database.
- A new role, or the deletion of the account, applies from the next request, even if the token has not expired.
- Deleting an account also deletes its reviews and updates the affected ratings. Movies added by a deleted admin stay in the catalogue.
- Nobody can change their username, email or password in the application, and users cannot delete their own account.

### Wireframes of the main pages

![Wireframes](docs/mockups.png)

## 5. Non-Functional Requirements

| Requirement | How it is met |
|---|---|
| Language | TypeScript in strict mode, frontend and backend |
| Readable, maintainable code | Backend split into routes, controllers and models; small React components; linter (oxlint) |
| Input validation | In the form, again in the API, and in the Mongoose schemas |
| Error handling | `try/catch` in the async controllers, one central error handler, correct HTTP status codes, clear messages in the UI |
| Responsive UI | Tailwind CSS, from phones (2 columns and a menu button) to desktop (6 columns) |
| Basic security | Passwords hashed with bcrypt, JWT, role checks, Helmet, CORS, login rate limit, verified image uploads, database only reachable inside Docker, secrets kept in `.env` |
| Data consistency | The average rating stays correct when several people review the same movie at the same time |
| Docker support | `docker compose up --build` starts the database, the API and the web app |
| GitHub repository | https://github.com/dinissilvaaa/reelreview |
| Documentation | This README, the report and a Postman collection in [`docs/`](docs/) |

## 6. Technology Stack

| Layer | Technology |
|---|---|
| Frontend | React 19, Vite, Tailwind CSS, React Router, Axios |
| Backend | Node.js 24, Express 5, JWT, Multer (file uploads), sharp (image verification) |
| Database | MongoDB 8 with Mongoose |
| Testing | Vitest, Supertest, React Testing Library, Puppeteer, Postman |
| DevOps | Docker, Docker Compose, nginx |

## 7. System Architecture

```mermaid
flowchart LR
    U["Browser<br/>React SPA"]
    subgraph HOST["Host computer"]
        P1(["host port 8080"])
        P2(["host port 5000"])
        subgraph DOCKER["Docker Compose"]
            subgraph WEB["network: web"]
                N["frontend<br/>nginx<br/>container port 80"]
            end
            B["backend<br/>Express API<br/>container port 5000<br/>(in both networks)"]
            subgraph DB["network: database (internal)"]
                M["mongo<br/>MongoDB<br/>container port 27017<br/>not published"]
            end
            V1[("volume uploads-data<br/>/app/uploads")]
            V2[("volume mongo-data<br/>/data/db")]
        end
    end
    U -- "HTTP" --> P1 --> N
    U -. "Postman, direct API tests" .-> P2 --> B
    N -- "/api, /uploads" --> B
    B -- "Mongoose" --> M
    B --> V1
    M --> V2
```

- **Frontend**: a single-page application. React Router switches pages without reloading, and Axios calls the API.
- **Backend**: a REST API that exchanges JSON. Each request goes through a route, then middleware (login, role, upload), then a controller that uses the models.
- **Database**: three MongoDB collections: `users`, `movies` and `reviews`.
- **Authentication**: after login the API returns a JWT that is valid for 7 days. The frontend stores it in `localStorage` and sends it in the `Authorization: Bearer <token>` header. The API loads the user on every protected request, so role changes apply immediately.
- **Deployment**: three Docker containers (MongoDB, API, nginx with the built frontend).

### Containers, ports, networks and volumes

A container port only exists inside Docker. It can be opened from the computer only when `docker-compose.yml` publishes it on a host port.

| Container | Container port | Host port | Networks | Volume |
|---|---|---|---|---|
| `frontend` (nginx) | 80 | 8080 | `web` | - |
| `backend` (Express) | 5000 | 5000 | `web`, `database` | `uploads-data` in `/app/uploads` |
| `mongo` (MongoDB) | 27017 | not published | `database` | `mongo-data` in `/data/db` |

- nginx listens on port **80 inside the container**. The application is opened on port **8080 of the host** (`"8080:80"` means host:container).
- Inside Docker, the containers find each other by service name: nginx calls `http://backend:5000` and the API calls `mongodb://mongo:27017`.
- MongoDB runs without a password. That is why its port is not published and it is only in the `database` network, which is `internal` and shared only with the API.
- The volumes keep the data when the containers are deleted and created again. Only `docker compose down -v` removes them.

### Example: the path of a review

What happens when a logged-in user gives 4 stars to a movie and clicks *Publish review*:

```mermaid
sequenceDiagram
    actor U as User
    participant R as React<br/>ReviewForm, MovieDetailsPage
    participant N as nginx
    participant A as Middleware<br/>protect, validateObjectId
    participant C as reviewController<br/>createReview
    participant M as MongoDB

    U->>R: 4 stars, Publish review
    R->>R: Validate the form
    R->>N: POST /api/movies/:movieId/reviews + JWT
    N->>A: Forward to backend:5000
    A->>M: Find the user of the token
    M-->>A: User and role
    Note over A: No valid token: 401. Invalid movie id: 400
    A->>C: req.user
    C->>C: Validate rating and comment (400)
    C->>M: Does the movie exist? (404) Already reviewed? (409)
    C->>M: Insert the review
    Note over M: Unique index movie + user
    C->>M: Increase ratingVersion
    C->>M: Calculate average and count from the reviews
    C->>M: Save them only if ratingVersion is the same
    Note over C,M: If it changed, calculate again
    C-->>R: 201 and the new review
    R->>N: GET the movie and its reviews again
    N-->>R: New average and review list
    R-->>U: "Your review has been published"
```

| Step | File | What it does |
|---|---|---|
| 1 | `frontend/src/components/ReviewForm.tsx` | Checks that the stars were chosen and calls `onSubmit` |
| 2 | `frontend/src/pages/MovieDetailsPage.tsx`, `api/reviewApi.ts` | `handleCreate` calls `createReview`, which sends the request; Axios adds the token |
| 3 | `frontend/nginx.conf` | Forwards `/api/` to the backend (in development, the Vite server does this) |
| 4 | `backend/src/routes/movieRoutes.ts` | Chooses the middleware and the controller for the URL |
| 5 | `backend/src/middleware/auth.ts` | `protect` verifies the JWT and loads the user from the database |
| 6 | `backend/src/controllers/reviewController.ts` | `createReview` validates the data and inserts the review |
| 7 | `backend/src/utils/movieStats.ts` | `updateMovieRating` updates `averageRating` and `reviewCount` |
| 8 | `backend/src/middleware/errorHandler.ts` | If any step fails, turns the error into a status code and a JSON message |

### Technical solutions and their limitations

**Ratings with concurrent requests** (`movieStats.ts`, `reviewController.ts`). The average is calculated with an aggregation and then saved in the movie. These are two operations, so a second review could arrive between them and an old result could be saved last. Each movie now has an internal counter, `ratingVersion`:

1. After every review change, the counter goes up (atomic `$inc`).
2. The average and the count are calculated from the reviews.
3. The result is saved only if the counter still has the same value. If not, the calculation is repeated.

Reviews are edited and deleted with single atomic operations (`findOneAndUpdate`, `findOneAndDelete`), so two requests to delete the same review return 200 and 404. If the movie or the account is deleted while a review is being saved, the review is removed again.

*Limitations*: for a few milliseconds after a review is saved, other visitors can still see the old average. If the server stops exactly between saving a review and updating the average, the value stays old until the next review change of that movie. A MongoDB transaction would avoid this, but it needs a replica set, and this project uses a single MongoDB server.

**Protection of administrators** (`userController.ts`, `ids.ts`). An ObjectId can be written in upper or lower case. The old text comparison (`===`) could be avoided by changing the case of the id in the URL. Both ids are now converted to `ObjectId` before they are compared. *Limitations*: see [section 4](#limitations-of-each-operation).

**Image uploads** (`upload.ts`, `posterImage.ts`). The MIME type is written by the client and proves nothing. The file stays in memory and is saved only after these checks:

| Check | Limit |
|---|---|
| File size and number | 2 MB, one file |
| Form data | 20 fields, 10 KB each |
| First bytes (signature) | Must be a real JPG, PNG, WEBP or GIF and match the declared type |
| Width and height | 100 to 5000 pixels |
| Total pixels, all frames of an animation | 25 million |
| Full decoding with `sharp` | Damaged or incomplete images are rejected |

The image is then encoded again, and only this new copy is saved. Hidden data after the image and metadata such as GPS are lost on purpose. The file name and the extension are chosen by the server. *Limitations*: JPG and WEBP lose a little quality, what the picture shows is not checked, there is no antivirus, and a poster given as an external URL is not downloaded or verified.

**Database access** (`docker-compose.yml`). The database port used to be open on the host although MongoDB has no password. It is no longer published, and the container is only in the internal `database` network. *Limitation*: MongoDB still has no user and password, so anyone who controls the backend container can read the database. A public deployment should also turn on MongoDB authentication.

The tests of these solutions are in [section 11](#11-testing).

### Folder structure

```
reelreview/
├── backend/
│   ├── src/
│   │   ├── config/        environment variables, database connection
│   │   ├── models/        User, Movie, Review
│   │   ├── controllers/   logic of each endpoint
│   │   ├── routes/        URL -> controller
│   │   ├── middleware/    auth, errors, upload, rate limit
│   │   ├── utils/         validation, JWT, average rating, poster verification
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
├── docker-compose.yml
└── docker-compose.dev.yml optional: only the database, for development
```

## 8. Data Model

```mermaid
erDiagram
    USER ||--o{ REVIEW : "writes (user)"
    MOVIE ||--o{ REVIEW : "receives (movie)"
    USER |o--o{ MOVIE : "adds (createdBy)"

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
        number ratingVersion "internal"
        ObjectId createdBy "reference to USER, optional"
    }
    REVIEW {
        ObjectId _id
        ObjectId movie "reference to MOVIE"
        ObjectId user "reference to USER"
        number rating "1 to 5"
        string comment "optional"
    }
```

All documents also have `createdAt` and `updatedAt`. A unique index on `movie` + `user` guarantees one review per user per movie. `averageRating` and `reviewCount` are recalculated every time a review is created, edited or deleted, so the movie list can be sorted without reading all the reviews. `ratingVersion` is only used to calculate them safely (see [section 7](#technical-solutions-and-their-limitations)) and is never sent to the client.

### Relationships

| Field | Relationship | Meaning |
|---|---|---|
| `REVIEW.user` | One user, many reviews | Who wrote the review |
| `REVIEW.movie` | One movie, many reviews | Which movie it is about |
| `MOVIE.createdBy` | One admin, many movies | Which admin added the movie |

### References are not foreign keys

`user`, `movie` and `createdBy` only store the `_id` of another document. In a relational database, a foreign key is enforced by the database: it refuses an id that does not exist and can delete the related rows (`ON DELETE CASCADE`). MongoDB does neither. The `ref` option in the Mongoose schema only tells `populate()` which collection to read; it does not check that the document exists.

The rules are therefore implemented in the API:

| Situation | What the API does |
|---|---|
| Review of a movie that does not exist | Checks the movie first and returns 404 |
| Movie deleted | Deletes its reviews |
| User deleted | Deletes their reviews and recalculates the ratings |
| Admin who added movies is deleted | The movies stay, and `createdBy` keeps an id that no longer exists |

*Limitation*: these rules only work for changes made through the API. Someone who edits the database by hand can create a review without a movie. These steps are also not one transaction, so a server failure in the middle of a deletion can leave it incomplete.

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

For `POST /movies` and `PUT /movies/:id`, the optional file `poster` (multipart/form-data) must follow the [upload rules](#technical-solutions-and-their-limitations); otherwise the API returns 400.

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
| Backend (unit and API) | Vitest, Supertest, in-memory MongoDB | `backend/tests` | 81 |
| Frontend (unit and components) | Vitest, React Testing Library | `frontend/src/**/*.test.ts(x)` | 18 |
| End-to-end, in a real browser | Puppeteer | `e2e/smoke-test.cjs` | 14 checks |
| Manual API tests | Postman | `docs/` | 33 requests |

The tests need Node.js 24 (see [section 12](#nodejs-version)).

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

### Verification of the technical solutions

All 81 backend tests, 18 frontend tests and 14 browser checks pass. 12 of the new backend tests fail with the previous version of the code, which shows that they really detect the problems.

| Solution | Test | Result |
|---|---|---|
| Ratings | A second review is saved while the first average is being calculated | Average 3 and 2 reviews, not the outdated 5 and 1 |
| Ratings | 20 reviews at once, then 5 added, 10 edited and 10 deleted at once | Average and count match the 15 reviews left |
| Ratings | Two requests delete the same review | 200 and 404 |
| Ratings | Movie deleted while a review is being saved | 404 and no review left behind |
| Administrators | Own id in upper case, to change the role or delete the account | 400, account unchanged |
| Administrators | Id of another admin in upper case | 200, the rule only blocks the own account |
| Permissions | Admin edits another user's review | 403 |
| Permissions | User deletes another user's review | 403 |
| Uploads | Real JPG, PNG, WEBP, GIF and animated GIF | 201 |
| Uploads | HTML or SVG sent as `image/png` | 400 |
| Uploads | JPG declared as PNG, damaged file, incomplete image | 400 |
| Uploads | Image with hidden code and metadata | 201, both removed from the saved file |
| Uploads | 50 x 50, 5001 x 100 or 6000 x 6000 pixels, more than 2 MB | 400 |
| Uploads | Any rejected upload | No movie created, no file left on the disk |

The Docker configuration can be checked with `docker compose ps`: the `mongo` line must show `27017/tcp` without an address such as `0.0.0.0:27017->`.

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

#### Node.js version

Install [Node.js](https://nodejs.org/) **24 (LTS), version 24.15 or newer**. Check it with `node --version`. The Docker images also use Node.js 24.

Version 20.19 can start the API, but it cannot run all the testing tools:

| Tool | Used for | Node.js versions it accepts |
|---|---|---|
| Vitest 5 | Backend and frontend tests | 22.12+, 24 or 26+ |
| jsdom 31 | Frontend tests | 22.22.2+, 24.15+ or 26+ |
| puppeteer-core 25 | Browser test | 22.12+ |

The version is also declared in `.nvmrc` (for `nvm use`) and in the `engines` field of each `package.json`, so `npm install` shows a warning with a different version.

#### Database

You also need MongoDB. Choose one:

- [MongoDB Community Server](https://www.mongodb.com/try/download/community) on your PC.
- A free [MongoDB Atlas](https://www.mongodb.com/atlas) cluster (put its connection string in `MONGO_URI`).
- Only the database in Docker. The normal `docker-compose.yml` does not open port 27017, so use the development file, which opens it only for your own computer:
  ```bash
  docker compose -f docker-compose.yml -f docker-compose.dev.yml up -d mongo
  ```

#### Start the application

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
| `ECONNREFUSED 127.0.0.1:27017` | MongoDB is not running, or it runs in Docker without `docker-compose.dev.yml` |
| `EBADENGINE Unsupported engine` | Install Node.js 24.15 or newer |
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
- MongoDB has no password; it is protected only by the internal Docker network.
- Moderation is limited to deleting reviews, and there is no history of admin actions.
- The limits of each operation are in [section 4](#limitations-of-each-operation) and those of each technical solution in [section 7](#technical-solutions-and-their-limitations).
- The posters of the demo movies are loaded from Wikipedia, so they need an internet connection. Without it, the app shows a coloured placeholder.

### Future improvements

- Import movies and posters from an external API such as TMDB
- Watchlist and favourite movies
- Likes and replies on reviews
- Password reset by email

## License

[MIT](LICENSE). The movie posters belong to their owners and are only used for this university project.
