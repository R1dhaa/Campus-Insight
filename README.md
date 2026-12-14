# CampusInsight

CampusInsight is a React + TypeScript frontend with a local ASP.NET Core API and PostgreSQL database.

## Run the project

Start PostgreSQL and make sure the `campusinsight` database is available. The API reads its connection string from .NET User Secrets under `ConnectionStrings:CampusInsight`.

In one PowerShell window, start the API:

```powershell
cd CampusInsight.Api
dotnet run
```

The frontend currently expects the API at `http://localhost:5193`. In a second PowerShell window, start Vite:

```powershell
npm install
npm run dev
```

Open the Vite URL printed in the terminal, normally `http://localhost:5173`.

## Current database-backed features

- Student list, search, dashboard counts, and linked placement summary load from PostgreSQL.
- Student records can be created, edited, and archived. Archiving hides a student from active lists while preserving academic history.
- Semester SGPA records load from PostgreSQL and support create, edit, and delete operations. Cumulative CGPA is recalculated from semester SGPA values.
- Student CSV export uses the records currently loaded from the API.
- The browser does not connect directly to PostgreSQL; it calls the ASP.NET Core API.

The seed script is `database/campusinsight_er_seed.sql`. It imports the first 50 student rows and their linked source records. Some workbook fields are marked generated placeholders and are intentionally left blank or not imported. KEAM is excluded. Backlogs and attendance are blank when not present in the imported rows; the dashboard only uses values that exist.

This is a local Phase I prototype and has no authentication or role-based access yet. Keep it on the local machine and follow institutional privacy rules when using the real, pseudonymized student values. Do not expose the API to a network or deploy it with real student data until approved authentication and access controls are added.
