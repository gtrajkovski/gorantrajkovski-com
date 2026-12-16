// End-cap centres in local metres, read from the mapped bridge outlines. The
// outline controls the width of each cross-section, including viewing bays.
const bridgeAxes = {
  734159692:[[5,94],[167,-53]], 476192899:[[293,212],[322,142]],
  734159690:[[117,140],[169,70]], 734159689:[[402,255],[432,189]],
  734159691:[[712,305],[710,202]], 832164505:[[-179,-196],[-35,-211]],
  907911998:[[-55,-28],[18,-86]], 1327537455:[[-262,-448],[-166,-484]]
};

function buildCrossings(features, terrainY, inWater, batch, box, pedestrian) {
  const T=THREE;
  const audit=[];
  for(const f of features.filter(f=>f.kind==='bridgeOutline')){
    const ends=bridgeAxes[f.id];
    if(!ends)throw Error('Missing bridge axis '+f.id);
    const [a,b]=ends,length=Math.hypot(b[0]-a[0],b[1]-a[1]);
    const ux=(b[0]-a[0])/length,uz=(b[1]-a[1])/length;
    const world=(s,v)=>[a[0]+s*ux-v*uz,a[1]+s*uz+v*ux];
    const outline=f.pts.map(([x,z])=>[(x-a[0])*ux+(z-a[1])*uz,-(x-a[0])*uz+(z-a[1])*ux]);
    const stone=f.id===734159692,eye=f.id===734159690,road=[734159689,734159691,832164505].includes(f.id);
    function sides(s){
      if(stone){
        const offset=.35*Math.sin(Math.PI*Math.max(0,Math.min(1,s/length)));
        const balcony=1-THREE.MathUtils.smoothstep(Math.abs(s-83.6),2.05,2.45);
        return [offset-3.06-1.65*balcony,offset+3.06+1.8*balcony];
      }
      const hits=[];
      s=Math.min(length-2,Math.max(2,s));
      for(let i=1;i<outline.length;i++){
        const [p,q]=[outline[i-1],outline[i]];
        if((p[0]<=s)!==(q[0]<=s))hits.push(p[1]+(q[1]-p[1])*(s-p[0])/(q[0]-p[0]));
      }
      return hits.length>=2?[Math.min(...hits),Math.max(...hits)]:[-2,2];
    }
    function landEnd(s,dir){
      const [lo,hi]=sides(s);
      for(let k=0;k<120;k+=1){
        const q=s+dir*k;
        if([lo,(lo+hi)/2,hi].every(v=>{
          const p=world(q,v),beyond=world(q+3*dir,v);
          return !inWater(...p)&&!inWater(...beyond)&&terrainY(...p)>-.5;
        }))return q+dir*2;
      }
      throw Error('No bank landing for '+f.id);
    }
    const start=landEnd(0,-1),end=landEnd(length,1),run=end-start;
    const left=terrainY(...world(start,0)),right=terrainY(...world(end,0));
    const rise=(stone?4.65:eye?3.65:road?4.5:3.1);
    function surface(s,v=0){
      const u=T.MathUtils.clamp((s-start)/run,0,1);
      const y=(1-u)*left+u*right+rise*Math.sin(Math.PI*u);
      const edge=Math.min(s-start,end-s),blend=T.MathUtils.smoothstep(edge,0,7);
      return T.MathUtils.lerp(terrainY(...world(s,v))-.015,y,blend);
    }
    function point(s,v,y){const [x,z]=world(s,v);return [x,y,z]}
    const mats=new Map();
    function quad(mat,a,b,c,d){
      if(!mats.has(mat))mats.set(mat,[]);
      mats.get(mat).push(...a,...b,...c,...a,...c,...d);
    }
    // The deck and abutments are built from the same station profile. On dry
    // approaches the spandrels continue under the visible ground surface.
    const n=Math.ceil(run/(stone?.40:1.3)),deck=stone?'#d2c5af':eye?'#d9d6c9':road?'#777979':'#cfc3ab',fascia=stone?'#cfbea3':eye?'#e6e1d5':'#b4ab97';
    for(let i=0;i<n;i++){
      const s=start+run*i/n,t=start+run*(i+1)/n;
      const [l,r]=sides(s),[L,R]=sides(t);
      const top=(u,v)=>point(u,v,surface(u,v));
      const lanes=Math.max(1,Math.ceil(Math.max(r-l,R-L)/1.2));
      for(let j=0;j<lanes;j++){
        const u=j/lanes,v=(j+1)/lanes;
        quad(deck,top(s,l+(r-l)*v),top(t,L+(R-L)*v),top(t,L+(R-L)*u),top(s,l+(r-l)*u));
      }
      for(const [h,k,sign] of [[l,L,-1],[r,R,1]]){
        const low=(u,v)=>{
          const y=surface(u,v);
          if(stone)return y-.29;
          return !inWater(...world(u,v))?Math.min(terrainY(...world(u,v))-1.5,y-1):y-.96;
        };
        const A=top(s,h),B=top(t,k),C=point(t,k,low(t,k)),D=point(s,h,low(s,h));
        if(sign>0)quad(fascia,D,C,B,A);else quad(fascia,A,B,C,D);
        if(eye){
          for(const [low,high] of [[.02,.19],[.76,.94]]){
            const Y=(p,v,d)=>point(p,v,surface(p,v)+d);
            const a=h-sign*.54,b=k-sign*.54;
            quad('#e6e1d5',Y(s,h,low),Y(t,k,low),Y(t,k,high),Y(s,h,high));
            quad('#f1eee2',Y(s,h,high),Y(t,k,high),Y(t,b,high),Y(s,a,high));
            quad('#e6e1d5',Y(s,a,high),Y(t,b,high),Y(t,b,low),Y(s,a,low));
          }
          continue;
        }
        // Rails taper out over the approach, keeping the path open.
        const railY=u=>(stone?.83:.97)*T.MathUtils.smoothstep(Math.min(u-start,end-u),1,8);
        const heightA=surface(s,h)+railY(s),heightB=surface(t,k)+railY(t);
        const innerA=h-sign*.35,innerB=k-sign*.35;
        const O=point(s,h,heightA),P=point(t,k,heightB),I=point(s,innerA,heightA),J=point(t,innerB,heightB);
        const face=stone?'#c9bda7':'#c3b69e';
        quad('#dfd4bd',O,I,J,P);quad(face,A,O,P,B);quad(face,top(s,innerA),top(t,innerB),J,I);
      }
      if(road && i%6<3)quad('#dfdbc1',point(s,.09,surface(s)+.025),point(t,.09,surface(t)+.025),point(t,-.09,surface(t)+.025),point(s,-.09,surface(s)+.025));
    }
    // Stone arches follow the deck vertically; their footings extend below
    // the carved riverbed. Others carry the deck on paired concrete shafts.
    const block=(s,v,y,w,h,d,c)=>{const [x,z]=world(s,v);box(x,y,z,w,h,d,c,-Math.atan2(uz,ux))};
    if(stone)historicSpans({start,end,surface,point,quad,block});
    if(eye)museumCrossing({start,end,sides,surface,point,quad,block,batch});
    const count=Math.max(2,Math.round(run/26)),cell=run/count;
    for(let i=1;!stone&&!eye&&i<count;i++){
      const s=start+i*cell,[lo,hi]=sides(s);
      if(inWater(...world(s,0))){
        for(const v of [(lo+hi)*.5-(hi-lo)*.22,(lo+hi)*.5+(hi-lo)*.22]){
          const y=surface(s,v),[x,z]=world(s,v);
          const pier=new T.CylinderGeometry(.78,1.05,y+5,10);
          pier.translate(x,(y-5)/2,z);batch(pier,'#a99e88');
        }
      }
    }
    for(const [col,vertices] of mats){
      // Faces are visible from underneath the arches and from either bank.
      const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(vertices,3));g.computeVertexNormals();
      batch(g,col);
    }
    if(stone)for(let j=1;j<=21;j++){
      const s=start+run*j/22;if(Math.abs(s-105)<11)continue;
      const v=Math.sin(j*4.1)*1.8,p=world(s,v);pedestrian(p[0],surface(s,v),p[1]);
    }
    const view=(s,v,h)=>point(s,v,surface(s,v)+h);
    audit.push({id:f.id,deck,eye:eye?view(start-4.8,-1.2,3.35):view(105,-.78,2.24),look:eye?view(72,.8,6.1):view(41,.15,1.80),ends:[start,end].map(s=>{
      const dir=s===start?1:-1,[lo,hi]=sides(s);
      return [lo+.04,(lo+hi)/2,hi-.04].map(v=>{
        const [x,z]=world(s+.04*dir,v);
        return {x,z,dry:!inWater(x,z)};
      });
    })});
  }
  return audit;
}
