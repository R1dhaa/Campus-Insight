using System;
using System.Collections.Generic;
using CampusInsight.Api.Models;
using Microsoft.EntityFrameworkCore;

namespace CampusInsight.Api.Data;

public partial class CampusInsightContext : DbContext
{
    public CampusInsightContext(DbContextOptions<CampusInsightContext> options)
        : base(options)
    {
    }

    public virtual DbSet<AcademicRecord> AcademicRecords { get; set; }

    public virtual DbSet<Batch> Batches { get; set; }

    public virtual DbSet<Company> Companies { get; set; }

    public virtual DbSet<EventParticipation> EventParticipations { get; set; }

    public virtual DbSet<Internship> Internships { get; set; }

    public virtual DbSet<Placement> Placements { get; set; }

    public virtual DbSet<Student> Students { get; set; }

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        modelBuilder.Entity<AcademicRecord>(entity =>
        {
            entity.HasKey(e => e.Id).HasName("academic_records_pkey");

            entity.ToTable("academic_records");

            entity.HasIndex(e => new { e.StudentId, e.Semester }, "academic_records_student_id_semester_key").IsUnique();

            entity.Property(e => e.Id)
                .HasDefaultValueSql("gen_random_uuid()")
                .HasColumnName("id");
            entity.Property(e => e.Cgpa)
                .HasPrecision(4, 2)
                .HasColumnName("cgpa");
            entity.Property(e => e.RecordedAt)
                .HasDefaultValueSql("now()")
                .HasColumnName("recorded_at");
            entity.Property(e => e.Semester).HasColumnName("semester");
            entity.Property(e => e.Sgpa)
                .HasPrecision(4, 2)
                .HasColumnName("sgpa");
            entity.Property(e => e.StudentId).HasColumnName("student_id");
            entity.Property(e => e.UpdatedAt)
                .HasDefaultValueSql("now()")
                .HasColumnName("updated_at");

            entity.HasOne(d => d.Student).WithMany(p => p.AcademicRecords)
                .HasForeignKey(d => d.StudentId)
                .OnDelete(DeleteBehavior.Restrict)
                .HasConstraintName("academic_records_student_id_fkey");
        });

        modelBuilder.Entity<Batch>(entity =>
        {
            entity.HasKey(e => e.BatchId).HasName("batches_pkey");

            entity.ToTable("batches");

            entity.Property(e => e.BatchId)
                .HasMaxLength(32)
                .HasColumnName("batch_id");
            entity.Property(e => e.AdmissionYear).HasColumnName("admission_year");
            entity.Property(e => e.BatchName)
                .HasMaxLength(32)
                .HasColumnName("batch_name");
            entity.Property(e => e.GraduationYear).HasColumnName("graduation_year");
        });

        modelBuilder.Entity<Company>(entity =>
        {
            entity.HasKey(e => e.CompanyCode).HasName("companies_pkey");

            entity.ToTable("companies");

            entity.Property(e => e.CompanyCode)
                .HasMaxLength(32)
                .HasColumnName("company_code");
            entity.Property(e => e.CompanyName)
                .HasMaxLength(160)
                .HasColumnName("company_name");
            entity.Property(e => e.Industry)
                .HasMaxLength(120)
                .HasColumnName("industry");
            entity.Property(e => e.Location)
                .HasMaxLength(160)
                .HasColumnName("location");
        });

        modelBuilder.Entity<EventParticipation>(entity =>
        {
            entity.HasKey(e => e.ParticipationCode).HasName("event_participations_pkey");

            entity.ToTable("event_participations");

            entity.Property(e => e.ParticipationCode)
                .HasMaxLength(32)
                .HasColumnName("participation_code");
            entity.Property(e => e.EventDate).HasColumnName("event_date");
            entity.Property(e => e.EventDescription).HasColumnName("event_description");
            entity.Property(e => e.EventName)
                .HasMaxLength(160)
                .HasColumnName("event_name");
            entity.Property(e => e.EventType)
                .HasMaxLength(80)
                .HasColumnName("event_type");
            entity.Property(e => e.StudentId).HasColumnName("student_id");

            entity.HasOne(d => d.Student).WithMany(p => p.EventParticipations)
                .HasForeignKey(d => d.StudentId)
                .OnDelete(DeleteBehavior.Restrict)
                .HasConstraintName("event_participations_student_id_fkey");
        });

