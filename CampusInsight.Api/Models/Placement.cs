using System;
using System.Collections.Generic;

namespace CampusInsight.Api.Models;

public partial class Placement
{
    public string PlacementCode { get; set; } = null!;

    public Guid StudentId { get; set; }

    public string? CompanyCode { get; set; }

    public string? Status { get; set; }

    public string? JobRole { get; set; }

    public decimal? SalaryPackageLpa { get; set; }

    public DateOnly? PlacementDate { get; set; }

    public virtual Company? CompanyCodeNavigation { get; set; }

    public virtual Student Student { get; set; } = null!;
}
