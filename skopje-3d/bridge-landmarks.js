function bridgePaving(colour,g){
  const T=THREE,c=document.createElement('canvas');c.width=c.height=512;
  const ctx=c.getContext('2d');ctx.fillStyle='#958e82';ctx.fillRect(0,0,512,512);
  let seed=33;const noise=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
  for(let j=0;j<8;j++)for(let i=-1;i<5;i++){
    const x=i*128+(j%2)*64,y=j*64,t=197+Math.floor(noise()*26);
    ctx.fillStyle='rgb('+[t+3,t+2,t]+')';ctx.fillRect(x+.7,y+.8,126.7,62.7);
    for(let k=0;k<490;k++){ctx.fillStyle=noise()<.5?'#4b44321c':'#fffaf52c';ctx.fillRect(x+noise()*126,y+noise()*62,1+noise()*2,.75)}
  }
  const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;map.wrapS=map.wrapT=T.RepeatWrapping;map.anisotropy=8;
  const p=g.attributes.position,uv=[];
  for(let i=0;i<p.count;i++){const x=p.getX(i),z=p.getZ(i);uv.push((.741*x-.672*z)/4,(.672*x+.741*z)/4)}
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));return new T.MeshStandardMaterial({color:colour,map,bumpMap:map,bumpScale:.014,roughness:.94});
}

