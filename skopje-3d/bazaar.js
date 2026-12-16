// Original painted shop displays and paving. Coordinates in bazaar.json use
// the same local metre grid as the rest of the city.
function makeBazaar(scene,data,ground,terrainY,batch,box,polygon){
  const T=THREE,display=[],uv=[],TILE=512,H=256;
  let seed=78431;
  const rand=()=>((seed=(Math.imul(1664525,seed)+1013904223)>>>0)/4294967296);
  function canvas(w,h){const c=document.createElement('canvas');c.width=w;c.height=h;return c}
  function texture(c){const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;return t}
  const atlas=canvas(2048,2048),ctx=atlas.getContext('2d');
  const trades=['ЗЛАТАРА','БАКАР','ТЕКСТИЛ','ПЕКАРНИЦА','СУВЕНИРИ','ОБУВКИ','ЧАЈ','КОЖА'];
  function rect(c,x,y,w,h){ctx.fillStyle=c;ctx.fillRect(x,y,w,h)}
  function oval(c,x,y,rx,ry){ctx.fillStyle=c;ctx.beginPath();ctx.ellipse(x,y,rx,ry,0,0,Math.PI*2);ctx.fill()}
  for(let k=0;k<32;k++){
    const kind=k%8,wood=['#463729','#815438','#3a3933','#634337'][k>>3];
    ctx.save();ctx.translate(k%4*TILE,Math.floor(k/4)*H);
    rect(wood,0,0,TILE,H);
    for(let i=0;i<700;i++)rect(rand()<.5?'#ffffff10':'#170d0618',rand()*512,rand()*256,8+rand()*32,.8);
    rect(['#282b26','#795a3f','#bcb391','#752f29'][k>>3],6,5,500,34);rect('#ad9365',9,7,494,1);rect('#ad9365',9,37,494,1);
    ctx.textAlign='center';ctx.font=(k%3===0?'italic ':'')+'20px Georgia';ctx.fillStyle=k>>3===2?'#3f392d':'#f1dfb9';ctx.fillText(trades[kind],256,29);
    const door=k%3===0?19:194;
    for(const [left,right] of (door===19?[[107,494]]:[[11,185],[289,500]])){
      const grad=ctx.createLinearGradient(0,47,0,218);grad.addColorStop(0,'#404843');grad.addColorStop(.4,'#55453b');grad.addColorStop(1,'#b18764');
      rect(grad,left,46,right-left,169);
      for(let j=0;j<6;j++){const x=left+(j+.5)*(right-left)/6;const glow=ctx.createRadialGradient(x,58,1,x,63,32);glow.addColorStop(0,'#ffedb480');glow.addColorStop(1,'#ffe0a200');rect(glow,x-32,48,64,52)}
      for(let row=0;row<2;row++){
        const count=Math.max(2,Math.floor((right-left)/39)),cw=(right-left)/count,base=126+row*70;
        for(let j=0;j<count;j++){
          const x=left+(j+.5)*cw,dy=rand()*5;
          if(kind===0){
            if((j+row+k)%4===1){rect('#765e4d',x-16,base-9,32,7);for(let t=0;t<3;t++){ctx.strokeStyle=t%2?'#e5d19e':'#cda85b';ctx.lineWidth=1.8;ctx.beginPath();ctx.ellipse(x-9+t*9,base-11,4,5,.2,0,Math.PI*2);ctx.stroke()}continue}
            ctx.fillStyle=['#f3e6cc','#e5dac7','#393432'][j%3];ctx.beginPath();ctx.moveTo(x-5,base-32-dy);ctx.lineTo(x+5,base-32-dy);ctx.lineTo(x+7,base-21);ctx.lineTo(x+14,base-16);ctx.lineTo(x+10,base-2);ctx.lineTo(x-11,base-2);ctx.lineTo(x-14,base-16);ctx.lineTo(x-6,base-22);ctx.fill();
            ctx.strokeStyle='#cba14f';ctx.lineWidth=1.7;ctx.beginPath();ctx.moveTo(x-6,base-23);ctx.quadraticCurveTo(x,base+1,x+6,base-23);ctx.stroke();oval('#dfb64d',x,base-11,1.8,2.5);
          }else if(kind===1||kind===6){
            oval('#493224',x,base-3,14,3);oval(kind===1?'#ba7844':'#c0a079',x,base-12,11,10);rect('#d19e6d',x-7,base-22,14,3);oval('#e7b78c',x-4,base-15,2,4);
          }else if(kind===2||kind===7){
            const c=['#a64839','#405761','#d7b78b','#b79352','#53694e'][j%5];
            for(let t=0;t<5;t++)rect(t%2?c:'#b5a084',x-14+rand()*3,base-5*t-5,27,4);
          }else if(kind===3){oval('#bc883c',x,base-9,15,7);for(let t=0;t<3;t++)rect('#e6be70',x-9+t*7,base-14,2,6)}
          else{oval(kind===5?'#473125':'#89855f',x,base-8,14,6);oval('#ac8867',x-4,base-11,6,2)}
        }
        rect('#3b2c22',left,base,right-left,4);rect('#ba966b',left,base,right-left,1);
      }
      ctx.save();ctx.beginPath();ctx.rect(left,47,right-left,168);ctx.clip();
      for(let j=0;j<4;j++){ctx.fillStyle='#c6dae022';ctx.beginPath();const x=left+rand()*(right-left);ctx.moveTo(x,48);ctx.lineTo(x+18,48);ctx.lineTo(x-45,212);ctx.lineTo(x-68,212);ctx.fill()}
      ctx.restore();rect('#d0b998',left,48,right-left,2);
      for(let x=left+90;x<right-8;x+=99)rect(wood,x,46,4,172);
    }
    rect('#2b241e',door,44,84,207);rect(wood,door+4,47,76,198);rect('#354748',door+10,54,64,140);
    rect('#91a4a038',door+12,60,58,49);rect(wood,door+39,54,3,141);rect(wood,door+9,105,65,4);
    rect('#cfb780',door+65,145,3,19);rect('#362c24',door+10,202,63,34);
    for(const x of [12,112,305,402]){if(x<door-65||x>door+80){rect('#392b2385',x,224,79,24);rect(wood,x+2,226,75,20)}}
    ctx.restore();
  }
  const shopMap=texture(atlas);
  function surface(vertices,texcoords,material){
    if(!vertices.length)return;
    const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(vertices,3));g.setAttribute('uv',new T.Float32BufferAttribute(texcoords,2));g.computeVertexNormals();
    const mesh=new T.Mesh(g,material);mesh.receiveShadow=true;scene.add(mesh);
  }
  const stones=canvas(512,512),pen=stones.getContext('2d');
  pen.fillStyle='#77736a';pen.fillRect(0,0,512,512);
  for(let j=0;j<14;j++){
    let x=-64*(j%2);
    while(x<512){
      const w=36+Math.floor(rand()*69),y=j*512/14,grey=149+Math.floor(rand()*35);
      pen.fillStyle='rgb('+[grey+6,grey+3,grey-2]+')';pen.beginPath();
      pen.roundRect(x+.6,y+1,w-1.7,512/14-2,[2.3,1.1,3,1.3]);pen.fill();
      for(let n=0;n<220;n++){pen.fillStyle=rand()<.5?'#5c585620':'#fffae827';pen.fillRect(x+rand()*w,y+rand()*35,1+rand()*3,1)}
      x+=w;
    }
  }
  const stoneMap=texture(stones);stoneMap.wrapS=stoneMap.wrapT=T.RepeatWrapping;
  const paving=[],stoneUV=[];
  for(const tri of data.paving){
    const [a,b,c]=tri;
    for(const [x,z] of ((b[0]-a[0])*(c[1]-a[1])>(b[1]-a[1])*(c[0]-a[0])?[c,b,a]:tri)){
      paving.push(x,terrainY(x,z)+.045,z);stoneUV.push((x*.86-z*.51)/3.8,(x*.51+z*.86)/3.8);
    }
  }
  surface(paving,stoneUV,new T.MeshStandardMaterial({map:stoneMap,bumpMap:stoneMap,bumpScale:.04,roughness:.92,polygonOffset:true,polygonOffsetFactor:-2}));
  function buildShop(b,pts,entry){
    const id=Number(b.id),two=id%5!==0,base=Math.max(...pts.map(p=>ground(...p)));
    const wallTop=base+(Number(entry.height)||Number(entry.levels)*3.2||(two?5.25:3.25)+(id%7)*.13);
    const bottom=Math.min(...pts.map(p=>ground(...p)))-.55;
    polygon(pts,wallTop-bottom,bottom,['#ded0ad','#d4bd97','#e4dbc5','#d7c7b8','#caa77e'][id%5]);
    // Fold the original footprint over a ridge. Split triangulated roof faces
    // at the ridge, preserving concave corners and the measured street line.
    const primary=entry.fronts.length?entry.fronts.reduce((a,b)=>a[4]>b[4]?a:b):[0,0,1,0];
    const [nx,nz]=primary.slice(2,4),ds=pts.map(([x,z])=>x*nx+z*nz),lo=Math.min(...ds),hi=Math.max(...ds),ridge=(lo+hi)/2;
    const fall=Math.min(.34,4/Math.max(1,(hi-lo)*.5)),roofY=(x,z)=>wallTop+.21+fall*((hi-lo)*.5-Math.abs(x*nx+z*nz-ridge));
    const roof=[],tiled=['#a45338','#ae6245','#934c37','#ae6e4c'];
    for(const ids of T.ShapeUtils.triangulateShape(pts.map(([x,z])=>new T.Vector2(x,z)),[])){
      for(const side of [-1,1]){
        const poly=[];
        for(let j=0;j<3;j++){
          const a=pts[ids[j]],b=pts[ids[(j+1)%3]],A=(a[0]*nx+a[1]*nz-ridge)*side,B=(b[0]*nx+b[1]*nz-ridge)*side;
          if(A>=0)poly.push(a);
          if((A<0)!==(B<0)){const t=A/(A-B);poly.push([a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t])}
        }
        for(let j=1;j<poly.length-1;j++)for(const [x,z] of [poly[0],poly[j+1],poly[j]])roof.push(x,roofY(x,z),z);
      }
    }
    const tile=tiled[id%4];
    for(let j=0;j<pts.length;j++){
      const a=pts[j],b=pts[(j+1)%pts.length],m=[(a[0]+b[0])/2,(a[1]+b[1])/2];
      const cross=(a[0]*nx+a[1]*nz-ridge)*(b[0]*nx+b[1]*nz-ridge)<0;
      if(cross){const t=(ridge-a[0]*nx-a[1]*nz)/((b[0]-a[0])*nx+(b[1]-a[1])*nz);m[0]=a[0]+t*(b[0]-a[0]);m[1]=a[1]+t*(b[1]-a[1])}
      for(const [p,q] of [[a,m],[m,b]])roof.push(p[0],wallTop,p[1],q[0],wallTop,q[1],q[0],roofY(...q),q[1],p[0],wallTop,p[1],q[0],roofY(...q),q[1],p[0],roofY(...p),p[1]);
    }
    const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(roof,3));g.computeVertexNormals();batch(g,tile);
    entry.fronts.forEach(([x,z,nx,nz,w,tag,gap],i)=>{
      const rot=Math.atan2(nx,nz),floor=terrainY(x,z)+.09,ww=w-.12;
      const loc=(u,y,v)=>[x+nz*u+nx*v,y,z-nx*u+nz*v];
      const detail=(u,y,v,W,H,D,C)=>{const [X,Y,Z]=loc(u,y,v);box(X,Y,Z,W,H,D,C,rot)};
      const kinds={jewelry:0,clothes:2,bakery:3,confectionery:3,gift:4,shoes:5,coffee:6,bag:7};
      const kind=kinds[tag]??(id+i*3)%8,k=kind+8*((id+i)%4),h=Math.min(wallTop-floor-.25,2.85);
      for(const [u,v] of [[0,0],[1,0],[1,1],[0,0],[1,1],[0,1]]){
        display.push(...loc((u-.5)*ww,floor+v*h,.09));uv.push((k%4+.003+u*.994)/4,1-(Math.floor(k/4)+.997-v*.994)/8);
      }
      detail(0,floor+.04,.17,ww,.12,.39,'#a49b89');detail(0,floor+h+.05,.14,w,.15,.36,'#44382b');
      for(const off of [-.5,.5])detail(ww*off,floor+h/2,.1,.10,h,.18,'#58432f');
      if(wallTop-floor>4.6){
        const count=Math.max(1,Math.round(w/2.15));
        for(let j=0;j<count;j++){
        const u=w*((j+.5)/count-.5),y=wallTop-1.04,sw=Math.min(.90,w/count*.63);
          detail(u,y,.05,sw+.15,1.35,.16,'#a49580');detail(u,y,.14,sw,1.22,.06,'#4a514c');
          detail(u,y,.19,.047,1.22,.06,'#e2d6bd');detail(u,y+.12,.19,sw,.06,.06,'#e2d6bd');detail(u,y-.67,.16,sw+.25,.1,.28,'#d8c6a8');
        }
      }
      detail(0,wallTop-.04,.20,w,.17,.55,'#594532');
      if((i+id)%4!==0&&gap>2.1){
        const deep=Math.min(1.08,gap*.29),col=['#836747','#876353','#b6a88c','#777c6b','#8c4037'][(i+id)%5];
        const shade=new T.BoxGeometry(ww,.065,deep);shade.rotateX(.22);shade.rotateY(rot);shade.translate(...loc(0,floor+h-.05,deep*.5+.13));batch(shade,col);
        detail(0,floor+h-.22,deep+.10,ww,.16,.07,col);
      }
      if((i+id)%5===0&&gap>2.3){
        const u=ww*.35,y=floor+h+.43;
        detail(u,y+.25,.45,.055,.055,.87,'#383a32');
        detail(u,y,.69,.085,.40,.48,'#8c6f4a');detail(u,y,.69,.093,.31,.39,'#493f31');
        const emblem=new T.TorusGeometry(.088,.014,5,16);emblem.rotateY(rot+Math.PI/2);
        emblem.translate(...loc(u+.054,y,.69));batch(emblem,'#d5b56f');
      }
    });
  }
  function buildInn(inn){
    const v=ring=>ring.map(([x,z])=>new T.Vector2(x,-z));
    const shape=new T.Shape(v(inn.outer));shape.holes.push(new T.Path(v(inn.inner)));
    const bottom=Math.min(...inn.outer.map(p=>ground(...p)))-.5,top=Math.max(...inn.outer.map(p=>ground(...p)))+5.7;
    for(const [depth,y,col] of [[top-bottom,bottom,'#b39d7c'],[.42,top,'#a65d41']]){
      const g=new T.ExtrudeGeometry(shape,{depth,bevelEnabled:false});g.rotateX(-Math.PI/2);g.translate(0,y,0);batch(g,col);
    }
    for(let i=0;i<inn.inner.length;i++){
      const a=inn.inner[i],b=inn.inner[(i+1)%inn.inner.length],len=Math.hypot(a[0]-b[0],a[1]-b[1]),n=Math.round(len/3.1);
      for(let j=0;j<n;j++){const u=(j+.5)/n,x=a[0]+(b[0]-a[0])*u,z=a[1]+(b[1]-a[1])*u;
        box(x,top-2.6,z,len/n-.55,4.5,.20,'#524b40',-Math.atan2(b[1]-a[1],b[0]-a[0]));
      }
    }
  }
  data.inns.forEach(buildInn);
  function bedesten(pts){
    const top=Math.max(...pts.map(p=>ground(...p)))+4.7,base=Math.min(...pts.map(p=>ground(...p)))-.18;
    for(let i=0;i<pts.length;i++){
      const a=pts[i],b=pts[(i+1)%pts.length],dx=b[0]-a[0],dz=b[1]-a[1],w=Math.hypot(dx,dz),h=top-base;
      if(w<.1)continue;
      const shape=new T.Shape(),radius=Math.min(1.22,w*.22),mid=w/2,shoulder=2.5;
      shape.moveTo(0,0);shape.lineTo(mid-radius,0);shape.lineTo(mid-radius,shoulder);
      shape.absarc(mid,shoulder,radius,Math.PI,0,true);shape.lineTo(mid+radius,0);
      shape.lineTo(w,0);shape.lineTo(w,h);shape.lineTo(0,h);shape.closePath();
      const section=new T.ExtrudeGeometry(shape,{depth:.58,bevelEnabled:false});
      const rot=-Math.atan2(dz,dx);section.rotateY(rot);section.translate(a[0],base,a[1]);batch(section,'#bda27c');
      box((a[0]+b[0])*.5,top-.09,(a[1]+b[1])*.5,w,.25,.87,'#d5c8ad',rot);
    }
    polygon(pts,.28,top,'#8c8170');
  }
  function lamp(x,z){
    const y=terrainY(x,z);
    function part(g,dx,dy,col){g.translate(x+dx,y+dy,z);batch(g,col)}
    const iron='#343933';part(new T.CylinderGeometry(.07,.12,3.45,10),0,1.72,iron);part(new T.CylinderGeometry(.16,.24,.27,10),0,.12,iron);
    for(const s of [-1,1]){
      box(x+s*.30,y+3.1,z,.6,.07,.08,iron);
      part(new T.CylinderGeometry(.17,.095,.31,4),s*.58,3.35,'#eadbb9');
      part(new T.ConeGeometry(.25,.22,4),s*.58,3.6,iron);part(new T.CylinderGeometry(.13,.08,.09,4),s*.58,3.16,iron);
    }
  }
  function special(b,pts){
    if(b.id==='1559868985'){bedesten(pts);return true}
    if(b.id!=='180363121'&&b.id!=='1559869005')return false;
    const y=Math.max(...pts.map(p=>ground(...p)))+5.4,base=Math.min(...pts.map(p=>ground(...p)))-.4;
    polygon(pts,y-base,base,'#bba387');
    if(b.id==='1559869005'){ottomanRoof(b.id,pts,y,batch);return true}
    for(const [x,z,r] of [[408,-406,5.4],[428,-450,5.6],[417,-424,4.1],[426,-427,3.5],[421,-438,3.6],[432,-442,2.4],[414,-417,2.8]]){
      const drum=new T.CylinderGeometry(r,r,.85,24);drum.translate(x,y+.39,z);batch(drum,'#b09a80');
      const g=new T.SphereGeometry(r,24,10,0,Math.PI*2,0,Math.PI/2);g.scale(1,.69,1);g.translate(x,y+.78,z);batch(g,'#7f8480');
    }
    return true;
  }
  return {build(b,pts){
      if(special(b,pts))return true;
      const entry=data.blocks[b.id];if(!entry)return false;
      if(entry.parts)entry.parts.forEach((p,i)=>buildShop({id:Number(b.id)+i*17},p.outline,p));
      else buildShop(b,pts,entry);
      return true;
    },
    finish(){
      surface(display,uv,new T.MeshStandardMaterial({map:shopMap,emissiveMap:shopMap,emissive:0xffffff,emissiveIntensity:.26,roughness:.74,side:T.DoubleSide}));
      for(const p of [[386,-399],[405,-432],[420,-467],[449,-518],[365,-388]])lamp(...p);
      for(const [x,z] of [[392.3,-407],[402,-433],[421,-462],[381,-388]]){
        const y=terrainY(x,z);box(x,y+.27,z,.76,.49,.76,'#987c5b');
        for(let j=0;j<17;j++){
          const a=rand()*6.283,d=rand()*.29,g=new T.IcosahedronGeometry(.17+rand()*.10,1);
          g.translate(x+d*Math.cos(a),y+.57+rand()*.38,z+d*Math.sin(a));batch(g,['#677847','#869052','#55673a'][j%3]);
        }
      }
    }};
}

