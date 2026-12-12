#!/usr/bin/env python3
"""verify_mvp.py: T01-T06 + boundary + random(seed fixed). Independent Python impl vs calc.js (via node). exit 0 = all PASS."""
import json, math, os, random, subprocess, sys
HERE = os.path.dirname(os.path.abspath(__file__))
ceil = math.ceil

def pieces(P, brk, lo):  # generic helper not used for clarity
    raise NotImplementedError

def it_new(P, sp=False):
    if P <= 0: return 0
    if sp:
        if P <= 30000: return P
        if P <= 60000: return ceil(P*0.5+15000)
        if P <= 120000: return ceil(P*0.25+30000)
        return 60000
    if P <= 20000: return P
    if P <= 40000: return ceil(P*0.5+10000)
    if P <= 80000: return ceil(P*0.25+20000)
    return 40000
def it_old(P):
    if P <= 0: return 0
    if P <= 25000: return P
    if P <= 50000: return ceil(P*0.5+12500)
    if P <= 100000: return ceil(P*0.25+25000)
    return 50000
def rt_new(P):
    if P <= 0: return 0
    if P <= 12000: return P
    if P <= 32000: return ceil(P*0.5+6000)
    if P <= 56000: return ceil(P*0.25+14000)
    return 28000
def rt_old(P):
    if P <= 0: return 0
    if P <= 15000: return P
    if P <= 40000: return ceil(P*0.5+7500)
    if P <= 70000: return ceil(P*0.25+17500)
    return 35000
def comb(dn, do, cap):
    both = min(cap, dn+do)
    return max(both, do), do > both
