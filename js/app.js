(function(){
const D=JSON.parse(document.getElementById('data').textContent);
const css=n=>getComputedStyle(document.documentElement).getPropertyValue(n).trim();
const $=id=>document.getElementById(id);
// ---- the street
const HOME='<svg viewBox="0 0 24 24" aria-hidden="true"><use href="#home"/></svg>';
const bands=[{l:'All loans',p:5.6}].concat(D.band.map(b=>({l:b.band,p:b.pct})));
const bandBox=$('bands');
function street(i){
  const b=bands[i], late=Math.round(b.p);
  $('houses').innerHTML=Array.from({length:100},(_,k)=>HOME.replace('<svg','<svg class="'+(k<late?'late':'')+'"')).join('');
  $('st-n').textContent=late;
  $('st-t').textContent=(i?'Loans with a credit score of '+b.l+': ':'All 50,000 loans: ')+b.p+'% were ever 90+ days late.';
  [...bandBox.querySelectorAll('.chip')].forEach((c,j)=>c.setAttribute('aria-pressed',j===i));
}
bands.forEach((b,i)=>{const c=document.createElement('button');c.className='chip';c.textContent=b.l;c.onclick=()=>street(i);bandBox.appendChild(c);});
street(0);
// ---- postcards
const who={
 'High-LTV buyers':'First homes with little down payment and lower scores. The riskiest group.',
 'Cash-out refinancers':'Owners borrowing against their home equity.',
 'Investors':'Owners of investment properties, with higher rates.',
 'Low-rate refinancers':'Owners who refinanced into cheap loans.',
 'Strong-credit buyers':'Buyers with high scores and steady finances. The safest group.'};
const scene=(name,i)=>{
  const f=i==0?'#d4475f':'#7b62a3';
  const h=(x,y,s,c)=>'<use href="#home" x="'+x+'" y="'+y+'" width="'+s+'" height="'+s+'" fill="'+c+'"/>';
  let g='';
  if(name==='Investors') g=h(4,28,56,'#a58fcc')+h(46,18,66,f)+h(104,30,52,'#a58fcc');
  else if(name==='Cash-out refinancers') g=h(10,20,82,f)+'<circle cx="112" cy="46" r="20" fill="#e9e41b" stroke="#5b3f86" stroke-width="2"/><text x="112" y="53" text-anchor="middle" font-size="22" font-family="Fraunces,serif" font-weight="600" fill="#2a2236">$</text>';
  else if(name==='High-LTV buyers') g=h(20,10,96,f)+'<rect x="128" y="50" width="6" height="40" fill="#5b3f86"/><rect x="122" y="40" width="18" height="12" fill="#e9e41b"/>';
  else if(name==='Low-rate refinancers') g=h(14,18,84,f)+'<text x="112" y="60" font-size="30" font-family="Fraunces,serif" font-weight="600" fill="#5b3f86">3.8%</text>';
  else g=h(10,16,88,f)+h(100,40,48,'#a58fcc')+'<circle cx="156" cy="62" r="14" fill="#a58fcc" opacity=".6"/>';
  return '<svg viewBox="0 0 180 92" aria-hidden="true">'+g+'</svg>';
};
const photo={'High-LTV buyers':'high-ltv','Cash-out refinancers':'cashout','Investors':'investors','Low-rate refinancers':'low-rate','Strong-credit buyers':'strong'};
const alt={'High-LTV buyers':'A couple with moving boxes and a sold sign in an empty room','Cash-out refinancers':'A home interior being renovated','Investors':'A row of brick townhouses','Low-rate refinancers':'A person signing loan papers at a table','Strong-credit buyers':'A family holding an our first home sign at their front door'};
const pos={'High-LTV buyers':'center 46%','Strong-credit buyers':'center 30%','Low-rate refinancers':'center 60%'};
$('cards').innerHTML=D.seg.map((s,i)=>'<article class="pc"><div class="pic"><img src="img/'+(photo[s.name]||'hero')+'.jpg" alt="'+(alt[s.name]||'')+'" loading="lazy" style="object-position:'+(pos[s.name]||'center')+'"></div><div class="stamp'+(s.delinq_pct>=8?' hi':'')+'"><b>'+s.delinq_pct+'%</b><span>90+ LATE</span></div><div class="body"><h3>'+s.name+'</h3><p class="who">'+(who[s.name]||'')+'</p><ul class="facts"><li><b>'+s.share_pct+'%</b>of loans</li><li><b>'+Math.round(s.credit_score)+'</b>credit score</li><li><b>'+Math.round(s.ltv)+'%</b>loan-to-value</li><li><b>'+Math.round(s.dti)+'%</b>debt-to-income</li><li><b>$'+Math.round(s.loan_size/1000)+'K</b>average loan</li><li><b>'+s.rate.toFixed(1)+'%</b>rate</li></ul></div></article>').join('');
// ---- stress test
const names={"Baseline":"Model prediction on the actual loans.","Job-loss stress: DTI +5 pts":"Every borrower's debt-to-income rises 5 points.","Home price drop: LTV +10 pts":"Every loan-to-value rises 10 points.","Credit tightening: score -30":"Every credit score falls 30 points.","Combined stress":"All three shocks at once."};
const scs=$('scs'),maxv=Math.max(...D.scen.map(s=>s.predicted_delinquency_pct));
function sc(i){const s=D.scen[i];$('sc-v').textContent=s.predicted_delinquency_pct.toFixed(1)+'%';$('sc-v').classList.toggle('hot',i>0);
 $('sc-t').textContent=(names[s.scenario]||'')+(i?' That is '+Math.round(s.change_pct)+'% more than baseline.':'');
 [...scs.querySelectorAll('.chip')].forEach((c,j)=>c.setAttribute('aria-pressed',j===i));
 [...$('bars').children].forEach((b,j)=>b.classList.toggle('on',j===i));}
D.scen.forEach((s,i)=>{const c=document.createElement('button');c.className='chip';c.textContent=s.scenario.split(':')[0];c.onclick=()=>sc(i);scs.appendChild(c);});
$('bars').innerHTML=D.scen.map(s=>'<div class="bar"><span>'+s.scenario.split(':')[0]+'</span><i style="width:'+(s.predicted_delinquency_pct/maxv*100)+'%"></i><b>'+s.predicted_delinquency_pct.toFixed(1)+'%</b></div>').join('');
sc(0);
// ---- charts
const V=css('--violet'),VL=css('--violetL'),R=css('--risk'),G=css('--rule');
Chart.defaults.color=css('--mut');Chart.defaults.font.family="'Source Sans 3',system-ui,sans-serif";Chart.defaults.font.size=13;
const opt=x=>Object.assign({responsive:true,maintainAspectRatio:false,plugins:{legend:{display:false}}},x);
new Chart($('c-month'),{type:'line',data:{labels:D.monthly.labels,datasets:[{data:D.monthly.rate,borderColor:V,backgroundColor:V+'26',fill:true,pointRadius:0,tension:.25,borderWidth:2.5}]},
 options:opt({scales:{x:{grid:{display:false},ticks:{maxTicksLimit:7}},y:{grid:{color:G},beginAtZero:true,title:{display:true,text:'% of active loans'}}}})});
new Chart($('c-odds'),{type:'bar',data:{labels:D.odds.labels,datasets:[{data:D.odds.vals,backgroundColor:D.odds.vals.map(v=>v>=1?R:V),borderRadius:4}]},
 options:opt({indexAxis:'y',scales:{x:{grid:{color:G},min:0,title:{display:true,text:'Odds multiplier (1 = no effect)'}},y:{grid:{display:false}}}})});
new Chart($('c-dec'),{type:'bar',data:{labels:D.decile.map((_,i)=>i+1),datasets:[{data:D.decile,backgroundColor:D.decile.map((_,i)=>i>=7?R:VL),borderRadius:4}]},
 options:opt({scales:{x:{grid:{display:false},title:{display:true,text:'Predicted risk tenth (10 = riskiest)'}},y:{grid:{color:G},beginAtZero:true,title:{display:true,text:'% 90+ days late'}}}})});
})();
