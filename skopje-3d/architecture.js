// Local axes follow the museum and the neighbouring circular wings in the OSM extract.
function plantCrowns(scene,crowns){
  const T=THREE,c=document.createElement('canvas');c.width=c.height=256;
  const ctx=c.getContext('2d');let seed=435;
  const rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
  const patches=[];
  for(let i=0;i<95;i++){
    const a=rand()*6.283,r=Math.sqrt(rand()),x=128+Math.cos(a)*r*99,y=125+Math.sin(a)*r*96;
    patches.push([x,y,9+rand()*17,.32+rand()*.46+.25*(1-y/240)]);
  }
  patches.sort((a,b)=>b[1]-a[1]);
  for(const [x,y,r,light] of patches){
    for(let k=0;k<155;k++){
      const a=rand()*6.283,dist=r*Math.sqrt(rand()),value=light*(.72+rand()*.56);
      ctx.fillStyle='rgb('+Math.floor(96*value)+','+Math.floor(122*value)+','+Math.floor(66*value)+')';
      ctx.beginPath();ctx.ellipse(x+Math.cos(a)*dist,y+Math.sin(a)*dist,1.1+rand()*2.5,1+rand()*1.7,a,0,6.284);ctx.fill();
    }
  }
  const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;
  const m=new T.MeshBasicMaterial({map,side:T.DoubleSide,alphaTest:.32});
  const mesh=new T.InstancedMesh(new T.PlaneGeometry(1,1),m,crowns.length*3),o=new T.Object3D();
  crowns.forEach(([x,y,z,w,h,a],i)=>{
    for(let k=0;k<3;k++){o.position.set(x,y,z);o.scale.set(w,h,1);o.rotation.y=a+k*Math.PI/3;o.updateMatrix();mesh.setMatrixAt(i*3+k,o.matrix)}
  });
  mesh.castShadow=true;scene.add(mesh);
}

