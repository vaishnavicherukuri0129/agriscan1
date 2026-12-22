/**
 * Scan2Farm AI - Modular Authentication & User Profile Service
 *
 * SECURITY NOTICE:
 * Because no backend server is running in this zero-install prototype,
 * the default provider (`demo-local`) stores registered profiles in browser
 * localStorage and active login state in sessionStorage. This is STRICTLY
 * for local hackathon/prototype demonstration and is NOT real production
 * authentication. Zero passwords or hardcoded credentials exist in client JS.
 *
 * To connect real backend authentication (e.g., Firebase Phone OTP, Supabase,
 * or Node.js/Flask + JWT) in production:
 *   Scan2Farm.authService.registerProvider('backend-api', {
 *     isDemo: false,
 *     login(phone) { ... },
 *     register(details) { ... },
 *     updateProfile(userId, details) { ... },
 *     logout() { ... },
 *     getCurrentUser() { ... },
 *     isAuthenticated() { ... }
 *   });
 *   Scan2Farm.authService.setActiveProvider('backend-api');
 */
window.Scan2Farm = window.Scan2Farm || {};

(function () {
  const USERS_KEY = 'scan2farm_ai_users_v1';
  const SESSION_KEY = 'scan2farm_ai_session_v1';

  const providers = {};
  let activeProviderName = 'demo-local';

  function normalizePhone(raw) {
    let digits = String(raw || '').replace(/[^\d]/g, '');
    if (digits.length === 12 && digits.indexOf('91') === 0) {
      digits = digits.slice(2);
    } else if (digits.length === 11 && digits.indexOf('0') === 0) {
      digits = digits.slice(1);
    }
    return digits;
  }

  function validatePhone(raw) {
    const clean = normalizePhone(raw);
    if (!clean) return { ok: false, error: 'Phone number is required.' };
    if (!/^[6-9]\d{9}$/.test(clean)) {
      return { ok: false, error: 'Enter a valid 10-digit Indian mobile number.' };
    }
    return { ok: true, value: clean };
  }

  function validatePersonalDetails(details) {
    const errors = {};
    const fullName = String((details && details.fullName) || '').trim();
    const location = String((details && details.location) || '').trim();
    const address = String((details && details.address) || '').trim();
    const phoneCheck = validatePhone(details && details.phone);

    if (!fullName || fullName.length < 2) {
      errors.fullName = 'Please enter your full name (at least 2 characters).';
    }
    if (!phoneCheck.ok) {
      errors.phone = phoneCheck.error;
    }
    if (!location || location.length < 2) {
      errors.location = 'Please enter your village/city and district.';
    }
    if (!address || address.length < 5) {
      errors.address = 'Please enter your full address.';
    }

    return {
      ok: Object.keys(errors).length === 0,
      errors: errors,
      cleaned: {
        fullName: fullName,
        phone: phoneCheck.ok ? phoneCheck.value : '',
        location: location,
        address: address
      }
    };
  }

  function loadUsers() {
    try {
      const raw = localStorage.getItem(USERS_KEY);
      const parsed = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed) ? parsed : [];
    } catch (e) {
      return [];
    }
  }

  function saveUsers(users) {
    try {
      localStorage.setItem(USERS_KEY, JSON.stringify(users));
    } catch (e) {
      // Ignore storage quota errors gracefully
    }
  }

  function getSessionUserId() {
    try {
      return sessionStorage.getItem(SESSION_KEY) || null;
    } catch (e) {
      return null;
    }
  }

  function setSessionUserId(id) {
    try {
      if (id) sessionStorage.setItem(SESSION_KEY, id);
      else sessionStorage.removeItem(SESSION_KEY);
    } catch (e) {
      // Ignore storage errors gracefully
    }
  }

  function syncNameToFarmProfile(user) {
    if (user && window.Scan2Farm.state && window.Scan2Farm.state.profile) {
      window.Scan2Farm.state.profile.farmerName = user.fullName;
      if (window.Scan2Farm.locationSync && typeof window.Scan2Farm.locationSync.syncToProfile === 'function') {
        window.Scan2Farm.locationSync.syncToProfile();
      }
      if (window.Scan2Farm.state.liveWeather && window.Scan2Farm.state.liveWeather.queriedLocation &&
          String(window.Scan2Farm.state.liveWeather.queriedLocation).toLowerCase() !== String(user.location || '').trim().toLowerCase()) {
        window.Scan2Farm.state.liveWeather = null;
        window.Scan2Farm.state.weatherError = '';
      }
      if (typeof window.Scan2Farm.saveState === 'function') {
        window.Scan2Farm.saveState();
      }
    }
  }

  // Default Demo Local Provider (strictly labeled as Demo)
  const demoLocalProvider = {
    isDemo: true,

    getCurrentUser: function () {
      const sid = getSessionUserId();
      if (!sid) return null;
      const users = loadUsers();
      return users.find(function (u) { return u.id === sid; }) || null;
    },

    isAuthenticated: function () {
      return !!this.getCurrentUser();
    },

    hasRegisteredUsers: function () {
      return loadUsers().length > 0;
    },

    register: function (details) {
      const check = validatePersonalDetails(details);
      if (!check.ok) {
        return { ok: false, errors: check.errors, error: 'Please fix the highlighted fields.' };
      }

      const users = loadUsers();
      const exists = users.find(function (u) { return u.phone === check.cleaned.phone; });
      if (exists) {
        return {
          ok: false,
          errors: { phone: 'This phone number is already registered. Please switch to Login.' },
          error: 'This phone number is already registered.'
        };
      }

      const newUser = {
        id: 'usr_' + Date.now() + '_' + Math.random().toString(36).slice(2, 6),
        fullName: check.cleaned.fullName,
        phone: check.cleaned.phone,
        location: check.cleaned.location,
        address: check.cleaned.address,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      };

      users.push(newUser);
      saveUsers(users);
      setSessionUserId(newUser.id);
      syncNameToFarmProfile(newUser);
      return { ok: true, user: newUser };
    },

    login: function (rawPhone) {
      const phoneCheck = validatePhone(rawPhone);
      if (!phoneCheck.ok) {
        return { ok: false, error: phoneCheck.error };
      }

      const users = loadUsers();
      const user = users.find(function (u) { return u.phone === phoneCheck.value; });
      if (!user) {
        return {
          ok: false,
          error: 'No account found with this phone number. Please register first.'
        };
      }

      setSessionUserId(user.id);
      syncNameToFarmProfile(user);
      return { ok: true, user: user };
    },

    updateProfile: function (userId, details) {
      const check = validatePersonalDetails(details);
      if (!check.ok) {
        return { ok: false, errors: check.errors, error: 'Please fix the highlighted fields.' };
      }

      const users = loadUsers();
      const idx = users.findIndex(function (u) { return u.id === userId; });
      if (idx === -1) {
        return { ok: false, error: 'Active user profile could not be found.' };
      }

      const duplicate = users.find(function (u) {
        return u.id !== userId && u.phone === check.cleaned.phone;
      });
      if (duplicate) {
        return {
          ok: false,
          errors: { phone: 'Another account is already using this phone number.' },
          error: 'Phone number already in use.'
        };
      }

      const updated = Object.assign({}, users[idx], {
        fullName: check.cleaned.fullName,
        phone: check.cleaned.phone,
        location: check.cleaned.location,
        address: check.cleaned.address,
        updatedAt: new Date().toISOString()
      });

      users[idx] = updated;
      saveUsers(users);
      syncNameToFarmProfile(updated);
      return { ok: true, user: updated };
    },

    logout: function () {
      setSessionUserId(null);
    }
  };

  providers['demo-local'] = demoLocalProvider;

  function active() {
    return providers[activeProviderName] || demoLocalProvider;
  }

  window.Scan2Farm.authService = {
    normalizePhone: normalizePhone,
    validatePhone: validatePhone,
    validatePersonalDetails: validatePersonalDetails,

    registerProvider: function (name, adapter) {
      if (name && adapter) providers[name] = adapter;
    },
    setActiveProvider: function (name) {
      if (providers[name]) activeProviderName = name;
    },
    getActiveProviderName: function () {
      return activeProviderName;
    },
    isDemo: function () {
      return !!active().isDemo;
    },
    getCurrentUser: function () {
      return active().getCurrentUser();
    },
    isAuthenticated: function () {
      return active().isAuthenticated();
    },
    hasRegisteredUsers: function () {
      return typeof active().hasRegisteredUsers === 'function' ? active().hasRegisteredUsers() : false;
    },
    register: function (details) {
      return active().register(details);
    },
    login: function (phone) {
      return active().login(phone);
    },
    updateProfile: function (userId, details) {
      return active().updateProfile(userId, details);
    },
    logout: function () {
      active().logout();
    }
  };
})();
