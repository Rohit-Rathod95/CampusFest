using System.Data;
using System.Security.Claims;
using CampusFest.Api.Data;
using CampusFest.Api.Dtos;
using CampusFest.Api.Models;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using Microsoft.Data.SqlClient;

namespace CampusFest.Api.Controllers;

[ApiController]
[Authorize(Roles = "Student")]
public class RegistrationsController(
    FestDbContext db
) : ControllerBase
{
    private int GetStudentId()
    {
        return int.Parse(
            User.FindFirstValue(ClaimTypes.NameIdentifier)!
        );
    }

    // Register for an event
    [HttpPost("api/events/{id:int}/registrations")]
    public async Task<IActionResult> Register(int id)
    {
        int studentId = GetStudentId();

        await using var transaction =
            await db.Database.BeginTransactionAsync(
                IsolationLevel.Serializable
            );

        try
        {
            var festEvent = await db.Events.FindAsync(id);

            if (festEvent == null)
                return NotFound("Event not found.");

            bool alreadyRegistered = await db.Registrations
                .AnyAsync(r =>
                    r.EventId == id &&
                    r.StudentId == studentId
                );

            if (alreadyRegistered)
                return Conflict("Already registered.");

            int registeredCount = await db.Registrations
                .CountAsync(r => r.EventId == id);

            if (registeredCount >= festEvent.Capacity)
                return Conflict("Event is full.");

            var registration = new Registration
            {
                EventId = id,
                StudentId = studentId,
                RegisteredAt = DateTime.UtcNow
            };

            db.Registrations.Add(registration);

            await db.SaveChangesAsync();
            await transaction.CommitAsync();

            return StatusCode(201, new RegistrationDto(
                registration.Id,
                registration.EventId,
                festEvent.Title,
                registration.RegisteredAt
            ));
        }
        catch (DbUpdateException ex)
            when (ex.InnerException is SqlException sqlEx &&
                  sqlEx.Number is 2601 or 2627)
        {
            await transaction.RollbackAsync();

            return Conflict("Already registered.");
        }
        catch (Exception ex)
            when (ex is SqlException { Number: 1205 } ||
                  ex.InnerException is SqlException { Number: 1205 })
        {
            return Conflict(
                "Concurrent registration detected. Please retry."
            );
        }
    }

    // Get logged-in student's registrations
    [HttpGet("api/students/me/registrations")]
    public async Task<IActionResult> GetMyRegistrations()
    {
        int studentId = GetStudentId();

        var registrations = await db.Registrations
            .AsNoTracking()
            .Where(r => r.StudentId == studentId)
            .OrderByDescending(r => r.RegisteredAt)
            .Select(r => new RegistrationDto(
                r.Id,
                r.EventId,
                r.Event.Title,
                r.RegisteredAt
            ))
            .ToListAsync();

        return Ok(registrations);
    }

    // Cancel registration
    [HttpDelete("api/events/{id:int}/registrations")]
    public async Task<IActionResult> Cancel(int id)
    {
        int studentId = GetStudentId();

        var registration = await db.Registrations
            .FirstOrDefaultAsync(r =>
                r.EventId == id &&
                r.StudentId == studentId
            );

        if (registration == null)
            return NotFound("Registration not found.");

        db.Registrations.Remove(registration);

        await db.SaveChangesAsync();

        return NoContent();
    }
}