function registerRoutes(app, passport, config, handlers, ensureAuthenticated) {
    app.get('/', handlers.handleHome);

    app.get('/auth/gitlab', passport.authenticate('gitlab', {
        scope: ['openid', 'profile', 'email', 'read_user'],
        prompt: 'login'
    }));
    app.get('/auth/oidc', (req, res) => res.redirect('/auth/gitlab'));

    app.get(
        '/auth/gitlab/callback',
        passport.authenticate('gitlab', { failureRedirect: '/?error=gitlab_auth_failed' }),
        handlers.completeAuth
    );

    app.get(
        '/auth/oidc/callback',
        passport.authenticate('gitlab', { failureRedirect: '/?error=gitlab_auth_failed' }),
        handlers.completeAuth
    );

    if (config.googleAuthEnabled) {
        app.get('/auth/google', passport.authenticate('google', {
            scope: ['profile', 'email'],
            prompt: 'select_account'
        }));

        app.get(
            '/auth/google/callback',
            passport.authenticate('google', { failureRedirect: '/?error=google_auth_failed' }),
            handlers.completeAuth
        );
    } else {
        app.get('/auth/google', (req, res) => res.redirect('/?error=google_not_configured'));
    }

    if (config.bankIdMockEnabled) {
        app.get('/auth/bankid/mock/start', handlers.startBankIdMock);
        app.get('/auth/bankid/mock/collect/:orderRef', handlers.collectBankIdMock);
        app.get('/auth/bankid/mock/complete/:orderRef', handlers.completeBankIdMock);
    } else {
        app.get('/auth/bankid/mock/start', (req, res) => res.redirect('/?error=bankid_mock_disabled'));
    }

    app.get('/dashboard', ensureAuthenticated, handlers.handleDashboard);
    app.get('/logout', handlers.handleLogout);
}

module.exports = { registerRoutes };
