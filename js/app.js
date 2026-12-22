/**
 * Scan2Farm AI - Main Application Controller & Router (with Auth Guard)
 */
window.Scan2Farm = window.Scan2Farm || {};

(function () {
  const NAV_ITEMS = [
    { id: 'scanner', key: 'nav_scanner', icon: 'camera' },
    { id: 'weather', key: 'nav_weather', icon: 'cloudRain' },
    { id: 'recommend', key: 'nav_recommend', icon: 'sprout' },
    { id: 'assistant', key: 'nav_assistant', icon: 'sparkles' },
    { id: 'profile', key: 'nav_profile', icon: 'user' }
  ];

  const BOTTOM_ITEMS = ['scanner', 'weather', 'recommend', 'assistant', 'profile'];

  let currentActiveView = null;

  function escHtml(val) {
    return String(val || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  window.Scan2Farm.toast = function (message, type) {
    const host = document.getElementById('toast-container');
    if (!host) return;
    const el = document.createElement('div');
    el.className = 'toast ' + (type || 'success');
    const icName = type === 'error' ? 'alert' : type === 'warning' ? 'alert' : type === 'info' ? 'info' : 'checkCircle';
    el.innerHTML = window.Scan2Farm.icon(icName, 17) + '<span>' + message + '</span>';
    host.appendChild(el);
    setTimeout(function () {
      el.style.opacity = '0';
      el.style.transition = 'opacity 0.25s ease';
      setTimeout(function () { el.remove(); }, 260);
    }, 3400);
  };

  function closeSidebar() {
    const sb = document.getElementById('sidebar');
    const ov = document.getElementById('sidebar-overlay');
    if (sb) sb.classList.remove('open');
    if (ov) ov.classList.remove('open');
  }

  function ensureAuthHeaderControls() {
    const actions = document.querySelector('.topbar-actions');
    if (!actions || document.getElementById('btn-top-logout')) return;

    const profBtn = document.createElement('button');
    profBtn.id = 'btn-top-profile';
    profBtn.className = 'btn btn-secondary btn-sm btn-profile-top';
    profBtn.title = 'My Profile';
    profBtn.addEventListener('click', function () {
      window.Scan2Farm.navigate('profile');
    });

    const outBtn = document.createElement('button');
    outBtn.id = 'btn-top-logout';
    outBtn.className = 'btn btn-danger-soft btn-sm btn-logout-top';
    outBtn.title = 'Logout';
    outBtn.addEventListener('click', function () {
      window.Scan2Farm.logout();
    });

    actions.appendChild(profBtn);
    actions.appendChild(outBtn);
  }

  function renderChrome() {
    const ic = window.Scan2Farm.icon;
    const t = window.Scan2Farm.t;
    const s = window.Scan2Farm.state;
    const user = window.Scan2Farm.authService.getCurrentUser();
    const soil = window.Scan2Farm.getSoilById(s.profile.soilId);

    ensureAuthHeaderControls();

    const navEl = document.getElementById('sidebar-nav');
    if (navEl) {
      navEl.innerHTML = NAV_ITEMS.map(function (it) {
        return '<button class="nav-item ' + (s.route === it.id ? 'active' : '') + '" data-nav="' + it.id + '">' +
          ic(it.icon, 19) + '<span>' + t(it.key) + '</span></button>';
      }).join('');
    }

    const brandEl = document.getElementById('sidebar-brand');
    if (brandEl) {
      brandEl.innerHTML = '<div class="brand-mark">' + ic('leaf', 23) + '</div>' +
        '<div><div class="brand-title">' + t('brand') + '</div><div class="brand-sub">Andhra Pradesh Smart Ag</div></div>';
    }

    const footEl = document.getElementById('sidebar-footer');
    if (footEl) {
      const displayName = user ? user.fullName : (s.profile.district || 'Account');
      const subText = user ? user.location : (soil ? soil.name : 'Profile');
      footEl.innerHTML = '' +
        '<button type="button" class="sidebar-profile-pill sidebar-profile-btn" data-nav="profile" title="View or edit profile">' +
        ic('user', 16) +
        '<div style="min-width:0;text-align:left"><strong>' + escHtml(displayName) + '</strong><span class="sidebar-profile-sub">' + escHtml(subText) + '</span></div>' +
        '</button>' +
        '<div class="sidebar-auth-actions">' +
        '  <button type="button" class="sidebar-mini-btn" data-nav="profile">' + ic('edit', 13) + ' ' + t('btn_edit_profile') + '</button>' +
        '  <button type="button" class="sidebar-mini-btn logout" id="sidebar-btn-logout">' + ic('logOut', 13) + ' ' + t('btn_logout') + '</button>' +
        '</div>';

      const sbOut = document.getElementById('sidebar-btn-logout');
      if (sbOut) sbOut.addEventListener('click', function () { window.Scan2Farm.logout(); });
    }

    const activeItem = NAV_ITEMS.find(function (x) { return x.id === s.route; }) || NAV_ITEMS[0];
    const titleEl = document.getElementById('topbar-title');
    if (titleEl) titleEl.textContent = t(activeItem.key);

    const langBtn = document.getElementById('btn-lang-toggle');
    if (langBtn) {
      const curLang = s.lang === 'te' ? 'te' : 'en';
      langBtn.innerHTML =
        '<span class="lang-seg ' + (curLang === 'en' ? 'active' : '') + '" data-lang-pick="en">English</span>' +
        '<span class="lang-sep">|</span>' +
        '<span class="lang-seg ' + (curLang === 'te' ? 'active' : '') + '" data-lang-pick="te">తెలుగు</span>';
    }

    const repBtn = document.getElementById('btn-top-report');
    if (repBtn) repBtn.innerHTML = ic('printer', 15) + ' <span class="btn-text">' + t('print_report') + '</span>';

    const profBtn = document.getElementById('btn-top-profile');
    if (profBtn) profBtn.innerHTML = ic('user', 15) + ' <span class="btn-text">' + (user ? escHtml(user.fullName.split(' ')[0]) : t('nav_profile')) + '</span>';

    const outBtn = document.getElementById('btn-top-logout');
    if (outBtn) outBtn.innerHTML = ic('logOut', 15) + ' <span class="btn-text">' + t('btn_logout') + '</span>';

    const demoChip = document.getElementById('topbar-demo-chip');
    if (demoChip) {
      const st = window.Scan2Farm.liveHealth;
      const hasNb = !!(window.Scan2Farm.CROP_NB_MODEL && window.Scan2Farm.CROP_NB_MODEL.classes);
      if (st && st.detectorLoaded && st.modelLoaded && st.cropModelLoaded) {
        demoChip.innerHTML = ic('checkCircle', 13) + ' <span>Trained AI Backend Active</span>';
      } else if (st && (st.detectorLoaded || st.modelLoaded || st.cropModelLoaded)) {
        demoChip.innerHTML = ic('info', 13) + ' <span>Partial AI Models Loaded</span>';
      } else if (hasNb) {
        demoChip.innerHTML = ic('checkCircle', 13) + ' <span>Crop Model Loaded (CSV)</span>';
      } else {
        demoChip.innerHTML = ic('info', 13) + ' <span>AI Models Not Installed</span>';
      }
    }

    const bottomEl = document.getElementById('bottom-nav');
    if (bottomEl) {
      bottomEl.innerHTML = BOTTOM_ITEMS.map(function (id) {
        const it = NAV_ITEMS.find(function (x) { return x.id === id; });
        const shortLabel = t(it.key).split(' ')[0];
        return '<button class="bottom-nav-btn ' + (s.route === id ? 'active' : '') + '" data-nav="' + id + '">' +
          ic(it.icon, 19) + '<span>' + shortLabel + '</span></button>';
      }).join('');
    }
  }

  function bindNavLinks(scope) {
    (scope || document).querySelectorAll('[data-nav]').forEach(function (el) {
      if (el.dataset.navBound) return;
      el.dataset.navBound = '1';
      el.addEventListener('click', function () {
        window.Scan2Farm.navigate(el.dataset.nav);
      });
    });
  }

  function showAuthScreen() {
    const appShell = document.querySelector('.app-shell');
    const bottomNav = document.getElementById('bottom-nav');
    const authRoot = document.getElementById('auth-root');

    if (currentActiveView && typeof currentActiveView.cleanup === 'function') {
      currentActiveView.cleanup();
    }
    window.Scan2Farm.speechService.stop();
    closeSidebar();

    if (appShell) appShell.style.display = 'none';
    if (bottomNav) bottomNav.style.display = 'none';
    if (authRoot) {
      authRoot.style.display = 'block';
      authRoot.innerHTML = window.Scan2Farm.views.auth.render();
      window.Scan2Farm.views.auth.bind();
    }
    currentActiveView = window.Scan2Farm.views.auth;
  }

  function showAppShell() {
    const appShell = document.querySelector('.app-shell');
    const bottomNav = document.getElementById('bottom-nav');
    const authRoot = document.getElementById('auth-root');

    if (authRoot) {
      authRoot.style.display = 'none';
      authRoot.innerHTML = '';
    }
    if (appShell) appShell.style.display = '';
    if (bottomNav) bottomNav.style.display = '';
  }

  window.Scan2Farm.renderCurrentView = function () {
    // Auth guard: prevent unauthorized access to all protected app views
    if (!window.Scan2Farm.authService.isAuthenticated()) {
      showAuthScreen();
      return;
    }

    showAppShell();
    const s = window.Scan2Farm.state;
    const view = window.Scan2Farm.views[s.route] || window.Scan2Farm.views.home;
    const container = document.getElementById('page-content');

    renderChrome();
    if (container && view) {
      container.innerHTML = view.render();
      if (typeof view.bind === 'function') view.bind();
    }
    bindNavLinks(document);
    currentActiveView = view;
  };

  window.Scan2Farm.navigate = function (route) {
    // Auth guard: block navigation when unauthenticated
    if (!window.Scan2Farm.authService.isAuthenticated()) {
      showAuthScreen();
      window.Scan2Farm.toast('Please log in to access Scan2Farm AI.', 'warning');
      return;
    }

    if (!window.Scan2Farm.views[route] || route === 'auth') route = 'scanner';
    if (route === 'profile' && window.Scan2Farm.views.profile.resetMode) {
      window.Scan2Farm.views.profile.resetMode();
    }
    if (currentActiveView && currentActiveView !== window.Scan2Farm.views[route] && typeof currentActiveView.cleanup === 'function') {
      currentActiveView.cleanup();
    }
    window.Scan2Farm.speechService.stop();
    window.Scan2Farm.state.route = route;
    window.Scan2Farm.saveState();
    closeSidebar();
    window.Scan2Farm.renderCurrentView();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  window.Scan2Farm.onLoginSuccess = function (user, customMsg) {
    if (window.Scan2Farm.locationSync) {
      window.Scan2Farm.locationSync.syncToProfile();
    }
    window.Scan2Farm.state.route = 'scanner';
    window.Scan2Farm.saveState();
    window.Scan2Farm.renderCurrentView();
    window.scrollTo({ top: 0, behavior: 'smooth' });
    window.Scan2Farm.toast(customMsg || ('Welcome, ' + (user ? user.fullName : 'Farmer') + '!'), 'success');
  };

  window.Scan2Farm.logout = function () {
    window.Scan2Farm.authService.logout();
    window.Scan2Farm.views.auth.setMode('login');
    window.Scan2Farm.state.route = 'home';
    window.Scan2Farm.saveState();
    showAuthScreen();
    window.scrollTo({ top: 0, behavior: 'smooth' });
    window.Scan2Farm.toast('You have been logged out.', 'info');
  };

  window.Scan2Farm.setLanguage = function (lang) {
    window.Scan2Farm.state.lang = lang === 'te' ? 'te' : 'en';
    document.documentElement.lang = window.Scan2Farm.state.lang;
    window.Scan2Farm.saveState();
    window.Scan2Farm.renderCurrentView();
    window.Scan2Farm.toast(
      lang === 'te' ? 'భాష తెలుగులోకి మార్చబడింది.' : 'Interface language switched to English.',
      'info'
    );
  };

  function init() {
    // Load voices list eagerly in Chromium browsers
    if ('speechSynthesis' in window) {
      window.speechSynthesis.getVoices();
      window.speechSynthesis.onvoiceschanged = function () {
        window.speechSynthesis.getVoices();
      };
    }

    const menuBtn = document.getElementById('btn-menu');
    const sb = document.getElementById('sidebar');
    const ov = document.getElementById('sidebar-overlay');
    if (menuBtn) {
      menuBtn.innerHTML = window.Scan2Farm.icon('menu', 20);
      menuBtn.addEventListener('click', function () {
        sb.classList.toggle('open');
        ov.classList.toggle('open');
      });
    }
    if (ov) ov.addEventListener('click', closeSidebar);

    const brandEl = document.getElementById('sidebar-brand');
    if (brandEl) brandEl.addEventListener('click', function () { window.Scan2Farm.navigate('scanner'); });

    const langBtn = document.getElementById('btn-lang-toggle');
    if (langBtn) {
      langBtn.addEventListener('click', function (ev) {
        const pick = ev.target && ev.target.dataset ? ev.target.dataset.langPick : null;
        if (pick) {
          window.Scan2Farm.setLanguage(pick);
        } else {
          window.Scan2Farm.setLanguage(window.Scan2Farm.state.lang === 'en' ? 'te' : 'en');
        }
      });
    }

    const topReport = document.getElementById('btn-top-report');
    if (topReport) {
      topReport.addEventListener('click', function () {
        if (!window.Scan2Farm.authService.isAuthenticated()) return;
        window.Scan2Farm.openReport();
      });
    }

    // Ensure registered location is synced into state.profile on page load
    if (window.Scan2Farm.authService.isAuthenticated() && window.Scan2Farm.locationSync) {
      window.Scan2Farm.locationSync.syncToProfile();
    }
    // Default route to the Soil Scanner workflow if saved route is hidden/legacy
    if (!NAV_ITEMS.some(function (it) { return it.id === window.Scan2Farm.state.route; })) {
      window.Scan2Farm.state.route = 'scanner';
    }
    document.documentElement.lang = window.Scan2Farm.state.lang;
    window.Scan2Farm.renderCurrentView();

    // Probe live Flask /health status when served over http(s)
    if (window.location && (window.location.protocol === 'http:' || window.location.protocol === 'https:')) {
      fetch('/health').then(function (resp) {
        return resp.ok ? resp.json() : null;
      }).then(function (data) {
        if (!data) return;
        window.Scan2Farm.liveHealth = data;
        if (window.Scan2Farm.cropEngine && typeof window.Scan2Farm.cropEngine.setBackendCropLoaded === 'function') {
          window.Scan2Farm.cropEngine.setBackendCropLoaded(!!data.cropModelLoaded);
        }
        renderChrome();
      }).catch(function () { /* backend offline — keep honest status */ });
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
