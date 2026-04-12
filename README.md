# LekaAuth2

LekaAuth2 är en liten Node.js/Express-app för att lära sig OAuth 2.0/OIDC-liknande inloggningsflöden med flera identity providers.

Appen stödjer:

- Inloggning med LNU GitLab
- Inloggning med Google
- BankID-mock för lokalt testflöde
- Session-baserad inloggning med Passport
- Skyddad dashboard med extern API-konsumtion
- Tydliga felmeddelanden och development-debug-info på startsidan

Målet med projektet är pedagogik: det ska vara lätt att läsa, lätt att testa och lätt att felsöka.

### Teknisk status (Authentication)

- **GitLab-inloggning**: OpenID Connect (OIDC)
- **Google-inloggning**: OAuth2
- **BankID-mock**: lokal simulering av BankID-flödet för utveckling/test

## Snabbstart

Om du bara vill få igång appen snabbt:

1. Kopiera [.env.example](.env.example) till [.env](.env).
2. Kontrollera att `SESSION_SECRET`, GitLab-uppgifter och eventuella Google-uppgifter finns i [.env](.env).
3. Kör:

```bash
npm install
node index.js
```

Öppna sedan `http://localhost:3000` i webbläsaren. I development-läge ser du tre inloggningsalternativ, inklusive BankID-mock. Du kan stänga av den med `BANKID_MOCK_ENABLED=false` i [.env](.env) om du vill.

---

## Innehåll

1. Vad appen gör
2. Projektstruktur
3. Hur appen startar
4. Arkitekturskiss och requestflöde
5. Miljövariabler
6. Inloggningsflöde (GitLab)
7. Inloggningsflöde (Google)
8. Inloggningsflöde (BankID-mock)
9. Sessioner och säkerhet
10. Routes
11. Felsökning
12. Utvecklingsidéer
13. Läsordning för nybörjare
14. Första 30 Minuterna
15. Innan Push Checklista

---

## 1) Vad appen gör

När du öppnar appen på `/` får du tre val:

- Logga in med GitLab
- Logga in med Google
- Logga in med BankID (Mock)

Efter lyckad inloggning:

- användaren läggs i sessionen
- du skickas till `/dashboard`
- dashboarden hämtar data från `http://varberg.ddns.net/health`

Om något går fel i auth-flödet visas ett tydligt felmeddelande på startsidan.

I development-läge visas även en debug-panel som berättar om konfiguration saknas.
BankID-mock kan slås på och av via `BANKID_MOCK_ENABLED` i `.env`.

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
- [src/bankidMock.js](src/bankidMock.js): Separat mock-modul som skapar och hanterar BankID-testordrar.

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
- `src/bankidMock.js` innehåller den lokala simuleringen av BankID-flödet.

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

### Requestflöde: Login med BankID-mock

```mermaid
sequenceDiagram
   participant U as User Browser
   participant R as routes.js
   participant H as handlers.js
   participant M as bankidMock.js

   U->>R: GET /auth/bankid/mock/start
   R->>H: startBankIdMock()
   H->>M: createOrder()
   M-->>U: HTML-sida med polling
   U->>R: GET /auth/bankid/mock/collect/:orderRef
   R->>H: collectBankIdMock()
   H->>M: collectOrder()
   M-->>U: pending -> complete
   U->>R: GET /auth/bankid/mock/complete/:orderRef
   R->>H: completeBankIdMock()
   H-->>U: session etablerad
   U->>R: GET /dashboard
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

`src/config.js` är lagret som normaliserar värden från `process.env` till en ren struktur som resten av appen använder. Det är därför `.env` och `config.js` inte ser likadana ut: `.env` är rådata, medan `config.js` är den interna app-konfigurationen.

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

Valfritt för utveckling/test:

- `BANKID_MOCK_ENABLED`
- `BANKID_MOCK_PERSONAL_NUMBER`
- `BANKID_MOCK_GIVEN_NAME`
- `BANKID_MOCK_SURNAME`
- `BANKID_MOCK_NAME`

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

BankID-mock exempel:

```env
BANKID_MOCK_ENABLED=true
BANKID_MOCK_PERSONAL_NUMBER=199001011234
BANKID_MOCK_GIVEN_NAME=Test
BANKID_MOCK_SURNAME=Anvandare
BANKID_MOCK_NAME=Test Anvandare
```

Viktigt:

- `GOOGLE_CLIENT_ID` + `GOOGLE_CLIENT_SECRET` måste båda finnas för att Google-routes ska aktiveras.
- `GITLAB_CALLBACK_URL` måste exakt matcha callback som är registrerad i GitLab OAuth-applikationen.
- `GOOGLE_CALLBACK_URL` måste exakt matcha redirect URI i Google Cloud.
- `BANKID_MOCK_ENABLED=true` aktiverar den lokala mock-inloggningen.
- BankID-mockens identitetsfält används bara för lokal utveckling och kan ändras i `.env`.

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

## 8) Inloggningsflöde (BankID-mock)

BankID-mock är inte en riktig BankID-integrering. Den finns för att du ska kunna testa loginflödet lokalt utan avtal eller externa BankID-uppgifter.

Flöde:

1. Användare klickar "Logga in med BankID (Mock)".
2. Route `/auth/bankid/mock/start` skapar en mock-order och visar en enkel status-sida.
3. Sidan pollar `/auth/bankid/mock/collect/:orderRef` med jämna mellanrum.
4. När mockordern blir klar går browsern vidare till `/auth/bankid/mock/complete/:orderRef`.
5. Handlern skapar en session med en mockad användare och skickar vidare till `/dashboard`.

Konfiguration:

- `BANKID_MOCK_ENABLED=true` aktiverar funktionen.
- Om variablerna för testidentitet saknas används standardvärden.
- Dev-debugpanelen visar vilken mock-identitet som används.

### Så testar du BankID-mocken

1. Sätt `BANKID_MOCK_ENABLED=true` i [.env](.env).
2. Starta om appen med `node index.js`.
3. Öppna `http://localhost:3000`.
4. Klicka på `Logga in med BankID (Mock)`.
5. Vänta tills statusen byter från väntande till klar.
6. Du skickas automatiskt till `/dashboard` när sessionen har skapats.

