const axios = require('axios');
const { createBankIdMockService } = require('./bankidMock');

function createHandlers(config, views) {
    const bankIdMock = createBankIdMockService({
        completionData: config.bankIdMockUser
    });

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

    function startBankIdMock(req, res) {
        if (!config.bankIdMockEnabled) {
            return res.redirect('/?error=bankid_mock_disabled');
        }

        const order = bankIdMock.createOrder();
        return res.send(views.renderBankIdMockPage(order));
    }

    function collectBankIdMock(req, res) {
        if (!config.bankIdMockEnabled) {
            return res.status(404).json({
                status: 'failed',
                hintCode: 'mock_disabled'
            });
        }

        const order = bankIdMock.collectOrder(req.params.orderRef);
        if (!order) {
            return res.status(404).json({
                status: 'failed',
                hintCode: 'invalid_order_ref'
            });
        }

        if (order.status === 'complete') {
            return res.json({
                status: 'complete',
                completionData: order.completionData
            });
        }

        return res.json({
            status: 'pending',
            hintCode: 'outstanding_transaction'
        });
    }

    function completeBankIdMock(req, res, next) {
        const order = bankIdMock.collectOrder(req.params.orderRef);
        if (!order || order.status !== 'complete') {
            return res.redirect('/?error=bankid_mock_invalid_order');
        }

        const user = {
            provider: 'bankid-mock',
            providerId: order.completionData.personalNumber,
            email: null,
            displayName: order.completionData.name,
            username: order.completionData.personalNumber,
            raw: {
                ...order.completionData,
                orderRef: order.orderRef
            }
        };

        return req.login(user, (err) => {
            if (err) {
                return next(err);
            }

            bankIdMock.deleteOrder(order.orderRef);
            return res.redirect('/dashboard');
        });
    }

    return {
        handleHome,
        completeAuth,
        handleDashboard,
        handleLogout,
        startBankIdMock,
        collectBankIdMock,
        completeBankIdMock
    };
}

module.exports = { createHandlers };
