using System;
using System.Collections.Generic;

namespace CampusInsight.Api.Models;

public partial class AcademicRecord
{
    public Guid Id { get; set; }

    public Guid StudentId { get; set; }

    public short Semester { get; set; }

    public decimal Sgpa { get; set; }

    public decimal? Cgpa { get; set; }

    public DateTime RecordedAt { get; set; }

    public DateTime UpdatedAt { get; set; }

    public virtual Student Student { get; set; } = null!;
}