Om du vill kontrollera vilken testidentitet som används kan du titta i debugpanelen på startsidan eller ändra följande värden i [.env](.env):

- `BANKID_MOCK_PERSONAL_NUMBER`
- `BANKID_MOCK_GIVEN_NAME`
- `BANKID_MOCK_SURNAME`
- `BANKID_MOCK_NAME`

---

## 9) Sessioner och säkerhet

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

## 10) Routes

Publika:

- `GET /`
- `GET /auth/gitlab`
- `GET /auth/oidc` (alias)
- `GET /auth/gitlab/callback`
- `GET /auth/oidc/callback` (alias)
- `GET /auth/google`
- `GET /auth/google/callback`
- `GET /auth/bankid/mock/start`
- `GET /auth/bankid/mock/collect/:orderRef`
- `GET /auth/bankid/mock/complete/:orderRef`

Skyddade:

- `GET /dashboard` (kräver inloggning)

Session/logout:

- `GET /logout`

---

## 11) Felsökning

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

### Problem: BankID-mockknappen syns inte

Orsak:

- `BANKID_MOCK_ENABLED` är inte satt till `true`.

Lösning:

1. Sätt `BANKID_MOCK_ENABLED=true` i [.env](.env).
2. Starta om servern.

### Problem: BankID-mock använder fel testidentitet

Orsak:

- testidentitetsvariablerna i [.env](.env) skiljer sig från [.env.example](.env.example).

Lösning:

1. Uppdatera `BANKID_MOCK_PERSONAL_NUMBER`, `BANKID_MOCK_GIVEN_NAME`, `BANKID_MOCK_SURNAME` och `BANKID_MOCK_NAME`.
2. Ladda om appen.

---

## 12) Utvecklingsidéer

Naturliga nästa steg är att ersätta inline-HTML med templating, lägga till bättre felhantering/loggning och flytta auth-data till en riktig databas om appen ska växa. BankID-mocken kan senare bytas mot riktig BankID-integration eller en extern sandbox.

---

## 13) Snabb felsökning

- GitLab-fel: kontrollera att callback-URL i [.env](.env) matchar GitLab exakt.
- Google-fel: kontrollera att båda Google-nycklarna finns och att callback-URL matchar Google Cloud.
- BankID-mock syns inte: sätt `BANKID_MOCK_ENABLED=true` och starta om.
- BankID-mock visar fel identitet: uppdatera `BANKID_MOCK_*`-variablerna i [.env](.env).

---

## 14) Checklista före push

- Se till att `.env` inte är staged.
- Se till att [.env.example](.env.example) bara innehåller mallvärden.
- Kör `node index.js` och verifiera att startsidan laddas.
- Kontrollera att GitLab-, Google- och BankID-alternativen beter sig som förväntat.

---

## Kort sammanfattning

Appen är uppdelad i små moduler med tydliga ansvar: config, auth, middleware, handlers, views, routes och BankID-mock. Det gör flödet lättare att läsa, testa och ändra.
