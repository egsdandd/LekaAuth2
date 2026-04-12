const config = {
    port: process.env.PORT || 3000,
    isProduction: process.env.NODE_ENV === 'production',
    googleAuthEnabled: Boolean(process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET),
    bankIdMockEnabled: process.env.BANKID_MOCK_ENABLED
        ? process.env.BANKID_MOCK_ENABLED === 'true'
        : process.env.NODE_ENV !== 'production',
    bankIdMockUser: {
        personalNumber: process.env.BANKID_MOCK_PERSONAL_NUMBER || '199001011234',
        givenName: process.env.BANKID_MOCK_GIVEN_NAME || 'Test',
        surname: process.env.BANKID_MOCK_SURNAME || 'Anvandare',
        name: process.env.BANKID_MOCK_NAME || 'Test Anvandare'
    },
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
