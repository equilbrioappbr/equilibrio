from pathlib import Path
p=Path('/mnt/data/oaxo_work/app.js')
s=p.read_text()
s=s.replace('<span class="home-eyebrow muted">MINHA CONTA</span><h2 class="verified-name">','<h2 class="verified-name">')
needle="    const healthPct=inc>0?Math.max(0,Math.min(100,Math.round((1-out/inc)*100))):0;\n"
insert=r'''    const healthPct=inc>0?Math.max(0,Math.min(100,Math.round((1-out/inc)*100))):0;
    const monthSeries=Array.from({length:6},(_,i)=>{const d=new Date();d.setDate(1);d.setMonth(d.getMonth()-(5-i));const key=d.toISOString().slice(0,7);const rows=data.transactions.filter(x=>x.date?.startsWith(key));return {key,label:d.toLocaleDateString('pt-BR',{month:'short'}).replace('.',''),in:rows.filter(x=>x.kind==='in').reduce((a,x)=>a+Number(x.amount||0),0),out:rows.filter(x=>x.kind==='out').reduce((a,x)=>a+Number(x.amount||0),0)}});
    const maxFlow=Math.max(1,...monthSeries.flatMap(x=>[x.in,x.out]));
    const flowChart=monthSeries.map((x,i)=>`<div class="fin-chart-month"><div class="fin-chart-bars"><span class="fin-bar income" style="height:${Math.max(3,x.in/maxFlow*100)}%" title="Entradas: ${money(x.in)}"></span><span class="fin-bar expense" style="height:${Math.max(3,x.out/maxFlow*100)}%" title="Saídas: ${money(x.out)}"></span></div><small>${esc(x.label)}</small></div>`).join('');
    const categoryRows=Object.entries(tx.filter(x=>x.kind==='out').reduce((a,x)=>{const k=x.category||'Outros';a[k]=(a[k]||0)+Number(x.amount||0);return a},{})).sort((a,b)=>b[1]-a[1]).slice(0,5);
    const categoryTotal=categoryRows.reduce((a,x)=>a+x[1],0);
    const palette=['#a8e66b','#75c9df','#a6aeba','#d4b879','#8d83d9'];let offset=0;
    const donutStops=categoryRows.map(([name,value],i)=>{const start=offset;offset+=categoryTotal?value/categoryTotal*100:0;return `${palette[i]} ${start}% ${offset}%`}).join(',')||'#303640 0% 100%';
    const categoryLegend=categoryRows.length?categoryRows.map(([name,value],i)=>`<div class="fin-legend-row"><i style="--legend:${palette[i]}"></i><span>${esc(name)}</span><strong>${money(value)}</strong></div>`).join(''):'<p class="muted">Registre despesas para visualizar as categorias.</p>';
'''
if needle not in s: raise SystemExit('needle missing')
s=s.replace(needle,insert)
needle2='''      <div class="finance-orbit-foot"><span>RESULTADO DO PERÍODO</span><span>${inc>0?healthPct+'% da renda não consumida':'Adicione receitas para começar'}</span></div>'''
charts='''      <div class="fin-charts-grid">
        <section class="fin-chart-card"><div class="fin-chart-heading"><div><small>VISÃO DOS ÚLTIMOS 6 MESES</small><h3>Fluxo financeiro</h3></div><span class="fin-chart-key"><i class="income-key"></i> Entradas <i class="expense-key"></i> Saídas</span></div><div class="fin-flow-chart">${flowChart}</div><div class="fin-chart-foot"><span>Entradas e saídas registradas</span><strong>${money(inc-out)} neste mês</strong></div></section>
        <section class="fin-chart-card"><div class="fin-chart-heading"><div><small>COMPOSIÇÃO DO MÊS</small><h3>Despesas por categoria</h3></div></div><div class="fin-category-chart"><div class="fin-donut" style="background:conic-gradient(${donutStops})"><div><strong>${money(categoryTotal)}</strong><small>Total gasto</small></div></div><div class="fin-legend">${categoryLegend}</div></div></section>
      </div>
      <div class="finance-orbit-foot"><span>RESULTADO DO PERÍODO</span><span>${inc>0?healthPct+'% da renda não consumida':'Adicione receitas para começar'}</span></div>'''
