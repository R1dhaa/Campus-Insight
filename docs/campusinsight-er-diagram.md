# CampusInsight ER Diagram

This diagram is based on the database access in `CampusInsight.Api/Program.cs` and the mappings in `CampusInsight.Api/Data/CampusInsightContext.cs`. It shows only tables used by the current API workflows: `batches`, `students`, `academic_records`, `companies`, and `placements`. Internship and event participation tables exist in the full schema but are not accessed by current API workflows, so they are left out.

```mermaid
erDiagram
    BATCHES ||--o{ STUDENTS : contains
    STUDENTS ||--o{ ACADEMIC_RECORDS : has
    STUDENTS ||--o{ PLACEMENTS : receives
    COMPANIES o|--o{ PLACEMENTS : offers
    BATCHES {
        varchar batch_id PK
        varchar batch_name
        smallint admission_year
        smallint graduation_year
    }

    STUDENTS {
        uuid id PK
        varchar student_code UK
        varchar full_name
        varchar batch_label
        numeric official_cgpa
        smallint backlogs
        numeric attendance_pct
        varchar gender
        varchar batch_id FK
        timestamptz created_at
        timestamptz updated_at
        timestamptz archived_at
    }

    ACADEMIC_RECORDS {
        uuid id PK
        uuid student_id FK
        smallint semester
        numeric sgpa
        numeric cgpa
        timestamptz recorded_at
        timestamptz updated_at
    }

    COMPANIES {
        varchar company_code PK
        varchar company_name
        varchar industry
        varchar location
    }

    PLACEMENTS {
        varchar placement_code PK
        uuid student_id FK
        varchar company_code FK
        varchar status
        varchar job_role
        numeric salary_package_lpa
        date placement_date
    }

```

## Relationship notes

- A student belongs to zero or one batch; a batch can contain many students.
- A student can have multiple academic semester records. The database permits only one record for each student and semester.
- A student can have multiple placement records. Each placement belongs to one student and can optionally refer to a company.
- A company can be associated with multiple placements.
- The ER database schema allows multiple placements per student, although the current placement screen displays one placement summary per student.
