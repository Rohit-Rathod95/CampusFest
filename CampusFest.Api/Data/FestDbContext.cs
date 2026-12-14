using CampusFest.Api.Models;
using Microsoft.EntityFrameworkCore;

namespace CampusFest.Api.Data;

public class FestDbContext(
    DbContextOptions<FestDbContext> options
) : DbContext(options)
{
    public DbSet<Event> Events => Set<Event>();

    public DbSet<Student> Students => Set<Student>();

    public DbSet<Registration> Registrations => Set<Registration>();

    protected override void OnModelCreating(ModelBuilder mb)
    {
        base.OnModelCreating(mb);

        mb.Entity<Registration>()
            .HasIndex(r => new { r.EventId, r.StudentId })
            .IsUnique();

        mb.Entity<Student>().HasData(
            new Student
            {
                Id = 1,
                Name = "Fest Admin",
                Email = "admin@fest.com",
                Password = "admin123",
                Role = "Admin"
            },
            new Student
            {
                Id = 2,
                Name = "Asha",
                Email = "asha@fest.com",
                Password = "asha123",
                Role = "Student"
            },
            new Student
            {
                Id = 3,
                Name = "Ravi",
                Email = "ravi@fest.com",
                Password = "ravi123",
                Role = "Student"
            }
        );

        mb.Entity<Event>().HasData(
            new Event
            {
                Id = 1,
                Title = "Hackathon",
                Category = "Tech",
                Venue = "Lab 1",
                StartsAt = new DateTime(2026, 12, 20, 9, 0, 0),
                Capacity = 50
            },
            new Event
            {
                Id = 2,
                Title = "Dance Competition",
                Category = "Cultural",
                Venue = "Auditorium",
                StartsAt = new DateTime(2026, 12, 21, 10, 0, 0),
                Capacity = 100
            },
            new Event
            {
                Id = 3,
                Title = "Cricket Final",
                Category = "Sports",
                Venue = "College Ground",
                StartsAt = new DateTime(2026, 12, 22, 9, 0, 0),
                Capacity = 2
            }
        );
    }
}