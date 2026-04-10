const OpenIDConnectStrategy = require('passport-openidconnect').Strategy;
const GoogleStrategy = require('passport-google-oauth20').Strategy;

function normalizeGitLabUser(profile) {
    const firstEmail = profile.emails && profile.emails[0] ? profile.emails[0].value : null;

    return {
        provider: 'gitlab',
        providerId: String(profile.id),
        email: firstEmail,
        displayName: profile.displayName || profile.username || 'GitLab User',
        username: profile.username || null,
        raw: profile
    };
}

function normalizeGoogleUser(profile) {
    return {
        provider: 'google',
        providerId: profile.id,
        email: profile.emails && profile.emails[0] ? profile.emails[0].value : null,
        displayName: profile.displayName || 'Google User',
        username: null,
        raw: profile
    };
}

function configurePassport(passport, config) {
    passport.use('gitlab', new OpenIDConnectStrategy(
        {
            issuer: config.gitlab.siteUrl,
            authorizationURL: `${config.gitlab.siteUrl}/oauth/authorize`,
            tokenURL: `${config.gitlab.siteUrl}/oauth/token`,
            userInfoURL: `${config.gitlab.siteUrl}/oauth/userinfo`,
            clientID: config.gitlab.clientId,
            clientSecret: config.gitlab.clientSecret,
            callbackURL: config.gitlab.callbackUrl,
            scope: ['openid', 'profile', 'email', 'read_user']
        },
        function verifyGitLab(issuer, profile, cb) {
            return cb(null, normalizeGitLabUser(profile));
        }
    ));

    if (config.googleAuthEnabled) {
        passport.use('google', new GoogleStrategy(
            {
                clientID: config.google.clientId,
                clientSecret: config.google.clientSecret,
                callbackURL: config.google.callbackUrl
            },
            function verifyGoogle(accessToken, refreshToken, profile, cb) {
                return cb(null, normalizeGoogleUser(profile));
            }
        ));
    }

    passport.serializeUser((user, done) => done(null, user));
    passport.deserializeUser((obj, done) => done(null, obj));
}

module.exports = { configurePassport };
