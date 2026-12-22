/**
 * Scan2Farm AI - Side-by-Side Crop Comparison View
 * Does not display fabricated suitability scores or yield ranges when no validated model/dataset is connected.
 */
window.Scan2Farm = window.Scan2Farm || {};
window.Scan2Farm.views = window.Scan2Farm.views || {};

window.Scan2Farm.views.compare = {
  render: function () {
    const ic = window.Scan2Farm.icon;
    const cropReady = window.Scan2Farm.cropEngine.isAvailable();
    const yieldReady = window.Scan2Farm.yieldEngine.isAvailable();

    if (!cropReady || !yieldReady) {
      return '' +
        '<div class="section-header">' +
        '  <div>' +
        '    <div class="eyebrow">' + ic('scale', 13) + ' Side-by-Side Analysis</div>' +
        '    <h2 class="page-title">Crop Comparison</h2>' +
        '    <p class="page-subtitle">Compare crops using validated suitability and yield predictions.</p>' +
        '  </div>' +
        '</div>' +
        '<div class="card card-elevated">' +
        '  <div class="notice-banner notice-amber" style="margin-bottom:12px">' +
        '    ' + ic('alert', 22) +
        '    <div>' +
        '      <strong>Crop Comparison Model Not Yet Available</strong>' +
        '      <div class="text-sm" style="margin-top:4px">Genuine crop suitability and yield comparisons require a validated agricultural dataset and trained ML models. Sample scores, fabricated yield ranges, and hardcoded regional "Best Match" results have been removed.</div>' +
        '    </div>' +
        '  </div>' +
        '  <button class="btn btn-secondary" data-nav="recommend">' + ic('sprout', 16) + ' Enter Farmer &amp; Land Information</button>' +
        '</div>';
    }

    const s = window.Scan2Farm.state;
    const p = s.profile;
    const crops = window.Scan2Farm.CROPS;
    const selectedIds = (s.compareCrops || []).slice(0, 3);
    const compared = selectedIds.map(function (id) {
      const c = window.Scan2Farm.getCropById(id);
      const ev = window.Scan2Farm.cropEngine.evaluateCrop(c, p);
      const yld = window.Scan2Farm.yieldEngine.estimate(id, p);
      return { id: id, crop: c, name: c.name, eval: ev, yield: yld };
    });

    return '' +
      '<div class="section-header">' +
      '  <div><h2 class="page-title">Crop Comparison</h2></div>' +
      '</div>' +
      '<div class="card">' +
      '  <div class="flex-row">' +
      crops.map(function (c) {
        const active = selectedIds.indexOf(c.id) !== -1;
        return '<button class="tab-btn ' + (active ? 'active' : '') + '" data-toggle-compare="' + c.id + '">' + c.name.split(' (')[0] + '</button>';
      }).join('') +
      '  </div>' +
      '  <p class="text-sm text-muted mt-12">' + compared.length + ' crops selected.</p>' +
      '</div>';
  },

  bind: function () {
    document.querySelectorAll('[data-toggle-compare]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        const id = btn.dataset.toggleCompare;
        let list = (window.Scan2Farm.state.compareCrops || []).slice();
        const idx = list.indexOf(id);
        if (idx !== -1) list.splice(idx, 1);
        else if (list.length < 3) list.push(id);
        window.Scan2Farm.state.compareCrops = list;
        window.Scan2Farm.saveState();
        window.Scan2Farm.renderCurrentView();
      });
    });
  }
};
