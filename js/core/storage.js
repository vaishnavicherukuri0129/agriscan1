/**
 * Scan2Farm AI - Local Storage State & Scan History Persistence
 * All farmer & land form fields start completely blank until entered by the user.
 */
window.Scan2Farm = window.Scan2Farm || {};

(function () {
  const STORAGE_KEY = 'scan2farm_ai_state_v2';

  const DEFAULT_PROFILE = {
    farmerName: '',
    state: '',
    district: '',
    village: '',
    acres: '',
    soilId: '',
    ph: '',
    nitrogen: '',
    phosphorus: '',
    potassium: '',
    rainfall: '',
    temperature: '',
    humidity: '',
    season: '',
    waterAvailability: '',
    liveTemp: null,
    liveHumidity: null,
    liveRainfall: null
  };

  function load() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return null;
      return JSON.parse(raw);
    } catch (e) {
      return null;
    }
  }

  const saved = load();

  window.Scan2Farm.defaultProfile = function () {
    return Object.assign({}, DEFAULT_PROFILE);
  };

  window.Scan2Farm.state = {
    route: (saved && saved.route) || 'home',
    lang: (saved && saved.lang) || 'en',
    profile: Object.assign({}, DEFAULT_PROFILE, (saved && saved.profile) || {}),
    lastScan: (saved && saved.lastScan) || null,
    scanHistory: Array.isArray(saved && saved.scanHistory) ? saved.scanHistory : [],
    selectedYieldCrop: (saved && saved.selectedYieldCrop) || '',
    compareCrops: Array.isArray(saved && saved.compareCrops) ? saved.compareCrops.slice(0, 3) : [],
    weatherScenario: (saved && saved.weatherScenario) || 'normal',
    liveWeather: null,
    speechRate: (saved && saved.speechRate) || 0.92,
    recFilter: 'all'
  };

  window.Scan2Farm.saveState = function () {
    try {
      const s = window.Scan2Farm.state;
      localStorage.setItem(STORAGE_KEY, JSON.stringify({
        route: s.route,
        lang: s.lang,
        profile: s.profile,
        lastScan: s.lastScan,
        scanHistory: s.scanHistory.slice(0, 12),
        selectedYieldCrop: s.selectedYieldCrop,
        compareCrops: s.compareCrops,
        weatherScenario: s.weatherScenario,
        speechRate: s.speechRate
      }));
    } catch (e) {
      // Ignore storage quota errors gracefully
    }
  };

  window.Scan2Farm.addScanHistory = function (entry) {
    const record = Object.assign({
      id: 'scan_' + Date.now(),
      timestamp: new Date().toISOString()
    }, entry);
    window.Scan2Farm.state.lastScan = record;
    window.Scan2Farm.state.scanHistory.unshift(record);
    if (window.Scan2Farm.state.scanHistory.length > 12) {
      window.Scan2Farm.state.scanHistory = window.Scan2Farm.state.scanHistory.slice(0, 12);
    }
    window.Scan2Farm.saveState();
    return record;
  };

  window.Scan2Farm.deleteScanHistory = function (id) {
    window.Scan2Farm.state.scanHistory = window.Scan2Farm.state.scanHistory.filter(function (x) { return x.id !== id; });
    if (window.Scan2Farm.state.lastScan && window.Scan2Farm.state.lastScan.id === id) {
      window.Scan2Farm.state.lastScan = window.Scan2Farm.state.scanHistory[0] || null;
    }
    window.Scan2Farm.saveState();
  };

  window.Scan2Farm.resetAllData = function () {
    window.Scan2Farm.state.profile = Object.assign({}, DEFAULT_PROFILE);
    window.Scan2Farm.state.lastScan = null;
    window.Scan2Farm.state.scanHistory = [];
    window.Scan2Farm.state.selectedYieldCrop = '';
    window.Scan2Farm.state.compareCrops = [];
    window.Scan2Farm.state.weatherScenario = 'normal';
    window.Scan2Farm.state.liveWeather = null;
    window.Scan2Farm.saveState();
  };
})();
