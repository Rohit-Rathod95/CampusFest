namespace CampusFest.Api.Dtos;

public record EventV2Dto(
    int Id,
    string Title,
    string Category,
    string Venue,
    DateTime StartsAt,
    int Capacity,
    int RegisteredCount,
    int SeatsLeft
);