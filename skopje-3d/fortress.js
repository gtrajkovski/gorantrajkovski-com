// Distinct mapped curtain runs, archaeological remnants, and defensive towers.
function buildKale(features,ground,batch,box,polygon){
  const T=THREE,wall='#b49d77',crown='#c2b19a',stone='#bda27c';
  const towers=features.filter(f=>f.kind==='fortTower');
  const built=new Set();
  function beam(a,b,width,height,colour){
    const horizontal=Math.hypot(b.x-a.x,b.z-a.z);
    if(horizontal<.05)return;
    const g=new T.BoxGeometry(width,height,a.distanceTo(b)+.05);
    g.rotateX(-Math.atan2(b.y-a.y,horizontal));g.rotateY(Math.atan2(b.x-a.x,b.z-a.z));
    const mid=a.clone().lerp(b,.5);g.translate(mid.x,mid.y,mid.z);batch(g,colour);
  }
  function flag(x,y,z){
    const pole=new T.CylinderGeometry(.07,.11,6,10);pole.translate(x,y+3,z);batch(pole,'#756c5b');
    const verts=[],colors=[],red=new T.Color('#ad2430'),gold=new T.Color('#f4b82a'),nx=30,ny=14;
    function vertex(u,v){return [x+u*3.6,y+5.8-v*1.8-.22*u,z+.30*u*Math.sin(u*8+v*1.3)]}
    for(let j=0;j<ny;j++)for(let i=0;i<nx;i++){
      const u=(i+.5)/nx-.5,v=(j+.5)/ny-.5;
      const yellow=Math.hypot(u*2,v)<.13 || Math.cos(Math.atan2(v,u)*8)>.72;
      const tint=yellow?gold:red;
      for(const [du,dv] of [[0,0],[0,1],[1,1],[0,0],[1,1],[1,0]]){
        verts.push(...vertex((i+du)/nx,(j+dv)/ny));colors.push(tint.r,tint.g,tint.b);
      }
    }
    for(const [col,c] of [[red,'#ad2430'],[gold,'#f4b82a']]){
      const p=[];for(let k=0;k<verts.length;k+=9)if(colors[k]===col.r)p.push(...verts.slice(k,k+9),...verts.slice(k+6,k+9),...verts.slice(k+3,k+6),...verts.slice(k,k+3));
      const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.computeVertexNormals();batch(g,c);
    }
  }
  for(const f of features.filter(f=>f.kind==='fortWall')){
    const inner=[1563505315,1563505316,1563538826,1563538827].includes(f.id);
    const lower=f.id===177695166;
    const width=inner?1.4:2.5,height=inner?1.8:lower?2.4:7;
    let along=0,nextMerlon=1.4;
    for(let i=1;i<f.pts.length;i++){
      const a=f.pts[i-1],b=f.pts[i],dx=b[0]-a[0],dz=b[1]-a[1],len=Math.hypot(dx,dz);
      if(len<.05)continue;
      const n=Math.ceil(len/3.5);
      for(let j=0;j<n;j++){
        const u=j/n,v=(j+1)/n;
        const A=new T.Vector3(a[0]+dx*u,0,a[1]+dz*u),B=new T.Vector3(a[0]+dx*v,0,a[1]+dz*v);
        A.y=ground(A.x,A.z)+height;B.y=ground(B.x,B.z)+height;
        const depth=height+3.5;
        beam(A.clone().add(new T.Vector3(0,-depth/2,0)),B.clone().add(new T.Vector3(0,-depth/2,0)),width,depth,wall);
        beam(A,B,width+.18,.28,crown);
      }
      if(!inner&&!lower)while(nextMerlon<along+len){
        const t=(nextMerlon-along)/len,x=a[0]+dx*t,z=a[1]+dz*t;
        box(x,ground(x,z)+height+.55,z,1.04,.97,width*.85,crown,-Math.atan2(dz,dx));nextMerlon+=2.28;
      }
      along+=len;
    }
  }
  for(const f of towers){
    const pts=f.pts.slice(0,-1),key=pts.map(p=>p.map(n=>n.toFixed(1)).join(',')).sort().join('/');
    if(built.has(key))continue;built.add(key);
    const level=pts.map(([x,z])=>ground(x,z)),foot=Math.min(...level)-2;
    const mainTower=[411111578,411111605].includes(f.id);
    const height=mainTower?15:[411111604,411111616].includes(f.id)?8.4:pts.length>10?11:12,top=Math.max(...level)+height;
    polygon(pts,top-foot,foot,stone);polygon(pts,.38,top,crown);
    const area=Math.sign(pts.reduce((r,p,i)=>{const q=pts[(i+1)%pts.length];return r+p[0]*q[1]-p[1]*q[0]},0));
    for(let i=0;i<pts.length;i++){
      const a=pts[i],b=pts[(i+1)%pts.length],dx=b[0]-a[0],dz=b[1]-a[1],len=Math.hypot(dx,dz);
      if(len<.1)continue;
      const count=Math.max(1,Math.round(len/2.1)),rot=-Math.atan2(dz,dx);
      for(let j=0;j<count;j++){
        const u=(j+.5)/count;box(a[0]+dx*u,top+1,a[1]+dz*u,Math.min(1,len*.55),1.25,.9,crown,rot);
      }
      if(len>3.5){
        const x=(a[0]+b[0])/2+area*dz/len*.11,z=(a[1]+b[1])/2-area*dx/len*.11;
        for(const y of [top-3.1,top-7.9]){
          box(x,y,z,.89,1.62,.22,crown,rot);
          box(x+area*dz/len*.14,y,z-area*dx/len*.14,.47,1.3,.12,'#484039',rot);
        }
      }
    }
    if([411111578,411111605].includes(f.id)){
      const mean=pts.reduce((a,p)=>[a[0]+p[0]/pts.length,a[1]+p[1]/pts.length],[0,0]);
      flag(mean[0],top+.4,mean[1]);
    }
  }
}
