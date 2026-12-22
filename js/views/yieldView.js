/**
 * Scan2Farm AI - Crop Yield Prediction View
 * All inputs start completely blank (no prefilled values or example placeholders).
 * Displays an honest unavailability message until a trained yield model / dataset is connected.
 */
window.Scan2Farm = window.Scan2Farm || {};
window.Scan2Farm.views = window.Scan2Farm.views || {};

window.Scan2Farm.views.yield = {
  render: function () {
    const ic = window.Scan2Farm.icon;
    const s = window.Scan2Farm.state;
    const p = s.profile;
    const crops = window.Scan2Farm.CROPS;
    const soils = window.Scan2Farm.SOILS;
    const selectedId = s.selectedYieldCrop || '';
    const est = window.Scan2Farm.yieldEngine.estimate(selectedId, p);

    let resultHtml = '';
    if (!est.available) {
      resultHtml = '' +
        '<div class="notice-banner notice-amber" style="margin-bottom:14px">' +
        '  ' + ic('alert', 22) +
        '  <div>' +
        '    <strong>Yield Prediction Model Not Yet Available</strong>' +
        '    <div class="text-sm" style="margin-top:4px">' + est.message + '</div>' +
        '  </div>' +
        '</div>' +
        '<p class="text-sm text-muted" style="margin:0">No fabricated yield ranges, accuracy scores, or sample production charts are shown. Connect a trained yield prediction model via <code>Scan2Farm.yieldEngine.registerProvider()</code> and <code>setActiveProvider()</code> to enable predictions.</p>';
    } else {
      const c = est.crop;
      resultHtml = '' +
        '<div class="space-between mb-12">' +
        '  <div class="flex-row">' +
        '    <img src="' + c.image + '" alt="' + c.name + '" style="width:58px;height:58px;border-radius:14px;object-fit:cover">' +
        '    <div><h3 style="margin:0;color:var(--primary-ink)">' + c.name + '</h3></div>' +
        '  </div>' +
        '</div>' +
        '<div class="grid-3 mb-12" style="gap:10px">' +
        '  <div class="mini-stat"><span>Yield Range / Acre</span><strong>' + est.perAcre.low + ' – ' + est.perAcre.high + ' ' + c.unit + '</strong></div>' +
        '  <div class="mini-stat"><span>Expected / Acre</span><strong>' + est.perAcre.avg + ' ' + c.unit + '</strong></div>' +
        '  <div class="mini-stat"><span>Total (' + est.acres + ' ac)</span><strong>' + est.total.low + ' – ' + est.total.high + ' ' + c.unit + '</strong></div>' +
        '</div>' +
        window.Scan2Farm.charts.renderYieldChart(est);
    }

    return '' +
      '<div class="section-header">' +
      '  <div>' +
      '    <div class="eyebrow">' + ic('trending', 13) + ' Yield Estimation</div>' +
      '    <h2 class="page-title">Crop Yield Prediction</h2>' +
      '    <p class="page-subtitle">Enter your own field, crop, soil, and weather values below.</p>' +
      '  </div>' +
      '  <div class="flex-row">' +
      '    <button class="btn btn-secondary btn-sm" id="yield-report-btn">' + ic('printer', 15) + ' Report</button>' +
      '  </div>' +
      '</div>' +

      '<div class="grid-asym">' +
      '  <form class="card card-elevated" id="yield-form" novalidate>' +
      '    <h3 class="card-title">' + ic('layers', 18) + ' Prediction Inputs</h3>' +
      '    <div class="form-grid" style="grid-template-columns:1fr 1fr">' +
      '      <div class="form-group" style="grid-column:1/-1">' +
      '        <label for="y-crop">Selected Crop</label>' +
      '        <select id="y-crop" class="form-control">' +
      '          <option value=""' + (!selectedId ? ' selected' : '') + '></option>' +
      crops.map(function (cr) {
        return '<option value="' + cr.id + '"' + (cr.id === selectedId ? ' selected' : '') + '>' + cr.name + ' — ' + cr.nameTe.split(' (')[0] + '</option>';
      }).join('') +
      '        </select>' +
      '      </div>' +
      '      <div class="form-group">' +
      '        <label for="y-acres">Land Area (Acres)</label>' +
      '        <input id="y-acres" class="form-control" type="number" step="0.1" min="0.1" value="' + (p.acres !== '' && p.acres !== null && p.acres !== undefined ? p.acres : '') + '">' +
      '      </div>' +
      '      <div class="form-group">' +
      '        <label for="y-soil">Soil Category</label>' +
      '        <select id="y-soil" class="form-control">' +
      '          <option value=""' + (!p.soilId ? ' selected' : '') + '></option>' +
      soils.map(function (so) {
        return '<option value="' + so.id + '"' + (p.soilId === so.id ? ' selected' : '') + '>' + so.name + '</option>';
      }).join('') +
      '        </select>' +
      '      </div>' +
      '      <div class="form-group">' +
      '        <label for="y-rain">Rainfall (mm)</label>' +
      '        <input id="y-rain" class="form-control" type="number" min="0" max="5000" value="' + (p.rainfall !== '' && p.rainfall !== null && p.rainfall !== undefined ? p.rainfall : '') + '">' +
      '      </div>' +
      '      <div class="form-group">' +
      '        <label for="y-temp">Temperature (°C)</label>' +
      '        <input id="y-temp" class="form-control" type="number" min="5" max="55" value="' + (p.temperature !== '' && p.temperature !== null && p.temperature !== undefined ? p.temperature : '') + '">' +
      '      </div>' +
      '      <div class="form-group">' +
      '        <label for="y-season">Season</label>' +
      '        <select id="y-season" class="form-control">' +
      '          <option value=""' + (!p.season ? ' selected' : '') + '></option>' +
      ['Kharif', 'Rabi', 'Zaid'].map(function (se) {
        return '<option value="' + se + '"' + (p.season === se ? ' selected' : '') + '>' + (se === 'Zaid' ? 'Zaid / Summer' : se) + '</option>';
      }).join('') +
      '        </select>' +
      '      </div>' +
      '      <div class="form-group">' +
      '        <label for="y-ph">Soil pH <span class="opt">(optional)</span></label>' +
      '        <input id="y-ph" class="form-control" type="number" step="0.1" min="3.5" max="10" value="' + (p.ph || '') + '">' +
      '      </div>' +
      '      <div class="form-group">' +
      '        <label for="y-n">N (kg/ha) <span class="opt">(opt)</span></label>' +
      '        <input id="y-n" class="form-control" type="number" min="0" value="' + (p.nitrogen || '') + '">' +
      '      </div>' +
      '      <div class="form-group">' +
      '        <label for="y-p">P (kg/ha) <span class="opt">(opt)</span></label>' +
      '        <input id="y-p" class="form-control" type="number" min="0" value="' + (p.phosphorus || '') + '">' +
      '      </div>' +
      '      <div class="form-group">' +
      '        <label for="y-k">K (kg/ha) <span class="opt">(opt)</span></label>' +
      '        <input id="y-k" class="form-control" type="number" min="0" value="' + (p.potassium || '') + '">' +
      '      </div>' +
      '    </div>' +
      '    <button type="submit" class="btn btn-primary btn-lg mt-18" style="width:100%">' + ic('trending', 18) + ' Predict Yield</button>' +
      '  </form>' +

      '  <div class="card card-elevated">' + resultHtml + '</div>' +
      '</div>';
  },

  bind: function () {
    const form = document.getElementById('yield-form');
    const cropSel = document.getElementById('y-crop');
    if (cropSel) {
      cropSel.addEventListener('change', function () {
        window.Scan2Farm.state.selectedYieldCrop = cropSel.value;
        window.Scan2Farm.saveState();
      });
    }
    if (form) {
      form.addEventListener('submit', function (e) {
        e.preventDefault();
        window.Scan2Farm.state.selectedYieldCrop = document.getElementById('y-crop').value;
        window.Scan2Farm.state.profile.acres = document.getElementById('y-acres').value.trim();
        window.Scan2Farm.state.profile.soilId = document.getElementById('y-soil').value;
        window.Scan2Farm.state.profile.rainfall = document.getElementById('y-rain').value.trim();
        window.Scan2Farm.state.profile.temperature = document.getElementById('y-temp').value.trim();
        window.Scan2Farm.state.profile.season = document.getElementById('y-season').value;
        window.Scan2Farm.state.profile.ph = document.getElementById('y-ph').value.trim();
        window.Scan2Farm.state.profile.nitrogen = document.getElementById('y-n').value.trim();
        window.Scan2Farm.state.profile.phosphorus = document.getElementById('y-p').value.trim();
        window.Scan2Farm.state.profile.potassium = document.getElementById('y-k').value.trim();
        window.Scan2Farm.saveState();
        if (window.Scan2Farm.yieldEngine.isAvailable()) {
          window.Scan2Farm.toast('Yield estimate updated.', 'success');
        } else {
          window.Scan2Farm.toast('Validated yield prediction model is not yet available.', 'warning');
        }
        window.Scan2Farm.renderCurrentView();
      });
    }

    const repBtn = document.getElementById('yield-report-btn');
    if (repBtn) repBtn.addEventListener('click', function () { window.Scan2Farm.openReport(); });
  }
};
