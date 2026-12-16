(async () => {
  const $ = selector => document.querySelector(selector);
  const canvas = $('#city');
  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#d9e4de');
  scene.fog = new THREE.FogExp2('#ccd7dd', .00023);
  const renderer = new THREE.WebGLRenderer({canvas, antialias:true, preserveDrawingBuffer:true});
  renderer.setPixelRatio(Math.min(devicePixelRatio,1.6));
  renderer.setSize(innerWidth,innerHeight);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.shadowMap.autoUpdate = false;
  renderer.shadowMap.needsUpdate = true;
  scene.add(new THREE.HemisphereLight(0xe6f1ff,0xada297,1.12));
  const sun = new THREE.DirectionalLight(0xffe7c4,2.15);
  sun.position.set(-430,440,345);
  sun.castShadow = true;
  Object.assign(sun.shadow.camera,{left:-650,right:650,top:650,bottom:-650,near:10,far:1800});
  sun.shadow.camera.updateProjectionMatrix();
  sun.shadow.mapSize.set(2048,2048);
  sun.shadow.normalBias=.09;
  scene.add(sun);
  const camera = new THREE.PerspectiveCamera(48,innerWidth/innerHeight,.5,25000);
  const data = await Promise.all(['city','terrain','landscape','horizon','basin','bazaar'].map(async name=>{
    const res=await fetch('data/'+name+'.json');
    if(!res.ok)throw Error(name+' '+res.status);
    return res.json();
  }));
  const basinImage=await new THREE.TextureLoader().loadAsync('data/skopje-basin.jpg');
  const places=buildLandscape(scene,data[0],data[1],data[2],basinImage.image,data[5]);
  addBasin(scene,data[4],basinImage);
  addHorizon(scene,data[3]);
  const reflect=addRiver(scene,places.water);
  const stops=[
    ['square','Macedonia Square','Плоштад Македонија',[16,32,74]],
    ['bridge','Stone Bridge','Камен мост',[-1,4.8,11.6]],
    ['museum','Archaeological Museum','Археолошки музеј',[115,14,106]],
    ['bazaar','Old Bazaar','Стара чаршија',[349,61,-339]],
    ['kale','Skopje Kale','Скопско кале',[81,17,-221]]
  ];
  const path = new THREE.CatmullRomCurve3(stops.map(s=>new THREE.Vector3(...s[3])));
  const target = new THREE.CatmullRomCurve3(stops.map(([key])=>new THREE.Vector3(places[key][0],({kale:31,museum:16,square:11,bridge:5,bazaar:13})[key],places[key][1])));
  let elapsed=0,playing=false,mode='intro',lang='en',last=0,drag;
  const focus=new THREE.Vector3();
  let street=false;
  let bridgeDetail='';
  function showCrossing(key){
    leaveProfile();street=false;playing=false;mode='tour';bridgeDetail=key;
    const museum=key==='museum-bridge',id=museum?734159690:734159692;
    const model=scene.userData.bridgeContacts.find(b=>b.id===id);
    elapsed=museum?22.5:11.25;camera.position.set(...model.eye);focus.set(...model.look);camera.lookAt(focus);sync();
  }
  function enterLane(){
    leaveProfile();elapsed=33.75;playing=false;mode='tour';street=true;
    camera.position.set(...places.laneEye);focus.set(...places.laneTarget);camera.lookAt(focus);sync();
  }
  let sideView=false;
  const landingLabels=[];
  function showBridgeProfile(){
    const crossing=scene.userData.bridgeContacts.find(b=>b.id===734159692);
    const terrain=scene.getObjectByName('Central terrain');
    const ray=new THREE.Raycaster();
    const ends=crossing.ends.map(samples=>{
      const {x,z}=samples[1];
      ray.set(new THREE.Vector3(x,150,z),new THREE.Vector3(0,-1,0));
      return ray.intersectObject(terrain)[0].point;
    });
    const axis=ends[1].clone().sub(ends[0]);axis.y=0;
    const span=axis.length();axis.normalize();
    focus.copy(ends[0]).lerp(ends[1],.5);focus.y+=3;
    const range=(span+70)/(2*camera.aspect*Math.tan(THREE.MathUtils.degToRad(camera.fov/2)));
    camera.position.copy(focus).addScaledVector(new THREE.Vector3(axis.z,.24,-axis.x).normalize(),range);
    camera.lookAt(focus);camera.updateMatrixWorld();
    for(const [i,p] of ends.entries()){
      if(!landingLabels[i]){
        const el=document.createElement('div');el.className='landing-label';
        el.appendChild(document.createElement('span'));document.body.appendChild(el);landingLabels[i]=el;
      }
      const pr=p.clone().project(camera),label=landingLabels[i];
      label.style.left=(pr.x+1)*50+'%';label.style.top=(1-pr.y)*50+'%';
      label.classList.toggle('left-bank',pr.x<0);
      label.firstChild.textContent=(lang==='en'?['Macedonia Square bank','Museum bank']:['Брег кај плоштад Македонија','Брег кај музејот'])[i];
    }
  }
  function leaveProfile(){sideView=false;for(const el of landingLabels)el.hidden=true}
  function home(){
    bridgeDetail='';
    street=false;
    leaveProfile();
    focus.set(131,12,20);camera.position.set(60,14,140);
    camera.lookAt(focus);
  }
  const words={
    en:['Skopje','A flight along the Vardar, from Macedonia Square to the walls of Kale.','Begin flight','Explore','Resume flight','Sound','City in miniature','North Macedonia','Data & credits','Drag to orbit · Scroll to zoom'],
    mk:['Скопје','Лет по Вардар, од плоштадот Македонија до ѕидините на Кале.','Започни лет','Истражи','Продолжи','Звук','Град во минијатура','Северна Македонија','Податоци и извори','Повлечи за вртење · Лизгај за зумирање']
  };
  function sync(){
    const w=words[lang], index=Math.min(4,Math.round(elapsed/45*4));
    document.documentElement.lang=lang;
    document.body.dataset.mode=mode;
    $('#title').textContent=w[0];$('#dek').textContent=w[1];
    $('#start').textContent=w[2]+'  →';$('#free').textContent=mode==='free'?w[4]:w[3];
    $('#lang').textContent=lang==='en'?'МК':'EN';
    $('#kicker').textContent=w[6];$('#country').textContent=w[7];$('#credits').textContent=w[8];
    $('#hint').textContent=w[9];$('#audio').textContent='♫  '+w[5]+' '+(sound?'●':'○');
    $('#play').textContent=playing?'Ⅱ':'▶';
    $('#stop-title').textContent=stops[index][lang==='en'?1:2];
    if(bridgeDetail==='museum-bridge')$('#stop-title').textContent=lang==='en'?'Bridge of Civilizations':'Мост на цивилизациите';
    const bridgeLinks=$('#bridge-links');bridgeLinks.hidden=mode!=='tour'||(index!==1&&index!==2);
    const captions=lang==='en'?['Museum bridge','Stone walkway','Arches','Side view']:['Музејски мост','Камен мост','Лакови','Страничен поглед'];
    Array.from(bridgeLinks.children).forEach((a,i)=>{a.textContent=captions[i]});
    $('#lane').hidden=mode!=='tour'||index!==3;
    $('#lane').textContent=street?(lang==='en'?'See from above':'Поглед одозгора'):(lang==='en'?'Enter Kujundžiska':'Влези на Кујунџиска');
    if(street)$('#stop-title').textContent=lang==='en'?'Kujundžiska':'Кујунџиска';
    $('#counter').textContent=String(index+1).padStart(2,'0')+' / 05';
    $('#clock').textContent='0:'+String(Math.floor(elapsed)).padStart(2,'0')+' / 0:45';
    $('#progress').value=elapsed;
  }
  function pose(){
    bridgeDetail='';
    street=false;
    leaveProfile();
    const u=elapsed/45;
    camera.position.copy(path.getPoint(u));focus.copy(target.getPoint(u));camera.lookAt(focus);
  }
  function play(){
    if(elapsed>=45)elapsed=0;
    mode='tour';playing=true;pose();sync();
  }
  $('#start').onclick=play;
  $('#lane').onclick=()=>{if(street){pose();sync()}else enterLane()};
  $('#play').onclick=()=>{if(playing){playing=false;sync()}else play()};
  $('#progress').oninput=e=>{elapsed=Number(e.target.value);mode='tour';pose();sync()};
  $('#free').onclick=()=>{if(mode==='free')return play();leaveProfile();street=false;playing=false;mode='free';sync()};
  $('#lang').onclick=()=>{lang=lang==='en'?'mk':'en';if(sideView)showBridgeProfile();sync()};
  $('#home').onclick=()=>{mode='intro';playing=false;elapsed=0;focus.set(35,6,13);home();sync()};
  canvas.onpointerdown=e=>{if(mode==='free'){drag=[e.clientX,e.clientY];canvas.setPointerCapture(e.pointerId)}};
  canvas.onpointerup=canvas.onpointercancel=()=>drag=null;
  function orbit(dx,dy,zoom){
    const s=new THREE.Spherical().setFromVector3(camera.position.clone().sub(focus));
    s.theta-=dx*.005;s.phi=THREE.MathUtils.clamp(s.phi-dy*.004,.15,1.4);
    s.radius=THREE.MathUtils.clamp(s.radius*zoom,55,850);
    camera.position.setFromSpherical(s).add(focus);camera.lookAt(focus);
  }
  canvas.onpointermove=e=>{if(drag){orbit(e.clientX-drag[0],e.clientY-drag[1],1);drag=[e.clientX,e.clientY]}};
  canvas.onwheel=e=>{if(mode==='free'){e.preventDefault();orbit(0,0,Math.exp(e.deltaY*.001))}};
  addEventListener('resize',()=>{camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight);if(sideView)showBridgeProfile()});
  function frame(t){
    if(playing){elapsed=Math.min(45,elapsed+Math.max(0,(t-last)/1000));pose();if(elapsed===45)playing=false;sync()}
    last=t;if(!street)reflect(renderer,camera,t);renderer.render(scene,camera);requestAnimationFrame(frame);
  }
let ac,master,sound=false,timer;function pulse(){const now=ac.currentTime,beat=.24,seq=[0,2,4,7,4,2,0],scale=[146.83,164.81,196,220,246.94,293.66];for(let i=0;i<7;i++){const o=ac.createOscillator(),g=ac.createGain();o.type=i%3?'triangle':'sawtooth';o.frequency.value=scale[seq[i]%scale.length];g.gain.setValueAtTime(0,now+i*beat);g.gain.linearRampToValueAtTime(.055,now+i*beat+.02);g.gain.exponentialRampToValueAtTime(.001,now+i*beat+.2);o.connect(g).connect(master);o.start(now+i*beat);o.stop(now+i*beat+.22);if([0,2,4].includes(i)){const k=ac.createOscillator(),kg=ac.createGain();k.frequency.setValueAtTime(90,now+i*beat);k.frequency.exponentialRampToValueAtTime(42,now+i*beat+.12);kg.gain.setValueAtTime(.16,now+i*beat);kg.gain.exponentialRampToValueAtTime(.001,now+i*beat+.15);k.connect(kg).connect(master);k.start(now+i*beat);k.stop(now+i*beat+.16)}}}
  let drone;
  $('#audio').onclick=async()=>{
    if(!ac){ac=new AudioContext();master=ac.createGain();master.gain.value=.55;master.connect(ac.destination)}
    sound=!sound;
    if(sound){
      await ac.resume();
      drone=ac.createOscillator();const gain=ac.createGain();gain.gain.value=.035;
      drone.type='sawtooth';drone.frequency.value=73.42;drone.connect(gain).connect(master);drone.start();
      pulse();timer=setInterval(pulse,1680);
    }else{clearInterval(timer);drone?.stop();await ac.suspend()}
    sync();
  };
  home();
  const view=stops.findIndex(([key])=>key===new URLSearchParams(location.search).get('view'));
  if(view>=0){elapsed=view*45/(stops.length-1);mode='tour';pose()}
  const crossingView=new URLSearchParams(location.search).get('view');
  if(['museum-bridge','stone-walk'].includes(crossingView))showCrossing(crossingView);
  if(new URLSearchParams(location.search).get('view')==='bazaar')enterLane();
  if(new URLSearchParams(location.search).get('view')==='bridge-side'){
    elapsed=45/4;mode='tour';sideView=true;showBridgeProfile();
  }
  sync();document.body.classList.add('ready');requestAnimationFrame(frame);
  if(new URLSearchParams(location.search).has('tour'))play();
})().catch(err=>{document.querySelector('#loading').textContent='Could not load Skopje · '+err.message});