        modelBuilder.Entity<Internship>(entity =>
        {
            entity.HasKey(e => e.InternshipCode).HasName("internships_pkey");

            entity.ToTable("internships");

            entity.Property(e => e.InternshipCode)
                .HasMaxLength(32)
                .HasColumnName("internship_code");
            entity.Property(e => e.DurationWeeks).HasColumnName("duration_weeks");
            entity.Property(e => e.EndDate).HasColumnName("end_date");
            entity.Property(e => e.Organization)
                .HasMaxLength(160)
                .HasColumnName("organization");
            entity.Property(e => e.Role)
                .HasMaxLength(160)
                .HasColumnName("role");
            entity.Property(e => e.StartDate).HasColumnName("start_date");
            entity.Property(e => e.Status)
                .HasMaxLength(40)
                .HasColumnName("status");
            entity.Property(e => e.StudentId).HasColumnName("student_id");

            entity.HasOne(d => d.Student).WithMany(p => p.Internships)
                .HasForeignKey(d => d.StudentId)
                .OnDelete(DeleteBehavior.Restrict)
                .HasConstraintName("internships_student_id_fkey");
        });

        modelBuilder.Entity<Placement>(entity =>
        {
            entity.HasKey(e => e.PlacementCode).HasName("placements_pkey");

            entity.ToTable("placements");

            entity.Property(e => e.PlacementCode)
                .HasMaxLength(32)
                .HasColumnName("placement_code");
            entity.Property(e => e.CompanyCode)
                .HasMaxLength(32)
                .HasColumnName("company_code");
            entity.Property(e => e.JobRole)
                .HasMaxLength(160)
                .HasColumnName("job_role");
            entity.Property(e => e.PlacementDate).HasColumnName("placement_date");
            entity.Property(e => e.SalaryPackageLpa)
                .HasPrecision(8, 2)
                .HasColumnName("salary_package_lpa");
            entity.Property(e => e.Status)
                .HasMaxLength(40)
                .HasColumnName("status");
            entity.Property(e => e.StudentId).HasColumnName("student_id");

            entity.HasOne(d => d.CompanyCodeNavigation).WithMany(p => p.Placements)
                .HasForeignKey(d => d.CompanyCode)
                .HasConstraintName("placements_company_code_fkey");

            entity.HasOne(d => d.Student).WithMany(p => p.Placements)
                .HasForeignKey(d => d.StudentId)
                .OnDelete(DeleteBehavior.Restrict)
                .HasConstraintName("placements_student_id_fkey");
        });

        modelBuilder.Entity<Student>(entity =>
        {
            entity.HasKey(e => e.Id).HasName("students_pkey");

            entity.ToTable("students");

            entity.HasIndex(e => e.StudentCode, "students_student_code_key").IsUnique();

            entity.Property(e => e.Id)
                .HasDefaultValueSql("gen_random_uuid()")
                .HasColumnName("id");
            entity.Property(e => e.ArchivedAt).HasColumnName("archived_at");
            entity.Property(e => e.AttendancePct)
                .HasPrecision(5, 2)
                .HasColumnName("attendance_pct");
            entity.Property(e => e.Backlogs).HasColumnName("backlogs");
            entity.Property(e => e.BatchId)
                .HasMaxLength(32)
                .HasColumnName("batch_id");
            entity.Property(e => e.BatchLabel)
                .HasMaxLength(32)
                .HasColumnName("batch_label");
            entity.Property(e => e.CreatedAt)
                .HasDefaultValueSql("now()")
                .HasColumnName("created_at");
            entity.Property(e => e.FullName)
                .HasMaxLength(160)
                .HasColumnName("full_name");
            entity.Property(e => e.Gender)
                .HasMaxLength(32)
                .HasColumnName("gender");
            entity.Property(e => e.OfficialCgpa)
                .HasPrecision(4, 2)
                .HasColumnName("official_cgpa");
            entity.Property(e => e.StudentCode)
                .HasMaxLength(32)
                .HasColumnName("student_code");
            entity.Property(e => e.UpdatedAt)
                .HasDefaultValueSql("now()")
                .HasColumnName("updated_at");

            entity.HasOne(d => d.Batch).WithMany(p => p.Students)
                .HasForeignKey(d => d.BatchId)
                .HasConstraintName("students_batch_id_fkey");
        });

        OnModelCreatingPartial(modelBuilder);
    }

    partial void OnModelCreatingPartial(ModelBuilder modelBuilder);
}
