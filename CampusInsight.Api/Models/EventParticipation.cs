using System;
using System.Collections.Generic;

namespace CampusInsight.Api.Models;

public partial class EventParticipation
{
    public string ParticipationCode { get; set; } = null!;

    public Guid StudentId { get; set; }

    public string EventName { get; set; } = null!;

    public string? EventType { get; set; }

    public DateOnly? EventDate { get; set; }

    public string? EventDescription { get; set; }

    public virtual Student Student { get; set; } = null!;
}
