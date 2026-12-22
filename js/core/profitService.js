/**
 * Scan2Farm AI - Cultivation Cost & Profit Estimation Service
 *
 * STRICT HONESTY POLICY:
 * - Never invents mandi prices, cultivation costs, or expected yields.
 * - Live mandi prices are fetched ONLY from backend `GET /api/mandi`
 *   (Agmarknet / data.gov.in using backend env var DATA_GOV_IN_API_KEY).
 * - Uses exact formulas:
 *     Gross Revenue = Yield × Market Price
 *     Net Profit    = Gross Revenue − Cultivation Cost
 * - Clearly labels all computed figures as approximate and never guarantees profit.
 */
window.Scan2Farm = window.Scan2Farm || {};

(function () {
  const mandiCache = {};
  const mandiErrors = {};
  const userInputs = {}; // cropId -> { costPerAcre: '', yieldPerAcre: '', pricePerQuintal: '' }

  // Map Scan2Farm crop IDs to standard Agmarknet commodity names
  const COMMODITY_MAP = {
    rice: 'Paddy(Dhan)(Common)',
    maize: 'Maize',
    groundnut: 'Groundnut',
    cotton: 'Cotton',
    chilli: 'Chilli Red',
    sugarcane: 'Sugarcane',
    turmeric: 'Turmeric',
    millets: 'Ragi (Finger Millet)',
    pulses: 'Black Gram (Urd Beans)(Whole)',
    sunflower: 'Sunflower'
  };

  function isHttpOrigin() {
    return typeof window !== 'undefined' &&
      window.location &&
      (window.location.protocol === 'http:' || window.location.protocol === 'https:');
  }

  function loadUserInputs() {
    try {
      const raw = localStorage.getItem('scan2farm_profit_inputs_v1');
      if (raw) {
        const parsed = JSON.parse(raw);
        Object.assign(userInputs, parsed || {});
      }
    } catch (e) { /* ignore */ }
  }

  function saveUserInputs() {
    try {
      localStorage.setItem('scan2farm_profit_inputs_v1', JSON.stringify(userInputs));
    } catch (e) { /* ignore */ }
  }

  loadUserInputs();

  window.Scan2Farm.profitService = {
    getCommodityName: function (cropId) {
      return COMMODITY_MAP[cropId] || cropId;
    },

    getUserEntry: function (cropId) {
      return userInputs[cropId] || { costPerAcre: '', yieldPerAcre: '', pricePerQuintal: '' };
    },

    setUserEntry: function (cropId, field, value) {
      if (!userInputs[cropId]) {
        userInputs[cropId] = { costPerAcre: '', yieldPerAcre: '', pricePerQuintal: '' };
      }
      userInputs[cropId][field] = value;
      saveUserInputs();
    },

    getMandiData: function (cropId) {
      return mandiCache[cropId] || null;
    },

    getMandiError: function (cropId) {
      return mandiErrors[cropId] || '';
    },

    fetchMandiPrice: async function (cropId, stateName, districtName) {
      const commodity = COMMODITY_MAP[cropId] || cropId;
      if (!isHttpOrigin()) {
        mandiCache[cropId] = null;
        mandiErrors[cropId] = 'Backend server is not running (opened via file://). Start the Flask server with DATA_GOV_IN_API_KEY configured to fetch live Agmarknet mandi prices.';
        return { available: false, reason: mandiErrors[cropId] };
      }

      try {
        const params = new URLSearchParams({
          crop: commodity,
          state: stateName || '',
          district: districtName || ''
        });
        const resp = await fetch('/api/mandi?' + params.toString());
        const json = await resp.json().catch(function () { return null; });
        if (resp.ok && json && json.available) {
          mandiCache[cropId] = json;
          mandiErrors[cropId] = '';
          return json;
        }
        mandiCache[cropId] = null;
        mandiErrors[cropId] = (json && (json.reason || json.error || json.message)) || 'Live mandi price unavailable for this commodity and location.';
        return { available: false, reason: mandiErrors[cropId] };
      } catch (err) {
        mandiCache[cropId] = null;
        mandiErrors[cropId] = 'Could not reach the backend mandi price service.';
        return { available: false, reason: mandiErrors[cropId] };
      }
    },

    calculate: function (cropId, yieldUnit) {
      const mandi = mandiCache[cropId] || null;
      const entry = this.getUserEntry(cropId);
      const isTonnes = String(yieldUnit || '').toLowerCase().indexOf('tonne') !== -1;

      const yieldRaw = entry.yieldPerAcre;
      const costRaw = entry.costPerAcre;
      const manualPriceRaw = entry.pricePerQuintal;

      const hasLivePrice = !!(mandi && mandi.available && typeof mandi.modalPrice === 'number' && mandi.modalPrice > 0);
      const pricePerQuintal = hasLivePrice
        ? mandi.modalPrice
        : (manualPriceRaw !== '' && !isNaN(Number(manualPriceRaw)) && Number(manualPriceRaw) > 0 ? Number(manualPriceRaw) : null);

      const yieldPerAcre = yieldRaw !== '' && !isNaN(Number(yieldRaw)) && Number(yieldRaw) > 0 ? Number(yieldRaw) : null;
      const costPerAcre = costRaw !== '' && !isNaN(Number(costRaw)) && Number(costRaw) >= 0 ? Number(costRaw) : null;

      // Convert sugarcane tonnes to quintals when multiplying by ₹/quintal
      const effectiveYieldQuintals = yieldPerAcre !== null
        ? (isTonnes ? yieldPerAcre * 10 : yieldPerAcre)
        : null;

      const grossRevenue = (effectiveYieldQuintals !== null && pricePerQuintal !== null)
        ? Math.round(effectiveYieldQuintals * pricePerQuintal)
        : null;

      const netProfit = (grossRevenue !== null && costPerAcre !== null)
        ? Math.round(grossRevenue - costPerAcre)
        : null;

      return {
        isTonnes: isTonnes,
        hasLivePrice: hasLivePrice,
        pricePerQuintal: pricePerQuintal,
        priceSource: hasLivePrice ? (mandi.source || 'Agmarknet (data.gov.in)') : (pricePerQuintal !== null ? 'Farmer-entered local price' : null),
        priceDate: hasLivePrice ? (mandi.date || '') : '',
        priceMarket: hasLivePrice ? [mandi.market, mandi.district].filter(Boolean).join(', ') : '',
        yieldPerAcre: yieldPerAcre,
        costPerAcre: costPerAcre,
        grossRevenue: grossRevenue,
        netProfit: netProfit,
        mandiError: mandiErrors[cropId] || ''
      };
    },

    formatINR: function (amount) {
      if (amount === null || amount === undefined || isNaN(Number(amount))) return '—';
      try {
        return '₹' + Math.round(Number(amount)).toLocaleString('en-IN');
      } catch (e) {
        return '₹' + Math.round(Number(amount));
      }
    }
  };
})();
