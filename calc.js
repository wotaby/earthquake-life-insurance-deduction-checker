/* earthquake-life-insurance-deduction-checker : pure calc (UMD). 参考目安（2026年12月時点） */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.EQCalc = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  var C = Math.ceil, F = Math.floor;
  function n(x) { x = Number(x); return isFinite(x) && x > 0 ? x : 0; }

  // 生命保険料控除 所得税
  function itNew(P) {
    if (P <= 0) return 0;
    if (P <= 20000) return P;
    if (P <= 40000) return C(P * 0.5 + 10000);
    if (P <= 80000) return C(P * 0.25 + 20000);
    return 40000;
  }
  function itNewSpecial(P) { // 令和8・9年分 23歳未満扶養親族あり 一般生命(新)
    if (P <= 0) return 0;
    if (P <= 30000) return P;
    if (P <= 60000) return C(P * 0.5 + 15000);
    if (P <= 120000) return C(P * 0.25 + 30000);
    return 60000;
  }
  function itOld(P) {
    if (P <= 0) return 0;
    if (P <= 25000) return P;
    if (P <= 50000) return C(P * 0.5 + 12500);
    if (P <= 100000) return C(P * 0.25 + 25000);
    return 50000;
  }
  // 住民税
  function rtNew(P) {
    if (P <= 0) return 0;
    if (P <= 12000) return P;
    if (P <= 32000) return C(P * 0.5 + 6000);
    if (P <= 56000) return C(P * 0.25 + 14000);
    return 28000;
  }
  function rtOld(P) {
    if (P <= 0) return 0;
    if (P <= 15000) return P;
    if (P <= 40000) return C(P * 0.5 + 7500);
    if (P <= 70000) return C(P * 0.25 + 17500);
    return 35000;
  }
  function combine(dNew, dOld, cap) {
    var both = Math.min(cap, dNew + dOld);
    return { value: Math.max(both, dOld), oldAdvantage: dOld > both, both: both };
  }
  // 地震
  function itEq(P) { return Math.min(50000, P); }
  function itLt(P) { if (P <= 10000) return P; if (P <= 20000) return C(P * 0.5 + 5000); return 15000; }
  function rtEq(P) { return P <= 50000 ? C(P * 0.5) : 25000; }
  function rtLt(P) { if (P <= 5000) return P; if (P <= 15000) return C(P * 0.5 + 2500); return 10000; }

  function salaryIncome(G) {
    if (G <= 740999) return 0;
    if (G <= 2190999) return G - 740000;
    if (G <= 2199999) return Math.min(G - 740000, 1460000); // 段階境界（近似）
    if (G <= 3599999) return F(G / 4000) * 1000 * 2.8 - 80000;
    if (G <= 6599999) return F(G / 4000) * 1000 * 3.2 - 440000;
    if (G <= 8499999) return F(G * 0.9) - 1100000;
    return G - 1950000;
  }
  function basicIT(s) {
    var m = 10000;
    if (s <= 132 * m) return 104 * m;
    if (s <= 336 * m) return 88 * m;
    if (s <= 489 * m) return 68 * m;
    if (s <= 655 * m) return 63 * m;
    if (s <= 2350 * m) return 58 * m;
    if (s <= 2400 * m) return 48 * m;
    if (s <= 2450 * m) return 32 * m;
    if (s <= 2500 * m) return 16 * m;
    return 0;
  }
  function basicRT(s) { return s <= 24000000 ? 430000 : 0; }
  function incomeTax(t) { // 課税所得(1000円未満切捨済) -> 所得税+復興特別所得税
    if (t <= 0) return 0;
    var base;
    if (t <= 1950000) base = t * 0.05;
    else if (t <= 3300000) base = t * 0.10 - 97500;
    else if (t <= 6950000) base = t * 0.20 - 427500;
    else if (t <= 9000000) base = t * 0.23 - 636000;
    else if (t <= 18000000) base = t * 0.33 - 1536000;
    else if (t <= 40000000) base = t * 0.40 - 2796000;
    else base = t * 0.45 - 4796000;
    base = F(base);
    return base + F(base * 0.021);
  }
  function floor1000(x) { return x > 0 ? F(x / 1000) * 1000 : 0; }

  function calculate(inp) {
    var g = n(inp.gross), oIT = n(inp.otherIT), oRT = n(inp.otherRT), u23 = !!inp.under23;
    var ln = n(inp.lifeNew), lo = n(inp.lifeOld), cn = n(inp.careNew), pn = n(inp.pensionNew), po = n(inp.pensionOld);
    var eq = n(inp.eq), lt = n(inp.oldLt);
    var r = {};
    var lifeIT = combine(u23 ? itNewSpecial(ln) : itNew(ln), itOld(lo), u23 ? 60000 : 40000);
    var lifeRT = combine(rtNew(ln), rtOld(lo), 28000);
    var penIT = combine(itNew(pn), itOld(po), 40000);
    var penRT = combine(rtNew(pn), rtOld(po), 28000);
    r.itLife = lifeIT.value; r.itCare = itNew(cn); r.itPension = penIT.value;
    r.rtLife = lifeRT.value; r.rtCare = rtNew(cn); r.rtPension = penRT.value;
    r.itLifeTotal = Math.min(120000, r.itLife + r.itCare + r.itPension);
    r.rtLifeTotal = Math.min(70000, r.rtLife + r.rtCare + r.rtPension);
    r.itEqTotal = Math.min(50000, itEq(eq) + itLt(lt));
    r.rtEqTotal = Math.min(25000, rtEq(eq) + rtLt(lt));
    r.oldAdvantageLifeIT = lifeIT.oldAdvantage; r.oldAdvantageLifeRT = lifeRT.oldAdvantage;
    r.oldAdvantagePenIT = penIT.oldAdvantage; r.oldAdvantagePenRT = penRT.oldAdvantage;
    r.oldAdvantage = r.oldAdvantageLifeIT || r.oldAdvantageLifeRT || r.oldAdvantagePenIT || r.oldAdvantagePenRT;
    r.under23Applied = u23 && ln > 60000 ? true : (u23 && ln > 0);
    r.under23Gain = u23 ? Math.max(0, itNewSpecial(ln) - itNew(ln)) : 0;
    var si = salaryIncome(g);
    r.salaryIncome = si;
    var bIT = basicIT(si), bRT = basicRT(si);
    r.basicIT = bIT; r.basicRT = bRT;
    var insIT = r.itLifeTotal + r.itEqTotal, insRT = r.rtLifeTotal + r.rtEqTotal;
    var tIT0 = floor1000(si - bIT - oIT), tIT1 = floor1000(si - bIT - oIT - insIT);
    var tRT0 = floor1000(si - bRT - oRT), tRT1 = floor1000(si - bRT - oRT - insRT);
    r.itSavings = incomeTax(tIT0) - incomeTax(tIT1);
    r.rtSavings = F(tRT0 * 0.10) - F(tRT1 * 0.10);
    r.totalSavings = r.itSavings + r.rtSavings;
    r.taxableIT0 = tIT0; r.taxableIT1 = tIT1; r.taxableRT0 = tRT0; r.taxableRT1 = tRT1;
    return r;
  }
  return { calculate: calculate, salaryIncome: salaryIncome, basicIT: basicIT };
});
