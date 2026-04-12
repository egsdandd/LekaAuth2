function getProviderLabel(user) {
    if (!user || !user.provider) {
        return 'okand provider';
    }

    if (user.provider === 'gitlab') {
        return 'LNU GitLab';
    }

    if (user.provider === 'google') {
        return 'Google';
    }

    if (user.provider === 'bankid-mock') {
        return 'BankID (Mock)';
    }

    return user.provider;
}

function getFriendlyUserName(user) {
    if (!user) {
        return 'Anvandare';
    }

    if (user.provider === 'gitlab' && user.raw && user.raw.name) {
        return user.raw.name;
    }

    return user.displayName || user.email || user.username || 'Anvandare';
}

function getLoginErrorMessage(errorCode) {
    const errorMessages = {
        invalid_state: 'Inloggningen stoppades av säkerhetsskäl (ogiltig state). Försök igen.',
        google_not_configured: 'Google-inloggning är inte konfigurerad än i .env.',
        gitlab_auth_failed: 'GitLab-inloggningen misslyckades. Kontrollera callback-URL och klientuppgifter.',
        google_auth_failed: 'Google-inloggningen misslyckades. Kontrollera callback-URL och klientuppgifter.',
        bankid_mock_disabled: 'BankID-mock är avstängd. Sätt BANKID_MOCK_ENABLED=true i .env för att aktivera den.',
        bankid_mock_invalid_order: 'BankID-mockordern är ogiltig eller inte klar ännu. Försök igen.'
    };

    return errorMessages[errorCode] || null;
}

function getDevConfigWarnings(config) {
    const warnings = [];

    if (!config.session.secret) {
        warnings.push('SESSION_SECRET saknas.');
    }

    if (!config.gitlab.clientId) {
        warnings.push('GITLAB_CLIENT_ID saknas.');
    }

    if (!config.gitlab.clientSecret) {
        warnings.push('GITLAB_CLIENT_SECRET saknas.');
    }

    if (!config.gitlab.siteUrl) {
        warnings.push('GITLAB_SITE_URL saknas.');
    }

    if (!config.googleAuthEnabled) {
        warnings.push('Google är inaktiverad: fyll i GOOGLE_CLIENT_ID och GOOGLE_CLIENT_SECRET för att aktivera.');
    }

    return warnings;
}

function renderLoginButtonSection(config) {
    const googleButton = config.googleAuthEnabled
        ? '<a href="/auth/google"><button style="padding: 10px 20px; cursor: pointer; font-size: 16px;">Logga in med Google</button></a>'
        : '<button disabled style="padding: 10px 20px; font-size: 16px; opacity: 0.6;">Google ej konfigurerad</button>';

    const bankIdButton = config.bankIdMockEnabled
        ? '<a href="/auth/bankid/mock/start"><button style="padding: 10px 20px; cursor: pointer; font-size: 16px;">Logga in med BankID (Mock)</button></a>'
        : '<button disabled style="padding: 10px 20px; font-size: 16px; opacity: 0.6;">BankID mock av</button>';

    return `
    <div style="display: flex; gap: 12px;">
      <a href="/auth/gitlab">
        <button style="padding: 10px 20px; cursor: pointer; font-size: 16px;">Logga in med GitLab</button>
      </a>
      ${googleButton}
            ${bankIdButton}
    </div>
  `;
}

function renderDevDebugSection(config) {
    if (config.isProduction) {
        return '';
    }

    const warnings = getDevConfigWarnings(config);
    const warningText = warnings.length > 0
        ? `<p style="font-family: sans-serif; margin: 10px 0 0 0; color: #b54708;"><strong>Saknas/att fixa:</strong> ${warnings.join(' ')}</p>`
        : '<p style="font-family: sans-serif; margin: 10px 0 0 0; color: #027a48;"><strong>All grundkonfiguration ser okej ut.</strong></p>';

    return `
    <div style="margin-top: 20px; border: 1px dashed #98a2b3; border-radius: 8px; padding: 12px; max-width: 760px; background: #fcfcfd;">
      <p style="font-family: sans-serif; margin: 0 0 8px 0; color: #344054;"><strong>Dev Debug:</strong> Konfigurationsstatus</p>
      <ul style="font-family: sans-serif; margin: 0; padding-left: 18px; color: #344054;">
        <li>NODE_ENV: ${process.env.NODE_ENV || 'inte satt'}</li>
        <li>GitLab aktiverad: ${Boolean(config.gitlab.clientId && config.gitlab.clientSecret && config.gitlab.siteUrl) ? 'ja' : 'nej'}</li>
        <li>Google aktiverad: ${config.googleAuthEnabled ? 'ja' : 'nej'}</li>
        <li>BankID mock aktiverad: ${config.bankIdMockEnabled ? 'ja' : 'nej'}</li>
        <li>BankID mock personnummer: ${config.bankIdMockUser.personalNumber}</li>
        <li>BankID mock förnamn: ${config.bankIdMockUser.givenName}</li>
        <li>BankID mock efternamn: ${config.bankIdMockUser.surname}</li>
        <li>BankID mock visningsnamn: ${config.bankIdMockUser.name}</li>
        <li>Session-cookie: ${config.session.cookieName}</li>
      </ul>
      ${warningText}
    </div>
  `;
}

