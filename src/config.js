const config = {
    port: process.env.PORT || 3000,
    isProduction: process.env.NODE_ENV === 'production',
    googleAuthEnabled: Boolean(process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET),
    gitlab: {
        siteUrl: process.env.GITLAB_SITE_URL,
        clientId: process.env.GITLAB_CLIENT_ID,
        clientSecret: process.env.GITLAB_CLIENT_SECRET,
        callbackUrl: process.env.GITLAB_CALLBACK_URL || 'http://localhost:3000/auth/gitlab/callback'
    },
    google: {
        clientId: process.env.GOOGLE_CLIENT_ID,
        clientSecret: process.env.GOOGLE_CLIENT_SECRET,
        callbackUrl: process.env.GOOGLE_CALLBACK_URL || 'http://localhost:3000/auth/google/callback'
    },
    session: {
        secret: process.env.SESSION_SECRET,
        cookieName: process.env.SESSION_COOKIE_NAME || 'lekaauth.sid'
    }
};

module.exports = config;
