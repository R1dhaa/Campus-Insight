using System;
using System.Collections.Generic;

namespace CampusInsight.Api.Models;

public partial class Batch
{
    public string BatchId { get; set; } = null!;

    public string BatchName { get; set; } = null!;

    public short? AdmissionYear { get; set; }

    public short? GraduationYear { get; set; }

    public virtual ICollection<Student> Students { get; set; } = new List<Student>();
}