def sal_income(G):
    if G <= 740999: return 0
    if G <= 2190999: return G-740000
    if G <= 2199999: return min(G-740000, 1460000)
    if G <= 3599999: return (G//4000)*1000*2.8-80000
    if G <= 6599999: return (G//4000)*1000*3.2-440000
    if G <= 8499999: return int(G*0.9)-1100000
    return G-1950000
def basic_it(s):
    for lim, v in [(1320000,1040000),(3360000,880000),(4890000,680000),(6550000,630000),(23500000,580000),(24000000,480000),(24500000,320000),(25000000,160000)]:
        if s <= lim: return v
    return 0
def itax(t):
    if t <= 0: return 0
    for lim, r, d in [(1950000,.05,0),(3300000,.10,97500),(6950000,.20,427500),(9000000,.23,636000),(18000000,.33,1536000),(40000000,.40,2796000),(10**12,.45,4796000)]:
        if t <= lim:
            b = int(t*r-d + 1e-9); return b + int(b*0.021)
def fl(x): return max(0, int(x)//1000*1000)
def ref(i):
    g=i['gross']; u=i['under23']
    li,la = comb(it_new(i['lifeNew'],u), it_old(i['lifeOld']), 60000 if u else 40000)
    lr,lra = comb(rt_new(i['lifeNew']), rt_old(i['lifeOld']), 28000)
    pi,pa = comb(it_new(i['pensionNew']), it_old(i['pensionOld']), 40000)
    pr,pra = comb(rt_new(i['pensionNew']), rt_old(i['pensionOld']), 28000)
    ci, cr = it_new(i['careNew']), rt_new(i['careNew'])
    itl = min(120000, li+ci+pi); rtl = min(70000, lr+cr+pr)
    def lt_it(P): return P if P<=10000 else (ceil(P*.5+5000) if P<=20000 else 15000)
    def lt_rt(P): return P if P<=5000 else (ceil(P*.5+2500) if P<=15000 else 10000)
    ite = min(50000, min(50000,i['eq'])+lt_it(i['oldLt']))
    rte = min(25000, (ceil(i['eq']*.5) if i['eq']<=50000 else 25000)+lt_rt(i['oldLt']))
    s = sal_income(g); b = basic_it(s); br = 430000 if s <= 24000000 else 0
    t0 = fl(s-b-i['otherIT']); t1 = fl(s-b-i['otherIT']-itl-ite)
    r0 = fl(s-br-i['otherRT']); r1 = fl(s-br-i['otherRT']-rtl-rte)
    its = itax(t0)-itax(t1); rts = int(r0*0.1)-int(r1*0.1)
    return dict(itLifeTotal=itl, itEqTotal=ite, rtLifeTotal=rtl, rtEqTotal=rte, itSavings=its, rtSavings=rts, totalSavings=its+rts,
                oldAdvantage=bool(la or lra or pa or pra))
def mk(g,oi,orr,u,ln=0,lo=0,cn=0,pn=0,po=0,eq=0,lt=0):
    return dict(gross=g,otherIT=oi,otherRT=orr,under23=u,lifeNew=ln,lifeOld=lo,careNew=cn,pensionNew=pn,pensionOld=po,eq=eq,oldLt=lt)
def run_node(cases):
    p = subprocess.run(['node', os.path.join(HERE,'calc_cli.js')], input=json.dumps(cases), capture_output=True, text=True)
    if p.returncode: print(p.stderr); sys.exit(2)
    return json.loads(p.stdout)
T = [
 ('T01', mk(5000000,750000,750000,False,90000,0,85000,100000,0,50000,0), dict(itLifeTotal=120000,itEqTotal=50000,rtLifeTotal=70000,rtEqTotal=25000,itSavings=17357,rtSavings=9500,totalSavings=26857)),
 ('T02', mk(6000000,1900000,1680000,True,120000,0,0,0,0,30000,0), dict(itLifeTotal=60000,itEqTotal=30000,rtLifeTotal=28000,rtEqTotal=15000,itSavings=4595,rtSavings=4300)),
 ('T03', mk(4000000,600000,600000,False,30000,80000), dict(itLifeTotal=45000,rtLifeTotal=35000,itSavings=2298,rtSavings=3500,oldAdvantage=True)),
 ('T04', mk(4500000,650000,650000,False,30001,0,20001,0,0,10001,10001), dict(itLifeTotal=45002,itEqTotal=20002,rtLifeTotal=37002,rtEqTotal=12502,itSavings=3369,rtSavings=5000)),
 ('T05', mk(1500000,100000,100000,False,40000,0,0,0,0,20000,0), dict(itEqTotal=20000,rtEqTotal=10000,itSavings=0,rtSavings=3400,totalSavings=3400)),
 ('T06', mk(5000000,750000,750000,False), dict(itLifeTotal=0,itEqTotal=0,rtLifeTotal=0,rtEqTotal=0,totalSavings=0)),
]
total = fail = 0
def check(name, got, exp):
    global total, fail
    total += 1
    bad = {k:(got.get(k),v) for k,v in exp.items() if got.get(k) != v}
    if bad:
        fail += 1; print('FAIL', name, bad)
res = run_node([c for _,c,_ in T])
for (nm,_,exp),got in zip(T,res): check(nm, got, exp)
# boundary
edges = [0,1,12000,12001,15000,15001,20000,20001,25000,25001,30000,30001,32000,32001,40000,40001,50000,50001,56000,56001,60000,60001,70000,70001,80000,80001,100000,100001,120000,120001,200000]
bc=[]
for e in edges:
    for u in (False,True):
        bc.append(mk(5000000,750000,750000,u,e,0,e,e,0,e,e))
        bc.append(mk(5000000,750000,750000,u,e,e,0,e,e,0,0))
for e in [0,740999,741000,1000000,1900000,2190999,2191000,2199999,2200000,3599999,3600000,6599999,6600000,8499999,8500000,12000000,30000000]:
    bc.append(mk(e,int(e*0.15),int(e*0.15),True,150000,60000,60000,60000,60000,50000,15000))
rnd = random.Random(20261211)
rc = [mk(rnd.randrange(0,15000001,rnd.choice([1,1000,10000])), rnd.randrange(0,3000000), rnd.randrange(0,3000000), rnd.random()<.5,
        *[rnd.choice([0,rnd.randrange(0,200000)]) for _ in range(7)]) for _ in range(1500)]
for tag, cases in (('boundary',bc),('random',rc)):
    for i,(c,got) in enumerate(zip(cases, run_node(cases))): check(f'{tag}#{i}', got, ref(c))
# invalid input: NaN/negative -> 0, no NaN
inv = run_node([dict(gross='abc',otherIT=-5,otherRT=None,under23=False,lifeNew='x',lifeOld=-1,careNew=None,pensionNew=None,pensionOld=None,eq=None,oldLt=None)])[0]
total += 1
if any(v is None or (isinstance(v,float) and v!=v) for v in inv.values()): fail += 1; print('FAIL invalid', inv)
print(f'TOTAL={total} FAIL={fail}')
sys.exit(1 if fail else 0)
