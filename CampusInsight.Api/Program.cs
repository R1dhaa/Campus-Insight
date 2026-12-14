using CampusInsight.Api.Data;
using Microsoft.EntityFrameworkCore;

var builder = WebApplication.CreateBuilder(args);

builder.Services.AddOpenApi();

var connectionString =
    builder.Configuration.GetConnectionString("CampusInsight")
    ?? throw new InvalidOperationException(
        "CampusInsight connection string is missing.");

builder.Services.AddDbContext<CampusInsightContext>(options =>
    options.UseNpgsql(connectionString));
builder.Services.AddCors(options =>
{
    options.AddPolicy("CampusInsightFrontend", policy =>
        policy.WithOrigins("http://localhost:5173", "http://127.0.0.1:5173")
            .AllowAnyHeader()
            .AllowAnyMethod());
});

var app = builder.Build();

if (app.Environment.IsDevelopment())
{
    app.MapOpenApi();
}

app.UseCors("CampusInsightFrontend");

app.MapGet("/api/db-check", async (CampusInsightContext db) =>
{
    var studentCount = await db.Students
        .CountAsync(student => student.ArchivedAt == null);

    return new
    {
        connected = true,
        activeStudents = studentCount
    };
});

app.MapGet("/api/students", async (CampusInsightContext db) =>
{
    return await db.Students
        .AsNoTracking()
        .Where(student => student.ArchivedAt == null)
        .OrderBy(student => student.FullName)
        .Select(student => new
        {
            id = student.StudentCode,
            studentCode = student.StudentCode,
            name = student.FullName,
            batch = student.BatchLabel,
            cgpa = student.OfficialCgpa ?? student.AcademicRecords
                .OrderByDescending(record => record.Semester)
                .Select(record => record.Cgpa)
                .FirstOrDefault(),
            officialCgpa = student.OfficialCgpa,
            backlogs = student.Backlogs,
            attendance = student.AttendancePct,
            status = student.Placements.Any(placement => placement.Status == "Placed") ? "Placed" : "In progress",
            gender = student.Gender,
            batchId = student.BatchId,
            placementStatus = student.Placements.Select(placement => placement.Status).FirstOrDefault(),
            placementCompany = student.Placements.Select(placement => placement.CompanyCodeNavigation == null ? null : placement.CompanyCodeNavigation.CompanyName).FirstOrDefault(),
            jobRole = student.Placements.Select(placement => placement.JobRole).FirstOrDefault(),
            packageLpa = student.Placements.Select(placement => placement.SalaryPackageLpa).FirstOrDefault()
        })
        .ToListAsync();
});

app.MapGet("/api/students/{studentCode}", async (string studentCode, CampusInsightContext db) =>
{
    var student = await db.Students
        .AsNoTracking()
        .Where(student => student.ArchivedAt == null && student.StudentCode == studentCode)
        .Select(student => new
        {
            id = student.Id,
            studentCode = student.StudentCode,
            name = student.FullName,
            batch = student.BatchLabel,
            cgpa = student.OfficialCgpa,
            backlogs = student.Backlogs,
            attendance = student.AttendancePct,
            gender = student.Gender,
            batchId = student.BatchId
        })
        .FirstOrDefaultAsync();

    return student is null ? Results.NotFound() : Results.Ok(student);
});

app.MapPost("/api/students", async (CreateStudentRequest request, CampusInsightContext db) =>
{
    var studentCode = request.StudentCode.Trim();
    var fullName = request.FullName.Trim();
    var batchLabel = request.BatchLabel.Trim();

    if (studentCode.Length == 0 || fullName.Length == 0 || batchLabel.Length == 0)
    {
        return Results.BadRequest("Student code, name, and batch are required.");
    }

    if (studentCode.Length > 32 || fullName.Length > 160 || batchLabel.Length > 32)
    {
        return Results.BadRequest("One or more values are longer than the database allows.");
    }

    if (request.OfficialCgpa is < 0 or > 10 || request.Backlogs is < 0 || request.AttendancePct is < 0 or > 100)
    {
        return Results.BadRequest("CGPA must be 0–10, backlogs cannot be negative, and attendance must be 0–100.");
    }

    if (await db.Students.AnyAsync(student => student.StudentCode == studentCode))
    {
        return Results.Conflict("A student with this student code already exists.");
    }

    if (request.BatchId is not null && !await db.Batches.AnyAsync(batch => batch.BatchId == request.BatchId))
    {
        return Results.BadRequest("The selected batch does not exist.");
    }

    var student = new CampusInsight.Api.Models.Student
    {
        StudentCode = studentCode,
        FullName = fullName,
        BatchLabel = batchLabel,
        Gender = request.Gender?.Trim(),
        BatchId = request.BatchId,
        OfficialCgpa = request.OfficialCgpa,
        Backlogs = request.Backlogs,
        AttendancePct = request.AttendancePct
    };

    db.Students.Add(student);
    await db.SaveChangesAsync();

    return Results.Created($"/api/students/{student.StudentCode}", new
    {
        id = student.Id,
        studentCode = student.StudentCode,
        name = student.FullName,
        batch = student.BatchLabel,
        cgpa = student.OfficialCgpa,
        backlogs = student.Backlogs,
        attendance = student.AttendancePct
    });
});

