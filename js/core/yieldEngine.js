/**
 * Scan2Farm AI - Validated Yield Prediction Service Adapter
 *
 * IMPORTANT:
 * Fabricated demonstration yield multipliers and sample forecast ranges
 * have been removed. Connect a trained yield prediction model / validated
 * dataset via `registerProvider(name, adapter)` and `setActiveProvider(name)`.
 */
window.Scan2Farm = window.Scan2Farm || {};

(function () {
  const providers = {};
  let activeProviderName = null;

  window.Scan2Farm.yieldEngine = {
    registerProvider: function (name, adapter) {
      if (name && adapter && typeof adapter.estimate === 'function') {
        providers[name] = adapter;
      }
    },

    setActiveProvider: function (name) {
      if (name === null) {
        activeProviderName = null;
        return;
      }
      if (providers[name]) activeProviderName = name;
    },

    isAvailable: function () {
      const p = activeProviderName ? providers[activeProviderName] : null;
      return !!(p && p.isAvailable !== false);
    },

    estimate: function (cropId, input) {
      if (!this.isAvailable()) {
        return {
          available: false,
          status: 'model_unavailable',
          crop: cropId ? window.Scan2Farm.getCropById(cropId) : null,
          message: 'Genuine crop yield prediction is not yet available because no trained yield model or validated regional agricultural dataset is connected. Fabricated yield ranges have been removed.'
        };
      }
      return providers[activeProviderName].estimate(cropId, input);
    }
  };
})();
