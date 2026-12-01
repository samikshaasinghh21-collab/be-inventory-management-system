# Backend Setup

1. Copy `.env.example` to `.env` and enter the SQL Server credentials and security settings.
2. Run `npm run db:migrate` (or `node backend/scripts/initialize-settings-db.mjs` for an existing database).
3. Create the initial administrator with `npm run admin:create`. In an interactive terminal, the script prompts for a name, email, and hidden password, checks the password policy, stores an Argon2id hash, and refuses to overwrite an existing account.
4. Start the backend with `npm run server` and confirm `http://localhost:5000/api/health` reports `db: "connected"`.

## Authentication and security administration

Production requires `TOTP_ENCRYPTION_KEY`, SMTP configuration, HTTPS public and WebAuthn origins, and a trusted frontend origin. Public registration is disabled. Invite additional users from Settings after signing in.

Authentication uses a 256-bit opaque session cookie. Only its SHA-256 hash is stored in SQL Server. The production cookie is `__Host-be_session`, `HttpOnly`, `Secure`, `SameSite=Lax`, and scoped to `/`. Sessions expire after seven days or 30 minutes of inactivity. State-changing requests require the CSRF cookie value in `X-CSRF-Token` and are checked against the configured Origin and Fetch Metadata.

Passkeys and TOTP are available as optional account protections. Once TOTP is enabled, password sign-in also requires TOTP or a recovery code. Existing bcrypt hashes are upgraded to Argon2id after successful verification. Administrator passwords are never stored in deployment configuration or created during schema warmup.

Project-management tables are created by `migrations/004-project-management.sql`. Settings, sessions, users, invitations, TOTP recovery codes, login history, and audit tables are defined in `migrations/005-settings-security.sql`; passkeys and opaque session fields are defined in `migrations/006-passkeys-opaque-sessions.sql`. Production migrations must be applied before startup.
