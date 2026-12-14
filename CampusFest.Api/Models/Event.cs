using System.ComponentModel.DataAnnotations;

namespace CampusFest.Api.Models;

public class Event
{
    public int Id { get; set; }

    public string Title { get; set; } = "";
    public string Category { get; set; } = "";
    public string Venue { get; set; } = "";

    public DateTime StartsAt { get; set; }

    public int Capacity { get; set; }

    [Timestamp]
    public byte[]? RowVersion { get; set; }

    public List<Registration> Registrations { get; set; } = [];
}