app.MapPut("/api/students/{studentCode}", async (string studentCode, UpdateStudentRequest request, CampusInsightContext db) =>
{
    var student = await db.Students.FirstOrDefaultAsync(student =>
        student.StudentCode == studentCode && student.ArchivedAt == null);

    if (student is null)
    {
        return Results.NotFound();
    }

    var fullName = request.FullName.Trim();
    var batchLabel = request.BatchLabel.Trim();
    if (fullName.Length == 0 || batchLabel.Length == 0)
    {
        return Results.BadRequest("Name and batch are required.");
    }

    if (fullName.Length > 160 || batchLabel.Length > 32)
    {
        return Results.BadRequest("Name or batch is longer than the database allows.");
    }

    if (request.OfficialCgpa is < 0 or > 10 || request.Backlogs is < 0 || request.AttendancePct is < 0 or > 100)
    {
        return Results.BadRequest("CGPA must be 0–10, backlogs cannot be negative, and attendance must be 0–100.");
    }

    if (request.BatchId is not null && !await db.Batches.AnyAsync(batch => batch.BatchId == request.BatchId))
    {
        return Results.BadRequest("The selected batch does not exist.");
    }

    student.FullName = fullName;
    student.BatchLabel = batchLabel;
    student.Gender = request.Gender?.Trim();
    student.BatchId = request.BatchId;
    student.OfficialCgpa = request.OfficialCgpa;
    student.Backlogs = request.Backlogs;
    student.AttendancePct = request.AttendancePct;
    student.UpdatedAt = DateTime.UtcNow;

    await db.SaveChangesAsync();
    return Results.NoContent();
});

app.MapDelete("/api/students/{studentCode}", async (string studentCode, CampusInsightContext db) =>
{
    var student = await db.Students.FirstOrDefaultAsync(student =>
        student.StudentCode == studentCode && student.ArchivedAt == null);

    if (student is null)
    {
        return Results.NotFound();
    }

    student.ArchivedAt = DateTime.UtcNow;
    student.UpdatedAt = DateTime.UtcNow;
    await db.SaveChangesAsync();
    return Results.NoContent();
});

app.MapPut("/api/placements/by-student/{studentCode}", async (string studentCode, UpdatePlacementRequest request, CampusInsightContext db) =>
{
    var student = await db.Students.FirstOrDefaultAsync(item =>
        item.StudentCode == studentCode && item.ArchivedAt == null);
    if (student is null) return Results.NotFound("Student not found.");

    var companyName = request.CompanyName?.Trim();
    var jobRole = request.JobRole?.Trim();
    var status = request.Status?.Trim();
    if (companyName?.Length > 160 || jobRole?.Length > 160 || status?.Length > 40)
        return Results.BadRequest("Placement values exceed the allowed length.");
    if (request.SalaryPackageLpa is < 0 or > 999999)
        return Results.BadRequest("Package must be a positive amount.");

    var placement = await db.Placements
        .Where(item => item.StudentId == student.Id)
        .OrderBy(item => item.PlacementDate)
        .FirstOrDefaultAsync();

    string? companyCode = null;
    if (!string.IsNullOrWhiteSpace(companyName))
    {
        var company = await db.Companies.FirstOrDefaultAsync(item => item.CompanyName.ToLower() == companyName.ToLower());
        if (company is null)
        {
            company = new CampusInsight.Api.Models.Company
            {
                CompanyCode = $"CO-{Guid.NewGuid():N}"[..25],
                CompanyName = companyName
            };
            db.Companies.Add(company);
        }
        companyCode = company.CompanyCode;
    }

    if (placement is null)
    {
        placement = new CampusInsight.Api.Models.Placement
        {
            PlacementCode = $"PL-{Guid.NewGuid():N}"[..25],
            StudentId = student.Id
        };
        db.Placements.Add(placement);
    }
    placement.CompanyCode = companyCode;
    placement.Status = status;
    placement.JobRole = string.IsNullOrWhiteSpace(jobRole) ? null : jobRole;
    placement.SalaryPackageLpa = request.SalaryPackageLpa;
    placement.PlacementDate = request.PlacementDate;
    await db.SaveChangesAsync();
    return Results.NoContent();
});

