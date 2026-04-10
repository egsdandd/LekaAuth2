# LekaAuth2

LekaAuth2 är en liten Node.js/Express-app för att lära sig OAuth 2.0/OIDC-liknande inloggningsflöden med flera identity providers.

Appen stödjer:

- Inloggning med LNU GitLab
- Inloggning med Google
- Session-baserad inloggning med Passport
- Skyddad dashboard med extern API-konsumtion
- Tydliga felmeddelanden och development-debug-info på startsidan

Målet med projektet är pedagogik: det ska vara lätt att läsa, lätt att testa och lätt att felsöka.

### Teknisk status (Authentication)

- **GitLab-inloggning**: OpenID Connect (OIDC)
- **Google-inloggning**: OAuth2

---

## Innehåll

1. Vad appen gör
2. Projektstruktur
3. Hur appen startar
4. Arkitekturskiss och requestflöde
5. Miljövariabler
6. Inloggningsflöde (GitLab)
7. Inloggningsflöde (Google)
8. Sessioner och säkerhet
9. Routes
10. Felsökning
11. Utvecklingsidéer
12. Läsordning för nybörjare
13. Första 30 Minuterna
14. Innan Push Checklista

---

## 1) Vad appen gör

När du öppnar appen på `/` får du två val:

- Logga in med GitLab
- Logga in med Google

Efter lyckad inloggning:

- användaren läggs i sessionen
- du skickas till `/dashboard`
- dashboarden hämtar data från `http://varberg.ddns.net/health`

Om något går fel i auth-flödet visas ett tydligt felmeddelande på startsidan.

I development-läge visas även en debug-panel som berättar om konfiguration saknas.

---

## 2) Projektstruktur

Top-level:

- [index.js](index.js): Entrypoint som laddar `.env` och startar servern.
- [package.json](package.json): Dependencies.
- [.env](.env): Lokala hemligheter och miljöinställningar.
- [README.md](README.md): Denna dokumentation.

Kodmoduler i src:

- [src/server.js](src/server.js): Komponerar appen (middleware + auth + routes) och startar servern.
- [src/config.js](src/config.js): Läser in och samlar konfiguration från environment.
- [src/auth.js](src/auth.js): Passport-strategier och normalisering av provider-profiler.
- [src/middleware.js](src/middleware.js): Session-config och `ensureAuthenticated`.
- [src/views.js](src/views.js): HTML-rendering för login/dashboard + hjälpfunktioner för texter.
- [src/handlers.js](src/handlers.js): Route handlers (home, callback redirect, dashboard, logout).
- [src/routes.js](src/routes.js): Kopplar URL-routes till handlers + Passport authenticate.

Designen följer enkel separation of concerns: config, auth, middleware, view, handler, route.

---

## 3) Hur appen startar

Startsekvens:

1. [index.js](index.js) kör `require('dotenv').config()`.
2. [index.js](index.js) anropar `startServer()` från [src/server.js](src/server.js).
3. [src/server.js](src/server.js):
   - bygger Express-app
   - konfigurerar Passport-strategier
   - registrerar middleware (session + passport)
   - registrerar routes
   - startar `app.listen(...)`

Körning lokalt:

```bash
npm install
node index.js
```

---

## 4) Arkitekturskiss och requestflöde

### Översikt av moduler

```mermaid
flowchart TD
   A[index.js] --> B[src/server.js]
   B --> C[src/config.js]
   B --> D[src/auth.js]
   B --> E[src/middleware.js]
   B --> F[src/routes.js]
   B --> G[src/handlers.js]
   G --> H[src/views.js]
   G --> I[varberg.ddns.net/health]
   D --> J[GitLab OAuth + API]
   D --> K[Google OAuth]
```

Hur du kan läsa den:

- `index.js` är bara startknappen.
- `src/server.js` är kompositionsroten som kopplar ihop allt.
- `src/routes.js` bestämmer vilka URL:er som går till vilka handlers.
- `src/handlers.js` innehåller beteendet i varje endpoint.
- `src/views.js` bygger HTML-strängarna för login och dashboard.
- `src/auth.js` konfigurerar provider-strategier i Passport.
- `src/middleware.js` sätter session och auth-guard.

### Requestflöde: Login med GitLab

