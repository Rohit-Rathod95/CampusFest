# CampusFest

CampusFest is a college event management system with an ASP.NET Core Web API, a SQL Server database, and a standalone Angular application. Students can discover events and manage their registrations; administrators can review event activity and maintain the event calendar.

## 1. Project overview

The solution is organized as one .NET 10 API project and one Angular 21 frontend:

- `CampusFest.Api` exposes the REST API, validates JWT bearer tokens, enforces Admin and Student roles, and uses EF Core with SQL Server.
- `campusfest-ui` provides the responsive browser interface and calls the API at `http://localhost:5050`.

The API's local launch profile uses `http://localhost:5050`; the Angular development server uses `http://localhost:4200`.

## 2. Problem statement

Campus event information and sign-ups are often spread across separate channels, making it difficult for students to find events and for organizers to track attendance against capacity. CampusFest provides a shared event calendar, authenticated registration management, and an admin interface backed by one event and registration store.

## 3. Key features

- Browse events with category filters, text search, event dates and venues, and live registered-seat availability.
- Sign in with an Admin or Student account using a JWT.
- Register for an event, view personal registrations, and cancel a registration.
- View admin statistics based on the V2 event availability response.
- Create, edit, and delete events from the admin dashboard.
- Retrieve all admin events by following the V1 API's fixed-size pagination.
- Preserve SQL Server `RowVersion` values during edits and surface concurrency conflicts.
- Show loading, empty, validation, and API error states in the Angular UI.

The API enforces authorization; hiding or guarding frontend routes is only a usability measure and is not a replacement for server-side checks.

## 4. Technology stack

| Area | Technology |
|---|---|
| Backend | ASP.NET Core Web API, .NET 10 |
| Data access | Entity Framework Core SQL Server provider 10.0.15 |
| Database | Microsoft SQL Server |
| Authentication | JWT bearer authentication |
| Logging and errors | Serilog.AspNetCore 10.0.0, ASP.NET Core exception handling and ProblemDetails |
| API description | ASP.NET Core OpenAPI and Scalar.AspNetCore 3.5.0 |
| Frontend | Angular 21 standalone components, TypeScript ~5.9.2, RxJS 7.8 |
| Frontend tests | Angular CLI unit-test builder with Vitest |
| Package manager | npm 11.11.0, recorded in `campusfest-ui/package.json` |

The repository does not pin a SQL Server release or a Node.js version. Use a SQL Server version supported by EF Core 10 and a Node.js version supported by the installed Angular CLI.

## 5. System architecture

The browser UI communicates with the API over HTTP using JSON. The API applies authentication and authorization, uses EF Core for persistence, and stores application data in SQL Server. No cache, message broker, or external service integration is configured in this repository.

<!-- mermaid-checked: no \n, no em-dash/en-dash, no {} in labels, subgraphs are id["label"], arrows are -->|"label"|, all subgraphs closed by end, ids unique -->
```mermaid
flowchart TD
    subgraph rClient["Client"]
        rBrowser["Web browser"]
        rAngular["Angular 21 application"]
    end
    subgraph rApiLayer["API"]
        rApi["ASP.NET Core Web API"]
        rJwt["JWT bearer authentication"]
        rControllers["REST controllers"]
        rEf["Entity Framework Core"]
    end
    subgraph rStorage["Database"]
        rSql[("SQL Server")]
    end

    rBrowser -->|"loads"| rAngular
    rAngular -->|"HTTP JSON"| rApi
    rApi -->|"authenticates protected requests"| rJwt
    rApi -->|"routes requests"| rControllers
    rControllers -->|"reads and writes"| rEf
    rEf -->|"SQL queries and transactions"| rSql
```

### Technology stack summary