function buildSquareQuay(ground,batch,box,roads,project){
  const T=THREE,angle=Math.atan2(147,162),xAxis=Math.cos(angle),zAxis=-Math.sin(angle);
  function world(s,v){return [5+s*xAxis-v*zAxis,94+s*zAxis+v*xAxis]}
  function block(s,v,y,w,h,d,c){const [x,z]=world(s,v);box(x,y,z,w,h,d,c,angle)}
  function level(s,v){return ground(...world(s,v))}
  // Follow the mapped pedestrian quay, running path and the two cycle paths.
  // Keep the lower walk level with the land through the bridge openings.
  const widths={'908239098':4.8,'908239107':6,'411081958':6.5,'926880951':3,'1376886754':3};
  for(const road of roads){
    const width=widths[road.id];if(!width)continue;
    const pts=project(road.p),verts=[];
    for(let i=1;i<pts.length;i++){
      const a=pts[i-1],b=pts[i],dx=b[0]-a[0],dz=b[1]-a[1],len=Math.hypot(dx,dz);
      if(len<.08||Math.min(Math.hypot(a[0]-85,a[1]-23),Math.hypot(b[0]-85,b[1]-23))>165)continue;
      const n=Math.ceil(len/2),nx=-dz/len,nz=dx/len;
      function vertex(t,side){const x=a[0]+dx*t+nx*width*.5*side,z=a[1]+dz*t+nz*width*.5*side;return [x,ground(x,z)+.078,z]}
      for(let j=0;j<n;j++){
        const A=vertex(j/n,-1),B=vertex(j/n,1),C=vertex((j+1)/n,1),D=vertex((j+1)/n,-1);
        verts.push(...A,...B,...C,...A,...C,...D);
      }
    }
    if(verts.length){const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(verts,3));g.computeVertexNormals();batch(g,'#d3cec1')}
  }
  for(const sign of [-1,1]){
    const S=-6.3,V=sign*13.6,Y=level(S,V),bronze='#514f44';
    function place(g,s,v,h,c){g.rotateY(angle);const [x,z]=world(S+s,V+v);g.translate(x,Y+h,z);batch(g,c)}
    function solid(s,v,h,rx,ry,rz,tilt=0){
      const g=new T.SphereGeometry(1,14,10);g.scale(rx,ry,rz);g.rotateZ(tilt);place(g,s,v,h,bronze);
    }
    function stem(a,b,r,R){
      const A=new T.Vector3(...a),B=new T.Vector3(...b),delta=B.clone().sub(A);
      const g=new T.CylinderGeometry(R,r,delta.length(),10);
      g.applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),delta.normalize()));
      const m=A.lerp(B,.5);place(g,m.x,m.z,m.y,bronze);
    }
    for(const [y,rt,rb,h,c] of [[.20,1.68,1.82,.40,'#beaa96'],[.58,1.50,1.62,.36,'#bdac96'],[1.85,1.38,1.41,2.20,'#7d7773'],[3.14,1.51,1.42,.40,'#bcaa97'],[3.46,1.63,1.48,.26,'#c4b29b']])place(new T.CylinderGeometry(rt,rb,h,32),0,0,y,c);
    solid(0,0,4.99,1.04,.54,.41);solid(-.71,0,5.47,.29,.64,.30,-.42);solid(-1.02,0,5.84,.39,.24,.24,.15);
    for(const d of [-1,1]){
      place(new T.ConeGeometry(.09,.26,9),-.89,d*.11,6.08,bronze);
      for(const f of [-1,1]){const u=f*.68,k=u+(f<0?-.12:.19);
        stem([u,4.85,d*.23],[k,4.29,d*.27],.14,.095);stem([k,4.29,d*.27],[u+.08*d,3.64,d*.27],.09,.071);
        solid(u+.08*d-.025,d*.27,3.64,.12,.09,.105);
      }
      stem([.05,5.53,d*.16],[-.18,5.04,d*.41],.14,.095);stem([-.18,5.04,d*.41],[.07,4.66,d*.41],.10,.08);
      stem([-.02,6.04,d*.2],[-.22,5.77,d*.28],.086,.069);stem([-.22,5.77,d*.28],[-.49,5.8,d*.18],.069,.05);
    }
    solid(.11,0,5.82,.28,.46,.26);solid(.04,0,6.35,.145,.19,.15);solid(.91,0,4.75,.12,.55,.13,.22);
    solid(.20,0,5.74,.19,.49,.30,.16);
    // Broad stair flights descend beside the bridge to the lower riverside walk.
    for(let j=0;j<27;j++){
      const s=1+j*.83,far=s+.83,v=sign*18.8;
      const y=Math.max(level(s,v),level(far,v))+.13;
      block(s+.405,v,y-.43,.84,.86,30.6,'#d3cec1');
    }
    for(let j=0;j<3;j++){
      const s=-3.4-j*3.3,v=sign*5.4,y=level(s,v);
      block(s,v,y+.28,3.26,.61,1.32,'#c9bda7');
      block(s,v,y+.595,3.02,.08,1.10,'#687c51');
      for(let k=0;k<9;k++){
        const [x,z]=world(s-1.31+k*.33,v+Math.sin(k*7)*.22);
        const plant=new T.IcosahedronGeometry(.22+(k%3)*.03,1);plant.scale(1.03,.85,.9);plant.translate(x,y+.69,z);batch(plant,k%2?'#71844d':'#849058');
      }
    }
    for(const v of [9,24,39]){
      const V=sign*v,y=level(-6,V);block(-6,V,y+.50,.59,.13,2.15,'#706352');
      block(-6.26,V,y+.77,.10,.47,2.14,'#706352');
      for(const d of [-.7,.7])block(-6,V+d,y+.22,.37,.44,.075,'#484e47');
    }
  }
}