```mermaid
sequenceDiagram
   participant U as User Browser
   participant R as routes.js
   participant P as Passport gitlab
   participant G as gitlab.lnu.se

   U->>R: GET /auth/gitlab
   R->>P: passport.authenticate('gitlab')
   P-->>U: Redirect till GitLab authorize URL
   U->>G: OAuth authorize
   G-->>U: Redirect till /auth/gitlab/callback
   U->>R: GET /auth/gitlab/callback
   R->>P: passport.authenticate('gitlab')
   P->>G: token exchange + OIDC userinfo
   P-->>U: session etablerad
   U->>R: GET /dashboard
```

### Requestflöde: Login med Google

```mermaid
sequenceDiagram
   participant U as User Browser
   participant R as routes.js
   participant P as Passport google
   participant O as accounts.google.com
   participant H as handlers.js

   U->>R: GET /auth/google
   R->>P: passport.authenticate('google')
   P-->>U: Redirect till Google consent
   U->>O: Godkänner inloggning
   O-->>U: Redirect till /auth/google/callback
   U->>R: GET /auth/google/callback
   R->>P: passport.authenticate('google')
   P-->>U: session etablerad
   U->>R: GET /dashboard
   R->>H: handleDashboard()
```

### Från route till HTML, konkret exempel

Exempel med startsidan:

1. `GET /` registreras i `src/routes.js`.
2. Route anropar `handleHome` i `src/handlers.js`.
3. `handleHome` anropar `renderLoginPage` i `src/views.js`.
4. HTML skickas tillbaka till browsern.

Exempel med dashboard:

1. `GET /dashboard` går via `ensureAuthenticated` i `src/middleware.js`.
2. Om användaren har session körs `handleDashboard` i `src/handlers.js`.
3. Handlern hämtar hälsodata via Axios från extern endpoint.
4. `renderDashboardPage` i `src/views.js` bygger svaret.

---

## 5) Miljövariabler

Appen läser allt via `.env`.

### Snabb setup med .env.example

Projektet innehåller en färdig mall: [.env.example](.env.example).

Skapa din lokala `.env` så här:

Git Bash:

```bash
cp .env.example .env
```

PowerShell:

```powershell
Copy-Item .env.example .env
```

Fyll sedan i riktiga värden i [.env](.env) för:

- `GITLAB_CLIENT_ID`
- `GITLAB_CLIENT_SECRET`
- `GOOGLE_CLIENT_ID`
- `GOOGLE_CLIENT_SECRET`
- `SESSION_SECRET`

Obs:

- `.env.example` ska vara säker att committa.
- `.env` ska aldrig committas.

Minsta uppsättning för GitLab:

```env
GITLAB_CLIENT_ID=...
GITLAB_CLIENT_SECRET=...
GITLAB_SITE_URL=https://gitlab.lnu.se
GITLAB_CALLBACK_URL=http://localhost:3000/auth/oidc/callback
SESSION_SECRET=byt-denna
PORT=3000
```

För Google behöver du dessutom:

```env
GOOGLE_CLIENT_ID=...
GOOGLE_CLIENT_SECRET=...
GOOGLE_CALLBACK_URL=http://localhost:3000/auth/google/callback
```

Övrigt:

```env
NODE_ENV=development
SESSION_COOKIE_NAME=lekaauth.sid
```

Viktigt:

- `GOOGLE_CLIENT_ID` + `GOOGLE_CLIENT_SECRET` måste båda finnas för att Google-routes ska aktiveras.
- `GITLAB_CALLBACK_URL` måste exakt matcha callback som är registrerad i GitLab OAuth-applikationen.
- `GOOGLE_CALLBACK_URL` måste exakt matcha redirect URI i Google Cloud.

---

## 6) Inloggningsflöde (GitLab)

Flöde i stora drag:

1. Användare klickar "Logga in med GitLab" på `/`.
2. Route `/auth/gitlab` startar `passport.authenticate('gitlab', ...)` via OIDC-strategin.
3. GitLab skickar tillbaka till callback (`/auth/gitlab/callback` eller `/auth/oidc/callback`).
4. Passport-strategin `gitlab` (OpenID Connect) byter code -> tokens.
5. OIDC-strategin hämtar profil via `userInfoURL` (`/oauth/userinfo`).
6. Profilen normaliseras till gemensam user-shape och sparas i session.
7. Redirect till `/dashboard`.

Bakåtkompatibilitet:

- `/auth/oidc` finns kvar och redirectar till `/auth/gitlab`.
- `/auth/oidc/callback` stöds fortfarande för äldre callback-konfiguration.

---

## 7) Inloggningsflöde (Google)

Flöde:

1. Användare klickar "Logga in med Google".
2. Route `/auth/google` kör `passport.authenticate('google', ...)` med scope `profile` och `email`.
3. Google callback `/auth/google/callback` returnerar användarprofil.
4. Profilen normaliseras till samma user-format som GitLab.
5. Session etableras.
6. Redirect till `/dashboard`.

Om Google inte är konfigurerat:

- knappen visas som disabled på startsidan
- route `/auth/google` skickar till `/?error=google_not_configured`

---

## 8) Sessioner och säkerhet

Sessioner:

- Hanteras av `express-session` i [src/middleware.js](src/middleware.js).
- Cookie-inställningar:
  - `httpOnly: true`
  - `sameSite: 'lax'`
  - `secure: true` när `NODE_ENV=production`
  - `maxAge: 8 timmar`

Produktion:

- När `NODE_ENV=production` sätts `app.set('trust proxy', 1)`.

CSRF-skydd (GitLab):

- `passport-openidconnect` hanterar OIDC-flödets `state` internt under authenticate-flödet.

Tänk på:

- Denna app är avsedd för lärande/test.
- För skarp drift bör du lägga till fler skydd, bättre felhantering, audit/logging och secrets-hantering via säker vault.

---

## 9) Routes

Publika:

- `GET /`
- `GET /auth/gitlab`
- `GET /auth/oidc` (alias)
- `GET /auth/gitlab/callback`
- `GET /auth/oidc/callback` (alias)
- `GET /auth/google`
- `GET /auth/google/callback`

Skyddade:

- `GET /dashboard` (kräver inloggning)

Session/logout:

- `GET /logout`

---

## 10) Felsökning

### Problem: "The redirect URI included is not valid" (GitLab)

Orsak:

- callback URL i appen matchar inte callback URL registrerad i GitLab.

Lösning:

1. Kontrollera `GITLAB_CALLBACK_URL` i [.env](.env).
2. Kontrollera redirect URI i GitLab OAuth-app.
3. Se till att de matchar exakt (schema, host, port, path).
4. Lägg gärna in både:
   - `http://localhost:3000/auth/oidc/callback`
   - `http://localhost:3000/auth/gitlab/callback`

### Problem: Google-login verkar inaktivt

Orsak:

- `GOOGLE_CLIENT_ID` och/eller `GOOGLE_CLIENT_SECRET` saknas i `.env`.

Lösning:

1. Fyll i båda variablerna.
2. Starta om servern.

### Problem: redirect_uri_mismatch (Google)

Orsak:

- callback i `.env` matchar inte Google Cloud redirect URI.

Lösning:

- samma exakta värde på båda ställen:
  - `http://localhost:3000/auth/google/callback`

### Problem: appen startar men dashboard visar hälsodata-fel

Orsak:

- extern endpoint `http://varberg.ddns.net/health` är nere eller otillgänglig.

Lösning:

- kontrollera internet/endpoint
- appen hanterar detta och visar fel på sidan

---

## 11) Utvecklingsidéer

Naturliga nästa steg:

- Införa templating (t.ex. EJS) i stället för inline-HTML i strängar.
- Lägga till central error middleware för bättre felsidor.
- Lägga till logger (pino/winston) med request-id.
- Lägga till tester för handlers och auth-flöden.
- Spara användare i databas i stället för enbart session-objekt i minnet.
- Skapa `.env.example` och lägga `.env` i `.gitignore` om det inte redan är gjort.

---

## 12) Läsordning för nybörjare

Om du öppnar filerna i denna ordning blir det lättare att förstå helheten utan att drunkna i detaljer.

1. [README.md](README.md)

- Du får koncepten först: vad appen gör, vilka flöden som finns, och vilka filer som ansvarar för vad.

1. [index.js](index.js)

- Visar hur lite startfilen gör: ladda environment och starta servern.

1. [src/server.js](src/server.js)

- Här ser du den verkliga "startpunkten" i appen: konfiguration av auth, middleware och routes.

1. [src/config.js](src/config.js)

- Förstå vilka environment-variabler som styr appens beteende.

1. [src/routes.js](src/routes.js)

- Få en karta över alla endpoints innan du går in i implementation.

1. [src/handlers.js](src/handlers.js)

- Här finns beteendet för startsida, dashboard och logout (samt auth-complete redirect).

1. [src/views.js](src/views.js)

- Här ser du hur HTML-sidorna byggs och hur felmeddelanden/debug-info presenteras.

1. [src/middleware.js](src/middleware.js)

- Förstå sessionshantering och access-kontroll via `ensureAuthenticated`.

1. [src/auth.js](src/auth.js)

