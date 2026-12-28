'use strict'
// Merge only rigid subassemblies. Keep the pivots of gears, hands and rotor.
window.batch = function batch(root) {
  const T = THREE, chunks = new Map()
  root.updateWorldMatrix(true,true)
  const inverse = root.matrixWorld.clone().invert()
  root.traverse(mesh => {
    if (!mesh.isMesh) return
    const transform = new T.Matrix4().multiplyMatrices(inverse,mesh.matrixWorld)
    const geo = mesh.geometry.clone().applyMatrix4(transform)
    const groups = Array.isArray(mesh.material) ? geo.groups : [{start:0,count:geo.index?.count ?? geo.attributes.position.count}]
    for (const {start,count,materialIndex} of groups) {
      const m = Array.isArray(mesh.material) ? mesh.material[materialIndex] : mesh.material
      if(!chunks.has(m)) chunks.set(m,{pos:[],norm:[],tex:[],idx:[]})
      const {pos,norm,tex,idx}=chunks.get(m), map = new Map()
      const {position:p,normal:n,uv}=geo.attributes
      for (let i=start;i<start+count;i++) {
        const j=geo.index ? geo.index.array[i]:i
        if(!map.has(j)){
          map.set(j,pos.length/3)
          pos.push(p.getX(j),p.getY(j),p.getZ(j))
          norm.push(n.getX(j),n.getY(j),n.getZ(j))
          tex.push(uv?.getX(j)??0,uv?.getY(j)??0)
        }
        idx.push(map.get(j))
      }
    }
  })
  root.clear()
  for(const [material,{pos,norm,tex,idx}] of chunks){
    const g=new T.BufferGeometry()
    for (const [key,data,size] of [['position',pos,3],['normal',norm,3],['uv',tex,2]])
      g.setAttribute(key,new T.Float32BufferAttribute(data,size))
    g.setIndex(idx)
    root.add(new T.Mesh(g,material))
  }
  return root
}