function museumFrontage(batch, ground) {
  const T=THREE,angle=-Math.atan2(53,58),base=ground(190,53);
  const limestone='#e3ded0',trim='#f1ebdc',shadow='#b0a99b',glass='#465963',slate='#4e5759';
  function place(g,x,y,z,col){
    g.translate(x,y,z);g.rotateY(angle);g.translate(190,base,53);batch(g,col);
  }
  const block=(x,y,z,w,h,d,c)=>place(new T.BoxGeometry(w,h,d),x,y,z,c);
  const drum=(x,y,z,rt,rb,h,c,seg=36)=>place(new T.CylinderGeometry(rt,rb,h,seg),x,y,z,c);
  function column(x,z){
    drum(x,2.4,z,1.02,1.12,.65,trim);drum(x,3,z,.82,1,.55,limestone);
    drum(x,11,z,.62,.82,15.5,limestone,20);drum(x,19.1,z,1.02,.67,1,trim);
    block(x,19.75,z,2.1,.42,2.1,trim);
    for(const side of [-1,1])drum(x+side*.65,19.55,z,.36,.36,.46,shadow,12);
  }
  block(0,1,0,80,2,23,limestone);block(0,11,-1.2,76,19,17,glass);
  for(let x=-36;x<=36;x+=2.5)block(x,11,7.38,.16,18,.18,'#888c87');
  for(const y of [6,12,18])block(0,y,7.4,75,.2,.22,shadow);
  for(let x=-34;x<=34;x+=4.25)column(x,10.4);
  for(const [y,h,d,col] of [[20.4,1,23,shadow],[21.7,1.7,24,limestone],[22.9,.5,24.7,trim],[23.6,.85,23.8,limestone],[24.25,.45,25,trim]])block(0,y,0,80,h,d,col);
  // The central projecting temple front and recessed gable.
  for(let k=0;k<7;k++)block(0,.18+k*.25,13.7-k*.43,32,.36,4.1,limestone);
  for(let i=0;i<8;i++)column(-14+i*4,13.1);
  block(0,21.8,11.9,32,3.5,5.7,limestone);
  const pediment=new T.Shape();pediment.moveTo(-17,0);pediment.lineTo(17,0);pediment.lineTo(0,6);pediment.closePath();
  place(new T.ExtrudeGeometry(pediment,{depth:6.4,bevelEnabled:false}),0,23.5,8.7,trim);
  for(const s of [-1,1]){
    const rake=new T.BoxGeometry(18.2,.62,7);rake.rotateZ(-s*.34);place(rake,s*8.5,26.7,11.8,limestone);
  }
  function flag(x,y,z){
    drum(x,y+2.6,z,.09,.09,5.3,shadow,8);
    block(x+1,y+4.4,z,2,.94,.08,'#aa272a');block(x+1,y+4.4,z+.06,.36,.36,.05,'#f3b62f');
  }
  flag(0,29.8,10);
  for(const x of [-39.3,39.3]){
    drum(x,1,0,12.6,12.9,2,limestone);drum(x,11,0,9.5,9.5,20,glass);
    for(let i=0;i<16;i++){const a=i*Math.PI/8;column(x+11.4*Math.cos(a),11.4*Math.sin(a))}
    for(const [y,r,h,col] of [[20.4,12.6,.8,shadow],[22,12.7,2.5,limestone],[23.6,13.2,.65,trim],[24.3,12.65,.8,limestone]])drum(x,y,0,r,r,h,col);
    drum(x,26.3,0,7.45,7.6,3.5,limestone);
    for(let i=0;i<16;i++){
      const a=i*Math.PI/8,g=new T.BoxGeometry(.8,1.6,.22);g.rotateY(a);
      place(g,x+7.5*Math.sin(a),26.45,7.5*Math.cos(a),glass);
    }
    drum(x,28.3,0,8.05,8.05,.7,trim);
    const cap=new T.SphereGeometry(7.7,44,18,0,Math.PI*2,0,Math.PI/2);cap.scale(1,.74,1);place(cap,x,28.55,0,slate);
    for(let k=0;k<16;k++){
      const a=k*Math.PI/8,points=[];
      for(let j=0;j<=12;j++){
        const t=j*Math.PI/24;points.push(new T.Vector3(7.73*Math.cos(t)*Math.cos(a),5.73*Math.sin(t),7.73*Math.cos(t)*Math.sin(a)));
      }
      place(new T.TubeGeometry(new T.CatmullRomCurve3(points),12,.064,4,false),x,28.55,0,'#727877');
    }
    flag(x,34.3,0);
  }
}

function ottomanRoof(id,pts,top,batch){
  const T=THREE,centre=pts.reduce((p,q)=>[p[0]+q[0]/pts.length,p[1]+q[1]/pts.length],[0,0]);
  const [x,z]=centre;
  const at=(g,X,Y,Z,col)=>{g.translate(X,Y,Z);batch(g,col)};
  function dome(X,Z,r,y){
    at(new T.CylinderGeometry(r,r,r*.22,32),X,y+r*.1,Z,'#c4bdaa');
    const cap=new T.SphereGeometry(r,28,12,0,2*Math.PI,0,Math.PI/2);cap.scale(1,.72,1);
    at(cap,X,y+r*.2,Z,'#687b73');
    at(new T.ConeGeometry(.26,.9,8),X,y+r*.92+.4,Z,'#9e8655');
  }
  if(id==='172171547'){
    dome(x-8,z-4,8.1,top);dome(x+7,z+4,7.6,top);
    for(let i=0;i<4;i++)dome(x-6+i*4,z+8,2.05,top);
    return;
  }
  dome(x,z,id==='172178304'?10:7,top);
  const [X,Z]=pts[0];
  for(const [y,rt,rb,h,c] of [[8,1.9,2.6,16,'#d8d1bd'],[21,1.15,1.6,12,'#dfdac9'],[27,2.1,1.5,1.2,'#e0d9c7'],[30.6,.9,1.08,6,'#dedaca'],[36.8,.03,1.18,7.2,'#596368']]){
    at(new T.CylinderGeometry(rt,rb,h,18),X,top-9+y,Z,c);
  }
}