| Layer | Technology | Version | Purpose |
|---|---|---|---|
| Browser UI | Angular | 21.2.x dependency range | Standalone pages, routing, forms, and API calls |
| Language | TypeScript | ~5.9.2 | Strictly typed frontend |
| API runtime | ASP.NET Core | .NET 10 target | HTTP endpoints and authorization |
| ORM/provider | EF Core SQL Server | 10.0.15 | Database mapping, migrations, queries, and transactions |
| Authentication | JWT bearer | Microsoft.AspNetCore.Authentication.JwtBearer 10.0.15 | Validate signed bearer tokens |
| Logging | Serilog.AspNetCore | 10.0.0 | Application and HTTP request logging |
| Database | SQL Server | Not pinned | Persistent event, student, and registration data |

### Data storage and external services

`FestDbContext` maps Events, Students, and Registrations to SQL Server. The initial EF Core migration creates those tables, their foreign keys, the unique event/student registration index, and seed records. SQL Server's `rowversion` column is used for event-update concurrency. The application has no configured cache, message broker, email service, or third-party API.

### Key architectural decisions

- ASP.NET Core controllers use dependency-injected `FestDbContext` directly; there is no separate repository or domain-service layer in the current API.
- The frontend separates page components from core API/authentication services and uses Angular functional route guards and an HTTP interceptor.
- Registration capacity is checked inside a serializable database transaction and duplicate event/student pairs are additionally prevented by a unique database index.

## 6. Backend and frontend folder structure

```text
CampusFest/
|-- CampusFest.slnx
|-- CampusFest.Api/
|   |-- Controllers/
|   |-- Data/
|   |-- Dtos/
|   |-- Migrations/
|   |-- Middleware/
|   |-- Models/
|   |-- Program.cs
|   |-- appsettings.json
|   `-- Properties/launchSettings.json
`-- campusfest-ui/
    |-- public/
    |-- src/
    |   |-- app/
    |   |   |-- components/
    |   |   |-- core/
    |   |   |   |-- config/
    |   |   |   |-- guards/
    |   |   |   |-- interceptors/
    |   |   |   `-- services/
    |   |   |-- models/
    |   |   `-- pages/
    |   `-- styles.css
    |-- angular.json
    |-- package.json
    `-- tsconfig.json
```

The Angular pages are `events`, `login`, `my-registrations`, `admin-dashboard`, and `event-form`. Shared UI components are in `components/navbar` and `components/toast-container`. The API contains `AuthController`, `EventsController`, `EventsV2Controller`, and `RegistrationsController`.

## 7. Database schema and ER diagram

The EF Core initial migration defines three tables:

- **Students**: `Id` primary key, `Name`, `Email`, `Password`, and `Role`.
- **Events**: `Id` primary key, `Title`, `Category`, `Venue`, `StartsAt`, `Capacity`, and SQL Server `RowVersion`.
- **Registrations**: `Id` primary key, `EventId` and `StudentId` foreign keys, and `RegisteredAt`. The pair `(EventId, StudentId)` has a unique index.

Each event and each student can have many registrations. The migration configures cascading deletes from Events and Students to Registrations.

<!-- mermaid-checked: no \n, no em-dash/en-dash, no {} in labels, subgraphs are id["label"], arrows are -->|"label"|, all subgraphs closed by end, ids unique -->
```mermaid
flowchart TD
    subgraph eEntities["Database entities"]
        eStudent["Student<br/>PK Id<br/>Name, Email, Password, Role"]
        eEvent["Event<br/>PK Id<br/>Title, Category, Venue<br/>StartsAt, Capacity, RowVersion"]
        eRegistration["Registration<br/>PK Id<br/>FK EventId, StudentId<br/>RegisteredAt<br/>Unique EventId and StudentId"]
    end

    eStudent -->|"one to many"| eRegistration
    eEvent -->|"one to many"| eRegistration
```

## 8. API endpoints

Base URL for the local API: `http://localhost:5050`. `Public` means no authenticated role is required. Authentication failures generally return `401`; authenticated callers without the required role receive `403`. Unhandled exceptions use the global `500` ProblemDetails response described below.

