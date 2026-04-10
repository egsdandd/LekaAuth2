const axios = require('axios');

function createHandlers(config, views) {
    function handleHome(req, res) {
        if (req.isAuthenticated()) {
            return res.redirect('/dashboard');
        }

        return res.send(views.renderLoginPage(req.query.error, config));
    }

    function completeAuth(req, res) {
        return res.redirect('/dashboard');
    }

    async function handleDashboard(req, res) {
        const providerName = views.getProviderLabel(req.user);
        const friendlyName = views.getFriendlyUserName(req.user);

        try {
            const response = await axios.get('http://varberg.ddns.net/health');
            return res.send(views.renderDashboardPage({
                friendlyName,
                providerName,
                data: response.data,
                errorMessage: null
            }));
        } catch (error) {
            console.error('Error fetching health data:', error.message);
            return res.send(views.renderDashboardPage({
                friendlyName,
                providerName,
                data: null,
                errorMessage: error.message
            }));
        }
    }

    function handleLogout(req, res, next) {
        req.logout((err) => {
            if (err) {
                return next(err);
            }

            return res.redirect('/');
        });
    }

    return {
        handleHome,
        completeAuth,
        handleDashboard,
        handleLogout
    };
}

module.exports = { createHandlers };
