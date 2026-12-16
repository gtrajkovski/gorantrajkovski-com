// Landscape lighting and reflected water. The skyline elevations are sampled DEM data.
function addHorizon(scene, bands) {
  const T=THREE;
  const sky=new T.Mesh(new T.SphereGeometry(18000,48,24),new T.ShaderMaterial({
    side:T.BackSide,depthWrite:false,
    vertexShader:'varying vec3 dir; void main(){dir=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:`
      varying vec3 dir;
      float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
      float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);}
      void main(){vec3 d=normalize(dir);float h=max(0.,d.y);vec2 p=d.xz/max(.11,h+.09)*1.9;
        float n=noise(p)*.52+noise(p*2.04)*.27+noise(p*4.11)*.14+noise(p*8.3)*.07;
        vec3 sky=mix(vec3(.76,.82,.84),vec3(.18,.42,.70),sqrt(h));
        float clouds=smoothstep(.48,.72,n)*smoothstep(.025,.14,h)*.8;
        gl_FragColor=vec4(mix(sky,vec3(.98,.96,.90),clouds),1.);
        #include <colorspace_fragment>
      }`}));
  sky.renderOrder=-3;scene.add(sky);
  bands.forEach((ring,k)=>{
    const vertices=[],colours=[],radius=7600+k*1600;
    const base=new T.Color(['#758378','#81919a','#a7b1b4'][k]);
    for(let i=0;i<ring.length;i++){
      const j=(i+1)%ring.length;
      function point(index,q){
        const a=index*Math.PI*2/ring.length;
        vertices.push(radius*Math.sin(a),-200+(200+radius*ring[index])*q,-radius*Math.cos(a));
        const grain=.89+.07*Math.cos(19*a+q*7)+.05*Math.sin(77*a+q*8);
        colours.push(base.r*grain,base.g*grain,base.b*grain);
      }
      for(let t=0;t<5;t++)for(const [ii,qq] of [[i,t],[j,t],[i,t+1],[j,t],[j,t+1],[i,t+1]])point(ii,qq/5);
    }
    const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(vertices,3));g.setAttribute('color',new T.Float32BufferAttribute(colours,3));
    scene.add(new T.Mesh(g,new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide,fog:false})));
  });
}

function addBasin(scene,data,texture){
  const T=THREE,[w,s,e,n]=data.bounds;
  const g=new T.PlaneGeometry((e-w)*82800,(n-s)*111100,data.cols-1,data.rows-1);
  g.rotateX(-Math.PI/2);g.translate(((w+e)/2-21.4322)*82800,0,(41.9973-(s+n)/2)*111100);
  const v=g.attributes.position;
  for(let i=0;i<v.count;i++)v.setY(i,Math.max(-10,data.grid[i]-249)-4);
  g.computeVertexNormals();texture.colorSpace=T.SRGBColorSpace;texture.anisotropy=8;
  const mat=new T.MeshBasicMaterial({map:texture,color:'#dddcd4'});
  mat.onBeforeCompile=shader=>{
    shader.vertexShader='varying vec3 basinPoint;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nbasinPoint=position;');
    shader.fragmentShader='varying vec3 basinPoint;\n'+shader.fragmentShader.replace('#include <map_fragment>','#include <map_fragment>\nif(basinPoint.x>-761.7 && basinPoint.x<811.4 && basinPoint.z>-744.3 && basinPoint.z<699.8) discard;');
  };
  scene.add(new T.Mesh(g,mat));
}

function addRiver(scene, points) {
  const T=THREE,level=-.8;
  const shape=new T.Shape(points.map(([x,z])=>new T.Vector2(x,-z)));
  const g=new T.ShapeGeometry(shape);g.rotateX(-Math.PI/2);g.translate(0,level,0);
  const reflected=new T.PerspectiveCamera(),target=new T.WebGLRenderTarget(640,360);
  const params={reflection:{value:target.texture},mirror:{value:new T.Matrix4()},time:{value:0}};
  const mesh=new T.Mesh(g,new T.ShaderMaterial({uniforms:params,
    vertexShader:`uniform mat4 mirror;varying vec4 rp;varying vec3 world;
    void main(){world=position;rp=mirror*vec4(position,1.);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`uniform sampler2D reflection;uniform float time;varying vec4 rp;varying vec3 world;
      void main(){
        if(world.x < -762. || world.x > 811.5 || world.z < -744.4 || world.z > 700.)discard;
        vec2 p=world.xz;float t=time*.65;
        float a=sin(p.y*1.8+p.x*.62+t+1.5*sin(p.x*.14+t*.3));
        float b=sin(p.y*3.7-p.x*.81-t*1.3+sin(p.x*.5));float c=sin(p.x*.39+p.y*.75+t);
        vec2 uv=rp.xy/rp.w*.5+.5+vec2(b*.0018,(a*.004+b*.0018+c*.002));
        vec3 sky=texture2D(reflection,clamp(uv,.001,.999)).rgb;
        float grazing=1.-max(0.,normalize(cameraPosition-world).y);
        vec3 river=mix(vec3(.082,.138,.111),sky,.22+.60*pow(grazing,2.));
        river+=vec3(.06,.068,.059)*pow(max(0.,a*.50+b*.32+c*.18),6.);
        gl_FragColor=vec4(river,1.);
        #include <colorspace_fragment>
      }`}));
  scene.add(mesh);
  const direction=new T.Vector3(),up=new T.Vector3(),lastView=new T.Matrix4();
  const clip=[new T.Plane(new T.Vector3(0,1,0),-level)];
  return function renderReflection(renderer,camera,t){
    params.time.value=t/1000;
    camera.updateMatrixWorld();
    if(lastView.equals(camera.matrixWorld)&&reflected.aspect===camera.aspect)return;
    lastView.copy(camera.matrixWorld);
    reflected.copy(camera,false);reflected.position.y=2*level-camera.position.y;
    camera.getWorldDirection(direction);direction.y*=-1;
    up.set(0,1,0).applyQuaternion(camera.quaternion);up.y*=-1;reflected.up.copy(up);
    reflected.lookAt(direction.add(reflected.position));reflected.updateMatrixWorld();
    params.mirror.value.multiplyMatrices(reflected.projectionMatrix,reflected.matrixWorldInverse);
    mesh.visible=false;const previous=renderer.clippingPlanes;renderer.clippingPlanes=clip;
    renderer.setRenderTarget(target);renderer.render(scene,reflected);renderer.setRenderTarget(null);
    renderer.clippingPlanes=previous;mesh.visible=true;
  };
}

