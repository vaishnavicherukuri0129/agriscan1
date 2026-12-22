/**
 * Scan2Farm AI - Login & Registration View (Demo Local Auth Adapter)
 * Registration collects ONLY the four requested personal details:
 *   1. Full Name
 *   2. Phone Number
 *   3. Location (Village/City and District)
 *   4. Address
 * No Email, Password, or Confirm Password fields.
 */
window.Scan2Farm = window.Scan2Farm || {};
window.Scan2Farm.views = window.Scan2Farm.views || {};

(function () {
  let mode = 'login'; // 'login' | 'register'

  function escapeAttr(val) {
    return String(val || '')
      .replace(/&/g, '&amp;')
      .replace(/"/g, '&quot;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;');
  }

  window.Scan2Farm.views.auth = {
    setMode: function (nextMode) {
      mode = nextMode === 'register' ? 'register' : 'login';
    },

    render: function () {
      const ic = window.Scan2Farm.icon;
      const t = window.Scan2Farm.t;
      const auth = window.Scan2Farm.authService;
      const isLogin = mode === 'login';

      const formHtml = isLogin
        ? '<form id="auth-login-form" novalidate>' +
          '  <div class="auth-form-intro">' +
          '    <h2>Welcome Back</h2>' +
          '    <p>Enter your registered 10-digit phone number to open Scan2Farm AI.</p>' +
          '  </div>' +
          '  <div class="form-group mb-12">' +
          '    <label for="login-phone">Phone Number</label>' +
          '    <div class="auth-input-wrap">' +
          '      <span class="auth-input-icon">' + ic('phone', 17) + '</span>' +
          '      <input id="login-phone" class="form-control auth-input-padded" type="tel" inputmode="numeric" maxlength="14" autocomplete="tel" required>' +
          '    </div>' +
          '    <div class="field-error" id="err-login-phone"></div>' +
          '  </div>' +
          '  <button type="submit" class="btn btn-primary btn-lg auth-submit-btn">' + ic('arrowRight', 18) + ' Login</button>' +
          '  <div class="auth-switch-prompt">' +
          '    New to Scan2Farm AI? <button type="button" class="auth-link-btn" id="auth-go-register">Register here</button>' +
          '  </div>' +
          '</form>'
        : '<form id="auth-register-form" novalidate>' +
          '  <div class="auth-form-intro">' +
          '    <h2>Create Farmer Profile</h2>' +
          '    <p>Register once with your basic details. Your profile stays saved for future visits.</p>' +
          '  </div>' +
          '  <div class="form-group mb-12">' +
          '    <label for="reg-name">Full Name</label>' +
          '    <input id="reg-name" class="form-control" type="text" autocomplete="name" required>' +
          '    <div class="field-error" id="err-reg-fullName"></div>' +
          '  </div>' +
          '  <div class="form-group mb-12">' +
          '    <label for="reg-phone">Phone Number</label>' +
          '    <input id="reg-phone" class="form-control" type="tel" inputmode="numeric" maxlength="14" autocomplete="tel" required>' +
          '    <div class="field-error" id="err-reg-phone"></div>' +
          '  </div>' +
          '  <div class="form-group mb-12">' +
          '    <label for="reg-location">Location (Village/City and District)</label>' +
          '    <input id="reg-location" class="form-control" type="text" autocomplete="address-level2" required>' +
          '    <div class="field-error" id="err-reg-location"></div>' +
          '  </div>' +
          '  <div class="form-group mb-12">' +
          '    <label for="reg-address">Address</label>' +
          '    <textarea id="reg-address" class="form-control auth-textarea" rows="3" autocomplete="street-address" required></textarea>' +
          '    <div class="field-error" id="err-reg-address"></div>' +
          '  </div>' +
          '  <button type="submit" class="btn btn-primary btn-lg auth-submit-btn">' + ic('checkCircle', 18) + ' Register &amp; Continue</button>' +
          '  <div class="auth-switch-prompt">' +
          '    Already registered? <button type="button" class="auth-link-btn" id="auth-go-login">Back to Login</button>' +
          '  </div>' +
          '</form>';

      const demoNote = auth.isDemo()
        ? '<div class="auth-demo-note">' +
          '  ' + ic('shield', 16) +
          '  <div><strong>Demo Authentication:</strong> Accounts are stored locally in your browser because no backend auth server is configured. Do not treat this as real production security. For production, plug in a backend OTP/auth provider via <code>Scan2Farm.authService.registerProvider()</code>.</div>' +
          '</div>'
        : '';

      return '' +
        '<div class="auth-page">' +
        '  <div class="auth-card">' +
        '    <div class="auth-visual">' +
        '      <img class="auth-visual-bg" src="assets/images/hero-farm.jpg" alt="Green farmland in Andhra Pradesh">' +
        '      <div class="auth-visual-scrim"></div>' +
        '      <div class="auth-visual-body">' +
        '        <div class="auth-brand-row">' +
        '          <div class="brand-mark">' + ic('leaf', 24) + '</div>' +
        '          <div>' +
        '            <div class="brand-title" style="font-size:1.25rem;color:#fff">' + t('brand') + '</div>' +
        '            <div class="brand-sub">Andhra Pradesh Smart Ag</div>' +
        '          </div>' +
        '        </div>' +
        '        <h1 class="auth-visual-title">' + t('hero_title') + '</h1>' +
        '        <p class="auth-visual-desc">' + t('tagline') + '</p>' +
        '        <ul class="auth-highlights">' +
        '          <li>' + ic('checkCircle', 16) + '<span>Visible soil scanning via camera or upload</span></li>' +
        '          <li>' + ic('checkCircle', 16) + '<span>Andhra Pradesh crop suitability &amp; yield estimates</span></li>' +
        '          <li>' + ic('checkCircle', 16) + '<span>Weather alerts &amp; Telugu voice assistance</span></li>' +
        '        </ul>' +
        '      </div>' +
        '    </div>' +

        '    <div class="auth-panel">' +
        '      <div class="auth-panel-top">' +
        '        <span class="badge badge-demo">' + ic('info', 12) + ' ' + (auth.isDemo() ? 'Demo Login' : 'Secure Login') + '</span>' +
        '        <button type="button" class="btn btn-soft btn-sm" id="auth-lang-btn">' + ic('globe', 14) + ' ' + t('lang_label') + '</button>' +
        '      </div>' +

        '      <div class="auth-tabs" role="tablist">' +
        '        <button type="button" class="auth-tab ' + (isLogin ? 'active' : '') + '" id="tab-login" role="tab" aria-selected="' + isLogin + '">Login</button>' +
        '        <button type="button" class="auth-tab ' + (!isLogin ? 'active' : '') + '" id="tab-register" role="tab" aria-selected="' + (!isLogin) + '">Register</button>' +
        '      </div>' +

        formHtml +
        demoNote +
        '    </div>' +
        '  </div>' +
        '</div>';
    },

    bind: function () {
      const renderAgain = function () { window.Scan2Farm.renderCurrentView(); };
      const tabLogin = document.getElementById('tab-login');
      const tabRegister = document.getElementById('tab-register');
      const goRegister = document.getElementById('auth-go-register');
      const goLogin = document.getElementById('auth-go-login');
      const langBtn = document.getElementById('auth-lang-btn');

      if (tabLogin) tabLogin.addEventListener('click', function () { mode = 'login'; renderAgain(); });
      if (tabRegister) tabRegister.addEventListener('click', function () { mode = 'register'; renderAgain(); });
      if (goRegister) goRegister.addEventListener('click', function () { mode = 'register'; renderAgain(); });
      if (goLogin) goLogin.addEventListener('click', function () { mode = 'login'; renderAgain(); });
      if (langBtn) {
        langBtn.addEventListener('click', function () {
          window.Scan2Farm.setLanguage(window.Scan2Farm.state.lang === 'en' ? 'te' : 'en');
        });
      }

      const loginForm = document.getElementById('auth-login-form');
      if (loginForm) {
        loginForm.addEventListener('submit', function (e) {
          e.preventDefault();
          const phoneInput = document.getElementById('login-phone');
          const errEl = document.getElementById('err-login-phone');
          phoneInput.classList.remove('is-invalid');
          errEl.textContent = '';

          const res = window.Scan2Farm.authService.login(phoneInput.value);
          if (!res.ok) {
            phoneInput.classList.add('is-invalid');
            errEl.textContent = res.error;
            window.Scan2Farm.toast(res.error, 'error');
            return;
          }
          window.Scan2Farm.onLoginSuccess(res.user);
        });
      }

      const regForm = document.getElementById('auth-register-form');
      if (regForm) {
        regForm.addEventListener('submit', function (e) {
          e.preventDefault();
          const fields = {
            fullName: document.getElementById('reg-name'),
            phone: document.getElementById('reg-phone'),
            location: document.getElementById('reg-location'),
            address: document.getElementById('reg-address')
          };

          Object.keys(fields).forEach(function (k) {
            fields[k].classList.remove('is-invalid');
            const err = document.getElementById('err-reg-' + k);
            if (err) err.textContent = '';
          });

          const res = window.Scan2Farm.authService.register({
            fullName: fields.fullName.value,
            phone: fields.phone.value,
            location: fields.location.value,
            address: fields.address.value
          });

          if (!res.ok) {
            if (res.errors) {
              Object.keys(res.errors).forEach(function (k) {
                if (fields[k]) fields[k].classList.add('is-invalid');
                const err = document.getElementById('err-reg-' + k);
                if (err) err.textContent = res.errors[k];
              });
            }
            window.Scan2Farm.toast(res.error || 'Registration failed.', 'error');
            return;
          }

          mode = 'login';
          window.Scan2Farm.onLoginSuccess(res.user, 'Registration successful! Welcome, ' + escapeAttr(res.user.fullName) + '.');
        });
      }
    }
  };
})();
