# Architecture Diagram

CampusFest is a browser application backed by an ASP.NET Core API and SQL Server. The diagrams summarize the deployed code boundaries and the dependencies visible in the repository.

## Application Architecture

<!-- mermaid-checked: no \n, no em-dash/en-dash, no {} in labels, subgraphs are id["label"], arrows are -->|"label"|, all subgraphs closed by end, ids unique -->
```mermaid
flowchart TD
    subgraph aClient["Client Layer"]
        aBrowser["Web browser"]
        aAngular["Angular 21 application"]
    end
    subgraph aApplication["Application Layer"]
        aApi["ASP.NET Core Web API"]
        aJwt["JWT bearer authentication"]
        aControllers["REST controllers"]
        aEf["Entity Framework Core"]
    end
    subgraph aData["Data Layer"]
        aSql[("SQL Server")]
    end

    aBrowser -->|"loads"| aAngular
    aAngular -->|"HTTP JSON"| aApi
    aApi -->|"validates protected requests"| aJwt
    aApi -->|"routes requests"| aControllers
    aControllers -->|"reads and writes"| aEf
    aEf -->|"SQL queries and transactions"| aSql
```

### Technology Stack Summary

| Layer | Technology | Version | Purpose |
|---|---|---|---|
| Browser UI | Angular | 21.2.x dependency range | Standalone pages, routing, forms, and API calls |
| Language | TypeScript | ~5.9.2 | Strictly typed frontend |
| API runtime | ASP.NET Core | .NET 10 target | HTTP endpoints and authorization |
| ORM/provider | EF Core SQL Server | 10.0.15 | Database mapping and persistence |
| Authentication | JWT bearer | 10.0.15 | Validate signed bearer tokens |
| Logging | Serilog.AspNetCore | 10.0.0 | Application and HTTP request logging |
| Database | SQL Server | Not pinned | Persistent application data |

### Data Storage & External Services

`FestDbContext` uses EF Core with SQL Server for Events, Students, and Registrations. There is no cache, message broker, or external service integration configured in the repository. SQL Server provides the `rowversion` concurrency token and transactional registration capacity checks.

### Key Architectural Decisions

- Controllers use dependency-injected `FestDbContext` directly; a separate repository or domain-service layer is not present.
- Angular pages delegate HTTP operations to core services and use functional guards and an interceptor.
- A unique database index and a serializable transaction protect registration integrity and capacity.

## Component Relationships

<!-- mermaid-checked: no \n, no em-dash/en-dash, no {} in labels, subgraphs are id["label"], arrows are -->|"label"|, all subgraphs closed by end, ids unique -->
```mermaid
flowchart LR
    subgraph cPresentation["Angular presentation"]
        cPublic["Public event page"]
        cLogin["Login page"]
        cStudent["Student registrations"]
        cAdmin["Admin dashboard and form"]
    end
    subgraph cFrontendCore["Angular core"]
        cAuthService["Auth service"]
        cEventService["Event service"]
        cRegistrationService["Registration service"]
        cGuards["Route guards"]
        cInterceptor["HTTP interceptor"]
    end
    subgraph cApi["ASP.NET Core controllers"]
        cAuthController["AuthController"]
        cEventsController["EventsController"]
        cEventsV2Controller["EventsV2Controller"]
        cRegistrationController["RegistrationsController"]
    end
    subgraph cData["Data access"]
        cContext["FestDbContext"]
        cEntities["Event, Student, Registration"]
    end
    subgraph cCrossCutting["Cross-cutting concerns"]
        cJwt["JWT bearer middleware"]
        cExceptions["Global exception handler"]
        cSerilog["Serilog request logging"]
    end

    cPublic -->|"loads availability"| cEventService
    cLogin -->|"authenticates"| cAuthService
    cStudent -->|"manages registrations"| cRegistrationService
    cAdmin -->|"manages events"| cEventService
    cAuthService -->|"login request"| cAuthController
    cEventService -->|"event requests"| cEventsController
    cEventService -->|"availability request"| cEventsV2Controller
    cRegistrationService -->|"registration requests"| cRegistrationController
    cAuthController -->|"queries"| cContext
    cEventsController -->|"queries and updates"| cContext
    cEventsV2Controller -->|"queries counts"| cContext
    cRegistrationController -->|"transactional writes"| cContext
    cContext -->|"maps"| cEntities
    cInterceptor -.->|"adds bearer token"| cApi
    cGuards -.->|"controls navigation"| cPresentation
    cJwt -.->|"protects endpoints"| cApi
    cExceptions -.->|"handles unhandled errors"| cApi
    cSerilog -.->|"logs HTTP requests"| cApi
```

### Component Inventory

| Component | Layer | Type | Responsibility |
|---|---|---|---|
| Events page | Frontend presentation | Standalone Angular page | Displays and filters public availability; starts student registrations |
| Login page | Frontend presentation | Standalone Angular page | Posts credentials and redirects by role |
| My Registrations page | Frontend presentation | Standalone Angular page | Lists and cancels the current student's registrations |
| Admin dashboard | Frontend presentation | Standalone Angular page | Shows event and registration statistics and manages events |
| Event form | Frontend presentation | Standalone Angular page | Creates and edits events with form validation and concurrency handling |
| Auth service | Frontend core | Angular service | Stores, decodes, and expires the session JWT |
| Event service | Frontend core | Angular service | Calls V1/V2 event endpoints and fetches all V1 pages |
| Registration service | Frontend core | Angular service | Calls registration and cancellation endpoints |
| Route guards | Frontend core | Functional guards | Redirect users based on session and role |
| HTTP interceptor | Frontend core | Functional interceptor | Attaches bearer tokens to backend requests and handles unauthorized responses |
| API controllers | Backend | ASP.NET Core controllers | Expose authentication, event, availability, and registration endpoints |
| FestDbContext | Backend data access | EF Core DbContext | Defines entity relationships, seed data, and the unique registration index |
| Global exception handler | Backend cross-cutting | ASP.NET Core exception handler | Logs unhandled exceptions and returns ProblemDetails |
| Serilog request logging | Backend cross-cutting | ASP.NET Core middleware | Logs HTTP requests |
