"use strict";
(async function(){
const load=async url=>{const r=await fetch(url);if(!r.ok)throw Error('Data could not load: '+url);return r.json()};
const [dataLat,dataLon,popLat,popLon]=await Promise.all([load('./geo.json'),load('./geo-lon.json'),load('./population.json'),load('./population-lon.json')]);
const world=dataLat.world,$=id=>document.getElementById(id),mk=world.features.find(f=>f.properties.id==='MKD');
const skopje=dataLat.cities.find(c=>c.n==='Skopje');
const studies={
 lat:{geo:dataLat,pop:popLat,word:'latitude',title:'40°51′15″ N — 42°22′17″ N',detail:'Official geographic extremes · approximately 169 km north to south',subtitle:"Follow the country's northern and southern edges around the globe, and discover the places in between.",features:['Chicago','Boston','Barcelona','Rome','Skopje','Istanbul','Tbilisi','Shenyang'],stops:['Chicago','Detroit','Boston','Porto','Barcelona','Rome','Skopje','Istanbul','Tbilisi','Tashkent','Shenyang','Hakodate'],routeTitle:'A journey across the parallels',routeDescription:'From the Pacific to North America, Europe, and Asia. Select a stop to travel there.',axisLabels:['180° W','90° W','0°','90° E','180° E']},
 lon:{geo:dataLon,pop:popLon,word:'longitude',title:'20°27′31″ E — 23°02′23″ E',detail:'Official geographic extremes · approximately 214 km wide at Skopje’s latitude',subtitle:"Follow Macedonia’s western and eastern edges from the Arctic to Antarctica, across Europe and Africa.",features:['Turku','Warsaw','Timișoara','Skopje','Thessaloniki','Derna','Kananga','George'],stops:['George','Upington','Kananga','Bumba','Abéché','Derna','Skopje','Warsaw','Turku'],routeTitle:'A journey along the meridians',routeDescription:'From Antarctica through Africa and Europe to the Arctic. Select a stop to travel there.',axisLabels:['90° S','45° S','0°','45° N','90° N']}
};
const canvas=$('map'),ctx=canvas.getContext('2d'),stage=$('stage');
let study='lat',cfg,cities,countries,low,high,center,population,bandIds,featured,stops,bandParts,bandLines,middle;
let W=0,H=0,dpr=1,mode='globe',rot=skopje.lon,tilt=30,selected=skopje,raf=null,drag=null,proj,shown=[],popEnabled=true,pather=null;
let playing=false,tourState='ready',elapsed=0,lastTime=0,phase='ready',sweepDegrees=0,tourPoint=null;
const sphere={type:'Sphere'},grat=d3.geoGraticule10(),fmt=new Intl.NumberFormat('en-US'),num=n=>fmt.format(Math.round(n)),million=n=>(n/1e6).toFixed(1)+'M';
const wrapLon=x=>((x+540)%360)-180,clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const pick=name=>cities.find(c=>c.n.toLowerCase()===name.toLowerCase());
function lineAt(k){return {type:'LineString',coordinates:study==='lat'?d3.range(-180,181,1).map(l=>[l,k]):d3.range(-90,91,1).map(l=>[k,l])}}
function makeBand(){
 if(study==='lat')bandParts=d3.range(-180,180,45).map(w=>{const e=w+45,top=d3.range(w,e+.1,1).map(x=>[x,high]),bottom=d3.range(e,w-.1,-1).map(x=>[x,low]);return {type:'Polygon',coordinates:[[[w,low],...top,...bottom,[w,low]]]}});
 else bandParts=d3.range(-90,90,30).map(s=>{const n=s+30,west=d3.range(s,n+.1,1).map(y=>[low,y]),east=d3.range(n,s-.1,-1).map(y=>[high,y]);return {type:'Polygon',coordinates:[[...west,...east,[low,s]]]}});
 bandLines=[lineAt(low),lineAt(high)];middle=lineAt(center)
}
function path(obj,fill,stroke,width=1){ctx.beginPath();pather(obj);if(fill){ctx.fillStyle=fill;ctx.fill()}if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=width;ctx.stroke()}}
function visible(pt){return mode==='map'||d3.geoDistance([rot,tilt],[pt.lon,pt.lat])<Math.PI/2-0.009}
function resize(){const r=stage.getBoundingClientRect();W=r.width;H=r.height;dpr=Math.min(2,window.devicePixelRatio||1);canvas.width=Math.round(W*dpr);canvas.height=Math.round(H*dpr);canvas.style.width=W+'px';canvas.style.height=H+'px';draw()}
function draw(){
 if(!W||!H||!cfg)return;ctx.setTransform(dpr,0,0,dpr,0,0);ctx.clearRect(0,0,W,H);ctx.lineJoin='round';ctx.lineCap='round';
 let scale;
 if(mode==='globe'){scale=Math.min(W*.47,H*.465);proj=d3.geoOrthographic().rotate([-rot,-tilt]).translate([W/2,H/2]).scale(scale).precision(.35).clipAngle(90)}
 else{scale=Math.min((W-18)/(2*Math.PI),(H-32)/Math.PI);proj=d3.geoEquirectangular().scale(scale).translate([W/2,H/2]).precision(.3)}
 pather=d3.geoPath(proj,ctx);
 if(mode==='globe'){ctx.save();ctx.shadowColor='#071216cc';ctx.shadowBlur=30;ctx.shadowOffsetY=8;path(sphere,'#112b35',null);ctx.restore()}else path(sphere,'#112b35',null);
 path(grat,null,'#506d7438',.65);
 world.features.forEach(f=>path(f,f.properties.id==='MKD'?'#c84c50':bandIds.has(f.properties.id)?'#527a75':'#37565b','#132c3080',.65));
 bandParts.forEach(p=>path(p,'#e9ba4c33',null));
 if(popEnabled)population.cells.forEach(p=>{if(!visible({lon:p[0],lat:p[1]}))return;let xy=proj([p[0],p[1]]);if(!xy)return;let r=Math.max(.5,Math.min(3.7,Math.log1p(p[2])/4.7));ctx.beginPath();ctx.arc(xy[0],xy[1],r,0,Math.PI*2);ctx.fillStyle='rgba(255,185,109,.56)';ctx.fill()});
 path(mk,'#d85456','#ffdb78',1.25);bandLines.forEach(l=>path(l,null,'#ffcf55',1.4));ctx.setLineDash([3,4]);path(middle,null,'#f2d67c70',.8);ctx.setLineDash([]);path(sphere,null,'#76999a60',1.1);
 shown=[];
 cities.forEach(c=>{if(!visible(c))return;let p=proj([c.lon,c.lat]);if(!p||p[0]<0||p[0]>W||p[1]<0||p[1]>H)return;const isFeat=featured.includes(c)||stops.includes(c),isSelected=c===selected;shown.push({c,x:p[0],y:p[1]});ctx.beginPath();ctx.arc(p[0],p[1],isSelected?5.5:isFeat?2.8:1.6,0,Math.PI*2);ctx.fillStyle=isSelected?'#fff7d2':isFeat?'#ffefb0':'#e7f0dcaa';ctx.fill();if(isSelected){ctx.beginPath();ctx.arc(p[0],p[1],9,0,Math.PI*2);ctx.strokeStyle='#ffcc50';ctx.lineWidth=1.6;ctx.stroke()}});
 const labels=[];ctx.font=(W<460?'10':'12')+'px system-ui';ctx.textBaseline='middle';
 let candidates=shown.filter(p=>p.c===selected||featured.includes(p.c)||stops.includes(p.c)).sort((a,b)=>(b.c===selected)-(a.c===selected)||(b.c.n==='Skopje')-(a.c.n==='Skopje')||b.c.pop-a.c.pop);
 for(const p of candidates){let label=p.c.n,tw=ctx.measureText(label).width+10,dy=p.c===selected?-15:-10;let left=p.x+8,top=p.y+dy-7;if(left+tw>W-3)left=p.x-tw-8;if(top<5)top=p.y+9;let rect=[left,top,left+tw,top+15];if(p.c!==selected&&labels.some(q=>!(rect[2]+2<q[0]||rect[0]>q[2]+2||rect[3]+2<q[1]||rect[1]>q[3]+2)))continue;labels.push(rect);ctx.fillStyle=p.c===selected?'#0b151bd9':'#12272be6';ctx.fillRect(left,top,tw,15);ctx.fillStyle=p.c===selected?'#ffda66':'#e6efdc';ctx.fillText(label,left+5,top+7.5)}
 if(tourPoint&&tourState!=='ready'&&visible({lon:tourPoint[0],lat:tourPoint[1]})){const p=proj(tourPoint);if(p){ctx.beginPath();ctx.arc(p[0],p[1],9,0,Math.PI*2);ctx.strokeStyle='#fff';ctx.lineWidth=2;ctx.stroke();ctx.beginPath();ctx.arc(p[0],p[1],4,0,Math.PI*2);ctx.fillStyle='#ffce55';ctx.fill()}}
}
function coord(v,axis,digits=3){return Math.abs(v).toFixed(digits)+'° '+(axis==='lat'?(v<0?'S':'N'):(v<0?'W':'E'))}
function axisCoord(c){return study==='lat'?coord(c.lat,'lat',2):coord(c.lon,'lon',2)}
function cityCountry(c){return c.country==='United States of America'?'USA':c.country==='Turkey'?'Türkiye':c.country==='Congo (Kinshasa)'?'DR Congo':c.country}
function select(c,move=true){if(!c)return;if(move)cancelTour();selected=c;if(move&&mode==='globe'){rot=c.lon;tilt=study==='lat'?30:clamp(c.lat,-82,82)}$('selName').textContent=c.n;$('selCountry').textContent=cityCountry(c);$('selLat').textContent=coord(c.lat,'lat');$('selLon').textContent=coord(c.lon,'lon');$('selNote').textContent=c.n==='Skopje'?'Starting point of both tours.':study==='lat'?Math.round(Math.abs(c.lat-skopje.lat)*111.195)+' km '+(c.lat>=skopje.lat?'north':'south')+' in latitude from Skopje.':Math.abs(c.lon-skopje.lon).toFixed(2)+'° '+(c.lon>=skopje.lon?'east':'west')+' in longitude from Skopje.';$('mapstatus').textContent=c.n+', '+axisCoord(c);document.querySelectorAll('.cityrow').forEach(b=>b.classList.toggle('current',b.dataset.city===c.n));document.querySelectorAll('.trackmarker').forEach(b=>b.classList.toggle('active',b.dataset.city===c.n));draw()}
function setLabels(el,values){$(el).replaceChildren(...values.map(t=>{let e=document.createElement('span');e.textContent=t;return e}))}
function populate(){
 $('countryCount').textContent=countries.filter(c=>c[1]!=='ATA').length.toLocaleString('en-US');$('continentCount').textContent=new Set(countries.map(c=>c[2])).size.toString();
 $('cities').replaceChildren();$('track').replaceChildren();let line=document.createElement('div');line.className='trackline';$('track').append(line);$('histogram').replaceChildren();$('poplist').replaceChildren();
 featured.forEach(c=>{let b=document.createElement('button');b.className='cityrow';b.dataset.city=c.n;b.innerHTML='<i class="citydot"></i><span></span><small></small>';b.children[1].textContent=c.n+', '+cityCountry(c);b.children[2].textContent=axisCoord(c);b.onclick=()=>select(c);$('cities').append(b)});
 stops.forEach((c,i)=>{let b=document.createElement('button');b.className='trackmarker '+(i%2?'down':'');b.dataset.city=c.n;b.style.setProperty('--x',((study==='lat'?(c.lon+180)/360:(c.lat+90)/180)*100)+'%');b.title=c.n+', '+coord(study==='lat'?c.lon:c.lat,study==='lat'?'lon':'lat');b.setAttribute('aria-label','Travel to '+c.n);let lbl=document.createElement('b');lbl.textContent=c.n;b.append(lbl);b.onclick=()=>select(c);$('track').append(b)});
 $('mainLabel').textContent='Estimated residents in the band';$('bigStat').textContent=million(population.total);$('mainNote').textContent='2025 modeled residential population · pixel centers in the official '+cfg.word+' band';
 $('popToggleWrap').classList.remove('hidden');$('popKey').classList.remove('hidden');$('sidepop').classList.remove('hidden');$('popSource').innerHTML='Population: <a href="https://human-settlement.emergency.copernicus.eu/ghs_pop2023.php" target="_blank" rel="noopener">European Commission JRC, GHS-POP R2023A</a>, 2025 model projection, 30 arc-second grid (<a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noopener">CC BY 4.0</a>). Raster cells are selected by center '+cfg.word+'; country allocations use Natural Earth 1:10m boundaries, with about '+(population.unallocated/1e6).toFixed(2)+'M people not assigned to a country polygon but included in the total. Display bins aggregate cells; the total uses all valid cells. Tour estimates count distinct 0.25° slices from Skopje, interpolated within each slice. These modeled estimates are not census counts.';
 const bins=study==='lat'?population.longitudeBins:population.latitudeBins, axis=study==='lat'?'lon':'lat',peak=Math.max(...bins.map(x=>x[1]));$('distribution').classList.remove('hidden');$('histogram').setAttribute('aria-label','Population by '+(axis==='lon'?'longitude':'latitude'));$('histDescription').textContent='Estimated people within each 5° '+(axis==='lon'?'longitude':'latitude')+' slice of Macedonia’s '+cfg.word+' band. Select a bar to rotate the globe.';$('histnote').textContent='Each column includes every populated raster cell in its slice.';
 bins.forEach(([l,v])=>{let b=document.createElement('button');b.className='histbar';b.style.height=Math.max(1,v/peak*100)+'%';const label=coord(l,axis,0)+' to '+coord(l+5,axis,0)+': '+num(v)+' people';b.title=label;b.setAttribute('aria-label',label);b.onclick=()=>{cancelTour();switchMode('globe');if(study==='lat'){rot=l+2.5;tilt=30}else{rot=center;tilt=l+2.5}$('histnote').textContent=label;$('mapstatus').textContent=label;draw()};b.onfocus=()=>{$('histnote').textContent=label};b.onmouseenter=()=>{$('histnote').textContent=label};$('histogram').append(b)});
 let ranked=population.countries.slice(0,5);ranked.forEach(([n,v])=>{let row=document.createElement('div');row.className='poprow';row.innerHTML='<span></span><b></b><div class="bar"><i></i></div>';row.children[0].textContent=n==='Democratic Republic of the Congo'?'DR Congo':n==='Republic of Serbia'?'Serbia':n;row.children[1].textContent=(v/1e6).toFixed(2)+'M';row.querySelector('i').style.width=(v/ranked[0][1]*100)+'%';$('poplist').append(row)});
 setLabels('histLabels',cfg.axisLabels);setLabels('routeLabels',cfg.axisLabels);
}
function switchStudy(which){
 cancelTour();study=which;cfg=studies[study];({cities,countries,low,high}=cfg.geo);population=cfg.pop;center=(low+high)/2;bandIds=new Set(countries.map(c=>c[1]));featured=cfg.features.map(pick).filter(Boolean);stops=cfg.stops.map(pick).filter(Boolean).sort((a,b)=>study==='lat'?a.lon-b.lon:a.lat-b.lat);
 selected=pick('Skopje')||skopje;rot=skopje.lon;tilt=study==='lat'?30:skopje.lat;makeBand();
 $('latitudeStudy').classList.toggle('active',study==='lat');$('longitudeStudy').classList.toggle('active',study==='lon');$('latitudeStudy').setAttribute('aria-pressed',study==='lat');$('longitudeStudy').setAttribute('aria-pressed',study==='lon');$('axisWord').textContent=cfg.word+'?';$('heroSubtitle').textContent=cfg.subtitle;$('coordinateTitle').textContent=cfg.title;$('coordinateSub').textContent=cfg.detail;$('bandTitle').textContent='Macedonia’s '+cfg.word+' band';$('bandLegend').textContent=cfg.word[0].toUpperCase()+cfg.word.slice(1)+' band';$('mapcard').setAttribute('aria-label','Interactive map of Macedonia’s '+cfg.word+' band');canvas.setAttribute('aria-label','Map showing the '+cfg.word+' band and city locations');$('routeTitle').textContent=cfg.routeTitle;$('routeDescription').textContent=cfg.routeDescription;document.title='Who Shares Macedonia’s '+cfg.word+'?';$('next').textContent='Next city';
 populate();resetMeter();select(selected,false);switchMode('globe')
}
function switchMode(m){mode=m;$('globeMode').classList.toggle('active',m==='globe');$('mapMode').classList.toggle('active',m==='map');$('globeMode').setAttribute('aria-pressed',m==='globe');$('mapMode').setAttribute('aria-pressed',m==='map');if(m==='map'){cancelTour();canvas.style.cursor='default';stage.querySelector('.mapbadge span').textContent='Select a city to explore'}else{canvas.style.cursor='grab';stage.querySelector('.mapbadge span').textContent='Drag to rotate · select a city'}draw()}
function resetMeter(){if(!population)return;$('tourCount').textContent='0';$('tourDenom').textContent='of '+million(population.total);$('tourLocation').textContent='Ready in Skopje';$('tourLeg').textContent='Start the tour to count people along the band.';$('tourFill').style.width='0%';$('tourPercent').textContent='0%';$('tourProgress').setAttribute('aria-valuenow','0');$('tourMeter').classList.remove('running');$('tour').textContent='▶ Tour the world'}
function cancelTour(){playing=false;if(raf)cancelAnimationFrame(raf);raf=null;elapsed=0;lastTime=0;tourState='ready';phase='ready';tourPoint=null;sweepDegrees=0;resetMeter()}
function prefix(a){let out=[0];a.forEach(v=>out.push(out[out.length-1]+v));return out}
function counted(a,p,d){let x=Math.max(0,d/.25),i=Math.min(a.length,Math.floor(x));return p[i]+(i<a.length?(x-i)*a[i]:0)}
const eastPrefix=prefix(popLat.tourEast),northPrefix=prefix(popLon.tourNorth),southPrefix=prefix(popLon.tourSouth);
function updateMeter(count,fraction,where,leg){const pc=clamp(fraction*100,0,100);$('tourCount').textContent=num(clamp(count,0,population.total));$('tourDenom').textContent='of '+million(population.total);$('tourLocation').textContent=where;$('tourLeg').textContent=leg;$('tourPercent').textContent=Math.floor(pc)+'%';$('tourFill').style.width=pc+'%';$('tourProgress').setAttribute('aria-valuenow',Math.floor(pc).toString())}
function showTour(){
 let count=0,progress=0,where='',leg='',done=false;
 if(study==='lat'){
  const d=Math.min(360,elapsed*12),p=wrapLon(skopje.lon+d);sweepDegrees=d;rot=p;tilt=30;tourPoint=[p,center];count=counted(popLat.tourEast,eastPrefix,d);progress=d/360;where=d<.001?'Starting in Skopje':coord(p,'lon',1)+' · eastbound';leg='Counting distinct longitude slices as the globe turns.';phase='east';done=d>=360
 }else{
  const speed=7,northLength=90-skopje.lat,southLength=90+skopje.lat,northTime=northLength/speed,returnTime=1.6,southStart=northTime+returnTime,northTotal=northPrefix.at(-1);
  rot=center;
  if(elapsed<=northTime){let d=Math.min(northLength,elapsed*speed);tilt=skopje.lat+d;tourPoint=[center,tilt];count=counted(popLon.tourNorth,northPrefix,d);progress=d/180;where=d<.001?'Starting in Skopje':coord(tilt,'lat',1)+' · northbound';leg='Counting from Macedonia to the Arctic.';phase='north'}
  else if(elapsed<southStart){let a=(elapsed-northTime)/returnTime,sm=a*a*(3-2*a);tilt=90-(90-skopje.lat)*sm;tourPoint=[center,tilt];count=northTotal;progress=northLength/180;where='Returning to Macedonia';leg='Already counted areas are not added again.';phase='return'}
  else{let d=Math.min(southLength,(elapsed-southStart)*speed);tilt=skopje.lat-d;tourPoint=[center,tilt];count=northTotal+counted(popLon.tourSouth,southPrefix,d);progress=(northLength+d)/180;where=coord(tilt,'lat',1)+' · southbound';leg='Counting from Macedonia to Antarctica.';phase='south';done=d>=southLength}
 }
 if(done){count=population.total;progress=1;where='Tour complete';leg='Every valid cell in the band counted once.';playing=false;tourState='complete';$('tour').textContent='↻ Replay tour';$('mapstatus').textContent='Tour complete · '+million(population.total)+' estimated residents';$('tourMeter').classList.remove('running')}
 updateMeter(count,progress,where,leg);draw()
}
function step(t){if(!playing)return;if(lastTime)elapsed+=Math.min((t-lastTime)/1000,1);lastTime=t;showTour();if(playing)raf=requestAnimationFrame(step)}
function tour(){
 if(playing){playing=false;cancelAnimationFrame(raf);lastTime=0;tourState='paused';$('tour').textContent='▶ Resume tour';$('tourLeg').textContent='Paused · residents already counted are retained.';$('tourMeter').classList.remove('running');return}
 if(tourState!=='paused'){cancelTour();switchMode('globe');selected=pick('Skopje')||skopje;select(selected,false);rot=skopje.lon;tilt=study==='lat'?30:skopje.lat;elapsed=0;lastTime=0;tourPoint=[skopje.lon,skopje.lat]}
 const card=$('mapcard');card.scrollIntoView({block:'start',behavior:window.matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'});playing=true;tourState='running';$('tour').textContent='Ⅱ Pause tour';$('tourMeter').classList.add('running');showTour();if(playing)raf=requestAnimationFrame(step)
}
$('tour').onclick=tour;$('latitudeStudy').onclick=()=>{if(study!=='lat')switchStudy('lat')};$('longitudeStudy').onclick=()=>{if(study!=='lon')switchStudy('lon')};$('globeMode').onclick=()=>switchMode('globe');$('mapMode').onclick=()=>switchMode('map');$('reset').onclick=()=>{cancelTour();switchMode('globe');select(pick('Skopje')||skopje)};$('next').onclick=()=>{let i=stops.indexOf(selected);select(stops[(i+1)%stops.length])};$('popToggle').onchange=e=>{popEnabled=e.target.checked;draw()};
function nearest(x,y){let p=null,d=13;for(const q of shown){let k=Math.hypot(x-q.x,y-q.y);if(k<d){p=q;d=k}}return p}
function hover(e){const r=canvas.getBoundingClientRect(),x=e.clientX-r.left,y=e.clientY-r.top,p=nearest(x,y),t=$('tooltip');if(!p){t.style.visibility='hidden';return}t.replaceChildren();let strong=document.createElement('strong');strong.textContent=p.c.n;let small=document.createElement('small');small.textContent=cityCountry(p.c)+' · '+axisCoord(p.c);t.append(strong,small);t.style.visibility='visible';t.style.left=Math.min(x+12,W-165)+'px';t.style.top=Math.max(8,y-56)+'px'}
canvas.addEventListener('pointerdown',e=>{drag={x:e.clientX,y:e.clientY,rot,tilt,moved:false};canvas.setPointerCapture(e.pointerId)});
canvas.addEventListener('pointermove',e=>{if(drag&&mode==='globe'){const dx=e.clientX-drag.x,dy=e.clientY-drag.y;if(Math.abs(dx)+Math.abs(dy)>5){if(!drag.moved)cancelTour();drag.moved=true;rot=wrapLon(drag.rot-dx*.38);tilt=clamp(drag.tilt+dy*.32,-89.9,89.9);$('tooltip').style.visibility='hidden';draw()}}else hover(e)});
canvas.addEventListener('pointerup',e=>{const r=canvas.getBoundingClientRect();if(drag&&!drag.moved){let p=nearest(e.clientX-r.left,e.clientY-r.top);if(p)select(p.c)}drag=null});
canvas.addEventListener('pointercancel',()=>drag=null);canvas.addEventListener('pointerleave',()=>$('tooltip').style.visibility='hidden');
switchStudy('lat');new ResizeObserver(resize).observe(stage);resize();
})().catch(e=>{document.getElementById('stage').innerHTML='<div class="error">Map failed to load. Please refresh the page.</div>';console.error(e)});
