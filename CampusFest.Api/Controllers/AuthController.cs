using System.IdentityModel.Tokens.Jwt;
using System.Security.Claims;
using System.Text;
using CampusFest.Api.Data;
using CampusFest.Api.Dtos;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using Microsoft.IdentityModel.Tokens;

namespace CampusFest.Api.Controllers;

[ApiController]
[Route("api/auth")]
public class AuthController(
    FestDbContext db,
    IConfiguration config
) : ControllerBase
{
    [HttpPost("login")]
    public async Task<IActionResult> Login(LoginDto dto)
    {
        var student = await db.Students
            .AsNoTracking()
            .FirstOrDefaultAsync(s =>
                s.Email == dto.Email &&
                s.Password == dto.Password
            );

        if (student == null)
        {
            return Unauthorized(new
            {
                message = "Invalid email or password."
            });
        }

        var claims = new[]
        {
            new Claim(
                ClaimTypes.NameIdentifier,
                student.Id.ToString()
            ),
            new Claim(ClaimTypes.Name, student.Name),
            new Claim(ClaimTypes.Role, student.Role)
        };

        var key = new SymmetricSecurityKey(
            Encoding.UTF8.GetBytes(config["Jwt:Key"]!)
        );

        var credentials = new SigningCredentials(
            key,
            SecurityAlgorithms.HmacSha256
        );

        var token = new JwtSecurityToken(
            issuer: config["Jwt:Issuer"],
            audience: config["Jwt:Audience"],
            claims: claims,
            expires: DateTime.UtcNow.AddHours(1),
            signingCredentials: credentials
        );

        return Ok(new
        {
            token = new JwtSecurityTokenHandler()
                .WriteToken(token)
        });
    }
}