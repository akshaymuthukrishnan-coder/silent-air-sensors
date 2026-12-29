// Dashboard tab. The fixed numbers come from analyse_gaps.py, unexplained.py, compare_methods.py, live_model.py and label_check.py.
{
const {$,el,h,hov,hide,line,nice,keepFocus,map,axes,shade,field,hatch,press}=APP;
const HZ=[[1.00,1.29],[1.02,1.31],[1.20,1.01],[1.49,.89],[1.78,.89],[2.10,.89],[2.66,1.09],[3.93,1.41],[4.90,1.19],[11.87,2.154]];
// Each column is a range of readings, in the colour of that range. Beyond 999 there is nothing to draw.
const drawHaz=()=>{const s=$('haz');s.replaceChildren();const W=s.clientWidth,H=s.clientHeight,wide=W>700,w=W/(wide?11.6:10),T=30,B=56,y=v=>H-B-v/12.4*(H-T-B);
 HZ.forEach((d,i)=>{el(s,'rect',{x:i*w,y:y(d[0]),width:w-2,height:y(0)-y(d[0]),fill:shade(i*100)});
  el(s,'text',{x:!wide&&i==9?W:i*w+(wide?2:0),'text-anchor':!wide&&i==9?'end':'start',y:y(i<2?Math.max(...d):d[0])-8,class:'b halo',style:`font-size:${i==9?(wide?30:20):wide?17:12}px`},d[0].toFixed(1)+(wide||i==9?'%':''));
  if(wide||i%3==0)el(s,'text',{x:i*w,y:H-B+20,class:'s'},wide?i*100+'–'+(i*100+100):i*100)});
 el(s,'line',{x1:0,x2:W,y1:y(0),y2:y(0),class:'base'});
 for(const[c,k]of[['var(--bg)',6],['var(--dust)',2.5]])line(s,HZ.map((d,i)=>[(i+.5)*w,y(d[1])]),c,{'stroke-width':k});
 el(s,'text',{x:0,y:H-8,class:'s'},"The sensor's latest PM2.5 reading, µg/m³");
 (wide?['Chance that a PM2.5 sensor goes silent in the next 15 minutes']:['Chance that a PM2.5 sensor goes','silent in the next 15 minutes']).forEach((t,i)=>el(s,'text',{x:0,y:y(wide?3.6:6.9)+i*22,class:'b halo',style:'font-size:19px'},t));
 el(s,'text',{x:0,y:y(wide?3.6:6.9)+(wide?24:44),class:'halo',style:'fill:var(--dust);font-size:16px'},wide?'Blue line: the whole station goes silent. It ends at 2.2%.':'Blue: the whole station. It ends at 2.2%.');
 if(wide)['Above 999','the national','data has no','readings.'].forEach((t,i)=>el(s,'text',{x:10*w+12,y:y(0)-76+i*20,class:i?'s':'b',style:'font-size:16px'},t));
 HZ.forEach((d,i)=>hov(el(s,'rect',{x:i*w,y:y(Math.max(4,d[0]+.8)),width:w,height:y(0)-y(Math.max(4,d[0]+.8)),class:'hit'}),`Reading ${i*100}–${i*100+100}: PM2.5 sensor alone ${d[0].toFixed(1)}%, whole station ${d[1].toFixed(1)}%`))};
const RG=[['250–400',[.99,.91,1.07],[1.32,1.16,1.45]],['400–600',[2.45,1.81,3.21],[2.14,1.68,2.62]],['Above 600',[9.96,7.36,13.28],[6.49,4.34,8.26]]];
const drawReg=()=>{const s=$('reg');s.replaceChildren();const W=s.clientWidth,L=92,R=50,x=v=>L+v/14*(W-L-R);
 el(s,'line',{x1:x(1),x2:x(1),y1:22,y2:270,class:'base'});el(s,'text',{x:x(1),y:290,class:'s','text-anchor':'middle'},'Normal');
 {const k=el(s,'text',{x:L,y:14,class:'b'});el(k,'tspan',{},'Delhi');el(k,'tspan',{dx:16,style:'fill:var(--over)'},'Outside Delhi')}
 RG.forEach((r,i)=>{const y=52+i*84;el(s,'text',{x:0,y:y+17,class:'b'},r[0]);[['Delhi','var(--ink)'],['Outside Delhi','var(--over)']].forEach(([n,c],j)=>{const d=r[j+1],yy=y+j*26;
  el(s,'line',{x1:x(d[1]),x2:x(d[2]),y1:yy,y2:yy,stroke:c,'stroke-width':1.5});el(s,'circle',{cx:x(d[0]),cy:yy,r:6,fill:c});el(s,'text',{x:x(d[2])+8,y:yy+5,class:'b',style:`fill:${c}`},d[0].toFixed(1)+'×');
  hov(el(s,'rect',{x:L,y:yy-12,width:W-L,height:25,class:'hit'}),`${n}, city PM2.5 ${r[0]}: ${d[0]}× normal (95% range ${d[1]} to ${d[2]})`)})})};
const CA=[['400–600 µg/m³',397,[['Over the limit',171,'over'],['PM2.5 only, limit unlikely',170,'dust'],['Whole station',56,'out']]],['Above 600 µg/m³',184,[['Over the limit',169,'over'],['PM2.5 only, limit unlikely',11,'dust'],['Whole station',4,'out']]]];
for(const[t,n,p]of CA){h($('why'),'h3',`${t}: ${n} dropouts`);const b=h($('why'),'div',null,'stack');for(const[k,v,c]of p){const pc=Math.round(100*v/n),d=h(b,'div',pc>7?pc+'%'+(n==397||k=='Over the limit'?' '+k.replace('PM2.5 only, limit unlikely','PM2.5 only').replaceAll(' ',' '):''):'');d.style.cssText=`width:${100*v/n}%;background:var(--${c})`;hov(d,`${k}: ${v} of ${n} (${pc}%)`)}}
const bars=(p,rows,max)=>{p.replaceChildren();for(const[t,v,c]of rows){const b=h(p,'div',null,'bar');h(b,'em',t);if(v==null){h(b,'small','Too few hours to average');continue}h(b,'div').style.cssText=`width:${100*v/max}%;background:${c}`;h(b,'b',Number.isInteger(v)&&max!=34?v:v.toFixed(1))}};
bars($('fix'),[['Ignore the gap',34.0,'var(--out)'],['Draw a line across the gap',22.4,'var(--dust)'],['LightGBM, cause not used',20.6,'var(--dust)'],['LightGBM trained for over-limit gaps',13.0,'var(--dust)'],['Demo model, weighs up both kinds of gap',8.3,'var(--over)']],34);
for(const q of [['30%','48%','1.6×','71%','91%','130'],['40%','46%','1.7×','70%','93%','127'],['50% (ours)','43%','1.7×','69%','94%','121'],['60%','41%','1.7×','68%','94%','113'],['70%','37%','1.7×','67%','96%','103'],['80%','34%','1.8×','64%','97%','97'],['90%','28%','1.8×','57%','98%','83'],['Earlier rule','27%','1.9×','63%','93%','81']]){const w=h($('sens'),'tr',null,q[0].includes('ours')?'on':'');for(const v of q)h(w,'td',v)}
let cur=[],sel;
const state=r=>/L/.test(r.g)?'over':r.m[0]==null&&!/\./.test(r.g)?'none':/[POF]/.test(r.g)?'dust':'ok',col={over:'var(--over)',dust:'var(--dust)',ok:'var(--ink)',none:'none'};
const nL=r=>(r.g.match(/L/g)||[]).length,nR=r=>(r.g.match(/\./g)||[]).length;
const drawMap=()=>{const{g,areas}=map($('map'),$('city').value,drawMap),by=new Map(cur.map(r=>[r.s,r]));
 for(const[id,path]of areas([...by.keys()]).sort((p,q)=>(p[0]==sel)-(q[0]==sel))){const r=by.get(id),t=P.by[id],S=state(r),on=id==sel;
  const q=el(g,'path',{d:path,fill:S=='none'?'var(--bg)':S=='ok'?'var(--rule)':col[S],stroke:on?'var(--ink)':S=='none'?'var(--out)':'var(--bg)','stroke-width':on?3.5:1,class:'dot',tabindex:0,role:'button','aria-label':t.n});
  hov(q,`${t.n}: ${nR(r)} of 24 hours reported, ${nL(r)} probably over the limit`);press(q,()=>pick(id))}};
const drawField=()=>{const wide=$('dfield').clientWidth>560,L=wide?150:0,rows=cur.map(r=>{const e=Array(24).fill(null);for(const[i,v]of r.e)e[i]=v;return{id:r.s,v:r.v,g:r.g,e}});
 const p=$('dfield').parentNode;p.style.setProperty('--L',L+'px');p.style.setProperty('--R','0px');
 field($('dfield'),rows,{L,R:0,sel,fill:false,down:r=>pick(r.id),tell:(r,i)=>P.by[r.id].n+(i==null?'':`, ${String(i).padStart(2,'0')}:00: `+(r.v[i]!=null?`${r.v[i]} µg/m³`:`no reading, ${why[r.g[i]]||'removed'}`+(r.e[i]!=null?`. Estimate ${r.e[i]}`:'')))})};
for(const i of[0,6,12,18,23])h($('dticks'),'span',String(i).padStart(2,'0')+':00').style.left=100*(i+.5)/24+'%';
const why={L:'probably over the limit',P:'only PM2.5 stopped',O:'whole station silent',F:'faulty or stuck reading removed',x:'not operating'};
const drawDay=()=>{const s=$('day');s.replaceChildren();const r=cur.find(q=>q.s==sel),W=s.clientWidth,H=s.clientHeight,L=44,R=0,T=26,B=28,top=Math.max(1100,...r.e.map(e=>e[1]*1.05)),w=(W-L-R)/24,x=i=>L+(i+.5)*w,y=v=>H-B-Math.min(v,top)/top*(H-T-B),est=new Map(r.e);
 axes(s,{L,R,T,B,W,H,y,ticks:[0,250,500,750],yName:'PM2.5, µg/m³'});const lines=hatch(s,'var(--over)',7);
 [...r.g].forEach((c,i)=>{if(c!='.')el(s,'rect',{x:L+i*w,y:T,width:w+.3,height:H-T-B,fill:c=='L'?lines:c=='P'?'var(--dust)':'var(--out)','fill-opacity':.22,opacity:c=='L'?.4:1})});
 el(s,'line',{x1:L,x2:W-R,y1:y(999),y2:y(999),stroke:'var(--over)','stroke-width':1.5});el(s,'text',{x:W-R,y:y(999)-6,'text-anchor':'end',class:'b',style:'fill:var(--over)'},'999 limit');
 for(const i of[0,6,12,18])el(s,'text',{x:x(i),y:H-B+18,'text-anchor':'middle',class:'s'},String(i).padStart(2,'0')+':00');
 const m=Array.from({length:24},(_,i)=>{const a=cur.filter(q=>q.s!=sel&&q.v[i]!=null).map(q=>q.v[i]);return a.length>1?a.reduce((p,q)=>p+q)/a.length:null});
 const runs=(v,c,o)=>{let p=[];for(let i=0;i<=24;i++){if(i<24&&v[i]!=null)p.push([x(i),y(v[i])]);else{if(p.length>1)line(s,p,c,o);else if(p.length)el(s,'circle',{cx:p[0][0],cy:p[0][1],r:3,fill:c});p=[]}}};
 runs(m,'var(--out)',{'stroke-width':1.5,'stroke-dasharray':'2 3'});runs(r.v,'var(--ink)');for(const[i,v]of est)el(s,'circle',{cx:x(i),cy:y(v),r:3.5,fill:'var(--bg)',stroke:'var(--ink)','stroke-width':1.5});
 for(let i=0;i<24;i++)hov(el(s,'rect',{x:L+i*w,y:T,width:w,height:H-T-B,class:'hit'}),`${String(i).padStart(2,'0')}:00  `+(r.v[i]!=null?`${r.v[i]} µg/m³`:`No reading, ${why[r.g[i]]||'removed'}`+(est.has(i)?`. Estimate ${est.get(i)}`:''))+(m[i]!=null?`. Other stations ${Math.round(m[i])}`:''));
 $('sname').textContent=P.by[sel].n;$('trust').textContent={high:'High trust',medium:'Medium trust',low:'Low trust','no estimate':'No estimate'}[r.t];$('trust').className='tag '+r.t.split(' ')[0];$('sinfo').textContent=`${nR(r)} of 24 hours reported. Line: this station. Dotted: other stations. Rings: estimates. Red hatching: probably over the limit. Blue: only PM2.5 stopped. Grey: whole station.`;
 bars($('means'),[['24-hour average as reported',r.m[0],'var(--ink)'],['With a line drawn across the gaps',r.m[1],'var(--dust)'],['With our model\'s estimates',r.m[2],'var(--over)']],Math.max(...r.m,1))};
const table=()=>{const b=$('rows');b.replaceChildren();for(const r of cur){const t=h(b,'tr',null,r.s==sel?'on':'');const q=h(h(t,'td'),'button',P.by[r.s].n);q.type='button';q.onclick=()=>pick(r.s);for(const v of[nR(r),nL(r),r.m[0]??'–',r.m[2]??'–'])h(t,'td',v)}};
const pick=s=>{sel=s;hide();keepFocus($('map'),drawMap);drawField();drawDay();keepFocus($('rows'),table)};
const load=()=>{const c=$('city').value,d=$('date').value;cur=E.filter(r=>r.c==c&&r.d==d).sort((a,b)=>nL(b)-nL(a)||(b.m[2]??0)-(a.m[2]??0));const o=$('date').options,i=$('date').selectedIndex;$('next').disabled=i<=0;$('prev').disabled=i>=o.length-1;
 const n=cur.filter(r=>nL(r)).length,t=cur.reduce((a,r)=>a+nL(r),0);$('sum').replaceChildren();
 for(const[big,text]of[[`${c}, ${nice(d)}`,': '],[`${n} of ${cur.length} stations`,' probably lost readings above the limit, '],[`${t} station-hour${t==1?'':'s'}`,' in total.']]){h($('sum'),'b',big);$('sum').append(text)}
 pick((cur.find(r=>nL(r)&&r.m[0]!=null&&r.m[2]!=null)||cur[0]).s)};
const dates=()=>{const m=new Map;for(const r of E)if(r.c==$('city').value)m.set(r.d,(m.get(r.d)||0)+(nL(r)>0));const s=$('date');s.replaceChildren();for(const[d,n]of[...m].sort((a,b)=>a[0]<b[0]?1:-1)){const o=h(s,'option',`${nice(d)} (${n} station${n==1?'':'s'})`);o.value=d}let b=0,bi=0;[...m].sort((a,b)=>a[0]<b[0]?1:-1).forEach((q,i)=>{if(q[1]>b){b=q[1];bi=i}});s.selectedIndex=bi;load()};
const move=k=>{$('date').selectedIndex+=k;load()};$('prev').onclick=()=>move(1);$('next').onclick=()=>move(-1);$('date').onchange=load;$('city').onchange=dates;
const P={...window.PLACES,by:APP.station},E=window.EPISODES;
for(const c of [...new Set(E.map(r=>r.c))].sort())h($('city'),'option',c);
$('city').value='Delhi';
let ready=false;
APP.dashboard={draw:()=>{drawHaz();drawReg();if(ready){drawMap();drawField();drawDay()}else{ready=true;dates()}}};
}
