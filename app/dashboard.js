// Dashboard tab. The fixed numbers come from analyse_gaps.py, unexplained.py, compare_methods.py, live_model.py and label_check.py.
{
const {$,el,h,hov,hide,line,nice,keepFocus}=APP;
const HZ=[[1.00,1.29],[1.02,1.31],[1.20,1.01],[1.49,.89],[1.78,.89],[2.10,.89],[2.66,1.09],[3.93,1.41],[4.90,1.19],[11.87,2.15]];
const drawHaz=()=>{const s=$('haz');s.replaceChildren();const W=s.clientWidth,H=300,L=36,R=14,T=16,B=30,x=i=>L+(i+.5)*(W-L-R)/10,y=v=>H-B-v/12*(H-T-B);
 for(const v of[0,4,8,12]){el(s,'line',{x1:L,x2:W-R,y1:y(v),y2:y(v),stroke:'currentColor','stroke-opacity':.22});el(s,'text',{x:L-6,y:y(v)+4,'text-anchor':'end',class:'s'},v+'%')}
 [0,200,400,600,800].forEach((v,i)=>el(s,'text',{x:x(i*2),y:H-8,'text-anchor':'middle',class:'s'},v+'–'+(v+100)));
 line(s,HZ.map((d,i)=>[x(i),y(d[1])]),'var(--haze-soft)');line(s,HZ.map((d,i)=>[x(i),y(d[0])]),'var(--over)',{'stroke-width':3});
 el(s,'circle',{cx:x(9),cy:y(11.87),r:5,fill:'var(--over)'});
 el(s,'text',{x:x(9)-12,y:y(11.87)+5,'text-anchor':'end','font-weight':600},'PM2.5 sensor alone, 11.9%');el(s,'text',{x:x(4),y:y(.89)+17,'text-anchor':'middle','font-weight':600},'Whole station');
 HZ.forEach((d,i)=>hov(el(s,'rect',{x:x(i)-(W-L-R)/20,y:T,width:(W-L-R)/10,height:H-T-B,fill:'transparent'}),`Reading ${i*100}–${i*100+100}: PM2.5 sensor alone ${d[0].toFixed(1)}%, whole station ${d[1].toFixed(1)}%`))};
const RG=[['250–400',[.99,.91,1.07],[1.32,1.16,1.45]],['400–600',[2.45,1.81,3.21],[2.14,1.68,2.62]],['Above 600',[9.96,7.36,13.28],[6.49,4.34,8.26]]];
const drawReg=()=>{const s=$('reg');s.replaceChildren();const W=s.clientWidth,L=84,R=46,x=v=>L+v/14*(W-L-R);el(s,'line',{x1:x(1),x2:x(1),y1:6,y2:270,stroke:'var(--soft)','stroke-dasharray':'3 3'});el(s,'text',{x:x(1),y:288,class:'s','text-anchor':'middle'},'Normal');
 RG.forEach((r,i)=>{const y=14+i*88;el(s,'text',{x:0,y:y+34,'font-weight':600},r[0]);[['Delhi','var(--out)'],['Outside Delhi','var(--dust)']].forEach(([n,c],j)=>{const d=r[j+1],yy=y+j*30;el(s,'path',{d:`M${L} ${yy}H${x(d[0])-4}a4 4 0 0 1 4 4v18a4 4 0 0 1-4 4H${L}z`,fill:c});el(s,'line',{x1:x(d[1]),x2:x(d[2]),y1:yy+13,y2:yy+13,stroke:'var(--ink)','stroke-width':1.5});el(s,'text',{x:x(d[2])+6,y:yy+18},d[0].toFixed(1)+'×');if(i==2)el(s,'text',{x:L+8,y:yy+18,style:'fill:var(--bg);font-weight:600'},n);hov(el(s,'rect',{x:L,y:yy-2,width:W-L,height:30,fill:'transparent'}),`${n}, city PM2.5 ${r[0]}: ${d[0]}× normal (95% range ${d[1]} to ${d[2]})`)})})};
const CA=[['400–600 µg/m³',397,[['Over the limit',171,'over'],['PM2.5 only, limit unlikely',170,'dust'],['Whole station',56,'out']]],['Above 600 µg/m³',184,[['Over the limit',169,'over'],['PM2.5 only, limit unlikely',11,'dust'],['Whole station',4,'out']]]];
for(const[t,n,p]of CA){h($('why'),'h3',`${t}: ${n} dropouts`);const b=h($('why'),'div',null,'stack');for(const[k,v,c]of p){const pc=Math.round(100*v/n),d=h(b,'div',pc>7?pc+'%':'');d.style.cssText=`width:${100*v/n}%;background:light-dark(${{over:'#c2185b,#c2185b',dust:'#2a6cc0,#2a6cc0',out:'#666b73,#666b73'}[c]})`;hov(d,`${k}: ${v} of ${n} (${pc}%)`)}}
{const k=h($('why'),'div',null,'key');for(const[t,c]of[['Over the limit','#c2185b'],['PM2.5 only, limit unlikely','#2a6cc0'],['Whole station','#666b73']]){const s=h(k,'span');h(s,'i').style.background=c;s.append(t)}}
const bars=(p,rows,max)=>{p.replaceChildren();for(const[t,v,c]of rows){const b=h(p,'div',null,'bar');h(b,'em',t);if(v==null){h(b,'small','Too few hours to average');continue}h(b,'div').style.cssText=`width:${100*v/max}%;background:${c}`;h(b,'b',Number.isInteger(v)&&max!=34?v:v.toFixed(1))}};
bars($('fix'),[['Ignore the gap',34.0,'var(--out)'],['Draw a line across the gap',22.4,'var(--dust)'],['LightGBM, cause not used',20.6,'var(--dust)'],['LightGBM trained for over-limit gaps',13.0,'var(--dust)'],['Demo model, weighs up both kinds of gap',8.3,'var(--over)']],34);
for(const q of [['30%','48%','1.6×','71%','91%','130'],['40%','46%','1.7×','70%','93%','127'],['50% (ours)','43%','1.7×','69%','94%','121'],['60%','41%','1.7×','68%','94%','113'],['70%','37%','1.7×','67%','96%','103'],['80%','34%','1.8×','64%','97%','97'],['90%','28%','1.8×','57%','98%','83'],['Earlier rule','27%','1.9×','63%','93%','81']]){const w=h($('sens'),'tr',null,q[0].includes('ours')?'on':'');for(const v of q)h(w,'td',v)}
let cur=[],sel;
const state=r=>/L/.test(r.g)?'over':r.m[0]==null&&!/\./.test(r.g)?'none':/[POF]/.test(r.g)?'dust':'ok',col={over:'var(--over)',dust:'var(--dust)',ok:'var(--ink)',none:'none'};
const nL=r=>(r.g.match(/L/g)||[]).length,nR=r=>(r.g.match(/\./g)||[]).length;
const drawMap=()=>{const s=$('map');s.replaceChildren();const c=$('city').value,G=P.geo[c],W=s.clientWidth,H=430,[a,b,d,e]=G.b,k=Math.cos((b+e)/2*Math.PI/180),z=Math.min(W/((d-a)*k),H/(e-b)),ox=(W-(d-a)*k*z)/2,oy=(H-(e-b)*z)/2,X=v=>ox+(v-a)*k*z,Y=v=>oy+(e-v)*z;
 const df=el(s,'defs'),cp=el(df,'clipPath',{id:'mc'});el(cp,'rect',{width:W,height:H});el(s,'rect',{width:W,height:H,fill:'var(--land)'});const g=el(s,'g',{'clip-path':'url(#mc)'});
 el(g,'path',{d:G.l.map(l=>l.map((q,i)=>(i?'L':'M')+X(q[0]).toFixed(1)+' '+Y(q[1]).toFixed(1)).join('')).join(''),fill:'none',stroke:'var(--soft)','stroke-opacity':.55});
 const km=[1,2,5,10,20,50].filter(v=>v/111*z<W*.35).pop()||1;el(s,'line',{x1:14,x2:14+km/111*z,y1:H-14,y2:H-14,stroke:'var(--ink)','stroke-width':2});el(s,'text',{x:14,y:H-22},km+' km');
 const o={none:0,ok:1,dust:2,over:3};for(const r of[...cur].sort((p,q)=>o[state(p)]-o[state(q)]||(p.s==sel)-(q.s==sel))){const t=P.by[r.s];if(t.x==null)continue;const x=X(t.x),y=Y(t.y);if(x<0||x>W||y<0||y>H)continue;const S=state(r);
  if(r.s==sel)el(g,'circle',{cx:x,cy:y,r:14,fill:'none',stroke:'var(--ink)','stroke-width':2.5});el(g,'circle',{cx:x,cy:y,r:S=='over'?9:7,fill:col[S],stroke:S=='none'?'var(--out)':'var(--land)','stroke-width':2});
  const q=el(g,'circle',{cx:x,cy:y,r:16,fill:'transparent',class:'dot',tabindex:0,role:'button','aria-label':t.n});hov(q,`${t.n}: ${nR(r)} of 24 hours reported, ${nL(r)} probably over the limit`);q.addEventListener('click',()=>pick(r.s));q.addEventListener('keydown',v=>{if(v.key=='Enter'||v.key==' '){v.preventDefault();pick(r.s)}})}};
const why={L:'probably over the limit',P:'only PM2.5 stopped',O:'whole station silent',F:'faulty or stuck reading removed',x:'not operating'};
const drawDay=()=>{const s=$('day');s.replaceChildren();const r=cur.find(q=>q.s==sel),W=s.clientWidth,H=270,L=42,R=8,T=20,B=26,top=Math.max(1100,...r.e.map(e=>e[1]*1.05)),w=(W-L-R)/24,x=i=>L+(i+.5)*w,y=v=>H-B-Math.min(v,top)/top*(H-T-B),est=new Map(r.e);
 for(const v of[0,250,500,750]){el(s,'line',{x1:L,x2:W-R,y1:y(v),y2:y(v),stroke:'var(--line)'});el(s,'text',{x:L-6,y:y(v)+4,'text-anchor':'end',class:'s'},v)}
 [...r.g].forEach((c,i)=>{if(c!='.')el(s,'rect',{x:L+i*w,y:T,width:w-1,height:H-T-B,fill:c=='L'?'var(--over)':c=='P'?'var(--dust)':'var(--out)','fill-opacity':.25})});
 el(s,'line',{x1:L,x2:W-R,y1:y(999),y2:y(999),stroke:'var(--over)','stroke-dasharray':'5 4'});el(s,'text',{x:W-R,y:y(999)-5,'text-anchor':'end'},'999 limit');
 for(const i of[0,6,12,18])el(s,'text',{x:x(i),y:H-7,'text-anchor':'middle',class:'s'},String(i).padStart(2,'0')+':00');
 const m=Array.from({length:24},(_,i)=>{const a=cur.filter(q=>q.s!=sel&&q.v[i]!=null).map(q=>q.v[i]);return a.length>1?a.reduce((p,q)=>p+q)/a.length:null});
 const runs=(v,c,o)=>{let p=[];for(let i=0;i<=24;i++){if(i<24&&v[i]!=null)p.push([x(i),y(v[i])]);else{if(p.length>1)line(s,p,c,o);else if(p.length)el(s,'circle',{cx:p[0][0],cy:p[0][1],r:3,fill:c});p=[]}}};
 runs(m,'var(--out)',{'stroke-width':1.5,'stroke-dasharray':'2 3'});runs(r.v,'var(--ink)');for(const[i,v]of est)el(s,'circle',{cx:x(i),cy:y(v),r:3.5,fill:'var(--bg)',stroke:'var(--ink)','stroke-width':1.5});
 for(let i=0;i<24;i++)hov(el(s,'rect',{x:L+i*w,y:T,width:w,height:H-T-B,fill:'transparent'}),`${String(i).padStart(2,'0')}:00  `+(r.v[i]!=null?`${r.v[i]} µg/m³`:`No reading, ${why[r.g[i]]||'removed'}`+(est.has(i)?`. Estimate ${est.get(i)}`:''))+(m[i]!=null?`. Other stations ${Math.round(m[i])}`:''));
 $('sname').textContent=P.by[sel].n;$('trust').textContent={high:'High trust',medium:'Medium trust',low:'Low trust','no estimate':'No estimate'}[r.t];$('sinfo').textContent=`${nR(r)} of 24 hours reported. Line: this station. Dotted: other stations. Rings: estimates.`;
 bars($('means'),[['24-hour average as reported',r.m[0],'var(--ink)'],['With a line drawn across the gaps',r.m[1],'var(--dust)'],['With our model\'s estimates',r.m[2],'var(--over)']],Math.max(...r.m,1))};
const table=()=>{const b=$('rows');b.replaceChildren();for(const r of cur){const t=h(b,'tr',null,r.s==sel?'on':'');const q=h(h(t,'td'),'button',P.by[r.s].n);q.type='button';q.onclick=()=>pick(r.s);for(const v of[nR(r),nL(r),r.m[0]??'–',r.m[2]??'–'])h(t,'td',v)}};
const pick=s=>{sel=s;hide();keepFocus($('map'),drawMap);drawDay();keepFocus($('rows'),table)};
const load=()=>{const c=$('city').value,d=$('date').value;cur=E.filter(r=>r.c==c&&r.d==d).sort((a,b)=>nL(b)-nL(a)||(b.m[2]??0)-(a.m[2]??0));const o=$('date').options,i=$('date').selectedIndex;$('next').disabled=i<=0;$('prev').disabled=i>=o.length-1;
 const n=cur.filter(r=>nL(r)).length,t=cur.reduce((a,r)=>a+nL(r),0);$('sum').textContent=`${c}, ${nice(d)}: ${n} of ${cur.length} stations probably lost readings above the limit, for ${t} station-hour${t==1?'':'s'} in total.`;pick((cur.find(r=>nL(r)&&r.m[0]!=null&&r.m[2]!=null)||cur[0]).s)};
const dates=()=>{const m=new Map;for(const r of E)if(r.c==$('city').value)m.set(r.d,(m.get(r.d)||0)+(nL(r)>0));const s=$('date');s.replaceChildren();for(const[d,n]of[...m].sort((a,b)=>a[0]<b[0]?1:-1)){const o=h(s,'option',`${nice(d)} (${n} station${n==1?'':'s'})`);o.value=d}let b=0,bi=0;[...m].sort((a,b)=>a[0]<b[0]?1:-1).forEach((q,i)=>{if(q[1]>b){b=q[1];bi=i}});s.selectedIndex=bi;load()};
const move=k=>{$('date').selectedIndex+=k;load()};$('prev').onclick=()=>move(1);$('next').onclick=()=>move(-1);$('date').onchange=load;$('city').onchange=dates;
const P={...window.PLACES,by:APP.station},E=window.EPISODES;
for(const c of [...new Set(E.map(r=>r.c))].sort())h($('city'),'option',c);
$('city').value='Delhi';
let ready=false;
APP.dashboard={draw:()=>{drawHaz();drawReg();if(ready){drawMap();drawDay()}else{ready=true;dates()}}};
}
