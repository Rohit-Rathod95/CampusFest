using CampusFest.Api.Data;
using CampusFest.Api.Dtos;
using CampusFest.Api.Models;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using Microsoft.AspNetCore.Authorization;

namespace CampusFest.Api.Controllers;

[ApiController]
[Route("api/[controller]")]
public class EventsController(FestDbContext db) : ControllerBase
{
    // GET: api/events — Public
    [HttpGet]
    public async Task<IActionResult> GetAll(
        string? category,
        int page = 1
    )
    {
        const int pageSize = 10;

        if (page < 1 || page > int.MaxValue / pageSize)
        {
            return BadRequest(new
            {
                message = "Invalid page number."
            });
        }

        var query = db.Events.AsNoTracking();

        if (!string.IsNullOrWhiteSpace(category))
        {
            query = query.Where(e => e.Category == category);
        }

        var events = await query
            .OrderBy(e => e.StartsAt)
            .ThenBy(e => e.Id)
            .Skip((page - 1) * pageSize)
            .Take(pageSize)
            .ToListAsync();

        return Ok(events.Select(e => e.ToDto()));
    }

    // GET: api/events/1 — Public
    [HttpGet("{id:int}")]
    public async Task<IActionResult> GetById(int id)
    {
        var festEvent = await db.Events
            .AsNoTracking()
            .FirstOrDefaultAsync(e => e.Id == id);

        if (festEvent == null)
            return NotFound();

        return Ok(festEvent.ToDto());
    }

    // POST: api/events — Admin only
    [Authorize(Roles = "Admin")]
    [HttpPost]
    public async Task<IActionResult> Create(SaveEventDto dto)
    {
        var festEvent = new Event
        {
            Title = dto.Title,
            Category = dto.Category,
            Venue = dto.Venue,
            StartsAt = dto.StartsAt,
            Capacity = dto.Capacity
        };

        db.Events.Add(festEvent);

        await db.SaveChangesAsync();

        return CreatedAtAction(
            nameof(GetById),
            new { id = festEvent.Id },
            festEvent.ToDto()
        );
    }

    // PUT: api/events/1 — Admin only
    [Authorize(Roles = "Admin")]
    [HttpPut("{id:int}")]
    public async Task<IActionResult> Update(
        int id,
        SaveEventDto dto
    )
    {
        var festEvent = await db.Events.FindAsync(id);

        if (festEvent == null)
            return NotFound();

        if (dto.RowVersion == null || dto.RowVersion.Length != 8)
            return BadRequest("A valid RowVersion is required.");

        if (!dto.RowVersion.SequenceEqual(festEvent.RowVersion!))
            return Conflict("The event has already been modified.");

        db.Entry(festEvent)
            .Property(e => e.RowVersion)
            .OriginalValue = dto.RowVersion;

        festEvent.Title = dto.Title;
        festEvent.Category = dto.Category;
        festEvent.Venue = dto.Venue;
        festEvent.StartsAt = dto.StartsAt;
        festEvent.Capacity = dto.Capacity;

        try
        {
            await db.SaveChangesAsync();
        }
        catch (DbUpdateConcurrencyException)
        {
            return Conflict(new
            {
                message = "The event was modified by another user. Reload and try again."
            });
        }

        return NoContent();
    }

    // DELETE: api/events/1 — Admin only
    [Authorize(Roles = "Admin")]
    [HttpDelete("{id:int}")]
    public async Task<IActionResult> Delete(int id)
    {
        var festEvent = await db.Events.FindAsync(id);

        if (festEvent == null)
            return NotFound();

        db.Events.Remove(festEvent);

        await db.SaveChangesAsync();

        return NoContent();
    }

    [HttpGet("test-error")]
public IActionResult TestError()
{
    throw new Exception("Testing global exception handler");
}
}