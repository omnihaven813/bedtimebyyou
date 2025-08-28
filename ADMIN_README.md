# Admin Panel Documentation - Starlight Stories

## Overview

The Starlight Stories Admin Panel provides secure administrative access to manage and monitor the application. It features cookie-based authentication, rate limiting, and comprehensive audit logging.

## Setting Up Admin Access

### 1. Environment Variables

Configure these environment variables in your Replit Secrets or deployment environment:

```bash
# Required - Your secure admin token
ADMIN_TOKEN="your-secure-token-here"

# Optional - Cookie expiration in days (default: 7)
ADMIN_COOKIE_DAYS=7

# Optional - Rate limiting for login attempts
ADMIN_RL_WINDOW_MS=60000  # Window in milliseconds (default: 1 minute)
ADMIN_RL_MAX=10           # Max attempts per window (default: 10)

# Optional - Enable debug features in production (NOT RECOMMENDED)
ALLOW_DEBUG_ADMIN=false   # Set to 'true' only for emergency debugging
```

### 2. Setting ADMIN_TOKEN in Replit

1. Go to your Repl's **Tools** panel
2. Click on **Secrets** (🔐 icon)
3. Add a new secret:
   - Key: `ADMIN_TOKEN`
   - Value: Your secure token (use a strong, random string)
4. Click "Add Secret"

### 3. Deployment Environment

For production deployments:
1. Set `NODE_ENV=production`
2. Ensure `ADMIN_TOKEN` is configured in your deployment environment
3. Keep `ALLOW_DEBUG_ADMIN` disabled unless absolutely necessary

## Accessing the Admin Panel

### Login Process

1. Navigate to `/admin/login`
2. Enter your admin token
3. Click "Sign In"
4. You'll be redirected to `/admin/overview`

### Cookie-Based Authentication

- Sessions are stored as secure HTTP-only cookies
- Cookies expire after the configured duration (default: 7 days)
- Cookies include version tracking for session invalidation

### Logout Process

1. Click "Logout" in the admin navigation
2. Or navigate directly to `/admin/logout`
3. All cookies will be cleared
4. You'll be redirected to the login page

## Available Admin Routes

| Route | Description | Authentication |
|-------|-------------|----------------|
| `/admin/login` | Admin login page | None |
| `/admin/logout` | Logout and clear session | None |
| `/admin/overview` | Dashboard with system stats | Required |
| `/admin/similarity` | Image similarity monitoring | Required |
| `/admin/descriptor` | Character descriptor management | Required |
| `/admin/events` | Webhook events viewer | Required |
| `/admin/costs` | Cost analysis dashboard | Required |
| `/admin/image-events` | Image generation events | Required |

## Authentication Methods

### 1. Cookie Authentication (Primary for Browsers)
- Automatically set after successful login
- Used for all browser-based admin access
- Secure, HttpOnly, SameSite=Strict

### 2. Header Authentication (API Access)
- Include header: `x-admin-token: your-token`
- Useful for API tools like curl or Postman
- Always accepted alongside cookies

### 3. Query Parameter (Development Only)
- Use `?admin=your-token` in development
- **DISABLED in production** unless `ALLOW_DEBUG_ADMIN=true`
- Generates console warnings when used

## Security Features

### Rate Limiting
- Prevents brute-force attacks on login
- Configurable window and max attempts
- IP-based tracking

### Audit Logging
- All admin actions are logged
- Includes: login attempts, logouts, sensitive operations
- Tracks IP addresses and outcomes

### Token Rotation
- POST to `/admin/rotate-token` with header auth
- Invalidates all existing cookie sessions
- Requires re-authentication for all users

## Development vs Production

### Development Mode (default)
- Query parameter auth enabled for testing
- Debug route `/api/admin/debug-headers` available
- Less strict security for easier testing

### Production Mode
- Query parameter auth disabled
- Debug routes return 404
- Strict security enforcement
- HTTPS required for cookies

## Troubleshooting

### "Invalid admin token" Error
1. Verify `ADMIN_TOKEN` is set correctly in environment
2. Check for typos or extra spaces
3. Ensure you're using the current token

### "Too many login attempts" Error
1. Wait for the rate limit window to reset (default: 1 minute)
2. Check if someone else is attempting to login from your IP

### Can't Access Admin Pages
1. Clear browser cookies and login again
2. Check if token was rotated (requires re-login)
3. Verify `NODE_ENV` and security settings

### Debug Authentication Issues

In development, use the debug endpoint:
```bash
curl http://localhost:5000/api/admin/debug-headers
```

This shows:
- Whether headers are detected
- Token preview (first 4 chars)
- Cookie status
- Environment configuration

## Best Practices

1. **Use Strong Tokens**: Generate secure, random admin tokens
2. **Rotate Regularly**: Change tokens periodically
3. **Monitor Logs**: Check audit logs for unauthorized attempts
4. **Limit Access**: Only share tokens with authorized personnel
5. **Production Security**: Never enable debug features in production
6. **HTTPS Only**: Always use HTTPS in production for secure cookies

## Emergency Procedures

### Lost Admin Access
1. Update `ADMIN_TOKEN` in environment variables
2. Restart the application
3. Login with new token

### Suspicious Activity
1. Immediately rotate token via `/admin/rotate-token`
2. Review audit logs for unauthorized access
3. Update `ADMIN_TOKEN` if compromised

### Disable Admin Panel
1. Remove or comment out `ADMIN_TOKEN` from environment
2. All admin routes will return errors
3. Re-enable by setting token again

## API Examples

### Login with Header (curl)
```bash
curl -X GET http://localhost:5000/admin/events \
  -H "x-admin-token: your-token-here"
```

### Login with Cookie (browser)
1. Visit `/admin/login`
2. Enter token
3. Browser handles cookies automatically

### Rotate Token
```bash
curl -X POST http://localhost:5000/admin/rotate-token \
  -H "x-admin-token: current-token"
```

## Support

For issues or questions:
1. Check this documentation first
2. Review application logs for errors
3. Contact your system administrator
4. File an issue in the project repository

---

**Security Notice**: Keep your admin token secure. Never commit it to version control or share it publicly. Treat it like a password.