// Tiled limestone is generated once and mapped in metres on both bridge and ramparts.
function cityFacade(colour,geometry){
  const T=THREE,c=document.createElement('canvas');c.width=512;c.height=256;
  const ctx=c.getContext('2d');ctx.fillStyle='#f4f0e8';ctx.fillRect(0,0,512,256);
  const modern=['#e3dcd2','#c6bcb0'].includes(colour);
  for(let j=0;j<2;j++){
    const y=j*128;
    ctx.fillStyle='#cac8c1';ctx.fillRect(0,y+112,512,3);ctx.fillStyle='#ffffff';ctx.fillRect(0,y+115,512,2);
    for(let i=0;i<4;i++){
      const x=i*128+17,w=modern?88:64;
      ctx.fillStyle='#c9c4b9';ctx.fillRect(x-4,y+16,w+8,80);
      ctx.fillStyle='#454d4f';ctx.fillRect(x,y+19,w,72);
      const grad=ctx.createLinearGradient(x,y+20,x+10,y+85);
      grad.addColorStop(0,'#84979e');grad.addColorStop(.5,'#718287');grad.addColorStop(.54,'#5e6a6c');grad.addColorStop(1,'#586468');
      ctx.fillStyle=grad;ctx.fillRect(x+3,y+22,w-6,65);
      if((i+j)%3===0){ctx.fillStyle='#b3b4aa';ctx.fillRect(x+4,y+22,w*.24,65)}
      ctx.fillStyle='#d7d2c9';ctx.fillRect(x+w*.52,y+19,3,72);ctx.fillRect(x+1,y+40,w-2,2);
      ctx.fillStyle='#efebe2';ctx.fillRect(x-5,y+92,w+10,4);ctx.fillStyle='#99968e';ctx.fillRect(x-4,y+96,w+8,2);
    }
  }
  const uv=[],p=geometry.attributes.position,n=geometry.attributes.normal;
  for(let i=0;i<p.count;i++)uv.push((p.getX(i)*n.getZ(i)-p.getZ(i)*n.getX(i))/16,p.getY(i)/7.2);
  geometry.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  const tex=new T.CanvasTexture(c);tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.anisotropy=8;tex.colorSpace=T.SRGBColorSpace;
  return new T.MeshStandardMaterial({color:colour,map:tex,roughness:.85});
}

function masonryMaterial(colour, geometry) {
  const T=THREE, c=document.createElement('canvas');c.width=512;c.height=256;
  const ctx=c.getContext('2d');ctx.fillStyle='#988e80';ctx.fillRect(0,0,512,256);
  let seed=57;const rand=()=>((seed=(1664525*seed+1013904223)>>>0)/4294967296);
  for(let row=0;row<8;row++)for(let col=-1;col<9;col++){
    const x=col*64+(row%2)*32,tone=177+Math.floor(rand()*42);
    ctx.fillStyle='rgb('+tone+','+(tone-3)+','+(tone-10)+')';ctx.fillRect(x,row*32,63,31);
    for(let i=0;i<145;i++){ctx.fillStyle=rand()<.5?'#42362124':'#fff9e936';ctx.fillRect(x+rand()*62,row*32+rand()*30,1+rand()*2,1)}
  }
  const tex=new T.CanvasTexture(c);tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4;
  const p=geometry.attributes.position,n=geometry.attributes.normal,uv=[];
  for(let i=0;i<p.count;i++){
    const x=p.getX(i),z=p.getZ(i),nx=n.getX(i),nz=n.getZ(i);
    uv.push((Math.abs(n.getY(i))>.8?x:x*nz-z*nx)/7.2,(Math.abs(n.getY(i))>.8?z:p.getY(i))/3.6);
  }
  geometry.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  return new T.MeshStandardMaterial({color:colour,map:tex,bumpMap:tex,bumpScale:.075,roughness:.94});
}