// The piers are registered to the widest points of the mapped stone spurs.
// Intermediate spans, vertical profiles and sculptural details are estimated.
function historicSpans({start,end,surface,point,quad,block}){
  const stations=[start,15,32,50.6,65.9,83.6,101.5,120.5,139,157,174,190,205,end];
  const center=.35,half=3.06,wall='#cfbea3',shade='#8f8576';
  for(let i=1;i<stations.length;i++){
    const a=stations[i-1],b=stations[i],middle=(a+b)/2;
    const breadth=i>=4&&i<=8?4.3:3.4;
    const radius=(b-a-breadth)*.5,peak=surface(middle)-1.12,spring=peak-radius;
    const vaulted=(angle,r,v)=>point(middle+r*Math.cos(angle),v,spring+r*Math.sin(angle));
    for(const sign of [-1,1]){
      const v=center+half*sign;
      for(const [s,t] of [[a,middle-radius],[middle+radius,b]]){
        quad(wall,point(s,v,-5),point(t,v,-5),point(t,v,surface(t)-.22),point(s,v,surface(s)-.22));
      }
    }
    for(let j=0;j<27;j++){
      const a0=Math.PI*j/27,a1=Math.PI*(j+1)/27;
      const s=middle+radius*Math.cos(a0),t=middle+radius*Math.cos(a1);
      for(const sign of [-1,1]){
        const v=center+half*sign,V=v+sign*.035;
        quad(wall,vaulted(a0,radius,v),vaulted(a1,radius,v),point(t,v,surface(t)-.22),point(s,v,surface(s)-.22));
        const joint=.004;
        quad(['#bdaf98','#d3c5ae','#c4b6a0'][j%3],vaulted(a0+joint,radius,V),vaulted(a1-joint,radius,V),vaulted(a1-joint,radius+.48,V),vaulted(a0+joint,radius+.48,V));
      }
      quad(shade,vaulted(a0,radius,center-half),vaulted(a1,radius,center-half),vaulted(a1,radius,center+half),vaulted(a0,radius,center+half));
    }
    // A vertical springing line joins the round vault to the pier below it.
    for(const s of [middle-radius,middle+radius])quad(shade,point(s,center-half,-5),point(s,center+half,-5),point(s,center+half,spring),point(s,center-half,spring));
  }
  for(const [s,r,reach] of [[50.6,2.3,2.15],[65.9,3.9,7.2],[83.6,4,7.45],[101.5,3.7,6.95],[120.5,2.25,2.15]]){
    for(const sign of [-1,1]){
      const e=center+half*sign,tip=e+sign*reach;
      const y=surface(s)-2.2;
      const corners=[[s-r,e],[s-r,e+sign*reach*.42],[s,tip],[s+r,e+sign*reach*.42],[s+r,e]];
      for(let j=1;j<corners.length;j++){
        const [A,B]=[corners[j-1],corners[j]],a=point(...A,-4.6),b=point(...B,-4.6),c=point(...B,y),d=point(...A,y);
        quad(wall,a,b,c,d);
        quad('#bbaf9c',d,c,point(s,e,y+.95),point(s,e,y+.95));
      }
    }
  }
  // The mihrab has a recessed pointed opening, shoulders, and stepped cap.
  const s=83.6,outer=center+4.65,y=surface(s),C='#cfbea3';
  block(s,outer+.18,y+1.95,3.12,3.9,.52,C);
  for(const side of [-1,1])block(s+side*1.22,outer-.20,y+1.7,.70,3.4,.72,C);
  const profile=[[-.91,2.37],[-.66,2.76],[-.32,3.03],[0,3.19],[.32,3.03],[.66,2.76],[.91,2.37]];
  for(let i=1;i<profile.length;i++){
    const [a,h]=profile[i-1],[b,H]=profile[i],v=outer-.56;
    quad(C,point(s+a,v,y+h),point(s+b,v,y+H),point(s+b,v,y+3.72),point(s+a,v,y+3.72));
    quad(shade,point(s+a,v,y+h),point(s+b,v,y+H),point(s+b,outer-.08,y+H),point(s+a,outer-.08,y+h));
  }
  block(s,outer-.14,y+3.83,3.33,.23,1.15,'#d8cbb3');
  block(s,outer-.14,y+4.05,2.94,.23,1.04,C);
  for(const ds of [-1.5,0,1.5])block(s+ds,center-3.72,y-.62,.53,1.25,1.72,C);
}