| Method and route | Authorization | Successful response | Other implemented responses |
|---|---|---|---|
| `POST /api/auth/login` | Public | `200 OK` with `{ "token": "..." }` | `401 Unauthorized` for invalid credentials |
| `GET /api/events?category=&page=` | Public | `200 OK` with one page of events | `400 Bad Request` for an invalid page |
| `GET /api/events/{id}` | Public | `200 OK` with an event, including `rowVersion` | `404 Not Found` |
| `POST /api/events` | Admin | `201 Created` with the created event | `400`, `401`, `403` |
| `PUT /api/events/{id}` | Admin | `204 No Content` | `400`, `401`, `403`, `404`, `409 Conflict` |
| `DELETE /api/events/{id}` | Admin | `204 No Content` | `401`, `403`, `404` |
| `GET /api/v2/events` | Public | `200 OK` with registered counts and seats left | `500` on an unhandled server error |
| `POST /api/events/{id}/registrations` | Student | `201 Created` with the registration | `401`, `403`, `404`, `409` |
| `GET /api/students/me/registrations` | Student | `200 OK` with the current student's registrations | `401`, `403` |
| `DELETE /api/events/{id}/registrations` | Student | `204 No Content` | `401`, `403`, `404` |

Event writes are validated by the request DTO: title is required and limited to 100 characters, category and venue are required, and capacity must be from 1 through 5,000. Event update requests must also include the current eight-byte `rowVersion`. The V1 event list has a fixed page size of 10; it does not expose a page-size parameter or total-count metadata.

## 9. JWT authentication and role-based authorization

1. The client posts an email and password to `POST /api/auth/login`.
2. The API looks up the seeded Student record and returns a signed JWT when the credentials match.
3. The token contains the user's identifier, name, and role. Tokens expire after one hour.
4. Angular decodes the claims for display and client-side routing, stores the token in `sessionStorage`, and attaches it as a Bearer token only to requests sent to the configured backend origin.
5. ASP.NET Core validates token signature, issuer, audience, and expiration. Admin and Student controller/endpoint authorization is enforced by the API.

Angular guards redirect users to suitable pages but do not grant access to API operations. The backend remains the authorization boundary.

## 10. Optimistic concurrency with SQL Server RowVersion

`Event.RowVersion` is configured with `[Timestamp]` and is stored as a SQL Server `rowversion`. Event reads serialize the byte array as a Base64 JSON value. The edit screen first retrieves the current event and sends that same value unchanged in the `rowVersion` field of the `PUT` request.

The API rejects a missing or invalid-length row version with `400`. If the supplied value no longer matches the database value, or EF Core detects a concurrent update, the API returns `409 Conflict`. The admin UI can reload the latest event before retrying.

## 11. Registration capacity and duplicate prevention

The registration endpoint runs the event lookup, duplicate check, capacity count, and insert inside a SQL Server serializable transaction. It rejects a missing event with `404`, an existing event/student registration with `409`, and a full event with `409`. SQL Server unique-key violations are also translated to a duplicate-registration conflict.

The database has a unique index on `(EventId, StudentId)` as a second line of duplicate protection. `GET /api/v2/events` calculates each event's registered count and `SeatsLeft`; the frontend reloads that data after a registration attempt.

## 12. Serilog and global exception handling

`Program.cs` configures Serilog from application configuration and enables ASP.NET Core request logging with `UseSerilogRequestLogging()`. The global `GlobalExceptionHandler` logs unhandled exceptions, returns `500 Internal Server Error` with an ASP.NET Core `ProblemDetails` body, and includes a trace ID. Expected validation, not-found, authorization, and conflict conditions are returned explicitly by controllers.

## 13. Prerequisites and local installation

- .NET 10 SDK.
- A running SQL Server instance and permission to create/update the CampusFest database.
- Node.js compatible with Angular 21 and npm 11. The repository records npm `11.11.0` as its package manager.
- Git.

Clone the repository, configure the database connection and JWT signing key as described in sections 14 and 15, apply the database migration, then start the API and frontend using the commands below.

## 14. SQL Server configuration and EF Core migrations

The API reads the connection string from `ConnectionStrings:FestDb`. Put machine-specific connection details in .NET User Secrets rather than committing them to `appsettings.json`:

