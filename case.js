/* ARC 01. Distances in case radii, with +Z toward the dial.
   Consecutive profiles describe machining passes. Separate bands keep the
   edges of a chamfer sharp while sharing normals around its perimeter. */
window.createCase = function createCase(m) {
  const T = THREE, pi = Math.PI, tau = 2*pi
  const {steel,polish,dark,black,brush,blue} = m
  const body = new T.Group(), bezel = new T.Group(), glass = new T.Group()
  const rear = new T.Group(), bracelet = new T.Group()
  function mesh(parent, geom, mat, x=0,y=0,z=0) {
    const obj = new T.Mesh(geom,mat)
    obj.position.set(x,y,z)
    parent.add(obj)
    return obj
  }
  function group(parent,x,y,z) {
    const obj = new T.Group()
    obj.position.set(x,y,z)
    parent.add(obj)
    return obj
  }
  function profile(parent, outline, passes) {
    const bands = new Map(), n = outline.length
    let previous
    for (const [r,z,material] of passes) {
      const next = outline.map(([x,y]) => {
        if(typeof r === 'function') return r(x,y,z)
        return [x*r,y*r,z]
      })
      if (previous && material) {
        if (!bands.has(material)) bands.set(material,{p:[],t:[],uv:[]})
        const {p,t,uv}=bands.get(material), start=p.length/3
        for (let i=0;i<n;i++) {
          const a = start+2*i, b = start+2*((i+1)%n)
          t.push(a,b,a+1,b,b+1,a+1)
          for (const point of [previous[i],next[i]]) {
            p.push(...point)
            uv.push(.5+point[0]*.48,.5+point[1]*.48)
          }
        }
      }
      previous = next
    }
    for(const [mat,{p,t,uv}] of bands) {
      const g = new T.BufferGeometry()
      g.setIndex(t)
      g.setAttribute('position', new T.Float32BufferAttribute(p,3))
      g.setAttribute('uv', new T.Float32BufferAttribute(uv,2))
      g.computeVertexNormals()
      mesh(parent,g,mat)
    }
  }
  const circle = n => Array.from({length:n},(_,i)=>[Math.cos(tau*i/n),Math.sin(tau*i/n)])
  const dial = circle(160)
  // Ray/arc intersections keep the faceted rim concentric with the sapphire.
  function polygon(apothem,fillet=.085, sides=8) {
    const a = pi/sides, d = (apothem-fillet)/Math.cos(a)
    return (x,y,z) => {
      const h = Math.abs((Math.atan2(y,x)+tau+a)%(2*a)-a)
      const u = a-h
      const r = apothem*Math.tan(h) < d*Math.sin(a)
        ? apothem/Math.cos(h)
        : d*Math.cos(u)+Math.sqrt(Math.max(0,fillet**2-(d*Math.sin(u))**2))
      return [x*r,y*r,z]
    }
  }
  const oct = r=>polygon(r,.119)
  profile(bezel,dial,[
    [oct(.899),.105],[oct(.932),.129,polish],[oct(.934),.186,steel],
    [oct(.933),.193,polish],[oct(.904),.223,polish],[oct(.898),.226,steel],
    [.793,.226,brush],[.778,.221,polish],[.764,.201,steel],
    [.763,.192,black],[.763,.164,dark],[.782,.153,polish],
    [.789,.143,black],[.796,.105,dark],[oct(.899),.105,steel]
  ])
  // Dark gasket and reflected light along the edge of the crystal.
  profile(bezel,dial,[[.760,.177],[.760,.198,dark],[.761,.201,polish],[.768,.201,black]])
  mesh(glass,new T.CircleGeometry(.760,128),m.glass,0,0,.197)

  const fasteners=[],rack=new T.Group()
  function screw(parent,x,y,z,angle,size=1) {
    const cap=group(parent,x,y,z)
    cap.rotation.z=angle
    cap.scale.setScalar(size)
    if(parent===rack){
      const socket=mesh(bezel,new T.CylinderGeometry(.048,.048,.003,24),black,x,y,z+.0001)
      socket.rotation.x=pi/2
      const pin=mesh(cap,new T.CylinderGeometry(.023,.02,.164,18),steel,0,0,-.082)
      pin.rotation.x=pi/2
      for(let j=0;j<8;j++){
        const ridge=mesh(cap,new T.TorusGeometry(.022,.0028,4,18),polish,0,0,-.063-.0125*j)
        ridge.rotation.x=.09
      }
      cap.userData.angle=angle
      fasteners.push(cap)
    }
    const hex = r=>polygon(r,.005,6)
    profile(cap,circle(36),[
      [hex(.050),0],[hex(.050),.0006,polish],[hex(.045),.0036,dark],
      [hex(.042),.002,black],[.039,.002,black],[.037,.004,polish],
      [.0355,.005,steel],[0,.005,dark]
    ])
    // Two independently chamfered lands form a true recessed screwdriver slot.
    for (const dir of [-1,1]) {
      const half = Array.from({length:16},(_,i)=>{
        const t = .122 + (pi-.244)*i/15
        return [dir*Math.cos(t),dir*Math.sin(t)]
      })
      profile(cap,half,[[.0355,.0047],[.0355,.007,steel],[.032,.010,polish],[()=>[0,dir*.015,.010],.010,brush]])
    }
  }
  for(let i=0;i<8;i++) {
    const a = tau*(i+.5)/8
    screw(rack,.876*Math.cos(a),.876*Math.sin(a),.226,a+pi*.5)
  }

  // The upper shoulders ramp toward the end links.
  function middle(k) {
    return (x,y,z) => {
      const a=Math.abs(x), b=Math.abs(y)
      const radius=k / Math.max(a/.959,b/.988,(a+.85*b)/1.378,(a+.48*b)/1.134,(a+.12*b)/.978)
      return [radius*x,radius*y,z-.067*Math.max(0,(b-.7)/.3)]
    }
  }
  profile(body,dial,[
    [middle(.948),-.131],[middle(.998),-.094,polish],[middle(1),-.081,steel],
    [middle(1),.029,brush],[middle(.993),.042,polish],[middle(.956),.081,polish],
    [middle(.948),.085,brush],[.809,.085,brush],[.797,.064,dark],
    [.797,-.113,steel],[.807,-.131,dark],[middle(.948),-.131,brush]
  ])
  profile(body,dial,[
    [oct(.888),.079],[oct(.894),.082,polish],[oct(.894),.087,black],
    [oct(.899),.092,steel],[oct(.899),.097,dark],[oct(.895),.106,black],
    [.797,.106,dark],[.797,.076,steel],[oct(.888),.079,black]
  ])
  // Winding stem, grip and recessed signet.
  const crown=group(new T.Group(),.938,0,-.014)
  crown.rotation.y=pi/2
  const flutes = scale=>(x,y,z)=>{
    const theta = Math.atan2(y,x)
    const r = scale*(.128+.0085*Math.cos(32*theta))
    return [x*r,y*r,z]
  }
  profile(crown,circle(256),[
    [.109,-.017],[.124,.01,dark],[.124,.024,polish],[.11,.028,steel],[.1,.034,black],
    [.102,.045,steel],[.119,.053,polish],[.119,.056,dark],[flutes(.98),.068,polish],[flutes(1),.071,steel],
    [flutes(1),.172,brush],[flutes(.996),.178,steel],[.119,.191,polish],[.115,.196,steel],[.11,.198,dark],[.104,.205,polish],
    [.088,.205,brush],[.081,.198,polish],[.079,.196,black],[.076,.197,polish],[.074,.199,blue],[0,.202,blue]
  ])
  // A small applied steel monogram on the domed enamel end cap.
  for(const points of [
    [[-.056,-.04], [0,.056], [.056,-.04],[.035,-.04],[0,.019],[-.035,-.04]],
    [[-.019,-.04],[0,-.006],[.019,-.04]]]){
    const shape=new T.Shape(points.map(([x,y])=>new T.Vector2(x,y)))
    const logo=new T.ExtrudeGeometry(shape,{depth:.003,bevelEnabled:true,bevelSize:.0015,bevelThickness:.0015,bevelSegments:2})
    mesh(crown,logo,polish,0,0,.201)
  }
  for(let j=0;j<32;j++){
    const a=j*tau/32
    const marker=mesh(crown,new T.BoxGeometry(.0025,.008,.001),dark,.096*Math.sin(a),.096*Math.cos(a),.205)
    marker.rotation.z=-a
  }
  const stem=mesh(body,new T.CylinderGeometry(.052,.052,.15,32),polish,1.003,0,-.014)
  stem.rotation.z=pi/2
  for(let i=0;i<6;i++){
    const ridge=mesh(body,new T.TorusGeometry(.052,.004,6,32),dark,.975+i*.012,0,-.014)
    ridge.rotation.y=pi/2
  }
  profile(rear,dial,[
    [.897,-.130],[.906,-.143,dark],[.906,-.156,steel],
    [.882,-.186,polish],[.874,-.192,steel],[.743,-.192,brush],
    [.726,-.18,polish],[.715,-.166,dark],[.715,-.151,black],
    [.789,-.146,steel],[.807,-.130,dark],[.897,-.130,steel]
  ].reverse().map(([r,z],i,all)=>[r,z,all[i-1]?.[2]]))
  const caseBack=group(rear,0,0,-.192)
  caseBack.rotation.y=pi
  mesh(caseBack,new T.CircleGeometry(.722,128),m.glass,0,0,-.027)
  for (let i=0;i<8;i++){
    const a = (i+.5)*pi/4
    screw(caseBack,.811*Math.cos(a),.811*Math.sin(a),0,a,.65)
  }
  if(typeof document !== 'undefined') {
    const c=document.createElement('canvas')
    c.width=c.height=1536
    const ctx=c.getContext('2d')
    ctx.translate(768,768)
    ctx.font='600 38px Arial'
    ctx.fillStyle='#14171e'
    ctx.textAlign='center'
    ctx.textBaseline='middle'
    ;['ASTERION','ARC 01','ATELIER','Nº 001'].forEach((line,j)=>{
      for(let i=0;i<line.length;i++){
        ctx.save()
        ctx.rotate(pi*.5*j+(i-(line.length-1)/2)*.066)
        ctx.fillText(line[i],0,-.809*768)
        ctx.restore()
      }
    })
    const marks=new T.CanvasTexture(c)
    marks.colorSpace=T.SRGBColorSpace
    const ink=new T.MeshBasicMaterial({map:marks,alphaTest:.25})
    const band=new T.RingGeometry(.752,.87,128)
    const {position,uv}=band.attributes
    for(let i=0;i<position.count;i++)
      uv.setXY(i,.5+.5*position.getX(i),.5+.5*position.getY(i))
    mesh(caseBack,band,ink,0,0,.0006)
  }

  // Each bracelet link has its own frame along the closed wrist curve.
  const track=new T.CurvePath()
  const V=(y,z)=>new T.Vector2(y,z)
  track.add(new T.CubicBezierCurve(V(.956,-.061),V(1.445,-.085),V(1.617,-.47),V(1.617,-1.12)))
  track.add(new T.CubicBezierCurve(V(1.617,-1.12),V(1.617,-2.25),V(1.21,-2.64),V(0,-2.64)))
  function point(t) {
    const v=track.getPoint(t)
    return new T.Vector3(0,v.x,v.y)
  }
  function link(parent,width,height,depth,edge,face,wall) {
    const contour=[]
    for(let j=0;j<4;j++){
      for(let i=0;i<4;i++) {
        const a=j*pi/2+i*pi/6
        contour.push([Math.cos(a),Math.sin(a),j])
      }
    }
    // Signs are explicit because each quadrant shares two axial tangents.
    const outline = inset => (x,y,z) => {
      const r=edge*1.6, corner=Math.max(.002,r-inset)
      const px=Math.sign(x)*(width/2-r)+corner*x
      const py=Math.sign(y)*(height/2-r)+corner*y
      return [px,py,z-.095*px*px-.42*py*py]
    }
    for(const coord of contour){
      const j=coord[2]
      if(Math.abs(coord[0])<.00001)coord[0]=(j===1||j===2)?-.00001:.00001
      if(Math.abs(coord[1])<.00001)coord[1]=j>=2?-.00001:.00001
    }
    const d=depth/2
    profile(parent,contour,[
      [0,-d],[outline(edge),-d,wall],[outline(0),-d+edge,polish],
      [outline(0),d-edge,wall],[outline(edge),d,polish],[0,d,face]
    ])
    // Analytic derivatives keep the shallow domed surfaces optically smooth.
    for (const item of parent.children) {
      if (!item.isMesh) continue
      const {position,normal}=item.geometry.attributes
      for(let i=0;i<position.count;i++) {
        if(Math.abs(normal.getZ(i))<.94) continue
        const sign=Math.sign(normal.getZ(i))
        const x=position.getX(i)*.19, y=position.getY(i)*.84
        const k=sign/Math.hypot(x,y,1)
        normal.setXYZ(i,k*x,k*y,k)
      }
    }
  }
  const count=17
  for (const side of [0,pi]) {
    const half=group(bracelet,0,0,0)
    half.rotation.z=side
    for(let i=0;i<count;i++){
      const p=point(i/count), q=point((i+1)/count)
      const length=p.distanceTo(q)
      const centre=p.clone().lerp(q,.5)
      const plate=group(half,0,centre.y,centre.z)
      const width=.808+.26*Math.exp(-i*.34)
      plate.rotation.x=Math.atan2(q.z-p.z,q.y-p.y)
      link(plate,width,length-.009,.139,.019,brush,steel)
      for (const sign of [-1,1]) {
        const join=group(half,sign*width*.241,p.y,p.z-.002)
        const prev=point(Math.max(0,(i-1)/count))
        join.rotation.x=Math.atan2(q.z-prev.z,q.y-prev.y)
        join.position.y-=.048*Math.sin(join.rotation.x)
        join.position.z+=.048*Math.cos(join.rotation.x)
        const socket=group(join,0,0,-.007)
        link(socket,.142,.156,.066,.012,dark,black)
        link(join,.123,.147,.074,.016,polish,steel)
        const pin=mesh(plate,new T.CylinderGeometry(.028,.028,.008,16),dark,sign*(width/2-.002),0,-.025)
        pin.rotation.z=pi/2
        const tip=mesh(plate,new T.CylinderGeometry(.022,.022,.009,16),polish,sign*(width/2-.0015),0,-.025)
        tip.rotation.z=pi/2
      }
    }
  }
  const assembly={ body, bezel, glass, rear, bracelet }
  for (const [name,part] of Object.entries(assembly)) {
    part.name=name
    window.batch(part)
  }
  fasteners.forEach(cap=>{window.batch(cap);bezel.add(cap)})
  window.batch(crown)
  body.add(crown)
  return {...assembly,fasteners,crown}
}
