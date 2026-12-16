// A metre-scale architectural model. X points east and Z points south.
function buildLandscape(scene, city, dem, land, satellite, bazaarData) {
  const T = THREE, pos = ([lat, lon]) => [(lon - 21.4322) * 82800, (41.9973 - lat) * 111100];
  const bounds = dem.bounds;
  const [west, north] = pos([bounds.north, bounds.west]);
  const [east, south] = pos([bounds.south, bounds.east]);
  const W = east-west, H = south-north;
  const project = p => p.map(pos);
  const features = land.features.map(f => ({...f, pts: project(f.p)}));
  const water = features.find(f => f.kind === 'water');
  function outline(points) {
    const path = new Path2D();
    points.forEach(([x,z], i) => i ? path.lineTo(x,z) : path.moveTo(x,z));
    return path;
  }
  const map = document.createElement('canvas');
  map.width = map.height = 2048;
  const pen = map.getContext('2d');
  const wet = outline(water.pts);
  const mask=document.createElement('canvas').getContext('2d');
  const isWet=(x,z)=>mask.isPointInPath(wet,x,z);
  function ground(x,z) {
    const u = Math.max(0,Math.min(dem.cols-1.001,(x-west)/W*(dem.cols-1)));
    const v = Math.max(0,Math.min(dem.rows-1.001,(z-north)/H*(dem.rows-1)));
    const i=Math.floor(u), j=Math.floor(v), a=u-i,b=v-j, row=dem.values;
    const m=(row[j][i]*(1-a)+row[j][i+1]*a)*(1-b)+(row[j+1][i]*(1-a)+row[j+1][i+1]*a)*b;
    const ridge=1-T.MathUtils.smoothstep(Math.hypot((x-108)/265,(z+390)/205),.7,1.35);
    const s=(x-5)*.74055-(z-94)*.672,lateral=(x-5)*.672+(z-94)*.74055;
    const smooth=T.MathUtils.smoothstep;
    const square=3.45*smooth(s,-110,-60)*(1-smooth(s,2,25))*(1-smooth(Math.abs(lateral),43,87));
    const northQuay=2.55*smooth(s,130,157)*(1-smooth(s,225,260))*(1-smooth(Math.abs(lateral),49,95));
    return Math.max(0,m-246)*(.42+.58*ridge)+square+northQuay;
  }
  pen.setTransform(map.width/W,0,0,map.height/H,-west*map.width/W,-north*map.height/H);
  pen.fillStyle='#ada99e'; pen.fillRect(west,north,W,H);
  pen.globalAlpha=.32;pen.drawImage(satellite,(21.345-21.4322)*82800,(41.9973-42.057)*111100,.174*82800,.119*111100);pen.globalAlpha=1;
  const greens=features.filter(f=>f.kind==='green');
  function fill(points,colour) {pen.fillStyle=colour;pen.fill(outline(points))}
  for(const f of greens) fill(f.pts,'#859266');
  const fort=features.find(f=>f.kind==='fort');
  const fortPath=fort&&outline(fort.pts);
  if(fort){
    pen.save();pen.globalAlpha=.62;fill(fort.pts,'#98936e');pen.restore();
  }
  for(const f of features.filter(f=>f.kind==='plaza')) fill(f.pts,'#c8c3b9');
  let seed=8701;
  function rand(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
  // Patchy dry grass and exposed rock on the steep southern face of Kale.
  function slope(x,z){return (ground(x,z-2)-ground(x,z+2))*.25}
  for(let i=0;i<12500;i++){
    const x=-33+rand()*285,z=-345+rand()*102,steep=slope(x,z);
    if(steep<.13)continue;
    pen.fillStyle=steep>.40?(i%3?'#9b9883':'#c0b9a1'):(i%2?'#90935d':'#acaa77');
    pen.globalAlpha=.18+rand()*.36;
    pen.beginPath();pen.ellipse(x,z,.8+rand()*3,.4+rand(),-.3+rand()*.6,0,2*Math.PI);pen.fill();
  }
  pen.globalAlpha=1;
  for(const road of city.roads){
    if(road.p.length<2)continue;
    pen.lineWidth=({primary:13,secondary:10,tertiary:8,residential:6,service:4,footway:2.4})[road.k]||3;
    pen.strokeStyle=/primary|secondary|tertiary|residential/.test(road.k)?'#747879':'#c0bbb3';
    pen.lineJoin='round';pen.stroke(outline(project(road.p)));
  }
  // Contact shadows keep the small buildings legible even on integrated GPUs.
  for(const b of city.buildings){
    pen.save();pen.translate(-2,2);fill(project(b.p),'rgba(85,78,54,.25)');pen.restore();
  }
  pen.strokeStyle='#deceb0';pen.lineWidth=9;pen.stroke(wet);
  pen.fillStyle='#418d8a';pen.fill(wet);
  pen.save();pen.clip(wet);
  for(let i=0;i<85000;i++){
    const x=west+rand()*W,z=north+rand()*H;
    pen.fillStyle=i%3?'rgba(205,237,219,.24)':'rgba(14,80,77,.22)';
    pen.fillRect(x,z,1+rand()*6,.45+rand()*.5);
  }
  pen.restore();
  const texture=new T.CanvasTexture(map);texture.colorSpace=T.SRGBColorSpace;texture.anisotropy=8;
  const terrain=new T.PlaneGeometry(W,H,240,216);terrain.rotateX(-Math.PI/2);terrain.translate((west+east)/2,0,(north+south)/2);
  const coords=terrain.attributes.position;
  pen.save();pen.resetTransform();
  for(let i=0;i<coords.count;i++){
    const x=coords.getX(i),z=coords.getZ(i);
    coords.setY(i,pen.isPointInPath(wet,x,z)?-4:ground(x,z));
  }
  pen.restore();
  terrain.computeVertexNormals();
  function terrainY(x,z){
    const gx=T.MathUtils.clamp((x-west)/W*240,0,239.999999);
    const gz=T.MathUtils.clamp((z-north)/H*216,0,215.999999);
    const i=Math.floor(gx),j=Math.floor(gz),u=gx-i,v=gz-j,k=j*241+i;
    const a=coords.getY(k),b=coords.getY(k+1),c=coords.getY(k+241),d=coords.getY(k+242);
    return u+v<=1?a+u*(b-a)+v*(c-a):d+(1-u)*(c-d)+(1-v)*(b-d);
  }
  const paving=new T.MeshStandardMaterial({map:texture,roughness:1});
  paving.onBeforeCompile=shader=>{
    shader.vertexShader='varying vec3 pavementPos;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\npavementPos=position;');
    shader.fragmentShader='varying vec3 pavementPos;\n'+shader.fragmentShader.replace('#include <map_fragment>',`
      #include <map_fragment>
      vec2 meters=pavementPos.xz;
      vec2 slab=vec2(meters.x/1.3+mod(floor(meters.y/.75),2.)*.5,meters.y/.75);
      vec2 edges=min(fract(slab),1.-fract(slab));
      float joint=min(edges.x,edges.y);
      float stoneNoise=fract(sin(dot(floor(slab),vec2(17.13,83.54)))*43758.54);
      float fade=1.-smoothstep(.1,.48,max(fwidth(slab.x),fwidth(slab.y)));
      float urban=smoothstep(-.035,.01,diffuseColor.r-diffuseColor.g);
      diffuseColor.rgb*=1.+urban*fade*(-.16*(1.-smoothstep(.0,.035,joint))+.13*(stoneNoise-.5));
    `);
  };
  const base=new T.Mesh(terrain,paving);base.name='Central terrain';base.receiveShadow=true;scene.add(base);
  const buckets=new Map();
  function batch(geo,colour){
    if(geo.index)geo=geo.toNonIndexed();
    const p=geo.attributes.position.array,n=geo.attributes.normal.array;
    let bucket=buckets.get(colour);
    if(!bucket){bucket={p:[],n:[]};buckets.set(colour,bucket)}
    for(let k=0;k<p.length;k++){bucket.p.push(p[k]);bucket.n.push(n[k])}
    geo.dispose();
  }
  function box(x,y,z,w,h,d,colour,angle=0){
    const g=new T.BoxGeometry(w,h,d);g.rotateY(angle);g.translate(x,y,z);batch(g,colour);
  }
  function polygon(pts,height,y,colour){
    const shape=new T.Shape(pts.map(([x,z])=>new T.Vector2(x,-z)));
    const g=new T.ExtrudeGeometry(shape,{depth:height,bevelEnabled:false});g.rotateX(-Math.PI/2);g.translate(0,y,0);batch(g,colour);
  }
  museumFrontage(batch,ground);
  const market=makeBazaar(scene,bazaarData,ground,terrainY,batch,box,polygon);
  const roofs=['#a5573f','#a76549','#93503a','#bd7859','#96958d','#747d80'];
  const walls=['#e3dcd2','#dfd6c7','#c6bcb0','#dac7af'];
  const fortTowers=new Set(features.filter(f=>f.kind==='fortTower').map(f=>String(f.id)));
  for(const b of city.buildings){
    const pts=project(b.p).slice(0,-1);
    if(pts.length<3 || !pts.every(([x,z])=>x>west-25&&x<east+25&&z>north-25&&z<south+25))continue;
    if(fortTowers.has(String(b.id))||['229930502','1562150984','1562150985'].includes(b.id))continue;
    if(market.build(b,pts))continue;
    const cx=pts.reduce((sum,p)=>sum+p[0],0)/pts.length,cz=pts.reduce((sum,p)=>sum+p[1],0)/pts.length;
    if(fortPath&&mask.isPointInPath(fortPath,cx,cz)){
      const floor=Math.min(...pts.map(p=>ground(...p)))-.8;
      const ruin=['1563560870','1563788391','1213902417'].includes(String(b.id));
      const roof=ground(cx,cz)+(ruin?.9:3.15);
      polygon(pts,Math.max(.3,roof-floor),floor,'#ad9c80');
      if(!ruin)polygon(pts,.32,roof,'#847e6d');
      continue;
    }
    const mosque=['172178304','442934201','295526113','44026574','44038732','172171547'].includes(b.id);
    const bazaar=b.p[0][0]>41.9985 && b.p[0][1]>21.4336;
    const h=mosque?11:Math.min(65,b.h||9.6);
    const heights=pts.map(([x,z])=>ground(x,z)),floor=Math.min(...heights)-.6, top=Math.max(...heights)+h;
    polygon(pts,top-floor,floor,walls[Number(b.id)%walls.length]);
    const roofColour=roofs[Number(b.id)%(bazaar?4:roofs.length)];
    polygon(pts,.85,top,roofColour);
    // Four-sided short buildings get shallow hip roofs, including the dense bazaar blocks.
    if(pts.length===4 && h<16 && !mosque){
      const centre=pts.reduce((p,q)=>[p[0]+q[0]/4,p[1]+q[1]/4],[0,0]);
      const edges=pts.map((p,i)=>Math.hypot(p[0]-pts[(i+1)%4][0],p[1]-pts[(i+1)%4][1]));
      const width=Math.min(...edges),length=Math.max(...edges),idx=edges.indexOf(length);
      if(width>3 && length<52){
        const a=pts[idx],b=pts[(idx+1)%4],ux=(b[0]-a[0])/length,uz=(b[1]-a[1])/length;
        const ridge=pts.map(p=>{
          const side=Math.sign((p[0]-centre[0])*ux+(p[1]-centre[1])*uz);
          const t=side*Math.max(.05,(length-width)*.45);
          return [centre[0]+ux*t,top+1+Math.min(4,width*.23),centre[1]+uz*t];
        });
        const vertices=[];
        for(let k=0;k<4;k++){
          const next=(k+1)%4,P=[pts[k][0],top+.86,pts[k][1]],Q=[pts[next][0],top+.86,pts[next][1]];
          for(const tri of [[P,Q,ridge[next]],[P,ridge[next],ridge[k]]]){
            const [a,b,c]=tri;
            if((b[2]-a[2])*(c[0]-a[0])-(b[0]-a[0])*(c[2]-a[2])<0)tri.reverse();
            vertices.push(...tri.flat());
          }
        }
        const roof=new T.BufferGeometry();roof.setAttribute('position',new T.Float32BufferAttribute(vertices,3));roof.computeVertexNormals();batch(roof,roofColour);
      }
    }
    if(mosque)ottomanRoof(b.id,pts,top+.9,batch);
    // Detailed façades only in the tour district.
    if(Math.hypot(pts[0][0]-50,pts[0][1])>570)continue;
    const winding=Math.sign(pts.reduce((a,[x,z],i)=>{const q=pts[(i+1)%pts.length];return a+x*q[1]-q[0]*z},0));
    for(let i=0;i<pts.length;i++){
      const [x,z]=pts[i],[X,Z]=pts[(i+1)%pts.length],dx=X-x,dz=Z-z,len=Math.hypot(dx,dz);
      if(len<5||len>175)continue;
      const ux=dx/len,uz=dz/len,angle=-Math.atan2(dz,dx);
      const count=Math.floor(len/5.6);
      for(let j=0;j<count;j++){
        const f=(j+.5)/count,wx=x+dx*f+winding*uz*.16,wz=z+dz*f-winding*ux*.16;
        if(bazaar&&h<13&&len>7){
          box(wx,top-h+2,wz,3.9,2.7,.3,'#534c43',angle);
          box(wx+winding*uz*.85,top-h+3.7,wz-winding*ux*.85,4.1,.27,1.8,['#8f513e','#aaa18a','#757f6c'][j%3],angle);
        }
        if(h>16 && j%3===1)for(let y=top-3;y>top-h+3;y-=3.6)box(wx,y,wz,3.4,.4,1.6,'#cfc8b9',angle);
      }
    }
  }
  function span(a,b,w,h,y,colour,offset=0){
    const dx=b[0]-a[0],dz=b[1]-a[1],l=Math.hypot(dx,dz);
    box((a[0]+b[0])/2-dz/l*offset,y,(a[1]+b[1])/2+dx/l*offset,l,h,w,colour,-Math.atan2(dz,dx));
  }
  function pedestrian(x,y,z){
    const shirt=['#344b62','#8c5341','#a29d87','#606b59','#3e4652'][Math.floor(rand()*5)];
    for(const dx of [-.105,.105])box(x+dx,y+.42,z,.15,.84,.2,'#464748');
    const coat=new T.CapsuleGeometry(.205,.39,2,7);coat.scale(1,1,.78);coat.translate(x,y+1.14,z);batch(coat,shirt);
    const head=new T.SphereGeometry(.145,8,6);head.scale(.88,1.12,.9);head.translate(x,y+1.7,z);batch(head,'#b68e73');
    for(const s of [-1,1]){
      const arm=new T.CapsuleGeometry(.071,.39,2,5);arm.rotateZ(s*.12);arm.translate(x+s*.225,y+1.13,z);batch(arm,shirt);
    }
    const hair=new T.SphereGeometry(.15,9,6,0,Math.PI*2,0,1.48);hair.scale(.89,.83,.91);hair.translate(x,y+1.75,z);batch(hair,'#584b42');
  }
  scene.userData.bridgeContacts=buildCrossings(features,terrainY,isWet,batch,box,pedestrian);
  buildSquareQuay(terrainY,batch,box,city.roads,project);
  market.finish();
  for(const [x,z] of [[392.7,-408.2],[393.5,-409.4],[396.5,-422],[384.2,-390],[420,-466],[386.8,-399.2]])pedestrian(x,terrainY(x,z)+.065,z);
  buildKale(features,ground,batch,box,polygon);
  for(let i=0;i<3900;i++){
    const x=-23+rand()*261,z=-331+rand()*82,steep=slope(x,z);
    if(steep<.22||Math.sin(x*.13+z*.08)+Math.cos(x*.04-z*.15)<-.65)continue;
    const scale=.4+rand()**2*1.9;
    const g=new T.IcosahedronGeometry(1,0);
    g.scale(scale*(1.5+rand()),scale*.63,scale*.81);g.rotateY(rand()*2.5);
    g.translate(x,terrainY(x,z)-scale*.15,z);
    batch(g,steep>.40?['#a6a18c','#948f7c','#bab49e'][i%3]:['#747951','#858953','#8b8866'][i%3]);
  }
  const canopies=[];
  function tree(x,z){
    const y=ground(x,z),h=4+rand()*4;
    box(x,y+h*.4,z,.68,h*.8,.68,'#75654b');
    canopies.push([x,y+h*.94,z,h*1.24,h*1.37,rand()*6.28]);
  }
  land.trees.map(pos).forEach(([x,z])=>tree(x,z));
  for(const park of greens){
    const pts=park.pts,path=outline(pts),xs=pts.map(p=>p[0]),zs=pts.map(p=>p[1]);
    const xmin=Math.max(west,Math.min(...xs)),zmin=Math.max(north,Math.min(...zs));
    const xmax=Math.min(east,Math.max(...xs)),zmax=Math.min(south,Math.max(...zs));
    pen.save();pen.resetTransform();
    for(let x=xmin;x<xmax;x+=14)for(let z=zmin;z<zmax;z+=14){
      const X=x+rand()*12,Z=z+rand()*12;
      if(rand()<.6&&pen.isPointInPath(path,X,Z)&&!pen.isPointInPath(wet,X,Z))tree(X,Z);
    }pen.restore();
  }
  plantCrowns(scene,canopies);
  // A bronze equestrian miniature above the circular fountain.
  const [sx,sz]=pos([41.99612,21.43170]),sy=ground(sx,sz);
  function drum(r,h,y,c){const g=new T.CylinderGeometry(r,r,h,48);g.translate(sx,sy+y,sz);batch(g,c)}
  drum(14,1,1,'#d7c9ad');drum(12,.5,1.7,'#72a3a0');drum(4,2,2.8,'#ddd0b4');drum(2.2,10,8.2,'#c3b190');
  function bronze(dx,dy,dz,a,b,c,tilt=0){
    const g=new T.IcosahedronGeometry(1,1);g.scale(a,b,c);g.rotateZ(tilt);g.translate(sx+dx,sy+dy,sz+dz);batch(g,'#52685c');
  }
  bronze(0,16,0,3.2,1.5,1.1,.1);bronze(2.3,17.6,0,1,2,.8,-.45);bronze(3.3,18.9,0,1.15,.6,.62);
  bronze(-.5,18.3,0,.7,1.45,.65);bronze(-.45,20,0,.52,.55,.5);
  for(const x of [-1.7,1.4])for(const z of [-.55,.55])bronze(x,14.5,z,.36,1.65,.3,x*.2);
  for(let j=0;j<24;j++){
    const a=j*Math.PI/12,points=[];
    for(let k=0;k<=12;k++){
      const f=k/12,r=11.4-4.6*f;
      points.push(new T.Vector3(sx+r*Math.cos(a),sy+1.9+Math.sin(f*Math.PI)*(j%3===0?4.1:2.3),sz+r*Math.sin(a)));
    }
    batch(new T.TubeGeometry(new T.CatmullRomCurve3(points),12,.105,5,false),'#c4dfdd');
  }
  for(const h of [4.4,6.9,9.4,11.8,13.2])drum(2.4,.48,h,'#998b76');
  for(let j=0;j<8;j++){
    const a=j*Math.PI/4,x=9*Math.cos(a),z=9*Math.sin(a);
    bronze(x,3.4,z,1.1,.77,.8);bronze(x+.55,4.15,z,.65,.7,.62);
  }
  for(let i=0;i<32;i++){
    const a=rand()*Math.PI*2,r=16+rand()*17,x=sx+r*Math.cos(a),z=sz+r*.85*Math.sin(a);
    pedestrian(x,ground(x,z),z);
  }
  for(let i=1;i<water.pts.length;i++){
    const a=water.pts[i-1],b=water.pts[i];
    if([a,b].some(([x,z])=>Math.abs(x)>720||Math.abs(z)>690))continue;
    if(Math.hypot(a[0]-b[0],a[1]-b[1])<.2)continue;
    const y=(ground(...a)+ground(...b))/2;
    span(a,b,1.5,y+3,(y-1.8)/2,'#a99e88');
    span(a,b,1.9,.32,y+.55,'#c7c1ae');
  }
  for(const [colour,b] of buckets){
    const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(b.p,3));g.setAttribute('normal',new T.Float32BufferAttribute(b.n,3));
    let material=new T.MeshStandardMaterial({color:colour,roughness:1});
    if(['#c1a882','#ad9c80','#b49d77','#bda27c','#a99e88'].includes(colour))material=masonryMaterial(colour,g);
    if(walls.includes(colour))material=cityFacade(colour,g);
    if(['#cfbea3','#c9bda7'].includes(colour))material=masonryMaterial(colour,g);
    if(['#d2c5af','#d9d6c9','#d3cec1'].includes(colour))material=bridgePaving(colour,g);
    if(['#534d3d','#4c5347','#6c6652'].includes(colour)){material.metalness=.47;material.roughness=.57}
    if(['#cfbea3','#8f8576','#bdaf98','#d3c5ae','#c4b6a0','#bbaf9c','#c9bda7','#d2c5af','#d9d6c9','#e6e1d5','#f1eee2','#534d3d','#4c5347'].includes(colour))material.side=T.DoubleSide;
    if(['#a45338','#ae6245','#934c37','#ae6e4c'].includes(colour))material=bazaarRoofMaterial(colour,g);
    if(['#777979','#cfc3ab','#c1a882','#b4ab97','#dfd4bd','#c3b69e','#dfdbc1','#baac94','#c7baa2','#9b917e'].includes(colour))material.side=T.DoubleSide;
    const mesh=new T.Mesh(g,material);mesh.name=colour;mesh.castShadow=true;mesh.receiveShadow=true;scene.add(mesh);
  }
  return {water:water.pts,square:[sx,sz],bridge:pos([41.99708,21.43320]),museum:pos([41.99679,21.43446]),bazaar:[404,-427],kale:[84,-291],laneEye:[408,terrainY(408,-442)+2.05,-442],laneTarget:[392,terrainY(392,-411)+2.15,-411]};
}