```powershell
dotnet user-secrets set "ConnectionStrings:FestDb" "Server=localhost;Database=CampusFest;Trusted_Connection=True;TrustServerCertificate=True;" --project CampusFest.Api
```

Adjust the server, authentication mode, and connection-string options for your SQL Server installation. The command above is an example for a local Windows SQL Server using integrated authentication.

The project references EF Core 10.0.15. If the `dotnet ef` command is not installed, install the matching tool:

```powershell
dotnet tool install --global dotnet-ef --version 10.0.15
```

Restore the solution, apply the committed initial migration, and then run the API:

```powershell
dotnet restore CampusFest.slnx
dotnet ef database update --project CampusFest.Api --startup-project CampusFest.Api
dotnet run --project CampusFest.Api --launch-profile CampusFest.Api
```

The launch profile binds to `http://localhost:5050`. In Development, OpenAPI is available at `http://localhost:5050/openapi/v1.json` and Scalar at `http://localhost:5050/scalar/v1`.

## 15. JWT secret configuration with .NET User Secrets

The API requires `Jwt:Key` and fails at startup if it is missing. `CampusFest.Api.csproj` already has a `UserSecretsId`, so no initialization step is needed. Store a unique, randomly generated key of at least 32 bytes in the local User Secrets store:

```powershell
dotnet user-secrets set "Jwt:Key" "<replace-with-a-random-key-of-at-least-32-bytes>" --project CampusFest.Api
```

`Jwt:Issuer` and `Jwt:Audience` are read from configuration and must match the values used when issuing and validating tokens. Do not commit the signing key, database password, or other credentials; do not use a development signing key in production.

## 16. Angular setup and execution

From the repository root:

```powershell
Set-Location campusfest-ui
npm ci
npm start
```

Open `http://localhost:4200`. The frontend API base URL is centralized in `src/app/core/config/api.config.ts`; the API CORS policy currently allows `http://localhost:4200`. If either local origin changes, update the corresponding frontend and backend configuration.

Build the production frontend with:

```powershell
npm run build
```

## 17. Demo accounts

EF Core seed data currently defines one Admin and two Student accounts, and the initial migration includes those seed records. The API currently compares the seeded password field directly, and the values are stored as plaintext in source-controlled seed data. For security, usable passwords are not repeated in this README. Treat the seeded accounts as disposable local-development data only; replace the authentication design and credentials before any shared or production deployment.

## 18. Screenshots

No screenshots are currently committed. Replace these placeholders with real captures from a running instance before publishing the portfolio:

![Public events page screenshot placeholder](docs/screenshots/public-events.png)

![Student registrations page screenshot placeholder](docs/screenshots/student-registrations.png)

![Admin dashboard screenshot placeholder](docs/screenshots/admin-dashboard.png)

## 19. Testing

Run the Angular unit tests from the frontend directory:

```powershell
npm test -- --watch=false
```

The frontend test target uses Vitest. The repository currently contains a small Angular app spec; no separate .NET test project is present. Build the API solution with:

```powershell
dotnet build CampusFest.slnx
```

For manual API verification, use the Development Scalar page after the API is configured and running. Do not treat frontend route guards as a substitute for testing server-side authorization.

## 20. Known limitations and future improvements

- Student passwords are stored and compared as plaintext; use a password-hashing identity provider such as ASP.NET Core Identity before deployment.
- There is no public account-registration, password-reset, refresh-token, or account-management API.
- The V1 event endpoint has fixed-size pagination without total-count metadata; the admin client retrieves pages until a short page is returned.
- Event categories are strings in the API and database. The current UI's category filters are Tech, Cultural, and Sports.
- The API depends on SQL Server for `rowversion`, serializable transaction behavior, and SQL-specific duplicate/deadlock handling.
- There are no automated .NET tests or committed screenshots in the current repository.
- Production deployment, hosting, and public URLs are not configured here.

Potential follow-up work includes password hashing and account lifecycle management, API integration tests, explicit pagination metadata, and production deployment configuration.
