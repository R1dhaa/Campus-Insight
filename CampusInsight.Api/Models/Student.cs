using System;
using System.Collections.Generic;

namespace CampusInsight.Api.Models;

public partial class Student
{
    public Guid Id { get; set; }

    public string StudentCode { get; set; } = null!;

    public string FullName { get; set; } = null!;

    public string BatchLabel { get; set; } = null!;

    public decimal? OfficialCgpa { get; set; }

    public short? Backlogs { get; set; }

    public decimal? AttendancePct { get; set; }

    public string? Gender { get; set; }

    public string? BatchId { get; set; }

    public DateTime CreatedAt { get; set; }

    public DateTime UpdatedAt { get; set; }

    public DateTime? ArchivedAt { get; set; }

    public virtual ICollection<AcademicRecord> AcademicRecords { get; set; } = new List<AcademicRecord>();

    public virtual Batch? Batch { get; set; }

    public virtual ICollection<EventParticipation> EventParticipations { get; set; } = new List<EventParticipation>();

    public virtual ICollection<Internship> Internships { get; set; } = new List<Internship>();

    public virtual ICollection<Placement> Placements { get; set; } = new List<Placement>();
}
