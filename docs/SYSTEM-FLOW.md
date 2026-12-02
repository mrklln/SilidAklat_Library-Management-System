# SilidAklat Library Management System --- System Flow Documentation

> Purpose: Explain the main modules, user journeys, backend processing,
> database behavior, and deployment flow of SilidAklat.
>
> This document describes the project workflow based on the current
> repository structure and the implementation discussed by the
> development team. If code behavior changes, update this document
> together with the feature.

## 1. System Overview

SilidAklat is a full-stack Library Management System with two main user
roles:

-   **Member** --- browses the catalog, requests to borrow books, tracks
    loans, views fines, and manages their profile.
-   **Admin** --- manages books and members, reviews borrowing requests,
    handles returns, and reviews reports and system settings.

### Main technologies

  -----------------------------------------------------------------------
  Layer                   Technology              Responsibility
  ----------------------- ----------------------- -----------------------
  Frontend                React 19 + Vite         User interface and page
                                                  routing

  Styling                 Tailwind CSS v4         Layout and visual
                                                  styling

  Client state            Zustand                 Shared application
                                                  state, including
                                                  authentication and
                                                  domain data

  HTTP communication      Axios/API service       Sends requests from the
                          modules                 frontend to the backend

  Backend                 Node.js + Express       API routes, validation,
                                                  authentication, and
                                                  business rules

  Authentication          JSON Web Token (JWT)    Identifies the
                                                  signed-in user on
                                                  protected API requests

  Local database          SQLite                  Stores data when
                                                  running locally/offline

  Production database     PostgreSQL (Neon)       Stores live application
                                                  data

  Frontend hosting        Vercel                  Hosts the production
                                                  frontend

  Backend hosting         Render                  Runs the production
                                                  Express API
  -----------------------------------------------------------------------

## 2. High-Level Architecture

The frontend does not normally access the database directly. It calls an
API module, which sends an HTTP request to the Express backend. The
backend validates the request, applies the business rules, reads or
writes the database, and returns JSON.

``` mermaid
flowchart TD
    U[Member or Admin] --> UI[React Frontend]
    UI --> API[Axios API Modules]
    API --> AUTH[Express API and JWT Middleware]
    AUTH --> ROUTES[Backend Route Handlers]
    ROUTES --> DBLAYER[Database Helper Layer]
    DBLAYER --> SQLITE[(SQLite - Local)]
    DBLAYER --> PG[(PostgreSQL / Neon - Production)]
    ROUTES --> API
    API --> UI
    UI --> U
```

### Important separation

-   React components display information and collect user actions.
-   Zustand stores hold shared frontend state and call the API layer.
-   API modules define the HTTP requests.
-   Express routes enforce server-side rules.
-   The database helper layer selects the configured database and
    performs queries.
-   The database is the persistent source of truth. Frontend state
    should be refreshed or updated from successful API responses.

## 3. Roles and Access

### Public visitor

A visitor can access public pages such as the landing page, login,
registration, public book browsing, About, and Contact pages, subject to
the routes configured in the app.

### Member

A member can access the member portal after signing in. Main member
activities include:

1.  View the member dashboard.
2.  Browse and search books.
3.  Open a book's details.
4.  Select a borrowing duration and submit a request.
5.  View personal loan records and their statuses.
6.  Return a borrowed book through the available return action.
7.  Review saved fines, estimated overdue fines, and payment status.
8.  Update profile details and password.

### Admin

An admin can access the admin portal. Main admin activities include:

1.  View dashboard statistics.
2.  Add, edit, and remove books.
3.  View and manage member accounts.
4.  Review pending borrowing requests.
5.  Approve or reject requests.
6.  Process book returns where permitted.
7.  Review reports and configure system settings, including loan-period
    and fine settings.
8.  Manage their own profile.

The backend must enforce role restrictions. Hiding a button in React is
not a substitute for checking the user's role on the server.

## 4. Authentication Flow