function renderLoginPage(errorCode, config) {
    const errorMessage = getLoginErrorMessage(errorCode);
    const errorBanner = errorMessage
        ? `<p style="font-family: sans-serif; color: #b42318; background: #fef3f2; border: 1px solid #fecdca; padding: 10px 12px; border-radius: 6px; max-width: 640px;">${errorMessage}</p>`
        : '';

    return `
    <h1 style="font-family: sans-serif;">Välkommen till LekaAuth2 (OIDC/OAuth)</h1>
    <p style="font-family: sans-serif;">Välj hur du vill logga in.</p>
    ${errorBanner}
    ${renderLoginButtonSection(config)}
    ${renderDevDebugSection(config)}
  `;
}

function renderDashboardPage({ friendlyName, providerName, data, errorMessage }) {
    const healthSection = errorMessage
        ? `<p style="color: red; font-family: sans-serif;">Kunde inte hämta data från varberg.ddns.net/health. Fel: ${errorMessage}</p>`
        : `
      <h3 style="font-family: sans-serif;">Hälsostatus från varberg.ddns.net:</h3>
      <pre style="background: #f4f4f4; padding: 15px; border: 1px solid #ddd; font-family: monospace;">${JSON.stringify(data, null, 2)}</pre>
    `;

    const logoutButtonStyle = errorMessage
        ? 'padding: 10px 20px; cursor: pointer; font-size: 16px;'
        : 'padding: 10px 20px; cursor: pointer; background-color: #ff4d4d; color: white; border: none; font-size: 16px;';

    return `
    <h1 style="font-family: sans-serif;">Dashboard</h1>
    <p style="font-family: sans-serif;">Hej, ${friendlyName}!</p>
    <p style="font-family: sans-serif; color: gray;">Autentiserad via ${providerName}</p>
    <hr>
    ${healthSection}
    <hr>
    <a href="/logout">
      <button style="${logoutButtonStyle}">Logga ut</button>
    </a>
  `;
}

function renderBankIdMockPage(order) {
    return `
        <h1 style="font-family: sans-serif;">BankID Mock</h1>
        <p style="font-family: sans-serif;">Startar mockad BankID-inloggning. Detta tar cirka 5 sekunder.</p>
        <p style="font-family: sans-serif; color: gray;">orderRef: ${order.orderRef}</p>
        <p style="font-family: sans-serif; color: gray;">autoStartToken: ${order.autoStartToken}</p>
        <p id="status" style="font-family: sans-serif;">Status: väntar på legitimering...</p>
        <a href="/"><button style="padding: 10px 20px; cursor: pointer; font-size: 16px;">Avbryt</button></a>

        <script>
            (function poll() {
                fetch('/auth/bankid/mock/collect/${order.orderRef}')
                    .then(function (res) { return res.json(); })
                    .then(function (data) {
                        if (data.status === 'complete') {
                            var statusNode = document.getElementById('status');
                            statusNode.textContent = 'Status: klar. Loggar in...';
                            window.location.href = '/auth/bankid/mock/complete/${order.orderRef}';
                            return;
                        }

                        var statusNode = document.getElementById('status');
                        statusNode.textContent = 'Status: väntar på legitimering...';
                        setTimeout(poll, 1200);
                    })
                    .catch(function () {
                        var statusNode = document.getElementById('status');
                        statusNode.textContent = 'Status: fel i mock-flödet. Testa igen.';
                    });
            })();
        </script>
    `;
}

module.exports = {
    getProviderLabel,
    getFriendlyUserName,
    renderLoginPage,
    renderDashboardPage,
    renderBankIdMockPage
};
