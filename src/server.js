const express = require('express');
const passport = require('passport');

const config = require('./config');
const { configurePassport } = require('./auth');
const { configureMiddleware, ensureAuthenticated } = require('./middleware');
const views = require('./views');
const { createHandlers } = require('./handlers');
const { registerRoutes } = require('./routes');

function startServer() {
    const app = express();
    const handlers = createHandlers(config, views);

    configurePassport(passport, config);
    configureMiddleware(app, passport, config);
    registerRoutes(app, passport, config, handlers, ensureAuthenticated);

    app.listen(config.port, () => {
        console.log(`Servern körs på http://localhost:${config.port}`);
    });
}

module.exports = { startServer };