``` mermaid
sequenceDiagram
    actor User
    participant UI as React Login Page
    participant API as Auth API
    participant Server as Express Auth Route
    participant DB as Database

    User->>UI: Enter email and password
    UI->>API: Submit login request
    API->>Server: POST /api/auth/login
    Server->>DB: Find account
    DB-->>Server: Account record
    Server->>Server: Verify password
    Server-->>UI: JWT and user information
    UI->>UI: Store authentication state
    UI-->>User: Open role-appropriate portal
```

### Protected requests

1.  The frontend keeps the authentication state for the signed-in user.
2.  API requests to protected endpoints include the JWT in the
    `Authorization: Bearer <token>` header.
3.  `authenticateToken` verifies the token and identifies the user.
4.  Role-protected routes additionally check whether the user is an
    admin or member.
5.  If authentication or authorization fails, the backend returns an
    appropriate HTTP error instead of performing the operation.

### Related API routes

-   `POST /api/auth/register` --- register a member.
-   `POST /api/auth/login` --- sign in and receive authentication
    information.
-   `GET /api/auth/me` --- verify the current authenticated user.

## 5. Book Catalog and Book Management

### Member browsing flow

1.  The member opens Browse Books.
2.  The frontend requests the catalog from the books API.
3.  The backend reads book records and returns them as JSON.
4.  The member can search or filter the returned catalog.
5.  The member opens a book's details to review its information and
    availability.
6.  If copies are available, the member can submit a borrowing request.

### Admin book-management flow

1.  The admin opens Manage Books.
2.  The frontend requests the current book list.
3.  The admin adds a new book or edits/deletes an existing record.
4.  The frontend sends the corresponding API request.
5.  The backend checks admin authorization and validates the operation.
6.  The database is updated.
7.  The frontend refreshes or updates the displayed catalog after
    success.

### Related API routes

-   `GET /api/books` --- list/search books.
-   `POST /api/books` --- add a book (admin).
-   `PUT /api/books/:id` --- edit a book (admin).
-   `DELETE /api/books/:id` --- delete a book (admin).

## 6. Borrowing Request and Approval Flow

A borrowing request is a two-stage process: the member submits a
request, then an admin reviews it.

``` mermaid
flowchart TD
    A[Member opens book details] --> B{Copies available?}
    B -- No --> C[Request cannot proceed]
    B -- Yes --> D[Member selects duration]
    D --> E[Submit borrowing request]
    E --> F[Backend validates member, book, and duration]
    F --> G[Create loan with Pending status]
    G --> H[Admin opens Borrow Requests]
    H --> I{Admin decision}
    I -- Reject --> J[Loan status becomes Rejected]
    I -- Approve --> K[Loan status becomes Borrowed]
    K --> L[Calculate due date from approval date and selected days]
    L --> M[Member sees updated loan]
```

### Member-selected borrowing duration

The current borrowing-duration feature supports these choices:

-   3 days
-   7 days
-   10 days
-   14 days

The selected value is sent with the borrowing request as `borrow_days`
(the frontend may use camelCase internally, while the API/database uses
snake_case).

The backend validates the requested duration against the allowed values.
It should not trust a duration merely because the frontend dropdown
offers it.

### Approval behavior

1.  A member submits a request.
2.  The backend creates a loan with `Pending` status and stores the
    selected `borrow_days`.
3.  The admin sees the pending request.
4.  If rejected, the loan is marked `Rejected`.
5.  If approved, the loan status changes to `Borrowed`.
6.  At approval, the backend calculates the due date using the approval
    time plus the selected number of days.
7.  The member's loan list/dashboard should reflect the updated loan
    after the frontend refreshes its data.

**Important:** The due date is based on the approval date, not
necessarily the date the member first submitted the request.

### Related API routes

-   `POST /api/loans` --- create a borrowing request (member).
-   `GET /api/loans` --- retrieve loans, with filters such as user or
    status.
