using System;
using System.Collections.Generic;

namespace CampusInsight.Api.Models;

public partial class Company
{
    public string CompanyCode { get; set; } = null!;

    public string CompanyName { get; set; } = null!;

    public string? Industry { get; set; }

    public string? Location { get; set; }

    public virtual ICollection<Placement> Placements { get; set; } = new List<Placement>();
}