- Sist: provider-detaljerna för Passport (GitLab/Google), tokenflöde och profilnormalisering.

Tips:

- När du felsöker en specifik route, börja alltid i [src/routes.js](src/routes.js), hoppa sedan till motsvarande handler i [src/handlers.js](src/handlers.js), och till sist till view-funktion i [src/views.js](src/views.js) om det gäller UI-utdata.
- När ett OAuth-problem uppstår, kontrollera först [src/config.js](src/config.js) och sedan strategierna i [src/auth.js](src/auth.js).

---

## 13) Första 30 Minuterna

Den här mini-planen är gjord för att du snabbt ska få känslan för hur allt hänger ihop.

### 0-5 min: Starta och orientera dig

1. Starta appen:

```bash
node index.js
```

1. Öppna `http://localhost:3000`.
2. Bekräfta att du ser två inloggningsalternativ och dev-debugpanelen.

Mål:

- Du ser att appen kör och vilken miljö/config som är aktiv.

### 5-12 min: Följ en request i koden

1. Öppna [src/routes.js](src/routes.js) och hitta `GET /`.
2. Följ vidare till `handleHome` i [src/handlers.js](src/handlers.js).
3. Följ vidare till `renderLoginPage` i [src/views.js](src/views.js).

Mål:

- Du ser den klassiska kedjan: Route -> Handler -> View.

### 12-18 min: Gör en enkel UI-ändring

1. I [src/views.js](src/views.js), ändra login-rubriken till något eget, till exempel:

- från "Välkommen till LekaAuth2 (OIDC/OAuth)"
- till "Välkommen till mitt auth-labb"

1. Spara och uppdatera browsern.

Mål:

- Du ser direkt vilken fil som påverkar vad i UI.

### 18-24 min: Lägg till en egen skyddad route

1. I [src/handlers.js](src/handlers.js), skapa en ny handler, t.ex. `handleProfile`, som returnerar enkel HTML med namn/provider.
2. I [src/routes.js](src/routes.js), registrera route:

- `GET /profile` med `ensureAuthenticated` och din nya handler.

1. Testa i browsern:

- Oinloggad: ska redirecta till `/`
- Inloggad: ska visa sidan

Mål:

- Du tränar på middleware + routekoppling i praktiken.

### 24-30 min: Förstå auth-konfig

1. Öppna [src/config.js](src/config.js) och identifiera vilka env-variabler som styr Google/GitLab.
2. Öppna [src/auth.js](src/auth.js) och läs `configurePassport`.
3. Förklara för dig själv i en mening:

- "När används gitlab-strategin och när används google-strategin?"

Mål:

- Du får mental modell för hur providers kopplas in.

### Bonus efter 30 min

1. Lägg till en tredje knapp på startsidan som går till `/profile` (bara för inloggade).
2. Flytta inline-styles till en separat CSS-fil.
3. Skapa `.env.example` utan hemligheter.

---

## 14) Innan Push Checklista

Använd denna snabba checklista innan du pushar till GitHub/GitLab.

1. Kontrollera att `.env` inte är staged

Git Bash:

```bash
git status
```

PowerShell:

```powershell
git status
```

Du ska inte se `.env` i "Changes to be committed".

1. Kontrollera att `.env.example` finns och är uppdaterad

- Filen [.env.example](.env.example) ska innehålla alla nycklar som behövs.
- Filen ska aldrig innehålla riktiga hemligheter.

1. Kontrollera att `.gitignore` innehåller `.env`

- Bekräfta att [.gitignore](.gitignore) ignorerar `.env` och lokala cachefiler.

1. Kör en snabb starttest

```bash
node index.js
```

- Verifiera att appen startar utan crash.
- Verifiera att startsidan laddas på `http://localhost:3000`.

1. Gör en snabb auth-sanity check

- GitLab-knappen syns och fungerar.
- Google-knappen är aktiv om Google-keys är satta, annars disabled med tydligt meddelande.

1. Valfritt men rekommenderat: sök efter uppenbara hemligheter i kod

Git Bash / PowerShell:

```bash
rg "CLIENT_SECRET|SESSION_SECRET|GOCSPX|gloas-" .
```

Resultatet ska normalt bara visa placeholders i [README.md](README.md) och [.env.example](.env.example), inte riktiga värden.

---

## Kort sammanfattning

Appen är nu uppdelad i små, tydliga moduler där varje fil har ett ansvar.
Det gör koden mer läsbar, enklare att förändra och enklare att felsöka när något i auth-flödet går fel.