-   `PATCH /api/loans/:id` --- admin approves or rejects a request.

## 7. Loan Status Lifecycle

The main loan statuses used by the borrowing workflow are:

  -----------------------------------------------------------------------
  Status                              Meaning
  ----------------------------------- -----------------------------------
  `Pending`                           The member has requested the book;
                                      admin review is pending.

  `Borrowed`                          The request was approved and the
                                      book is currently on loan.

  `Returned`                          The book has been returned.

  `Rejected`                          The admin rejected the borrowing
                                      request.
  -----------------------------------------------------------------------

A loan should move through the appropriate transitions. For example, a
pending request should not be treated as an active borrowed loan, and an
estimated overdue fine should only be calculated for an active
`Borrowed` loan.

## 8. Returning Books

1.  The member or authorized admin triggers the return operation,
    depending on the available screen and permissions.
2.  The frontend sends a return request for the loan.
3.  The backend authenticates the user and checks that the loan exists
    and can be returned.
4.  The backend compares the return time with the loan's due date.
5.  If the loan is overdue, the backend calculates the saved fine using
    the configured fine-per-day setting and the overdue-day calculation.
6.  The loan is updated to `Returned`, and the return timestamp and fine
    information are stored.
7.  The frontend reloads the loan/fine information and displays the
    updated result.

### Related API route

-   `PATCH /api/loans/:id/return` --- return a loan and calculate any
    applicable fine.

## 9. Fines and Payments

The system has two related fine calculations.

### A. Estimated fine for an active overdue loan

An estimated fine is shown while a loan is still `Borrowed` and its due
date has passed.

The current default fine rate is **₱5 per overdue day**, configurable
through the system settings.

Conceptually:

``` text
overdueDays = whole days elapsed after the due date
estimatedFine = overdueDays × finePerDay
estimatedTotal = sum of estimatedFine for the member's overdue borrowed loans
```

The backend's fines-list endpoint:

1.  Finds saved fines for the authenticated member.
2.  Finds the member's active loans with `Borrowed` status.
3.  Calculates overdue days for each active loan.
4.  Includes only loans whose overdue-day count is greater than zero in
    the estimated-fines list.
5.  Returns saved totals, estimated fines, and the estimated total.

### B. Saved fine after return

When an overdue loan is returned, the backend calculates and stores the
fine on the loan record. This becomes a saved fine rather than only an
estimate.

### Fine payment flow

1.  The member opens the fines area.
2.  The frontend requests the member's fines.
3.  The backend returns saved fines, payment information, and estimated
    overdue fines.
4.  A saved fine can be paid only when its loan is `Returned`.
5.  The backend checks ownership/role, confirms that the fine is
    positive, and prevents duplicate payment records.
6.  A successful payment is recorded in `fine_payments`.
7.  The frontend refreshes the fines list and displays the updated
    payment state.

**Important distinction:** An estimated fine for a currently borrowed
book is not the same as a saved fine payment record. The payment
endpoint only accepts fines for returned loans.

### Related API routes

-   `GET /api/fines` --- retrieve the authenticated member's saved and
    estimated fines.
-   `POST /api/fines/:loanId/pay` --- record payment for an eligible
    returned-loan fine.

## 10. Member and Admin Data

### Member management

The admin can view member accounts and perform permitted
account-management actions, such as changing a user's role.

### Profile management

An authenticated user can update their own profile and password through
the user API.

### Related API routes

-   `GET /api/users` --- list users (admin).
-   `PATCH /api/users/:id` --- update a user's role (admin).
-   `PATCH /api/users/me` --- update the current user's profile.
-   `PATCH /api/users/me/password` --- change the current user's
    password.

## 11. Reports and System Settings

The admin reports area retrieves summary information from the backend.
The settings functionality controls business values used by the system,
such as:

-   Default loan period.
-   Fine amount per overdue day.

When a setting is changed, the frontend sends the update to the backend.
The backend validates and persists the setting. The relevant loan/fine
logic reads the configured value rather than relying only on a
hard-coded frontend value.

