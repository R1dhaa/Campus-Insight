-- CampusInsight Phase I core records: students + semester grades
-- Draft only. Review with the guide and apply through EF Core migrations.

CREATE TABLE students (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    student_code varchar(32) NOT NULL UNIQUE, -- maps to workbook Student_ID
    full_name varchar(160) NOT NULL,          -- pseudonymized workbook Student_Name
    batch_label varchar(32) NOT NULL,         -- preserve workbook Batch value
    official_cgpa numeric(4, 2) CHECK (official_cgpa IS NULL OR official_cgpa BETWEEN 0 AND 10),
    backlogs smallint CHECK (backlogs IS NULL OR backlogs >= 0),
    attendance_pct numeric(5, 2) CHECK (attendance_pct IS NULL OR attendance_pct BETWEEN 0 AND 100),
    created_at timestamptz NOT NULL DEFAULT now(),
    updated_at timestamptz NOT NULL DEFAULT now(),
    archived_at timestamptz
);

CREATE INDEX ix_students_batch ON students (batch_label)
    WHERE archived_at IS NULL;
CREATE INDEX ix_students_name ON students (lower(full_name))
    WHERE archived_at IS NULL;

CREATE TABLE academic_records (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    student_id uuid NOT NULL REFERENCES students(id) ON DELETE RESTRICT,
    semester smallint NOT NULL CHECK (semester BETWEEN 1 AND 8),
    sgpa numeric(4, 2) NOT NULL CHECK (sgpa BETWEEN 0 AND 10),
    recorded_at timestamptz NOT NULL DEFAULT now(),
    updated_at timestamptz NOT NULL DEFAULT now(),
    UNIQUE (student_id, semester)
);

CREATE INDEX ix_academic_records_student_semester
    ON academic_records (student_id, semester DESC);

-- CGPA, backlogs, and attendance are workbook-level student values, so store
-- each once on students. One non-empty S1_SGPA..S6_SGPA cell becomes one row.
-- Confirm the institutional CGPA and attendance definitions before migration.
-- Do not store demographic or other sensitive source fields unless authorized
-- and needed; design dedicated child tables for event/internship/placement
-- records once their source granularity and retention rules are confirmed.
