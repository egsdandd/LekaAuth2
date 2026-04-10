# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Development Commands
- Run application: `node index.js`
- Install dependencies: `npm install`

## Architecture
The application is a Node.js Express server implementing an OAuth 2.0 / OpenID Connect (OIDC) flow for authentication via LNU GitLab (`gitlab.lnu.se`).

### Key Components
- **Authentication**: Uses `passport` with `passport-oauth2` strategy to handle the handshake with GitLab.
- **Session Management**: Uses `express-session` to maintain user state across requests.
- **External API Integration**: Uses `axios` to fetch health data from `http://varberg.ddns.net/health` for the protected dashboard.
- **Configuration**: Environment variables managed via `dotenv` (stored in `.env`).

### OAuth Flow Implementation
- The application uses a manual URL construction for the authorization request to ensure `prompt=login` and specific scopes (`openid profile email read_user`) are passed correctly, bypassing some limitations in the standard passport-oauth2 library.
- The callback is handled at `/auth/oidc/callback`, which validates the code and fetches the user profile from the GitLab API.
