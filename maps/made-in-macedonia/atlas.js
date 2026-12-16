"use strict";
const $=id=>document.getElementById(id),fmt=v=>v==null||!Number.isFinite(v)?'Unavailable':v.toLocaleString('en-US',{maximumFractionDigits:0}),pct=v=>v==null||!Number.isFinite(v)?'Unavailable':(v*100).toFixed(1)+'%',lqfmt=v=>v==null?'Unavailable':v.toFixed(2)+'×',esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const short=['Total','Agriculture','Mining','Manufacturing','Electricity & gas','Water & waste','Construction','Wholesale & retail','Transport & storage','Accommodation & food','Information & comms','Finance & insurance','Real estate','Professional services','Administrative services','Public administration','Education','Health & social work','Arts & recreation','Other services','Household activities','Extraterritorial bodies','Unknown'];
const sectorColors=['#b0b9bf','#b1a04a','#8c6f57','#0e8d7f','#e8aa35','#5596b0','#bf7256','#744a9b','#5374b4','#d58b83','#4e93cc','#6979a4','#b09d91','#50636d','#829c74','#596775','#bc9b4a','#e08eaa','#d5a2c9','#b1adce','#7d8589','#b1bbc4','#c7d1d6'];
const seq=['#d9eeeb','#a9d8ce','#63b5a7','#258d80','#11594f'], diverge=['#b44d43','#e9a49a','#e8e3d4','#99c7b9','#157769'];
const NS='http://www.w3.org/2000/svg';let D,state={geo:'municipality',dataset:'census',year:3,lfsyear:8,metric:'share',selected:'2283',a:'2283',b:'1422',natyear:15,sex:0,division:'29',showAll:false},z=1,pan=[0,0],drag=null,pathNodes={},regionNodes={},labelLayer;
const list=()=>state.geo==='municipality'?D.municipalities:D.regions;
const byID=id=>list().find(x=>x.id===id);
const data=(m,ds=state.dataset,year=state.year)=>ds==='census'?m.c.map(x=>x[0]):ds==='lfs'?m.lfs[state.lfsyear]:m.e[year];
const nData=()=>data(D.national);
const val=(v,t)=>v==null||!t||t==null?null:v/t;
const share=m=>{const a=data(m);return val(a[3],a[0])};
const change=m=>m.e[0][3]>0&&m.e[state.year][3]!=null?(m.e[state.year][3]-m.e[0][3])/m.e[0][3]:null;
function dominant(m){
 const a=data(m),known=a.map((v,i)=>({v,i})).filter(x=>x.i>0&&x.i<22&&x.v!=null);
 if(!known.length)return null;
 const max=Math.max(...known.map(x=>x.v));if(max===0)return null;
 return known.filter(x=>x.v===max).map(x=>x.i)
}
function measure(m){if(state.metric==='share')return share(m);if(state.metric==='count')return data(m)[3];if(state.metric==='lq'){let s=share(m),ns=share(D.national);return s==null||!ns?null:s/ns}if(state.metric==='change')return change(m);if(state.metric==='dominant')return dominant(m)}
function shown(v){if(v==null)return 'Unavailable';switch(state.metric){case 'share':return pct(v);case 'change':return (v>0?'+':'')+pct(v);case 'lq':return lqfmt(v);case 'count':return fmt(v);case 'dominant':return v.map(x=>short[x]).join(' / ')}}
const dlabel=()=>state.dataset==='census'?'employed residents':state.dataset==='lfs'?'employed persons (estimate)':'active enterprises';
const yearlabel=()=>state.dataset==='census'?'2021':state.dataset==='lfs'?D.lfsYears[state.lfsyear]:D.years[state.year];
function thresholds(){
 if(state.metric==='share'){
 const cuts=state.dataset==='enterprise'?(state.geo==='region'?[.05,.08,.11,.14]:[.05,.1,.15,.2]):(state.geo==='region'?[.1,.15,.2,.25]:[.1,.2,.3,.4]);
 const p=x=>Math.round(x*100)+'%';
 return {cuts,labels:['Under '+p(cuts[0]),...cuts.slice(0,-1).map((x,i)=>Math.round(x*100)+'–<'+p(cuts[i+1])),p(cuts.at(-1))+' or more'],colors:seq}
 }
 if(state.metric==='lq')return {cuts:[.5,1,1.5,2],labels:['Under 0.5×','0.5–<1×','1–<1.5×','1.5–<2×','2× or more'],colors:seq};
 if(state.metric==='change')return {cuts:[-.15,-.02,.02,.15],labels:['Below −15%','−15 to <−2%','−2 to <2%','2 to <15%','15% or more'],colors:diverge};
 if(state.metric==='count'){
 const cuts=state.geo==='region'?(state.dataset!=='enterprise'?[5000,10000,15000,20000]:[500,800,1200,1800]):(state.dataset!=='enterprise'?[500,1000,2500,5000]:[25,75,150,300]);
 return {cuts,labels:['Under '+fmt(cuts[0]),...cuts.slice(0,-1).map((x,i)=>fmt(x)+'–'+fmt(cuts[i+1]-1)),fmt(cuts.at(-1))+' or more'],colors:seq}
 }
 return null
}
function color(v){if(v==null)return '#d5dce0';if(state.metric==='dominant')return v.length>1?'#8c969a':sectorColors[v[0]];let t=thresholds();return t.colors[t.cuts.filter(c=>v>=c).length]}
function setSeg(id,v){$(id).querySelectorAll('button').forEach(b=>{b.classList.toggle('active',b.dataset.v===v);b.setAttribute('aria-pressed',b.dataset.v===v)})}
function options(sel,items,value){$(sel).innerHTML=items.map(x=>'<option value="'+esc(x[0])+'">'+esc(x[1])+'</option>').join('');$(sel).value=value}
function places(){
 const items=list().slice().sort((a,b)=>a.name.localeCompare(b.name)).map(m=>[m.id,m.name+' · '+m.mk]);
 for(let [sel,id] of [['place',state.selected],['compareA',state.a],['compareB',state.b]])options(sel,items,id);
}
function stats(){
 const nc=D.national.c, e=D.national.e.at(-1),n=D.manufacturing.total.at(-1);
 $('stats').innerHTML=[
 [fmt(nc[3][0]),'Manufacturing workers','Census employed residents · 2021'],
 [pct(nc[3][0]/nc[0][0]),'Manufacturing share','Of all employed residents · 2021'],
 [fmt(e[3]),'Manufacturing enterprises','Active businesses · 2024'],
 [fmt(n[0]),'National manufacturing employees','Administrative data · 2025']
 ].map(x=>'<div class="stat"><div class="number">'+x[0]+'</div><label>'+x[1]+'</label><small>'+x[2]+'</small></div>').join('')
}
function mapSetup(){
 const svg=$('map');svg.setAttribute('viewBox','0 0 '+D.mapWidth+' '+D.mapHeight);const g=document.createElementNS(NS,'g');g.id='map-layer';svg.append(g);
 for(const m of D.municipalities){
 const p=document.createElementNS(NS,'path');p.setAttribute('class','municipality');p.setAttribute('d',D.paths[m.id]);p.setAttribute('fill-rule','evenodd');p.setAttribute('tabindex','0');p.setAttribute('role','button');p.dataset.id=m.id;g.append(p);pathNodes[m.id]=p;
 p.addEventListener('mouseenter',e=>tip(e,m));p.addEventListener('mousemove',e=>tip(e,m));p.addEventListener('mouseleave',()=>{$('tooltip').style.display='none'});
 p.addEventListener('focus',()=>{p.setAttribute('aria-label',m.name+', '+shown(measure(state.geo==='municipality'?m:byID(m.r))))});
 p.addEventListener('click',()=>{if(drag?.moved)return;selectPlace(state.geo==='municipality'?m.id:m.r)});
 p.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();selectPlace(state.geo==='municipality'?m.id:m.r)}});
 }
 for(const r of D.regions){
 const p=document.createElementNS(NS,'path');p.setAttribute('class','municipality region-path');p.setAttribute('d',D.regionPaths[r.id]);p.setAttribute('fill-rule','evenodd');p.setAttribute('role','button');p.setAttribute('tabindex','0');p.dataset.id=r.id;g.append(p);regionNodes[r.id]=p;
 p.addEventListener('mouseenter',e=>tip(e,r));p.addEventListener('mousemove',e=>tip(e,r));p.addEventListener('mouseleave',()=>{$('tooltip').style.display='none'});p.addEventListener('click',()=>{if(!drag?.moved)selectPlace(r.id)});p.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();selectPlace(r.id)}});
 }
 for(const d of D.lakes){const p=document.createElementNS(NS,'path');p.setAttribute('class','lake');p.setAttribute('d',d);p.setAttribute('fill-rule','evenodd');g.append(p)}
 labelLayer=document.createElementNS(NS,'g');labelLayer.setAttribute('class','map-labels');g.append(labelLayer);
 $('zin').onclick=()=>{z=Math.min(3.7,z*1.25);zoom()};$('zout').onclick=()=>{z=Math.max(1,z/1.25);if(z===1)pan=[0,0];zoom()};$('reset').onclick=()=>{z=1;pan=[0,0];zoom()};
 svg.addEventListener('pointerdown',e=>{if(z>1){drag={x:e.clientX,y:e.clientY,px:pan[0],py:pan[1],moved:false}}});
 svg.addEventListener('pointermove',e=>{if(!drag)return;const r=svg.getBoundingClientRect();const ratio=Math.max(D.mapWidth/r.width,D.mapHeight/r.height)/z;if(Math.abs(e.clientX-drag.x)+Math.abs(e.clientY-drag.y)>5){drag.moved=true;pan=[drag.px-(e.clientX-drag.x)*ratio,drag.py-(e.clientY-drag.y)*ratio];zoom();$('tooltip').style.display='none'}});
 window.addEventListener('pointerup',()=>{if(drag){const old=drag;setTimeout(()=>{if(drag===old)drag=null},0)}}); window.addEventListener('pointercancel',()=>{drag=null});
}
function zoom(){$('map').classList.toggle('is-zoomed',z>1);const w=D.mapWidth/z,h=D.mapHeight/z;const x=Math.max(0,Math.min(D.mapWidth-w,(D.mapWidth-w)/2+pan[0]));const y=Math.max(0,Math.min(D.mapHeight-h,(D.mapHeight-h)/2+pan[1]));$('map').setAttribute('viewBox',[x,y,w,h].join(' '))}
function tip(e,m){if(drag?.moved)return;let target=state.geo==='municipality'?m:(m.r?byID(m.r):m);const r=$('maparea').getBoundingClientRect();const x=Math.min(r.width-95,Math.max(95,e.clientX-r.left));const y=Math.max(65,e.clientY-r.top);const t=$('tooltip');t.style.display='block';t.style.left=x+'px';t.style.top=y+'px';t.innerHTML='<strong>'+esc(target.name)+'</strong>'+esc(shown(measure(target)))+'<br><small>'+fmt(data(target)[3])+' manufacturing '+dlabel()+'</small>'}
function renderMap(){
 const a={share:'Manufacturing share',count:'Manufacturing '+dlabel(),lq:'Manufacturing location quotient',dominant:'Largest recorded economic sector',change:'Change in manufacturing enterprises'};
 $('map-title').textContent=a[state.metric];$('map-sub').textContent=state.geo==='municipality'?'80 municipalities · '+yearlabel():'8 statistical regions · '+yearlabel()+(state.dataset==='lfs'?' · Labour Force Survey estimates':'');
 for(const [group,nodes] of [[D.municipalities,pathNodes],[D.regions,regionNodes]]){
 const visible=(group===D.municipalities)===(state.geo==='municipality');
 for(const m of group){const p=nodes[m.id];p.style.display=visible?'':'none';if(!visible)continue;const v=measure(m);p.setAttribute('fill',color(v));p.classList.toggle('selected',m.id===state.selected);p.setAttribute('aria-label',m.name+', '+shown(v));p.setAttribute('aria-pressed',m.id===state.selected);p.style.strokeWidth=m.id===state.selected?'2.25':(state.geo==='region'?'1.5':'.85')}
 }
 let labels=state.geo==='region'?D.regions.map(r=>[r.name,D.regionAnchors[r.id]]):[['Skopje','0060'],['Tetovo','2178'],['Kumanovo','1678'],['Veles','1180'],['Štip','2283'],['Prilep','1953'],['Bitola','1066'],['Ohrid','1899'],['Strumica','2143'],['Kavadarci','1490'],['Kočani','1597']].map(([name,id])=>[name,D.anchors[id]]);
 labelLayer.replaceChildren();
 for(let [name,pt] of labels){let t=document.createElementNS(NS,'text');t.setAttribute('x',pt[0]);t.setAttribute('y',pt[1]);t.setAttribute('text-anchor','middle');t.textContent=name;labelLayer.append(t)}
 let items=[];
 if(state.metric==='dominant'){
 const occupied=new Set();let tie=false;for(const m of list()){let a=dominant(m);if(a?.length===1)occupied.add(a[0]);else if(a?.length>1)tie=true}
 items=[...occupied].sort((a,b)=>a-b).map(i=>[sectorColors[i],short[i]]);if(tie)items.push(['#8c969a','Tie between sectors'])
 }else{const t=thresholds();items=t.labels.map((l,i)=>[t.colors[i],l])}
 if(list().some(m=>measure(m)==null))items.push(['#d5dce0','Unavailable']);
 $('legend').innerHTML=items.map(([c,l])=>'<div class="legend-item"><span class="swatch" style="background:'+c+'"></span>'+esc(l)+'</div>').join('');
}
function selectPlace(id){if(!byID(id))return;state.selected=id;$('place').value=id;renderMap();renderDetail();renderRank()}
function renderDetail(){
 let m=byID(state.selected);if(!m)return;let a=data(m),s=share(m),nat=share(D.national),L=s==null||!nat?null:s/nat;
 const top=a.map((v,i)=>({v,i})).filter(x=>x.i>0&&x.i<22&&x.v!=null&&x.v>0).sort((x,y)=>y.v-x.v).slice(0,5);
 let area=state.geo==='municipality'?D.regions.find(r=>r.id===m.r).name+' region':'Statistical region';
 $('detail').innerHTML='<div class="subcap">'+esc(area)+' · '+yearlabel()+'</div><h3>'+esc(m.name)+'</h3><p class="mk">'+esc(m.mk)+'</p><div class="measure"><div><b>'+fmt(a[3])+'</b><small>Manufacturing '+dlabel()+'</small></div><div><b>'+pct(s)+'</b><small>Manufacturing share</small></div><div><b>'+lqfmt(L)+'</b><small>Relative concentration</small></div><div><b>'+fmt(a[0])+'</b><small>All '+dlabel()+'</small></div></div><div class="smallcap" style="margin-bottom:12px">Leading recorded sectors</div><div class="bars">'+top.map(x=>'<div><div class="bar-top"><span>'+esc(short[x.i])+'</span><strong>'+fmt(x.v)+'</strong></div><div class="bar-track"><div class="bar-fill" style="width:'+(a[0]?Math.min(100,x.v/a[0]*100):0)+'%;background:'+sectorColors[x.i]+'"></div></div></div>').join('')+'</div><div class="detail-actions"><button id="pinA" class="btn primary">Compare as A</button><button id="pinB" class="btn">Compare as B</button></div>';
 $('pinA').onclick=()=>{state.a=m.id;$('compareA').value=m.id;compare();$('compare').scrollIntoView({behavior:'smooth'})};$('pinB').onclick=()=>{state.b=m.id;$('compareB').value=m.id;compare();$('compare').scrollIntoView({behavior:'smooth'})};
}
function renderRank(){
 let r=list().map(m=>({m,v:state.metric==='dominant'?share(m):measure(m)})).filter(x=>x.v!=null).sort((a,b)=>b.v-a.v);
 $('rankhead').textContent=state.metric==='dominant'?'Highest manufacturing share':'Highest '+({share:'manufacturing shares',count:'manufacturing counts',lq:'concentration',change:'enterprise growth'}[state.metric]);
 $('ranksub').textContent='Top '+Math.min(7,r.length)+' · '+(state.metric==='dominant'?'manufacturing share':yearlabel()+' · '+dlabel());
 $('ranklist').innerHTML=r.slice(0,7).map((x,i)=>'<button class="rank-row '+(x.m.id===state.selected?'active':'')+'" data-id="'+x.m.id+'"><span class="index">'+String(i+1).padStart(2,'0')+'</span><strong>'+esc(x.m.name)+'</strong><span class="val">'+(state.metric==='dominant'?pct(x.v):shown(x.v))+'</span></button>').join('');
 $('ranklist').querySelectorAll('button').forEach(b=>b.onclick=()=>selectPlace(b.dataset.id));
}
function compare(){
 let a=byID(state.a),b=byID(state.b);if(!a||!b)return;let A=data(a),B=data(b);let as=share(a),bs=share(b);
 $('compareSummary').innerHTML=[[a,as,A,'#167b6d'],[b,bs,B,'#b97825']].map(([m,s,arr,c])=>'<div style="border-top:4px solid '+c+'"><strong>'+esc(m.name)+'</strong><b style="color:'+c+'">'+pct(s)+'</b><small>'+fmt(arr[3])+' manufacturing '+dlabel()+' · '+yearlabel()+'</small></div>').join('');
 let indices=Array.from({length:21},(_,i)=>i+1).map(i=>({i,score:(val(A[i],A[0])||0)+(val(B[i],B[0])||0)})).sort((a,b)=>b.score-a.score).slice(0,8).map(x=>x.i);
 if(!indices.includes(3))indices[indices.length-1]=3;
 const max=Math.max(.01,...indices.flatMap(i=>[val(A[i],A[0])||0,val(B[i],B[0])||0]));
 $('compareBars').innerHTML=indices.map(i=>{let aa=val(A[i],A[0]),bb=val(B[i],B[0]);return '<div class="comp-row"><label style="font-weight:'+(i===3?'800':'500')+'">'+esc(short[i])+'</label><div class="track"><div class="fill" style="width:'+((aa||0)/max*100)+'%;background:#167b6d"></div></div><strong>'+pct(aa)+'</strong><div class="track"><div class="fill" style="width:'+((bb||0)/max*100)+'%;background:#b97825"></div></div><strong>'+pct(bb)+'</strong></div>'}).join('');
 $('compareKey').innerHTML='<span><i class="swatch" style="background:#167b6d"></i> '+esc(a.name)+'</span><span><i class="swatch" style="background:#b97825"></i> '+esc(b.name)+'</span><span class="note">Shares of all '+dlabel()+'; top recorded sectors.</span>';
}
function refresh(){setSeg('geo',state.geo);setSeg('dataset',state.dataset);$('yearcontrol').classList.toggle('hidden',state.dataset==='census');$('metric').querySelector('option[value=change]').disabled=state.dataset!=='enterprise';if(state.dataset!=='enterprise'&&state.metric==='change')state.metric='share';if(state.dataset==='lfs'){options('year',D.lfsYears.map((x,i)=>[i,x]),state.lfsyear)}else{options('year',D.years.map((x,i)=>[i,x]),state.year)}$('metric').value=state.metric;$('lfsnotice').classList.toggle('hidden',state.dataset!=='lfs');places();renderMap();renderDetail();renderRank();compare()}
const names={'10':'Food products','11':'Beverages','12':'Tobacco products','13':'Textiles','14':'Wearing apparel','15':'Leather and related products','16':'Wood and cork products','17':'Paper products','18':'Printing and recorded media','19':'Coke and refined petroleum','20':'Chemicals','21':'Pharmaceuticals','22':'Rubber and plastics','23':'Non-metallic mineral products','24':'Basic metals','25':'Fabricated metal products','26':'Computer, electronic and optical products','27':'Electrical equipment','28':'Machinery and equipment','29':'Motor vehicles, trailers and semi-trailers','30':'Other transport equipment','31':'Furniture','32':'Other manufacturing','33':'Repair and installation of machinery'};
function renderNational(){
 const n=D.manufacturing,yr=state.natyear,sex=state.sex;
 let all=n.divisions.slice().sort((a,b)=>(b.values[yr][sex]??-1)-(a.values[yr][sex]??-1)),max=Math.max(1,...all.map(x=>x.values[yr][sex]||0));
 $('division-sub').textContent=fmt(n.total[yr][sex])+' manufacturing employees in '+n.years[yr]+' · '+(['All employees','Men','Women'][sex]);
 $('divisions-list').innerHTML=all.slice(0,state.showAll?24:10).map(d=>'<button class="division-row '+(state.division===d.code?'active':'')+'" data-code="'+d.code+'"><span class="code">'+d.code+'</span><span><span class="dn">'+esc(names[d.code])+'</span><div class="bar-track"><div class="bar-fill" style="width:'+((d.values[yr][sex]||0)/max*100)+'%;background:'+(state.division===d.code?'#0e8d7f':'#93b6b3')+'"></div></div></span><strong>'+fmt(d.values[yr][sex])+'</strong></button>').join('');
 $('divisions-list').querySelectorAll('button').forEach(b=>b.onclick=()=>{state.division=b.dataset.code;renderNational()});
 $('showall').textContent=state.showAll?'Show top 10 divisions':'Show all 24 divisions';
 let d=n.divisions.find(x=>x.code===state.division),v=d.values[yr][sex],total=n.total[yr][sex],start=8;
 let values=d.values.slice(start).map(x=>x[sex]),maxY=Math.max(1,...values.filter(x=>x!=null)),step=Math.pow(10,Math.floor(Math.log10(maxY)))/2;
 maxY=Math.ceil(maxY/step)*step;
 const width=540,height=260,left=58,right=17,top=20,bottom=42,plotW=width-left-right,plotH=height-top-bottom;
 let pts=values.map((v,i)=>v==null?null:[left+i*plotW/(values.length-1),top+plotH*(1-v/maxY)]);let path='',prev=false;pts.forEach(p=>{if(p){path+=(prev?' L':' M')+p.join(',');prev=true}else prev=false});
 let grid='';for(let i=0;i<=4;i++){let y=top+plotH*i/4;grid+='<line x1="'+left+'" y1="'+y+'" x2="'+(width-right)+'" y2="'+y+'" stroke="#dce5e5"/><text x="'+(left-9)+'" y="'+(y+4)+'" text-anchor="end" fill="#596f78" font-size="11">'+fmt(maxY*(1-i/4))+'</text>'}
 let labels=pts.map((p,i)=>'<text x="'+(left+i*plotW/(values.length-1))+'" y="'+(height-19)+'" text-anchor="middle" fill="#596f78" font-size="11">'+n.years[start+i]+'</text>').join('');
 let dots=pts.map((p,i)=>p?'<circle cx="'+p[0]+'" cy="'+p[1]+'" r="'+(start+i===yr?'6':'3.5')+'" fill="#0e8d7f" stroke="white" stroke-width="1.6"><title>'+n.years[start+i]+': '+fmt(values[i])+'</title></circle>':'').join('');
 let base=d.values[start][sex],delta=base&&v!=null?(v-base)/base:null;
 $('trend').innerHTML='<div class="smallcap">NACE '+d.code+' · National</div><h3 style="margin-top:8px">'+esc(names[d.code])+'</h3><p>'+n.years[yr]+' employment · '+(['All employees','Men','Women'][sex])+'</p><div class="trend-value">'+fmt(v)+'</div><div class="note">'+pct(val(v,total))+' of national manufacturing employees in selected year</div><svg class="trend-chart" viewBox="0 0 '+width+' '+height+'" role="img" aria-label="Employment trend, 2018 to 2025">'+grid+labels+'<path d="'+path+'" fill="none" stroke="#0e8d7f" stroke-width="3" stroke-linejoin="round"/>'+dots+'</svg><div class="compare-summary"><div><small>2018 employees</small><b>'+fmt(base)+'</b></div><div><small>Change since 2018</small><b style="color:'+(delta>=0?'#117b6e':'#b44d43')+'">'+(delta>0?'+':'')+pct(delta)+'</b></div></div><p class="trend-caption">National series only. The administrative-source series begins in 2018. Census counts measure a different population.</p>';
}
async function init(){
 try{D=window.__ATLAS_DATA__;if(!D)throw Error('Atlas data missing. Keep atlas-data.js beside index.html.');stats();mapSetup();
 options('year',D.years.map((x,i)=>[i,x]),state.year);
 options('natyear',D.manufacturing.years.map((x,i)=>[i,x]).slice(8),state.natyear);
 $('geo').onclick=e=>{let b=e.target.closest('button');if(!b||state.geo===b.dataset.v)return;state.geo=b.dataset.v;if(state.geo==='region'){state.selected='2';state.a='2';state.b='8'}else{if(state.dataset==='lfs')state.dataset='census';state.selected='2283';state.a='2283';state.b='1422'}refresh()};
 $('dataset').onclick=e=>{let b=e.target.closest('button');if(!b)return;state.dataset=b.dataset.v;if(state.dataset==='lfs'&&state.geo!=='region'){state.geo='region';state.selected='2';state.a='2';state.b='8'}refresh()};
 $('metric').onchange=e=>{state.metric=e.target.value;refresh()};
 $('year').onchange=e=>{if(state.dataset==='lfs')state.lfsyear=+e.target.value;else state.year=+e.target.value;refresh()};
 $('place').onchange=e=>selectPlace(e.target.value);
 $('compareA').onchange=e=>{state.a=e.target.value;compare()};$('compareB').onchange=e=>{state.b=e.target.value;compare()};
 $('natyear').onchange=e=>{state.natyear=+e.target.value;renderNational()};$('natsex').onchange=e=>{state.sex=+e.target.value;renderNational()};$('showall').onclick=()=>{state.showAll=!state.showAll;renderNational()};
 refresh();renderNational();
 }catch(e){console.error(e);$('map-title').textContent='Unable to load atlas data';$('map-sub').textContent='Keep index.html, atlas.js and atlas-data.js in the same folder, then reload.'}
}
init();
