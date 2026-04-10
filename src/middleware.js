const session = require('express-session');

function configureMiddleware(app, passport, config) {
    if (config.isProduction) {
        app.set('trust proxy', 1);
    }

    app.use(session({
        name: config.session.cookieName,
        secret: config.session.secret,
        resave: false,
        saveUninitialized: false,
        cookie: {
            httpOnly: true,
            sameSite: 'lax',
            secure: config.isProduction,
            maxAge: 1000 * 60 * 60 * 8
        }
    }));

    app.use(passport.initialize());
    app.use(passport.session());
}

function ensureAuthenticated(req, res, next) {
    if (req.isAuthenticated()) {
        return next();
    }

    return res.redirect('/');
}

module.exports = {
    configureMiddleware,
    ensureAuthenticated
};
