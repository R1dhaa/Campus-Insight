# CampusInsight Phase I: System and database design

## Current system

```mermaid
flowchart LR
  UI[React + TypeScript + Vite] -->|HTTP JSON on localhost| API[ASP.NET Core Web API]
  API --> EF[Entity Framework Core]
  EF --> DB[(PostgreSQL: campusinsight)]
```

The React app calls the local API. The API uses the connection string named `CampusInsight` from .NET User Secrets, so PostgreSQL credentials are not placed in frontend code. The development API currently listens at `http://localhost:5193`; Vite normally listens at `http://localhost:5173`.

## Database-backed functionality

- Student list, dashboard summary, search, and placement summary load through `GET /api/students`.
- Student create and update use `POST /api/students` and `PUT /api/students/{studentCode}`.
- Student delete is a soft archive through `DELETE /api/students/{studentCode}`; academic history stays in the database.
- Semester grades load through `GET /api/academic-records` and support create, update, and delete.
- Cumulative CGPA is recalculated from semester SGPA values after a grade is added, changed, or deleted.
- Student CSV export uses the API data currently shown in the UI.

The API does not yet implement login, roles, audit logging, pagination, placement CRUD, or event/internship CRUD. Keep this prototype local; do not expose it to a network or use it as a deployed service with real student data until the institution approves the data workflow and authentication/access controls are added.

## Database structure and imported data

The full schema and seed import are in `database/campusinsight_er_seed.sql`. The earlier `database/phase1_week1_2.sql` is only the initial two-table draft. The seed script imports the first 50 Student rows and related batch, company, placement, academic, and internship rows from the supplied ER workbook, while excluding rows marked as generated placeholders.

The workbook notes mark email, date of birth, phone, KEAM, placement dates, company industry/location, event rows, and several internship fields as generated. The import leaves those out or blank. Names in the student records are changed for privacy, but the values are real; treat the data as sensitive. Backlogs and attendance were not included in the imported ER student rows, so those fields remain blank. The dashboard at-risk count uses fields that are actually present and should be treated as a provisional indicator.

The core tables are:

- `students`: stable internal UUID, unique student code, name, batch, and optional profile values.
- `batches`: batch code and admission/graduation years.
- `academic_records`: one row per student per semester, with SGPA and cumulative CGPA.
- `companies` and `placements`: company names and student placement outcomes.
- `internships`: source organization and role values; generated date/status details remain blank.
- `event_participations`: created but empty because event rows in the workbook are generated placeholders.

## API routes currently implemented

| Method | Route | Purpose |
| --- | --- | --- |
| GET | `/api/db-check` | Check database connection and active student count |
| GET | `/api/students` | List active students |
| GET | `/api/students/{studentCode}` | Read one active student |
| POST | `/api/students` | Create a student |
| PUT | `/api/students/{studentCode}` | Update a student |
| DELETE | `/api/students/{studentCode}` | Archive a student |
| GET | `/api/academic-records` | List active students' semester records |
| POST | `/api/academic-records` | Add an SGPA record |
| PUT | `/api/academic-records/{id}` | Update an SGPA record |
| DELETE | `/api/academic-records/{id}` | Delete an incorrect SGPA record |

## Remaining work

1. Restart the API and Vite app and check the student and academic screens load from PostgreSQL.
2. Try student and academic create, update, and archive/delete actions with approved test records; confirm the values persist after a refresh.
3. Add API endpoints and UI workflows for the remaining approved placement, internship, and event records if the project requires them.
4. Confirm the institution's access policy, add authentication/authorization and audit logging, and only then consider deployment with real student data.
