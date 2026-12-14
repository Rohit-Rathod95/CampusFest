using System.ComponentModel.DataAnnotations;
using CampusFest.Api.Models;

namespace CampusFest.Api.Dtos;

// Response DTO
public record EventDto(
    int Id,
    string Title,
    string Category,
    string Venue,
    DateTime StartsAt,
    int Capacity,
    byte[]? RowVersion
);

// Request DTO
public record SaveEventDto(
    [Required, StringLength(100)] string Title,
    [Required] string Category,
    [Required] string Venue,
    DateTime StartsAt,
    [Range(1, 5000)] int Capacity,
    byte[]? RowVersion
);

// Entity to DTO mapping
public static class EventMapping
{
    public static EventDto ToDto(this Event e) =>
        new(
            e.Id,
            e.Title,
            e.Category,
            e.Venue,
            e.StartsAt,
            e.Capacity,
            e.RowVersion
        );
}