using MonthlyFinance.Contracts.Enums;
using MonthlyFinance.Contracts.Rules;
using Microsoft.Extensions.Logging;
using Microsoft.Extensions.Options;

namespace MonthlyFinance.Features.Users;

public class AdminInitialImporter
{
    private readonly IUserRepository _users;
    private readonly BootstrapOptions _options;
    private readonly ILogger<AdminInitialImporter> _logger;

    public AdminInitialImporter(IUserRepository users, IOptions<BootstrapOptions> options, ILogger<AdminInitialImporter> logger)
    {
        _users = users;
        _options = options.Value;
        _logger = logger;
    }

    public async Task<bool> ExecuteAsync(CancellationToken ct)
    {
        var email = _options.AdminEmail?.Trim();
        if (string.IsNullOrEmpty(email))
        {
            return false;
        }

        if (!email.Contains('@'))
        {
            _logger.LogWarning("Bootstrap:AdminEmail invalido, Administrator inicial nao criado");
            return false;
        }

        if (await _users.AnyWithRoleAsync(UserRoleType.Administrator, ct))
        {
            return false;
        }

        var user = await _users.GetByEmailAsync(email, ct);
        if (user is null)
        {
            user = new User { Id = SequentialGuid.New(), Email = email, Name = email, Active = true, CreatedAt = DateTime.UtcNow, LastSignInAt = DateTime.UtcNow };
            AddMissingRoles(user);
            await _users.AddAsync(user, ct);
        }
        else
        {
            user.Active = true;
            AddMissingRoles(user);
            await _users.SaveAsync(ct);
        }

        _logger.LogInformation("Administrator inicial criado");
        return true;
    }

    private static void AddMissingRoles(User user)
    {
        foreach (var role in AppRoles.FirstAdministrator.Where(r => user.Roles.All(x => x.Role != r)))
        {
            user.Roles.Add(new UserRole { UserId = user.Id, Role = role });
        }
    }
}
