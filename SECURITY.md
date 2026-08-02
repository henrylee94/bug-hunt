# Security Policy

## Supported Versions

| Version | Supported |
|---------|-----------|
| 1.0.x | ✅ |
| < 1.0 | ❌ |

## Reporting a Vulnerability

If you discover a security vulnerability, please report it responsibly:

1. **Do NOT** open a public GitHub issue
2. Email security concerns to: henry@bughunt.dev
3. Include:
   - Description of the vulnerability
   - Steps to reproduce
   - Potential impact
   - Suggested fix (if any)

## Response Timeline

- **Acknowledgment:** Within 48 hours
- **Initial assessment:** Within 1 week
- **Fix or mitigation:** Within 2 weeks for critical issues

## Security Measures

This project implements:

- JWT with refresh token rotation and reuse detection
- HttpOnly cookies for refresh tokens
- Role-based access control (RBAC)
- Rate limiting on all endpoints
- Strict input validation (whitelist, forbidNonWhitelisted)
- Security headers via Helmet
- bcrypt password hashing
- Server-authoritative scoring

## Scope

Security issues in the following are in scope:

- Authentication and authorization
- Session management
- Input validation and injection
- API security
- Dependency vulnerabilities

Out of scope:

- Social engineering
- Physical attacks
- Denial of service (rate limiting is in place)

## Recognition

Security researchers who responsibly disclose vulnerabilities will be credited in the release notes (unless anonymity is preferred).
