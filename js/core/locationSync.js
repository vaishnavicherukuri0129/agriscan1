/**
 * Scan2Farm AI - Registered Farmer Location Sync
 *
 * Reuses the location saved during farmer registration / profile editing
 * (`authService.getCurrentUser().location`) so the farmer is never asked
 * to re-enter the same location in Weather, Season, or Crop Recommendations.
 */
window.Scan2Farm = window.Scan2Farm || {};

(function () {
  function norm(str) {
    return String(str || '').trim().toLowerCase().replace(/\s+/g, ' ');
  }

  function matchDistrict(text) {
    const clean = norm(text);
    if (!clean) return null;

    // 1. Check Andhra Pradesh districts (exact or substring match)
    const ap = window.Scan2Farm.AP_DISTRICTS || [];
    for (let i = 0; i < ap.length; i++) {
      const d = ap[i];
      if (clean.indexOf(norm(d.name)) !== -1) {
        return { state: 'Andhra Pradesh', district: d.name, info: d };
      }
    }

    // Check common alternate spellings / older AP names
    const aliases = {
      'vizag': 'Visakhapatnam',
      'kadapa': 'YSR Kadapa',
      'cuddapah': 'YSR Kadapa',
      'anantapuram': 'Anantapur',
      'sathya sai': 'Sri Sathya Sai',
      'tenali': 'Guntur',
      'vijayawada': 'Krishna',
      'rajahmundry': 'East Godavari',
      'rajamahendravaram': 'East Godavari',
      'amalapuram': 'East Godavari',
      'bhimavaram': 'West Godavari',
      'ongole': 'Prakasam',
      'machilipatnam': 'Krishna',
      'kavali': 'Nellore',
      'gudur': 'Tirupati',
      'madanapalle': 'Annamayya',
      'hindupur': 'Sri Sathya Sai',
      'adoni': 'Kurnool',
      'proddatur': 'YSR Kadapa',
      'palakollu': 'West Godavari',
      'tadepalligudem': 'West Godavari',
      'narsipatnam': 'Anakapalli'
    };
    const aliasKeys = Object.keys(aliases);
    for (let i = 0; i < aliasKeys.length; i++) {
      const k = aliasKeys[i];
      if (clean.indexOf(k) !== -1) {
        const dName = aliases[k];
        const info = ap.find(function (x) { return x.name === dName; }) || null;
        return { state: 'Andhra Pradesh', district: dName, info: info };
      }
    }

    // 2. Check other state districts
    const others = window.Scan2Farm.OTHER_STATE_DISTRICTS || {};
    const states = Object.keys(others);
    for (let s = 0; s < states.length; s++) {
      const stName = states[s];
      const list = others[stName] || [];
      for (let j = 0; j < list.length; j++) {
        if (clean.indexOf(norm(list[j])) !== -1) {
          return { state: stName, district: list[j], info: null };
        }
      }
      if (clean.indexOf(norm(stName)) !== -1) {
        return { state: stName, district: '', info: null };
      }
    }

    return null;
  }

  function parseLocationString(raw) {
    const text = String(raw || '').trim();
    if (!text) {
      return { raw: '', village: '', district: '', state: '', matchedApDistrict: null };
    }

    const parts = text.split(/[,/|-]+/).map(function (p) { return p.trim(); }).filter(Boolean);
    const matched = matchDistrict(text);

    let village = '';
    let district = '';
    let state = '';

    if (matched) {
      state = matched.state;
      district = matched.district;
      // Use the first part that isn't identical to district or state as village/town
      for (let i = 0; i < parts.length; i++) {
        const pNorm = norm(parts[i]);
        if (pNorm && pNorm !== norm(district) && pNorm !== norm(state)) {
          village = parts[i];
          break;
        }
      }
    } else if (parts.length >= 2) {
      village = parts[0];
      district = parts[1];
      state = parts[2] || '';
    } else {
      district = parts[0] || text;
    }

    return {
      raw: text,
      village: village,
      district: district,
      state: state,
      matchedApDistrict: (matched && matched.state === 'Andhra Pradesh' && matched.info) ? matched.info : null
    };
  }

  window.Scan2Farm.locationSync = {
    parse: parseLocationString,

    getSavedLocation: function () {
      const user = window.Scan2Farm.authService ? window.Scan2Farm.authService.getCurrentUser() : null;
      const raw = user && user.location ? String(user.location).trim() : '';
      return parseLocationString(raw);
    },

    syncToProfile: function () {
      const loc = this.getSavedLocation();
      const s = window.Scan2Farm.state;
      if (!s || !s.profile) return loc;

      const user = window.Scan2Farm.authService ? window.Scan2Farm.authService.getCurrentUser() : null;
      if (user && user.fullName) {
        s.profile.farmerName = user.fullName;
      }

      if (loc.raw) {
        // Keep farmer's registered location in sync with state.profile
        if (loc.state) s.profile.state = loc.state;
        if (loc.district) s.profile.district = loc.district;
        if (loc.village) s.profile.village = loc.village;
        else if (s.profile.village && norm(s.profile.village) === norm(loc.district)) s.profile.village = '';
      }

      if (typeof window.Scan2Farm.saveState === 'function') {
        window.Scan2Farm.saveState();
      }
      return loc;
    },

    formatDisplay: function (loc) {
      const data = loc || this.getSavedLocation();
      if (!data.raw) return '';
      return data.raw;
    },

    getQueryCandidates: function (loc) {
      const data = loc || this.getSavedLocation();
      const list = [];
      if (data.village && data.district && data.state) list.push(data.village + ', ' + data.district + ', ' + data.state + ', India');
      if (data.district && data.state) list.push(data.district + ', ' + data.state + ', India');
      if (data.raw) list.push(data.raw + (data.raw.toLowerCase().indexOf('india') === -1 ? ', India' : ''));
      if (data.district) list.push(data.district + ', India');
      if (data.village) list.push(data.village + ', India');
      // Deduplicate
      return list.filter(function (v, idx, arr) { return v && arr.indexOf(v) === idx; });
    }
  };
})();
