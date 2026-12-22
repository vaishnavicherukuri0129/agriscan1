/**
 * Scan2Farm AI - Printable & Downloadable Farm Profile Report Modal
 * Displays only entered details and honest AI availability statuses (zero fabricated results).
 */
window.Scan2Farm = window.Scan2Farm || {};

window.Scan2Farm.openReport = function () {
  const ic = window.Scan2Farm.icon;
  const s = window.Scan2Farm.state;
  const p = s.profile;
  const user = window.Scan2Farm.authService ? window.Scan2Farm.authService.getCurrentUser() : null;
  const soil = window.Scan2Farm.getSoilById(p.soilId);
  const cropReady = window.Scan2Farm.cropEngine.isAvailable();
  const yieldReady = window.Scan2Farm.yieldEngine.isAvailable();
  const dateStr = new Date().toLocaleString();

  const existing = document.getElementById('s2f-report-modal');
  if (existing) existing.remove();

  const bodyHtml = '' +
    '<div style="border-bottom:2px solid #166534;padding-bottom:12px;margin-bottom:16px;display:flex;justify-content:space-between;align-items:flex-start;gap:12px;flex-wrap:wrap">' +
    '  <div>' +
    '    <h2 style="margin:0;color:#166534;font-size:1.4rem">Scan2Farm AI — Farm Information Report</h2>' +
    '  </div>' +
    '  <div style="text-align:right;font-size:0.8rem;color:#526656">Generated: ' + dateStr + '</div>' +
    '</div>' +

    '<div class="grid-2 mb-18">' +
    '  <div class="mini-stat"><span>Farmer</span><strong>' + ((user && user.fullName) || p.farmerName || '—') + '</strong></div>' +
    '  <div class="mini-stat"><span>Location</span><strong>' + ([p.village, p.district, p.state].filter(Boolean).join(', ') || (user && user.location) || '—') + '</strong></div>' +
    '  <div class="mini-stat"><span>Field Profile</span><strong>' + (p.acres ? p.acres + ' Acres' : '—') + ' • ' + (soil ? soil.name : '—') + ' • ' + (p.season || '—') + '</strong></div>' +
    '  <div class="mini-stat"><span>Weather &amp; Soil Values (Entered)</span><strong>Rain: ' + (p.rainfall || '—') + ' mm | Temp: ' + (p.temperature || '—') + '°C | pH: ' + (p.ph || '—') + ' | N: ' + (p.nitrogen || '—') + ' | P: ' + (p.phosphorus || '—') + ' | K: ' + (p.potassium || '—') + '</strong></div>' +
    '</div>' +

    '<div class="notice-banner notice-amber" style="margin-bottom:0">' +
    '  ' + ic('alert', 18) +
    '  <div><strong>AI Model Status:</strong> ' +
    (cropReady && yieldReady
      ? 'Validated models connected.'
      : 'Trained soil classification, validated crop recommendation, and yield prediction models are not yet connected. No demonstration or fabricated AI outputs are included in this report.') +
    '</div>' +
    '</div>';

  const modal = document.createElement('div');
  modal.id = 's2f-report-modal';
  modal.className = 'modal-backdrop';
  modal.innerHTML = '' +
    '<div class="modal-box" role="dialog" aria-modal="true" aria-label="Farm Information Report">' +
    '  <div class="modal-head">' +
    '    <strong style="font-size:1.08rem;color:var(--primary-ink)">' + ic('printer', 18) + ' Farm Report</strong>' +
    '    <button class="btn btn-ghost btn-sm" id="s2f-report-close">' + ic('close', 18) + '</button>' +
    '  </div>' +
    '  <div class="modal-body" id="s2f-report-content">' + bodyHtml + '</div>' +
    '  <div class="modal-foot">' +
    '    <button class="btn btn-secondary" id="s2f-report-download">' + ic('download', 16) + ' Download HTML Report</button>' +
    '    <button class="btn btn-primary" id="s2f-report-print">' + ic('printer', 16) + ' Print / Save PDF</button>' +
    '    <button class="btn btn-ghost" id="s2f-report-cancel">Close</button>' +
    '  </div>' +
    '</div>';

  document.body.appendChild(modal);

  function close() { modal.remove(); }
  modal.addEventListener('click', function (e) { if (e.target === modal) close(); });
  document.getElementById('s2f-report-close').addEventListener('click', close);
  document.getElementById('s2f-report-cancel').addEventListener('click', close);
  document.getElementById('s2f-report-print').addEventListener('click', function () { window.print(); });
  document.getElementById('s2f-report-download').addEventListener('click', function () {
    const htmlDoc = '<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><title>Scan2Farm AI Report</title>' +
      '<style>body{font-family:Segoe UI,system-ui,sans-serif;max-width:860px;margin:24px auto;padding:20px;color:#1c2b20}' +
      '.grid-2{display:grid;grid-template-columns:1fr 1fr;gap:12px}.mb-18{margin-bottom:18px}' +
      '.mini-stat{background:#f8fbf7;border:1px solid #dce6d9;border-radius:10px;padding:12px}.mini-stat span{display:block;font-size:12px;color:#526656}.mini-stat strong{font-size:14px}' +
      '.notice-banner{background:#f6f9f6;border:1px solid #d5e0d4;padding:12px;border-radius:10px;font-size:13px;color:#2b3d30;margin-top:16px}</style>' +
      '</head><body>' + document.getElementById('s2f-report-content').innerHTML + '</body></html>';
    const blob = new Blob([htmlDoc], { type: 'text/html;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'Scan2Farm-AI-Report.html';
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    window.Scan2Farm.toast('Report downloaded!', 'success');
  });
};
