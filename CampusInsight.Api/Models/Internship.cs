using System;
using System.Collections.Generic;

namespace CampusInsight.Api.Models;

public partial class Internship
{
    public string InternshipCode { get; set; } = null!;

    public Guid StudentId { get; set; }

    public string? Organization { get; set; }

    public string? Role { get; set; }

    public DateOnly? StartDate { get; set; }

    public DateOnly? EndDate { get; set; }

    public string? Status { get; set; }

    public short? DurationWeeks { get; set; }

    public virtual Student Student { get; set; } = null!;
}