function museumCrossing({start,end,sides,surface,point,quad,block,batch}){
  const T=THREE,stone='#e6e1d5',trim='#f1eee2',bronze='#534d3d',light='#6c6652',iron='#454b41';
  function turned(s,v,y,profile,col,segments=14){
    const g=new T.LatheGeometry(profile.map(([r,h])=>new T.Vector2(r,h)),segments);
    g.translate(...point(s,v,y));batch(g,col);
  }
  function ball(s,v,y,rx,ry,rz,col){
    const g=new T.SphereGeometry(1,12,10);g.scale(rx,ry,rz);g.translate(...point(s,v,y));batch(g,col);
  }
  function bar(a,b,r,R,col){
    const A=new T.Vector3(...point(...a)),B=new T.Vector3(...point(...b)),d=B.clone().sub(A);
    const g=new T.CylinderGeometry(R,r,d.length(),10);g.applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),d.normalize()));
    g.translate(...A.lerp(B,.5).toArray());batch(g,col);
  }
  function figure(s,v,y,side,n){
    const c=n%3?bronze:'#4c5347',h=1.84+.07*(n%5);
    const at=(u,f,z)=>[s+u,v-side*f,y+z*h];
    const orb=(u,f,z,a,b,d,m)=>ball(...at(u,f,z),a,b,d,m);
    const rod=(a,b,r,R,col)=>bar(at(...a),at(...b),r,R,col);
    const robe=n%4!==0;
    for(const d of [-1,1]){
      orb(.13*d,.045*d,.05,.105,.115,.16,c);rod([.14*d,.025*d,.09],[.13*d,0,.5],.086,.14,c);
    }
    const hem=robe?.12:.46;
    const levels=[[hem,.32,.21],[hem+.07,.31,.21],[.52,.205,.145],[.59,.19,.14],[.71,.278,.18],[.78,.255,.147],[.815,.107,.10]];
    const verts=[],ring=(k,j)=>{const [z,rx,rz]=levels[k],a=j*Math.PI*2/22,f=1+.08*Math.cos(a*(n%2?7:9)+z*2);return point(...at(rx*Math.cos(a)*f,rz*Math.sin(a)*f,z))};
    for(let i=1;i<levels.length;i++)for(let j=0;j<22;j++)for(const P of [ring(i-1,j),ring(i-1,j+1),ring(i,j+1),ring(i-1,j),ring(i,j+1),ring(i,j)])verts.push(...P);
    const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(verts,3));g.computeVertexNormals();batch(g,c);
    orb(0,0,.86,.145,.189,.144,c);orb(0,.121,.86,.04,.048,.058,light);
    orb(0,.073,.823,.10,.066,.078,c);
    orb(0,-.055,.91,.15,.115,.135,c);
    if(n%3===1)turned(s,v,y+h*.94,[[.14,0],[.145,.12],[.11,.13],[.10,.05]],light,12);
    if(n%4===2)orb(0,.075,.806,.096,.094,.07,c);
    if(n%5===0)turned(s,v,y+h*.91,[[.12,0],[.15,.055],[.10,.16],[.035,.25],[0,.26]],c);
    // A mantle sweeps from one shoulder around the back, with a diagonal hem.
    const folds=[],mantle=(j,k)=>{
      const a=Math.PI*(.02+1.58*j/20),down=k/7,rad=.26+.085*down+.025*Math.cos(a*11+down*2);
      return point(...at(Math.cos(a)*rad,(Math.sin(a)*-.82+.05)*rad,.762-down*(.40+.15*Math.sin(a))));
    };
    for(let j=0;j<20;j++)for(let k=0;k<7;k++)for(const P of [mantle(j,k),mantle(j+1,k),mantle(j+1,k+1),mantle(j,k),mantle(j+1,k+1),mantle(j,k+1)])folds.push(...P);
    const cape=new T.BufferGeometry();cape.setAttribute('position',new T.Float32BufferAttribute(folds,3));cape.computeVertexNormals();batch(cape,c);
    const gesture=(n%4)*.06;
    for(const d of [-1,1]){
      const elbow=[d*(.32+gesture),.015,.58+gesture*.3],hand=[d*(d<0?.19:.32+gesture),.18+gesture,.48+(d>0?gesture*1.9:gesture)];
      rod([d*.222,0,.746],elbow,.105,.093,c);rod(elbow,hand,.096,.065,c);orb(...hand,.066,.092,.069,light);
      if(n%4===1&&d===1)rod([hand[0],hand[1],.08],[hand[0],hand[1],1.09],.022,.017,light);
      if(n%4===3&&d===-1)block(s+hand[0],v-side*hand[1],y+(hand[2]+.04)*h,.22,.31,.07,light);
    }
  }
  const range=end-start,rail=(s,side)=>sides(s)[side>0?1:0]-side*.29;
  for(const side of [-1,1]){
    const count=15;
    for(let i=0;i<count;i++){
      const s=start+range*(.075+.85*i/(count-1)),v=rail(s,side)-side*.24,y=surface(s,v);
      block(s,v,y+.105,1.13,.21,1.22,trim);block(s,v,y+.65,.94,.90,.98,stone);
      block(s,v,y+1.22,1.12,.24,1.17,trim);block(s,v,y+1.38,.85,.11,.88,'#666353');
      figure(s,v,y+1.44,side,i+(side>0?5:0));
      if(i%2===0&&i<count-1){
        const q=s+range*.85/(count-1)*.5,V=rail(q,side),Y=surface(q,V);
        turned(q,V,Y,[[.18,0],[.19,.14],[.12,.3],[.09,.42],[.065,2.35],[.12,2.49]],iron);
        for(const ds of [-.40,0,.40]){
          const Z=Y+2.6+(ds===0?.37:0);
          bar([q,V,Y+2.15],[q+ds,V,Z+.02],ds?.042:.061,ds?.035:.052,iron);
          turned(q+ds,V,Z,[[.055,0],[.115,.06],[.17,.35],[.12,.40]],'#ece4c8',6);
          turned(q+ds,V,Z-.035,[[.07,0],[.14,.06],[.115,.12]],iron,6);
          for(const off of [-1,1])bar([q+ds+off*.09,V,Z+.06],[q+ds+off*.16,V,Z+.36],.011,.013,iron);
          turned(q+ds,V,Z+.35,[[.17,0],[.21,.035],[.10,.14],[.032,.22],[0,.26]],iron,6);
        }
      }
    }
    for(let s=start+.85;s<end-.6;s+=.53){
      const v=rail(s,side),y=surface(s,v);
      turned(s,v,y+.18,[[.102,0],[.095,.09],[.068,.14],[.105,.26],[.06,.44],[.088,.52],[.10,.59]],trim,8);
    }
  }
  // Pale open-spandrel ribs flank the water channel.
  const lo=start+range*.14,hi=end-range*.15;
  for(const sign of [-1,1]){
    for(let i=0;i<60;i++){
      const u=i/60,v=(i+1)/60,s=lo+(hi-lo)*u,t=lo+(hi-lo)*v;
      const height=k=>-2.2+(surface((lo+hi)/2)-.76+2.2)*4*k*(1-k);
      for(const offset of [0,.63]){
        const w=sign*(3.0-offset);
        quad(stone,point(s,w,height(u)-.72),point(t,w,height(v)-.72),point(t,w,height(v)),point(s,w,height(u)));
      }
      quad(trim,point(s,sign*3,height(u)),point(t,sign*3,height(v)),point(t,sign*2.37,height(v)),point(s,sign*2.37,height(u)));
      if(i%9===0){const w=sign*2.68,y=height(u)-.22,H=surface(s,w)-.3-y;if(H>.1)block(s,w,y+H/2,.42,H,.63,stone)}
    }
  }
  const s=(start+end)*.5,y=surface(s);
  turned(s,0,y,[[0,0],[1.75,0],[1.86,.30],[1.82,.55],[1.52,.55],[1.4,.26],[0,.26]],stone,48);
  turned(s,0,y+.34,[[0,0],[1.5,0],[1.5,.04],[0,.04]],'#789d99',48);
  turned(s,0,y+.35,[[.51,0],[.43,.23],[.37,.58],[.49,.69]],stone);
  figure(s,0,y+1.04,1,8);
}