function bazaarRoofMaterial(colour,g){
  const T=THREE,p=g.attributes.position,n=g.attributes.normal,uv=[];
  for(let i=0;i<p.count;i++){
    const nx=n.getX(i),nz=n.getZ(i),length=Math.hypot(nx,nz)||1;
    uv.push((p.getX(i)*nz-p.getZ(i)*nx)/length/2.1,(p.getX(i)*nx+p.getZ(i)*nz)/length/2.1);
  }
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  const c=document.createElement('canvas');c.width=c.height=256;
  const pen=c.getContext('2d');
  for(let j=0;j<7;j++)for(let i=0;i<12;i++){
    const x=i*256/12,y=j*256/7,v=165+Math.sin(i*37+j*17)*17;
    const grad=pen.createLinearGradient(x,0,x+256/12,0);
    for(const [s,k] of [[0,.72],[.18,1.18],[.44,1.08],[.72,.94],[1,.79]])grad.addColorStop(s,'rgb('+[v*k+26,v*k+12,v*k]+')');
    pen.fillStyle=grad;pen.fillRect(x,y,256/12+1,256/7+1);pen.fillStyle='#53362560';pen.fillRect(x,y,256/12,1.5);
  }
  const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=8;tex.wrapS=tex.wrapT=T.RepeatWrapping;
  return new T.MeshStandardMaterial({color:colour,map:tex,bumpMap:tex,bumpScale:.032,roughness:.93,side:T.DoubleSide});
}