### Related API routes

-   `GET /api/reports` --- retrieve admin statistics/reports.
-   `PATCH /api/reports/settings` --- update supported system settings.

## 12. Database and Local-versus-Live Behavior

The backend uses a database helper layer so route handlers can work with
the configured database.

### Local development

-   The local backend uses the SQLite database file
    `server/library.sqlite`.
-   The frontend runs on Vite, normally at `http://localhost:5173`.
-   The backend runs on port `5000`.
-   The Vite development proxy forwards `/api` requests to the local
    backend.
-   Local database changes do not automatically change the production
    database.

### Production

-   The frontend is hosted on Vercel.
-   The backend is hosted on Render.
-   The live backend connects to the Neon PostgreSQL database using the
    server-side `DATABASE_URL` environment variable.
-   The frontend sends API requests to the deployed backend using its
    production API URL configuration.

### Why local and production data are separate

The local SQLite file and production PostgreSQL database are separate
data stores. A book, loan, fine, or user change made locally will not
appear on the live site unless the corresponding application behavior is
deployed and the operation is performed against the production system.

Never put database URLs, passwords, JWT secrets, or other environment
secrets in source code or documentation.

## 13. Frontend-to-Backend Request Pattern

A typical operation follows this sequence:

1.  A user clicks a button or submits a form in a React page.
2.  The page calls a Zustand store action or API helper.
3.  The API helper sends an HTTP request to `/api/...`.
4.  In local development, Vite proxies the request to `localhost:5000`.
    In production, the configured API URL points to the Render service.
5.  Express matches the request to a route handler.
6.  Authentication middleware verifies the JWT when required.
7.  The route validates inputs and permissions.
8.  The route reads or writes data through the database helper.
9.  Express returns a JSON response and an HTTP status code.
10. The frontend updates its Zustand/local component state and renders
    the result.

## 14. Deployment Flow

``` mermaid
flowchart TD
    DEV[Developer changes code locally] --> GIT[Commit and push to GitHub]
    GIT --> VERCEL[Vercel builds and hosts frontend]
    GIT --> RENDER[Render deploys backend]
    RENDER --> NEON[(Neon PostgreSQL)]
    USER[Browser] --> VERCEL
    VERCEL --> RENDER
    RENDER --> NEON
```

### Current deployment arrangement

-   **GitHub** stores the project source code.
-   **Vercel** hosts the React/Vite frontend.
-   **Render** runs the Express backend.
-   **Neon** hosts the live PostgreSQL database.

The Render service has previously been configured for manual deployment.
When Auto-Deploy is disabled, pushing a new commit to GitHub does not by
itself update the Render service; an authorized user must trigger a
deployment of the intended commit in Render.

A frontend deployment and a backend deployment are separate. If a change
affects both the frontend and backend, verify that both deployed
versions are compatible.

## 15. Main Project Areas

The repository is organized around these responsibilities:

  -----------------------------------------------------------------------
  Path                                Responsibility
  ----------------------------------- -----------------------------------
  `src/pages/`                        Page-level screens

  `src/pages/admin/`                  Admin portal pages

  `src/pages/member/`                 Member portal pages

  `src/api/`                          Frontend API request helpers

  `src/store/`                        Zustand state and actions

  `src/components/`                   Reusable interface components

  `server/server.js`                  Express application entry point

  `server/routes/`                    Backend API route handlers

  `server/middleware/`                Authentication and authorization
                                      middleware

  `server/db.js`                      Database initialization,
                                      schema/migrations, and query
                                      helpers

  `vite.config.js`                    Vite development configuration and
                                      local API proxy

  `DEPLOYMENT.md`                     Hosting and deployment instructions
  -----------------------------------------------------------------------

## 16. Key Business Rules to Remember

1.  Only authenticated users can access protected member/admin
    operations.
