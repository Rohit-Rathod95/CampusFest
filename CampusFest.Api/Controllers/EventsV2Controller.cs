using CampusFest.Api.Data;
using CampusFest.Api.Dtos;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace CampusFest.Api.Controllers;

[ApiController]
[Route("api/v2/events")]
public class EventsV2Controller(
    FestDbContext db
) : ControllerBase
{
    [HttpGet]
    public async Task<IActionResult> GetAll()
    {
        var events = await db.Events
            .AsNoTracking()
            .OrderBy(e => e.StartsAt)
            .Select(e => new EventV2Dto(
                e.Id,
                e.Title,
                e.Category,
                e.Venue,
                e.StartsAt,
                e.Capacity,
                e.Registrations.Count(),
                e.Capacity - e.Registrations.Count()
            ))
            .ToListAsync();

        return Ok(events);
    }
}