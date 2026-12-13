/* AI Career Index 2027 dashboard — renders window.AICI_DATA (data.js). */
(function () {
  var D = window.AICI_DATA;
  if (!D) return;
  var $ = function (s) { return document.querySelector(s); };
  var fmt = function (n) { return Number(n).toLocaleString('en-US'); };
  var esc = function (s) {
    return String(s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  };

  $('#aici-n').textContent = fmt(D.sample_n);
  $('#aici-dates').textContent = D.posting_date_min.slice(0, 4) + '–' + D.posting_date_max.slice(0, 4);
  $('#aici-denom').textContent = D.denominator_note;

  var role = $('#aici-role');
  role.innerHTML = '<option value="all">All postings (N=' + fmt(D.sample_n) + ')</option>' +
    D.roles.map(function (r, i) {
      return '<option value="' + i + '">' + esc(r.role) + ' (n=' + fmt(r.n) + ')</option>';
    }).join('');

  function bars() {
    var list = (role.value === 'all' ? D.skills : D.roles[+role.value].skills).slice(0, 20);
    var max = Math.max.apply(null, list.map(function (x) { return x.percent; })) || 1;
    $('#aici-bars').innerHTML = list.map(function (x) {
      return '<div class="aici-bar"><span class="aici-bar__label">' + esc(x.skill) + '</span>' +
        '<div class="aici-bar__track"><div class="aici-bar__fill" style="width:' + (100 * x.percent / max).toFixed(2) + '%"></div></div>' +
        '<span class="aici-bar__value">' + Number(x.percent).toFixed(1) + '%</span></div>';
    }).join('');
  }
  role.addEventListener('change', bars);
  bars();

  $('#aici-pairs').innerHTML = D.cooccurrence.slice(0, 16).map(function (x) {
    return '<div class="aici-pair"><span>' + esc(x.skill_a) + ' + ' + esc(x.skill_b) + '</span><b>' + fmt(x.count) + '</b></div>';
  }).join('');

  $('#aici-roles').innerHTML = D.roles.map(function (r) {
    return '<article class="aici-role"><h3>' + esc(r.role) + '</h3><small>n=' + fmt(r.n) +
      (r.n < 100 ? ' · descriptive only' : '') + '</small><div class="aici-tags">' +
      r.skills.slice(0, 6).map(function (s) {
        return '<span>' + esc(s.skill) + ' ' + Number(s.percent).toFixed(1) + '%</span>';
      }).join('') + '</div></article>';
  }).join('');
})();
