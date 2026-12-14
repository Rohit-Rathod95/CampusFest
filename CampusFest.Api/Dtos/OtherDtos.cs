namespace CampusFest.Api.Dtos;

public record LoginDto(
    string Email,
    string Password
);

public record RegistrationDto(
    int Id,
    int EventId,
    string EventTitle,
    DateTime RegisteredAt
);