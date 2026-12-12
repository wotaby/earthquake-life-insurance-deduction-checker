(function () {
  'use strict';
  var KEY = 'earthquake_life_insurance_deduction_checker_v1';
  var FIELDS = ['gross', 'otherIT', 'otherRT', 'lifeNew', 'lifeOld', 'careNew', 'pensionNew', 'pensionOld', 'eq', 'oldLt'];
  var DEFAULTS = { gross: 5000000, otherIT: 750000, otherRT: 750000, under23: false,
    lifeNew: 0, lifeOld: 0, careNew: 0, pensionNew: 0, pensionOld: 0, eq: 0, oldLt: 0 };
  var $ = function (id) { return document.getElementById(id); };
  var yen = function (v) { return Math.round(v).toLocaleString('ja-JP') + '円'; };

  function load() {
    var s = Object.assign({}, DEFAULTS);
    try { var raw = localStorage.getItem(KEY); if (raw) s = Object.assign(s, JSON.parse(raw)); } catch (e) {}
    return s;
  }
  function save(s) { try { localStorage.setItem(KEY, JSON.stringify(s)); } catch (e) {} }
  function read() {
    var s = { under23: $('under23').checked };
    FIELDS.forEach(function (f) { var v = parseFloat($(f).value); s[f] = isFinite(v) && v > 0 ? Math.floor(v) : 0; });
    return s;
  }
  function write(s) {
    FIELDS.forEach(function (f) { $(f).value = s[f]; });
    $('under23').checked = !!s.under23;
  }
  function render() {
    var s = read(); save(s);
    var r = EQCalc.calculate(s);
    $('total').textContent = yen(r.totalSavings);
    $('itSav').textContent = yen(r.itSavings);
    $('rtSav').textContent = yen(r.rtSavings);
    $('badge23').hidden = !(s.under23 && r.under23Gain > 0);
    $('warnOld').hidden = !r.oldAdvantage;
    ['itLife', 'itCare', 'itPension', 'rtLife', 'rtCare', 'rtPension', 'itLifeTotal', 'rtLifeTotal', 'itEqTotal', 'rtEqTotal']
      .forEach(function (k) { $(k).textContent = yen(r[k]); });
    $('copyText').textContent = '【保険料控除 試算（参考目安 2026年12月時点）】\n' +
      '生命保険料控除 所得税 ' + yen(r.itLifeTotal) + ' / 住民税 ' + yen(r.rtLifeTotal) + '\n' +
      '地震保険料控除 所得税 ' + yen(r.itEqTotal) + ' / 住民税 ' + yen(r.rtEqTotal) + '\n' +
      '節税額 所得税 ' + yen(r.itSavings) + ' + 住民税 ' + yen(r.rtSavings) + ' = ' + yen(r.totalSavings);
  }
  write(load());
  FIELDS.forEach(function (f) { $(f).addEventListener('input', render); });
  $('under23').addEventListener('change', render);
  $('preset').addEventListener('click', function () {
    var g = read().gross, v = Math.round(g * 0.15);
    $('otherIT').value = v; $('otherRT').value = v; render();
  });
  $('reset').addEventListener('click', function () { write(DEFAULTS); render(); });
  $('copy').addEventListener('click', function () {
    var t = $('copyText').textContent;
    try { navigator.clipboard.writeText(t).then(function () { $('copy').textContent = 'コピーしました'; }, function () { $('copy').textContent = 'コピー不可'; }); }
    catch (e) { $('copy').textContent = 'コピー不可'; }
  });
  render();
})();