window.createStudio = function(canvas) {
  const T=THREE, scene=new T.Scene(), rig=new T.Group()
  const renderer=new T.WebGLRenderer({canvas,alpha:true,powerPreference:'high-performance'})
  renderer.setClearColor(0,0)
  const camera=new T.OrthographicCamera(-1,1,1,-1,.1,24)
  camera.position.set(0,0,10)
  scene.add(rig)

  // High dynamic range light tent with strip lights and negative fill.
  const envData=new Uint16Array(512*256*4)
  const boxes=[
    [-.61,.25,.78,.23,.66,3.9], [.58,.68,.45,.44,.28,5.2],
    [.83,-.27,.49,.12,.5,2.9], [-.04,-.82,.56,.64,.19,2.1],
    [-.21,.03,.98,.13,.8,1.18], [.05,.96,-.3,.83,.25,3.4],
    [-.64,.15,-.78,.21,.7,4.1], [.6,-.44,-.66,.52,.28,2.7]
  ].map(([x,y,z,w,h,l])=>{
    const n=new T.Vector3(x,y,z).normalize()
    const u=new T.Vector3(n.z,0,-n.x).normalize()
    return {n,u,v:new T.Vector3().crossVectors(n,u),w,h,l}
  })
  const ray=new T.Vector3()
  for(let y=0;y<256;y++)for(let x=0;x<512;x++){
    const lon=(x/256-1)*Math.PI,lat=(y/256-.5)*Math.PI
    ray.set(Math.cos(lon)*Math.cos(lat),Math.sin(lat),Math.sin(lon)*Math.cos(lat))
    let light=.025+.13*Math.max(0,ray.y)
    for (const {n,u,v,w,h,l} of boxes){
      const d=n.dot(ray), a=u.dot(ray), b=v.dot(ray)
      if(d>0){
        const x=a/(w*d), y=b/(h*d)
        // Feather the softbox borders and leave a narrow dark strip at the edge.
        const side=Math.max(Math.abs(x),Math.abs(y))
        const feather=Math.max(0,Math.min(1,(1-side)*14))
        light+=l*feather*(.62+.35*x)+l*.46*Math.exp(-Math.pow((side-1.14)*58,2))
      }
    }
    const offset=(y*512+x)*4
    const tint=ray.x*.055
    for(const [i,c] of [light*(1-tint),light,light*(1.05+tint),1].entries())
      envData[offset+i]=T.DataUtils.toHalfFloat(c)
  }
  const env=new T.DataTexture(envData,512,256,T.RGBAFormat,T.HalfFloatType)
  env.mapping=T.EquirectangularReflectionMapping
  env.needsUpdate=true
  scene.environment=env
  const key=new T.DirectionalLight(0xfff7ec,2.4)
  key.position.set(-3,4,5)
  scene.add(key)
  const plate=new Uint8Array(512*512*4)
  for(let i=0;i<512;i++){
    const line=Math.random()*54
    for(let j=0;j<512;j++){
      const v=181+line+Math.random()*20
      plate.set([v,v,v,255],(512*j+i)*4)
    }
  }
  const lines=new T.DataTexture(plate,512,512)
  lines.wrapS=lines.wrapT=T.RepeatWrapping
  lines.generateMipmaps=true
  lines.minFilter=T.LinearMipmapLinearFilter
  lines.magFilter=T.LinearFilter
  lines.needsUpdate=true
  function metal(color,roughness,metalness=.96,opts={}){
    return new T.MeshStandardMaterial({color,roughness,metalness,side:T.DoubleSide,...opts})
  }
  const m={
    steel:metal(0xbac1ce,.27), polish:metal(0xf5f5f8,.115),
    brush:metal(0xdeE0e3,.32,.91,{map:lines,bumpMap:lines,bumpScale:.0015}),
    dark:metal(0x474853,.33), black:metal(0x1d2027,.32,.66),
    gold:metal(0xe7a675,.25,.88), blue:metal(0x182d52,.27,.68),
    glass:new T.ShaderMaterial({
      transparent:true,depthWrite:false,side:T.FrontSide,
      uniforms:{angle:{value:0},lift:{value:0},shade:{value:1}},
      vertexShader:`
        varying vec2 face;
        varying vec3 n;
        void main(){
          face=uv*2.-1.;
          n=normalize(normalMatrix*normal);
          gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
        }`,
      fragmentShader:`
        varying vec2 face;
        varying vec3 n;
        uniform float angle,lift,shade;
        void main(){
          float r=length(face);
          float f=pow(1.-abs(n.z),3.);
          float panel=dot(face,vec2(.54,.83))+dot(n.xy,vec2(1.1,1.5))+.25*sin(angle);
          float edge=smoothstep(.91,1.,r);
          float band=exp(-pow(abs(panel-.53)*3.4,2.));
          float reflection=band*(.04+f*.14)+.09*exp(-abs(panel-.73)*45.);
          float highlight=pow(abs(dot(normalize(face+vec2(.0002)),vec2(.62,.78))),5.);
          float alpha=.013+reflection+f*.34+edge*(.04+highlight*.36)+lift*.09;
          gl_FragColor=vec4(vec3(.55,.7,.91)*shade,min(.68,alpha));
        }`
    }),
    ruby:metal(0x9a053b,.135,.52), lume:metal(0xf8f4dd,.43,.06)
  }
  const outer={...m}
  for(const k of ['steel','polish','brush'])outer[k]=m[k].clone()
  const {body,bracelet,glass,bezel,rear,fasteners,crown}=createCase(outer)
  const {movement,dial,tick}=createCalibre(m)
  rig.add(body,bracelet,glass,bezel,rear,movement,dial)
  const sweepLight={value:0},bounce={value:1}
  const bearing=new T.Vector3()
  const threaded=new T.Quaternion().setFromAxisAngle(new T.Vector3(0,1,0),Math.PI/2)
  const colors=[0x69ffca,0x60d3ff,0xffab42].map(c=>new T.Color(c))
  const glow=new T.Color()
  let glowTime=0
  const spinAxis=new T.Vector3(0,0,1)
  // Bring out the satin reflections without clipping the edges of the bridges.
  for(const mat of new Set([...Object.values(m),...Object.values(outer)])){
    if(mat===m.glass || mat===m.lume)continue
    mat.onBeforeCompile=shader=>{
      shader.uniforms.sweepLight=sweepLight
      shader.uniforms.bounce=bounce
      shader.fragmentShader='uniform float sweepLight,bounce;\n'+shader.fragmentShader
      shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>', `
        // Satin grain is anchored to the surface. Highlights move with its normal.
        vec3 p=-vViewPosition;
        float lane=p.x+.39*p.y+normal.x*.32;
        float strip=exp(-pow(abs(lane-sweepLight)*6.,2.));
        float satin=.66+.28*sin(4.5*lane+.6)+strip*.42;
        float grazing=pow(1.-abs(normal.z),4.);
        outgoingLight+=bounce*(vec3(.11,.14,.18)*strip*(.16+abs(normal.y)*.86)+grazing*.12);
        float peak=max(outgoingLight.r,max(outgoingLight.g,outgoingLight.b));
        outgoingLight*=satin/(1.+satin*peak*.49);
        #include <opaque_fragment>
      `)
    }
  }
  const finishes=[[0xc7cbd2,0xf4f4f3,0xe2e1df],[0xe29873,0xffccb1,0xffbb91],[0x272832,0x757984,0x363846]].map(p=>p.map(c=>new T.Color(c)))

  // Capture colour and depth together. The drafting shader traces edges on the
  // same model, so even a spinning wheel lines up exactly across the divider.
  const target=new T.WebGLRenderTarget(1,1,{samples:Math.min(2,renderer.capabilities.maxSamples),depthTexture:new T.DepthTexture(1,1)})
  const pass=new T.Scene(), flat=new T.OrthographicCamera(-1,1,1,-1,0,1)
  // Isolate the luminous material before filtering. Two separable blurs keep
  // the hands sharp while allowing their light to spill onto the movement.
  const bloomTarget=()=>new T.WebGLRenderTarget(1,1,{depthBuffer:false})
  const bright=bloomTarget(),horizontal=bloomTarget(),halo=bloomTarget()
  const quad=new T.PlaneGeometry(2,2)
  const filter=new T.Scene()
  const blur={source:{value:target.texture},axis:{value:new T.Vector2()},extract:{value:true}}
  filter.add(new T.Mesh(quad,new T.ShaderMaterial({
    uniforms:blur,depthTest:false,depthWrite:false,
    vertexShader:'varying vec2 st; void main(){st=uv;gl_Position=vec4(position.xy,0.,1.);}',
    fragmentShader:`
      varying vec2 st;
      uniform sampler2D source;
      uniform vec2 axis;
      uniform bool extract;
      void main(){
        vec3 c=texture2D(source,st).rgb;
        if(extract){
          c*=smoothstep(.23,.68,max(max(c.r,c.g),c.b));
        }else{
          float weight=1.;
          for(int i=1;i<=7;i++){
            float k=float(i);
            float w=exp(-k*k*.064);
            c+=w*(texture2D(source,st+k*axis).rgb+texture2D(source,st-k*axis).rgb);
            weight+=2.*w;
          }
          c/=weight;
        }
        gl_FragColor=vec4(c,1.);
      }`
  })))
  function diffuse(source,destination,x,y,extract=false){
    blur.source.value=source.texture
    blur.axis.value.set(x,y)
    blur.extract.value=extract
    renderer.setRenderTarget(destination)
    renderer.render(filter,flat)
  }
  const uniforms={bloom:{value:halo.texture},frame:{value:target.texture},depth:{value:target.depthTexture},
    pixel:{value:new T.Vector2()},cut:{value:.68},night:{value:0},draft:{value:1}}
  pass.add(new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({
    uniforms, transparent:true, depthTest:false,depthWrite:false,
    vertexShader:'varying vec2 st; void main(){st=uv;gl_Position=vec4(position.xy,0.,1.);}',
    fragmentShader:`
    varying vec2 st;
    uniform sampler2D frame,depth,bloom;
    uniform float cut,night,draft;
    uniform vec2 pixel;
    float lum(vec2 p) {
      return dot(texture2D(frame,p).rgb,vec3(.28,.55,.17));
    }
    void main(){
      vec4 c=texture2D(frame,st);
      if(c.a<.01)discard;
      vec3 col=c.rgb/c.a;
      float l=lum(st);
      float z=texture2D(depth,st).r;
      float edge=0., ao=0.;
      // Contact shadow at three radii, using the orthographic depth buffer.
      // Ignore distant geometry as components separate in the exploded view.
      for(int i=0;i<8;i++) {
        float theta=float(i)*2.39996;
        vec2 direction=vec2(cos(theta),sin(theta));
        float radius=2.+float(i)*1.55;
        vec2 sampleAt=st+direction*pixel*radius;
        float dz=z-texture2D(depth,sampleAt).r;
        float shade=smoothstep(.00002,.00064,dz)*(1.-smoothstep(.006,.023,dz));
        ao+=shade*(1.-.43*dot(direction,vec2(.62,-.78)));
      }
      col=pow(max(col,vec3(.0)),vec3(1.08))*exp(-.151*ao);
      if(st.x<cut && draft>.0){
        for(int i=0;i<4;i++){
          vec2 delta=vec2(cos(float(i)*1.5708),sin(float(i)*1.5708))*pixel;
          float dz=texture2D(depth,st+delta).r-z;
          edge=max(edge,abs(dz)*260.+abs(l-lum(st+delta))*3.7);
        }
      }
      if(st.x<cut && draft>.0) {
        float hatch=sin((gl_FragCoord.x+gl_FragCoord.y)*.96);
        float ink=.06+(.12+.105*hatch)*(1.-l)+smoothstep(.13,1.,edge)*.84;
        col=mix(col,mix(vec3(.96,.972,1.),vec3(.006,.043,.33),ink),draft);
      }
      if(night>.0)col+=texture2D(bloom,st).rgb*night*1.2;
      gl_FragColor=vec4(col,c.a);
      #include <colorspace_fragment>
    }`
  })))
  let width,height
  function resize(){
    width=canvas.clientWidth
    height=canvas.clientHeight
    renderer.setPixelRatio(Math.min(devicePixelRatio,1.8,Math.sqrt((innerWidth < 800 ? 1120000:2050000)/(width*height))))
    renderer.setSize(width,height,false)
    target.setSize(canvas.width,canvas.height)
    const halfW=Math.ceil(canvas.width/2),halfH=Math.ceil(canvas.height/2)
    bright.setSize(halfW,halfH)
    horizontal.setSize(halfW,halfH)
    halo.setSize(halfW,halfH)
    uniforms.pixel.value.set(1/canvas.width,1/canvas.height)
  }
  function draw({x,y,r,rx,ry,rz,open,isolate,night,cut,draft,time,finish,backs,zoom,flash,spin,release,vision,detail,wound,winding,hue}){
    tick(time,spin,wound)
    crown.position.x=.938+.051*winding
    crown.quaternion.copy(threaded)
    crown.rotateOnAxis(spinAxis,.065+wound*Math.PI/300+detail*.13*Math.sin(time*.79))
    rig.rotation.set(rx,ry,rz,'YXZ')
    // Track the moving balance in local coordinates through the macro shot.
    const centre=bearing.set(-.312*zoom+1.076*detail,-.283*zoom,.028*zoom-.014*detail).applyQuaternion(rig.quaternion)
    x-=r*centre.x
    y+=r*centre.y
    camera.left=-x/r;camera.right=(width-x)/r
    camera.top=y/r;camera.bottom=(y-height)/r
    camera.updateProjectionMatrix()
    const smooth=x=>{const t=Math.min(1,Math.max(0,x));return t*t*(3-2*t)}
    // Lift the front and rear assemblies in sequence. The bracelet follows
    // the case while each screw turns about its own local shaft.
    for(const [part,distance,delay] of [[glass,1.88,0],[bezel,1.21,.02],[dial,.54,.14],
      [body,-.79,.07],[rear,-1.32,.12],[bracelet,-.79,.07]]){
      const sign=Math.sign(distance)
      part.position.z=distance*smooth((open-delay)/(1-delay))+sign*isolate*8
      part.visible=isolate<.998
      if(part===bracelet){
        part.position.z-=backs*7
        part.visible=part.visible&&backs<.995
      }
    }
    fasteners.forEach((cap,i)=>{
      const p=smooth((release-i*.047)/.66)
      cap.rotation.z=cap.userData.angle+p*Math.PI*4
      cap.position.z=.226+p*(.92+.075*Math.cos(i*1.7))
    })
    bezel.rotation.z=.065*open
    m.glass.uniforms.angle.value=time*.71
    m.glass.uniforms.lift.value=open
    m.glass.uniforms.shade.value=1-night*.89
    const shade=finish
    for(const [i,k] of ['steel','polish','brush'].entries()){
      outer[k].color.copy(finishes[0][i]).lerp(finishes[1][i],Math.min(shade,1)).lerp(finishes[2][i],Math.max(0,shade-1))
      outer[k].color.lerp(finishes[2][i],night)
    }
    bounce.value=1-night*.94
    scene.environmentIntensity=1.09-night*(.88+.168*vision)
    scene.environmentRotation.y=.18+.19*Math.sin(time*.61)+ry*.34
    sweepLight.value=flash
    key.intensity=1.87-night*(1.48+.34*vision)
    if(night<.01||time===glowTime)glow.copy(colors[hue])
    else glow.lerp(colors[hue],1-Math.exp(-12*Math.max(0,time-glowTime)))
    glowTime=time
    m.lume.emissive.copy(glow).multiplyScalar(night*(.96+.14*vision))
    uniforms.cut.value=cut/width
    uniforms.draft.value=draft
    uniforms.night.value=night
    renderer.setRenderTarget(target)
    renderer.render(scene,camera)
    if(night>0){
      const spread=Math.max(1,Math.min(2.5,Math.min(canvas.width,canvas.height)/790))
      diffuse(target,bright,0,0,true)
      diffuse(bright,horizontal,spread/bright.width,0)
      diffuse(horizontal,halo,0,spread/bright.height)
    }
    renderer.setRenderTarget(null)
    renderer.render(pass,flat)
  }
  resize()
  return {resize,draw}
}