2.  Admin-only operations must be checked by backend authorization.
3.  Members can request books; requests remain pending until an admin
    decision.
4.  Borrowing durations are limited to **3, 7, 10, or 14 days**.
5.  The due date is calculated when the request is approved.
6.  Only active `Borrowed` loans are considered for estimated overdue
    fines.
7.  A saved fine is calculated when an overdue loan is returned.
8.  The current default fine rate is **₱5 per overdue day**, unless
    changed in settings.
9.  A fine payment is recorded against a returned loan; duplicate
    payment is prevented.
10. Local SQLite data and live Neon PostgreSQL data are separate.

## 17. Review and Testing Checklist

Use this checklist when reviewing the system or preparing for a
demonstration.

### Authentication and access

-   [ ] A visitor can open public pages.
-   [ ] A member can register and log in.
-   [ ] An admin can log in.
-   [ ] A member cannot access admin-only backend operations.
-   [ ] An unauthenticated request to a protected endpoint is rejected.

### Books

-   [ ] Members can browse and search books.
-   [ ] Availability is shown consistently with the database.
-   [ ] Admin can add, edit, and delete books.

### Borrowing

-   [ ] Member can select 3, 7, 10, or 14 days.
-   [ ] Backend rejects unsupported borrowing durations.
-   [ ] A new request is stored as `Pending`.
-   [ ] Admin can approve or reject a pending request.
-   [ ] Approval sets the loan to `Borrowed` and calculates the correct
    due date.
-   [ ] The member can see the updated loan.

### Returns and fines

-   [ ] A loan that is not overdue does not receive an overdue fine.
-   [ ] An overdue borrowed loan appears in estimated fines.
-   [ ] Estimated fine uses the configured daily rate.
-   [ ] Returning an overdue book saves the fine.
-   [ ] A returned fine can be paid.
-   [ ] Duplicate payment is prevented.
-   [ ] The member sees the updated fine/payment state.

### Data and deployment

-   [ ] Local operations use the local SQLite database.
-   [ ] Production operations use the configured Neon PostgreSQL
    database.
-   [ ] Frontend API requests target the correct backend environment.
-   [ ] Frontend and backend deployments are both checked after related
    code changes.

## 18. Quick API Reference

  --------------------------------------------------------------------------
  Method                  Endpoint                   Purpose
  ----------------------- -------------------------- -----------------------
  `GET`                   `/api/health`              Backend health check

  `POST`                  `/api/auth/register`       Register member

  `POST`                  `/api/auth/login`          Login

  `GET`                   `/api/auth/me`             Verify current user

  `GET`                   `/api/books`               List/search books

  `POST`                  `/api/books`               Add book (admin)

  `PUT`                   `/api/books/:id`           Edit book (admin)

  `DELETE`                `/api/books/:id`           Delete book (admin)

  `GET`                   `/api/loans`               List loans

  `POST`                  `/api/loans`               Submit borrowing
                                                     request

  `PATCH`                 `/api/loans/:id`           Approve/reject request
                                                     (admin)

  `PATCH`                 `/api/loans/:id/return`    Return a book

  `GET`                   `/api/fines`               List saved and
                                                     estimated fines

  `POST`                  `/api/fines/:loanId/pay`   Pay an eligible
                                                     returned-loan fine

  `GET`                   `/api/users`               List users (admin)

  `PATCH`                 `/api/users/:id`           Change role (admin)

  `PATCH`                 `/api/users/me`            Update own profile

  `PATCH`                 `/api/users/me/password`   Change own password

  `POST`                  `/api/messages`            Submit contact message

  `GET`                   `/api/reports`             Admin
                                                     reports/statistics

  `PATCH`                 `/api/reports/settings`    Update system settings
  --------------------------------------------------------------------------

------------------------------------------------------------------------

**For reviewers:** Start with Sections 2--3 for the overall architecture
and roles, then follow Sections 4--9 for the main user workflows.
Sections 12--14 explain how the system runs locally and in production.