app.MapGet("/api/academic-records", async (CampusInsightContext db) =>
{
    return await db.AcademicRecords
        .AsNoTracking()
        .Where(record => record.Student.ArchivedAt == null)
        .OrderBy(record => record.Student.StudentCode)
        .ThenBy(record => record.Semester)
        .Select(record => new
        {
            id = record.Id,
            studentId = record.Student.StudentCode,
            semester = record.Semester,
            sgpa = record.Sgpa
        })
        .ToListAsync();
});

app.MapPost("/api/academic-records", async (CreateAcademicRecordRequest request, CampusInsightContext db) =>
{
    if (request.Semester is < 1 or > 8 || request.Sgpa is < 0 or > 10)
    {
        return Results.BadRequest("Semester must be 1–8 and SGPA must be 0–10.");
    }

    var student = await db.Students.FirstOrDefaultAsync(item =>
        item.StudentCode == request.StudentCode && item.ArchivedAt == null);
    if (student is null)
    {
        return Results.NotFound("Student not found.");
    }

    if (await db.AcademicRecords.AnyAsync(record =>
        record.StudentId == student.Id && record.Semester == request.Semester))
    {
        return Results.Conflict("That student already has a record for this semester.");
    }

    var record = new CampusInsight.Api.Models.AcademicRecord
    {
        StudentId = student.Id,
        Semester = request.Semester,
        Sgpa = request.Sgpa,
        Cgpa = null
    };

    db.AcademicRecords.Add(record);
    await db.SaveChangesAsync();
    await RefreshCumulativeCgpa(student.Id, db);
    return Results.Created($"/api/academic-records/{record.Id}", new
    {
        id = record.Id,
        studentId = student.StudentCode,
        semester = record.Semester,
        sgpa = record.Sgpa
    });
});

app.MapPut("/api/academic-records/{id:guid}", async (Guid id, UpdateAcademicRecordRequest request, CampusInsightContext db) =>
{
    if (request.Sgpa is < 0 or > 10)
    {
        return Results.BadRequest("SGPA must be 0–10.");
    }

    var record = await db.AcademicRecords.FirstOrDefaultAsync(item => item.Id == id);
    if (record is null)
    {
        return Results.NotFound();
    }

    record.Sgpa = request.Sgpa;
    record.UpdatedAt = DateTime.UtcNow;
    await db.SaveChangesAsync();
    await RefreshCumulativeCgpa(record.StudentId, db);
    return Results.NoContent();
});

app.MapDelete("/api/academic-records/{id:guid}", async (Guid id, CampusInsightContext db) =>
{
    var record = await db.AcademicRecords.FirstOrDefaultAsync(item => item.Id == id);
    if (record is null)
    {
        return Results.NotFound();
    }

    var studentId = record.StudentId;
    db.AcademicRecords.Remove(record);
    await db.SaveChangesAsync();
    await RefreshCumulativeCgpa(studentId, db);
    return Results.NoContent();
});

static async Task RefreshCumulativeCgpa(Guid studentId, CampusInsightContext db)
{
    var records = await db.AcademicRecords
        .Where(record => record.StudentId == studentId)
        .OrderBy(record => record.Semester)
        .ToListAsync();

    decimal total = 0;
    for (var index = 0; index < records.Count; index++)
    {
        total += records[index].Sgpa;
        records[index].Cgpa = Math.Round(total / (index + 1), 2, MidpointRounding.AwayFromZero);
        records[index].UpdatedAt = DateTime.UtcNow;
    }

    await db.SaveChangesAsync();
}

app.Run();

public sealed record CreateStudentRequest(
    string StudentCode,
    string FullName,
    string BatchLabel,
    string? Gender,
    string? BatchId,
    decimal? OfficialCgpa,
    short? Backlogs,
    decimal? AttendancePct);

public sealed record UpdateStudentRequest(
    string FullName,
    string BatchLabel,
    string? Gender,
    string? BatchId,
    decimal? OfficialCgpa,
    short? Backlogs,
    decimal? AttendancePct);

public sealed record CreateAcademicRecordRequest(string StudentCode, short Semester, decimal Sgpa);

public sealed record UpdateAcademicRecordRequest(decimal Sgpa);

public sealed record UpdatePlacementRequest(string? Status, string? CompanyName, string? JobRole, decimal? SalaryPackageLpa, DateOnly? PlacementDate);