if needle2 not in s: raise SystemExit('needle2 missing')
s=s.replace(needle2,charts)
p.write_text(s)

idx=Path('/mnt/data/oaxo_work/index.html')
h=idx.read_text()
css=r'''
<style id="oaxo-finance-real-charts-v58">
/* v58 — gráficos financeiros reais, calculados a partir dos lançamentos existentes */
.fin-charts-grid{display:grid;grid-template-columns:minmax(0,1.25fr) minmax(0,.9fr);gap:14px;margin:22px 0 8px}
.fin-chart-card{min-width:0;padding:18px;border:1px solid #303640;border-radius:13px;background:linear-gradient(145deg,#15191e,#0b0d10);color:#edf0f4}
.fin-chart-heading{display:flex;align-items:flex-start;justify-content:space-between;gap:10px}.fin-chart-heading small{font-size:9px;letter-spacing:.16em;color:#8d98a6}.fin-chart-heading h3{font-size:16px;margin:6px 0 0;color:#f2f4f7;font-weight:650}
.fin-chart-key{display:flex;align-items:center;gap:7px;white-space:nowrap;font-size:9px;color:#aab2bd}.fin-chart-key i,.fin-legend-row i{display:inline-block;width:7px;height:7px;border-radius:50%;background:#a8e66b}.fin-chart-key .expense-key{background:#75c9df}
.fin-flow-chart{height:160px;display:flex;align-items:stretch;gap:clamp(8px,2vw,18px);padding:18px 8px 0;border-bottom:1px solid #343b45;background:repeating-linear-gradient(to bottom,transparent 0,transparent 38px,#ffffff09 39px,#ffffff09 40px)}
.fin-chart-month{flex:1;min-width:0;display:flex;flex-direction:column;align-items:center;justify-content:flex-end;gap:8px}.fin-chart-bars{height:122px;width:100%;display:flex;align-items:flex-end;justify-content:center;gap:4px}.fin-bar{display:block;width:min(25px,38%);min-height:3px;border-radius:5px 5px 1px 1px}.fin-bar.income{background:linear-gradient(180deg,#c1f28f,#79b94c);box-shadow:0 0 16px #a8e66b18}.fin-bar.expense{background:linear-gradient(180deg,#a1e1ef,#4e9eaf)}.fin-chart-month small{font-size:10px;color:#8e98a5;text-transform:capitalize}
.fin-chart-foot{display:flex;justify-content:space-between;gap:10px;margin-top:14px;font-size:10px;color:#8e98a5}.fin-chart-foot strong{font-size:11px;color:#e8edf2}
.fin-category-chart{display:flex;align-items:center;justify-content:center;gap:20px;min-height:160px;padding-top:8px}.fin-donut{width:132px;height:132px;flex:0 0 132px;border-radius:50%;display:grid;place-items:center;position:relative}.fin-donut:after{content:"";position:absolute;inset:17px;border-radius:50%;background:#101317;border:1px solid #303640}.fin-donut>div{position:relative;z-index:1;display:flex;flex-direction:column;align-items:center;max-width:95px}.fin-donut strong{font-size:14px;color:#f4f6f8;white-space:nowrap}.fin-donut small{font-size:9px;color:#8e98a5;margin-top:3px}.fin-legend{flex:1;min-width:0;display:grid;gap:10px}.fin-legend-row{display:grid;grid-template-columns:8px minmax(0,1fr) auto;align-items:center;gap:7px;font-size:10px;color:#aeb7c2}.fin-legend-row i{background:var(--legend)}.fin-legend-row span{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.fin-legend-row strong{font-size:10px;color:#e5e9ee;white-space:nowrap}
.account-hero-copy .verified-name{margin-top:0!important}
@media(max-width:720px){.fin-charts-grid{grid-template-columns:1fr}.fin-chart-card{padding:15px}.fin-category-chart{justify-content:flex-start;gap:clamp(14px,6vw,28px)}.fin-donut{width:118px;height:118px;flex-basis:118px}.fin-chart-foot{flex-wrap:wrap}}
</style>
'''
if 'oaxo-finance-real-charts-v58' not in h:
    h=h.replace('</body>',css+'\n</body>')
idx.write_text(h)
