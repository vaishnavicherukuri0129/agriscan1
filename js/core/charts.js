/**
 * Scan2Farm AI - Responsive Inline SVG Chart Builders (zero external library risk)
 */
window.Scan2Farm = window.Scan2Farm || {};

window.Scan2Farm.charts = {
  /**
   * Yield Range & Total Comparison Bar Chart
   */
  renderYieldChart: function (est) {
    const unit = est.crop.unit;
    const maxVal = Math.max(est.total.high * 1.18, 1);
    const bars = [
      { label: 'Conservative', sub: est.perAcre.low + '/ac', val: est.total.low, color: '#64748b' },
      { label: 'Expected Midpoint', sub: est.perAcre.avg + '/ac', val: est.total.avg, color: '#16a34a' },
      { label: 'Favorable Upper', sub: est.perAcre.high + '/ac', val: est.total.high, color: '#166534' }
    ];

    const w = 520, h = 215, padL = 48, padR = 24, padT = 28, padB = 48;
    const chartW = w - padL - padR;
    const chartH = h - padT - padB;
    const slotW = chartW / bars.length;
    const barW = Math.min(76, slotW * 0.54);

    let grid = '';
    for (let i = 0; i <= 4; i++) {
      const y = padT + (chartH / 4) * i;
      const tickVal = Math.round(((4 - i) / 4) * maxVal);
      grid += '<line x1="' + padL + '" y1="' + y + '" x2="' + (w - padR) + '" y2="' + y + '" stroke="#e2e8e0" stroke-dasharray="4 4"/>';
      grid += '<text x="' + (padL - 8) + '" y="' + (y + 4) + '" text-anchor="end" font-size="11" fill="#647463">' + tickVal + '</text>';
    }

    let rects = '';
    bars.forEach(function (b, idx) {
      const bh = Math.max(6, (b.val / maxVal) * chartH);
      const x = padL + idx * slotW + (slotW - barW) / 2;
      const y = padT + chartH - bh;
      rects += '<g>';
      rects += '<rect x="' + x + '" y="' + y + '" width="' + barW + '" height="' + bh + '" rx="8" fill="' + b.color + '"/>';
      rects += '<text x="' + (x + barW / 2) + '" y="' + (y - 8) + '" text-anchor="middle" font-size="12" font-weight="700" fill="#1b3a24">' + b.val + ' ' + unit.split(' ')[0] + '</text>';
      rects += '<text x="' + (x + barW / 2) + '" y="' + (h - 24) + '" text-anchor="middle" font-size="11.5" font-weight="600" fill="#2f3e2e">' + b.label + '</text>';
      rects += '<text x="' + (x + barW / 2) + '" y="' + (h - 9) + '" text-anchor="middle" font-size="10.5" fill="#647463">' + b.sub + '</text>';
      rects += '</g>';
    });

    return '<svg viewBox="0 0 ' + w + ' ' + h + '" class="s2f-chart-svg" role="img" aria-label="Estimated total production range bar chart">' + grid + rects + '</svg>';
  },

  /**
   * Side-by-side comparison metric bars for 2–3 crops
   */
  renderCompareBars: function (items, metricKey, title, unitLabel) {
    const maxVal = Math.max.apply(null, items.map(function (it) { return it[metricKey]; }).concat([1]));
    const colors = ['#166534', '#64748b', '#2563eb'];

    let html = '<div class="compare-metric-card"><div class="compare-metric-title">' + title + '</div><div class="compare-bars">';
    items.forEach(function (it, i) {
      const pct = Math.max(8, Math.round((it[metricKey] / maxVal) * 100));
      html += '<div class="compare-bar-row">' +
        '<div class="compare-bar-label">' + it.name + '</div>' +
        '<div class="compare-bar-track"><div class="compare-bar-fill" style="width:' + pct + '%;background:' + colors[i % colors.length] + '"></div></div>' +
        '<div class="compare-bar-val">' + it[metricKey] + ' ' + unitLabel + '</div>' +
        '</div>';
    });
    html += '</div></div>';
    return html;
  }
};
