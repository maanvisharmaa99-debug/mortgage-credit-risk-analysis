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
// ---- model: borrower calculator, cut-off, stress sliders
const M=window.MODEL, F=M.features, sig=z=>1/(1+Math.exp(-z));
const lin=x=>{let z=M.intercept;const c=[];for(let k=0;k<F.length;k++){const v=M.coef[k]*(x[k]-M.mean[k])/M.scale[k];c.push(v);z+=v;}return {z,c};};
const prob=x=>sig(lin(x).z);
const S=M.sample, baseP=S.reduce((s,r)=>s+prob(r),0)/S.length*100;
const state={purpose:'P',occ:'P',first:0,two:0};
function group(id,opts,key){const box=$(id);opts.forEach(([v,l])=>{const b=document.createElement('button');b.className='chip';b.textContent=l;b.onclick=()=>{state[key]=v;draw2();};b.dataset.v=v;box.appendChild(b);});}
group('g-purpose',[['P','Purchase'],['N','Refinance'],['C','Cash-out refi']],'purpose');
group('g-occ',[['P','Primary home'],['S','Second home'],['I','Investment']],'occ');
const ex=$('g-extra');[['first','First-time buyer'],['two','Two borrowers']].forEach(([k,l])=>{const b=document.createElement('button');b.className='chip';b.textContent=l;b.onclick=()=>{state[k]=state[k]?0:1;draw2();};b.dataset.k=k;ex.appendChild(b);});
const nice={credit_score:'Credit score',ltv:'Loan-to-value',dti:'Debt-to-income',int_rate:'Interest rate',log_upb:'Loan size',purchase:'Purchase loan',cashout:'Cash-out refi',investor:'Investment property',first_time:'First-time buyer',two_borrowers:'Two borrowers'};
function borrower(){return [+$('i-score').value,+$('i-ltv').value,+$('i-dti').value,+$('i-rate').value,Math.log(+$('i-upb').value*1000),state.purpose==='P'?1:0,state.purpose==='C'?1:0,state.occ==='I'?1:0,state.first,state.two];}
function draw2(){
  $('o-score').textContent=$('i-score').value;$('o-ltv').textContent=$('i-ltv').value+'%';$('o-dti').textContent=$('i-dti').value+'%';
  $('o-rate').textContent=(+$('i-rate').value).toFixed(2).replace(/0$/,'')+'%';$('o-upb').textContent='$'+$('i-upb').value+'K';
  document.querySelectorAll('#g-purpose .chip').forEach(b=>b.setAttribute('aria-pressed',b.dataset.v===state.purpose));
  document.querySelectorAll('#g-occ .chip').forEach(b=>b.setAttribute('aria-pressed',b.dataset.v===state.occ));
  document.querySelectorAll('#g-extra .chip').forEach(b=>b.setAttribute('aria-pressed',!!state[b.dataset.k]));
  const x=borrower(),{z,c}=lin(x),p=sig(z)*100;
  const big=$('r-p');big.textContent=p.toFixed(1)+'%';big.className='big '+(p>baseP*1.5?'hot':p<baseP*.6?'cool':'');
  const rel=p/baseP;$('r-t').textContent='Chance this loan is ever 90+ days late. That is '+(rel>=1?rel.toFixed(1)+' times':(1/rel).toFixed(1)+' times lower than')+(rel>=1?' the average loan ('+baseP.toFixed(1)+'%).':' the average loan ('+baseP.toFixed(1)+'%).');
  const pos=Math.min(99,Math.max(1,Math.log10(Math.max(p,.2)/.2)/Math.log10(40/.2)*100));
  $('m-dot').style.left=pos+'%';$('m-avg').style.left=(Math.log10(baseP/.2)/Math.log10(40/.2)*100)+'%';
  const order=c.map((v,k)=>[k,v]).sort((a,b)=>Math.abs(b[1])-Math.abs(a[1])).slice(0,5),mx=Math.max(...order.map(o=>Math.abs(o[1])),.2);
  $('drivers').innerHTML=order.map(([k,v])=>{const w=Math.abs(v)/mx*50;return '<div class="drv"><span>'+nice[F[k]]+'</span><div class="tr"><i style="'+(v>=0?'left:50%;':'right:50%;')+'width:'+w+'%;background:'+(v>=0?'var(--risk)':'var(--violet)')+'"></i></div><b>'+(v>=0?'+':'')+Math.round((Math.exp(v)-1)*100)+'%</b></div>';}).join('');
}
['i-score','i-ltv','i-dti','i-rate','i-upb'].forEach(id=>$(id).addEventListener('input',draw2));draw2();
// cut-off
function cut(){const q=+$('i-cut').value,r=M.cut[q-1];$('o-cut').textContent=q+'%';$('c-rec').textContent=Math.round(r[1])+'%';$('c-pre').textContent=Math.round(r[2])+'%';$('c-lift').textContent=(r[1]/q).toFixed(1)+'x';
 $('c-note').textContent='Reviewing '+q+' of every 100 loans would find '+Math.round(r[1])+' of every 100 late loans. A wider net catches more, but more good loans get flagged.';}
$('i-cut').addEventListener('input',cut);cut();
// stress
const scs=$('scs');
const presets=[['Baseline',0,0,0],['Job loss',5,0,0],['Home price drop',0,10,0],['Credit tightening',0,0,-30],['Combined',5,10,-30]];
function stress(){
  const sd=+$('j-dti').value,sl=+$('j-ltv').value,ss=+$('j-score').value;
  $('s-dti').textContent=(sd>=0?'+':'')+sd+' pts';$('s-ltv').textContent=(sl>=0?'+':'')+sl+' pts';$('s-score').textContent=(ss>=0?'+':'')+ss;
  let t=0;for(const r of S){const x=r.slice();x[0]=Math.min(850,Math.max(300,x[0]+ss));x[1]=Math.max(1,x[1]+sl);x[2]=Math.max(0,x[2]+sd);t+=prob(x);}
  const v=t/S.length*100,mx=Math.max(v,baseP)*1.15;
  $('sc-v').textContent=v.toFixed(1)+'%';$('sc-v').classList.toggle('hot',v>baseP*1.02);
  $('sc-t').textContent=Math.abs(v/baseP-1)<.005?'This is the baseline.':(v>baseP?'That is '+Math.round((v/baseP-1)*100)+'% more than the baseline of '+baseP.toFixed(1)+'%.':'That is '+Math.round((1-v/baseP)*100)+'% less than the baseline of '+baseP.toFixed(1)+'%.');
  $('b-base').style.width=(baseP/mx*100)+'%';$('b-str').style.width=(v/mx*100)+'%';
  [...scs.querySelectorAll('.chip')].forEach((b,k)=>b.setAttribute('aria-pressed',presets[k][1]===sd&&presets[k][2]===sl&&presets[k][3]===ss));
}
presets.forEach(p=>{const b=document.createElement('button');b.className='chip';b.textContent=p[0];b.onclick=()=>{$('j-dti').value=p[1];$('j-ltv').value=p[2];$('j-score').value=p[3];stress();};scs.appendChild(b);});
['j-dti','j-ltv','j-score'].forEach(id=>$(id).addEventListener('input',stress));stress();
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
