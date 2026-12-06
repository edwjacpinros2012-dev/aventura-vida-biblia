# Google OAuth + family accounts — implementation plan

Status: preparation branch only. No production configuration, credentials, database migration, or existing account data has been changed.

## Selected architecture

Keep the existing Next.js 15 + Prisma + PostgreSQL authentication system. Do not introduce Supabase Auth or replace the existing password/session flow.

The repository already has:
- `User` with unique optional email and a `UserRole.FAMILY` role.
- `UserCredential` for existing password hashes.
- `UserSession` for hashed session tokens and revocation/expiry.
- `Profile` as a one-to-one child/player profile.
- Existing password login and registration API routes at `/api/auth/login` and `/api/auth/register`.

## OAuth design

1. Add a provider identity table (for example `OAuthAccount`) with:
   - `provider` (initially `google`)
   - `providerAccountId` (Google subject / `sub`)
   - `userId` relation to `User`
   - unique constraint on (`provider`, `providerAccountId`) and an index on `userId`.
2. Add a family grouping model and membership relation only after the current account/profile ownership rules have been confirmed. A parent Google identity should own or administer child profiles; child profiles must not require Google accounts.
3. Start OAuth from a server route. Generate cryptographically random `state` and OIDC `nonce`; store them in short-lived, HttpOnly, Secure-in-production, SameSite=Lax cookies. Use an exact redirect URI allowlist.
4. Exchange the authorization code server-side. Validate Google ID token signature via Google's published JWKS and validate `iss`, `aud`, `exp`, `iat`, `nonce`, and verified email. Never trust browser-provided email or profile data.
5. Resolve identity in this order:
   - Existing provider subject -> existing linked user.
   - Otherwise, a verified email matching exactly one existing account -> require a safe account-link confirmation / authenticated linking flow; never silently merge accounts.
   - Otherwise create a new parent/family account in a transaction.
6. Issue the same application session as password login: persist only a hash of a high-entropy random token in `UserSession`, set the existing session cookie with the existing cookie options, and revoke/expire sessions using current conventions.
7. Preserve password login for all current users. Never overwrite a password hash or existing role during Google sign-in.
8. Add rate limiting, generic callback errors, audit events, CSRF/state validation, and tests for replay, invalid state, mismatched audience, unverified email, duplicate linking, and existing-account preservation.

## Required Google Cloud configuration

Create a Google OAuth 2.0 Web application client in the project's Google Cloud Console. Authorized redirect URI must exactly match the deployed callback, for example:

- Production: `https://<production-domain>/api/auth/google/callback`
- Local development: `http://localhost:3000/api/auth/google/callback`

Use the actual canonical production domain after verifying Vercel's domain settings. Do not register preview URLs as production callback URLs.

## Environment variables

Configure only after the OAuth routes and callback are implemented and reviewed:

- `GOOGLE_CLIENT_ID` — public OAuth client identifier (server-side env is fine).
- `GOOGLE_CLIENT_SECRET` — secret; never commit or expose to client bundles.
- `GOOGLE_REDIRECT_URI` — exact callback URL for the environment.
- Existing `DATABASE_URL` and session-secret configuration remain unchanged.

Set values in Vercel Production and Preview separately as appropriate. Never add secret values to GitHub, logs, client code, or this document.

## Database rollout

- Add additive Prisma models/migrations only; do not rename or delete existing auth tables.
- Take a database backup before applying the migration.
- Run migration against a non-production database first.
- Verify existing users, credentials, sessions, profiles, game progress, inventory, and family ownership remain unchanged.
- Apply with the repository's `pnpm db:deploy` process only after review and backup.

## Deployment and acceptance checklist

- Existing password registration/login/logout still work.
- Google sign-in creates or links only the intended adult account.
- Existing accounts are not silently merged based only on email.
- Parent can select/manage the existing child profiles; child progress remains attached to its existing user/profile IDs.
- Session cookie is HttpOnly, Secure on HTTPS, SameSite=Lax, scoped correctly, and backed by hashed DB tokens.
- OAuth callback rejects bad state/nonce, replay, expired tokens, wrong issuer/audience, and unverified email.
- Offline play remains available without requiring Google or network access; sync resumes when online.
- Run Prisma validation, typecheck, lint, auth tests, offline verification, creation-world verification, then Vercel preview build.
- Merge only after a human reviews the draft PR and the preview checks pass.

## Known unrelated blocker on the starting preview

The latest inspected Vercel preview failed lint/type validation in `components/creation-world.tsx` because five refs are typed as explicit `any` (lines 29–33 in that build). The offline pack check (16 games / 33 unique offline routes) and creation-world verification passed. Fix and verify this blocker on this feature branch before relying on the preview build.

## Current preparation boundary

This branch is intentionally isolated. Google Cloud credentials, Vercel environment variables, production database schema/data, and the production branch have not been changed.