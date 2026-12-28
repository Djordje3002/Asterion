/* Asterion openworked movement. Dimensions are relative to the outer case radius.
   All wheels are local to their own pivots. Only rigid parts are batched together. */
window.createCalibre = function createCalibre(m) {
  const T = THREE, TAU = 2*Math.PI
  const movement = new T.Group(), dial = new T.Group()
  const wheels = []
  const {gold, black, dark, ruby, brush, polish, steel, blue, lume} = m
  function group(parent,x=0,y=0,z=0,angle=0) {
    const g = new T.Group()
    g.position.set(x,y,z)
    g.rotation.z = angle
    parent.add(g)
    return g
  }
  function part(parent,geo,mat,x,y,z) {
    const item = new T.Mesh(geo,mat)
    item.position.set(x,y,z)
    parent.add(item)
    return item
  }
  function disk(g,x,y,z,r,h,mat,n=24) {
    const geo = new T.CylinderGeometry(r,r,h,n).rotateX(Math.PI/2)
    return part(g,geo,mat,x,y,z)
  }
  function rail(g,x,y,z,l,w,h,mat,a=0) {
    const geo = new T.BoxGeometry(l,w,h).rotateZ(a)
    return part(g,geo,mat,x,y,z)
  }
  // z specifies the centre plane, including the two milled bevels.
  function cut(g,outline,z,h,mat,b=.002,edge=polish) {
    const geo = new T.ExtrudeGeometry(outline,{depth:h-2*b,bevelThickness:b,
      bevelSize:b,bevelSegments:1,bevelEnabled:b>0,curveSegments:10})
    geo.translate(0,0,b-h/2)
    // Separate polished walls from brushed faces without multi-material meshes.
    if (mat!==edge) {
      for (const section of geo.groups) {
        const shape = new T.BufferGeometry()
        for (const attr of ['position','normal','uv']) {
          const a=geo.attributes[attr]
          shape.setAttribute(attr,new T.BufferAttribute(a.array.subarray(
            section.start*a.itemSize,(section.start+section.count)*a.itemSize),a.itemSize))
        }
        part(g,shape,section.materialIndex ? edge:mat,0,0,z)
      }
    } else part(g,geo,mat,0,0,z)
  }
  const point = (angle,r) => new T.Vector2(Math.cos(angle)*r,Math.sin(angle)*r)
  const polygon = coords => new T.Shape(coords.map(([x,y])=>new T.Vector2(x,y)))
  const hole = (x,y,r) => new T.Path().absarc(x,y,r,0,TAU,true)
  function ring(g,x,y,z,r,w,h,mat,n=0,a=0,len=TAU) {
    const count = n || (r>.5 ? 100:r>.15 ? 56:28)
    // Lathe forms a continuous band with an inside wall, two faces and sloped shoulders.
    const bevel=Math.min(.002,w*.24,h*.24), R=r-w, t=h*.5
    const profile=[[R,-t+bevel],[R+bevel,-t],[r-bevel,-t],[r,-t+bevel],
      [r,t-bevel],[r-bevel,t],[R+bevel,t],[R,t-bevel],[R,-t+bevel]]
    const geo=new T.LatheGeometry(profile.map(([x,y])=>new T.Vector2(x,y)),count,a-Math.PI/2,len)
    geo.rotateX(Math.PI/2)
    part(g,geo,mat,x,y,z)
  }
  function screw(g,x,y,z,r=.027) {
    const angle=(x*27+y*8)%Math.PI
    disk(g,x,y,z,r,.005,black,16)
    disk(g,x,y,z+.003,r*.8,.005,polish,16)
    disk(g,x,y,z+.005,r*.72,.003,steel,16)
    rail(g,x,y,z+.007,r*1.28,r*.22,.002,black,angle)
  }
  function stone(g,x,y,z,r=.03) {
    disk(g,x,y,z,r*1.32,.005,black)
    disk(g,x,y,z+.004,r*1.18,.006,gold)
    ring(g,x,y,z+.007,r*1.15,r*.145,.003,polish,24)
    const jewel = new T.LatheGeometry([[.22,.003],[.96,.003],[1,.009],[.71,.015],[.53,.016],[.23,.014],[.22,.003]]
      .map(([p,h])=>new T.Vector2(r*p,h-.011)),24).rotateX(Math.PI/2)
    part(g,jewel,ruby,x,y,z+.011)
    disk(g,x,y,z+.015,r*.32,.004,dark,20)
    disk(g,x,y,z+.017,r*.19,.003,polish,12)
  }
  function spring(g,r,count,z,mat) {
    const pts=[]
    for(let i=0;i<=count*32;i++) {
      const p=point(i/32*TAU,.029+(r-.029)*i/(count*32))
      pts.push(new T.Vector3(p.x,p.y,z))
    }
    const curve=new T.CatmullRomCurve3(pts)
    part(g,new T.TubeGeometry(curve,count*36,.0032,4,false),mat,0,0,0)
  }
  const fixed=group(movement)
  ring(fixed,0,0,-.004,.783,.118,.168,dark)
  ring(fixed,0,0,.069,.711,.049,.037,brush)
  ring(fixed,0,0,.088,.675,.009,.007,polish)
  ring(fixed,0,0,-.062,.669,.06,.037,steel)
  for(let i=0;i<18;i++) {
    const a=i*TAU/18
    const p=point(a,.689)
    screw(fixed,p.x,p.y,.088,.016)
  }
  // Recessed mainplate with broad apertures between the different bridges.
  const bed=new T.Shape().absarc(0,0,.675,0,TAU,false)
  for(const [x,y,r] of [[-.312,-.283,.222],[.302,.302,.217],[.322,-.275,.218],
    [-.289,.304,.173],[0,0,.155],[-.02,.504,.105],[-.48,.103,.087],[-.02,-.55,.067]]) {
    bed.holes.push(hole(x,y,r))
  }
  cut(fixed,bed,-.039,.024,dark,.003,steel)
  // Gear train. Machined outer teeth and hollow spoked hubs share a pivot.
  function gear(x,y,r,teeth,spokes,z,rate,metal=gold) {
    const rotor=group(movement,x,y,z)
    const pitch=TAU/teeth, tooth=Math.min(.012,r*.12)
    const rim=new T.Shape()
    for(let k=0;k<teeth;k++) {
      for(const [phase,radius] of [[0,r-tooth],[.17,r],[.5,r],[.67,r-tooth]]) {
        const p=point((k+phase)*pitch,radius)
        if(!k&&!phase)rim.moveTo(p.x,p.y)
        else rim.lineTo(p.x,p.y)
      }
    }
    const inside=r-tooth-r*.113
    rim.holes.push(hole(0,0,inside))
    cut(rotor,rim,0,.013,metal,0,metal)
    ring(rotor,0,0,.006,inside+.005,.005,.004,metal)
    for(let i=0;i<spokes;i++) {
      const arm=group(rotor,0,0,0,i*TAU/spokes)
      const w=r*.06
      const bar=polygon([[.003,-w*2],[inside+.003,-w],[inside+.003,w],[.003,w*2]])
      cut(arm,bar,0,.01,metal,.001,metal)
    }
    disk(rotor,0,0,0,r*.255,.014,metal)
    disk(rotor,0,0,0,r*.14,.024,steel)
    disk(rotor,0,0,0,r*.078,.03,black)
    batch(rotor)
    wheels.push({rotor,rate})
  }
  gear(-.289,.304,.18,44,6,.006,.27)
  gear(-.043,.432,.106,26,5,.006,-.27*44/26,steel)
  gear(-.474,.115,.095,23,5,.006,-.27*44/23)
  gear(-.158,.107,.091,22,5,-.015,-.54,steel)
  gear(.009,.012,.161,42,6,.012,.105)
  gear(.354,-.255,.218,54,7,-.006,.126,steel)
  gear(.455,-.067,.101,26,5,.016,-.33)
  gear(.036,-.365,.115,28,5,.012,-.126*54/28)
  gear(-.075,-.525,.088,21,4,.012,.126*54/21)
  gear(-.484,-.039,.067,18,4,.026,1.7,steel)
  gear(.3,.292,.224,60,6,-.015,-.066)
  // Twin drums. A moving balance and its spring sit below the gold cock.
  const wheel=group(movement,-.312,-.283,.028)
  ring(wheel,0,0,0,.234,.017,.022,gold,72)
  ring(wheel,0,0,.012,.223,.004,.005,polish)
  for(let i=0;i<16;i++) {
    const a=i*TAU/16,p=point(a,.213)
    disk(wheel,p.x,p.y,.001,.011,.016,gold,10)
    if(i%4===0)rail(wheel,p.x*.5,p.y*.5,-.004,.221,.022,.016,gold,a)
  }
  disk(wheel,0,0,.003,.066,.022,gold)
  spring(wheel,.174,10,.018,blue)
  for(let k=0;k<24;k++){
    const a=k*TAU/24
    const u=point(a,.207)
    disk(wheel,u.x,u.y,.011,.006,.007,polish,10)
  }
  batch(wheel)
  const barrel=group(fixed,.3,.292,.022)
  ring(barrel,0,0,0,.226,.028,.042,black)
  ring(barrel,0,0,.02,.221,.007,.009,polish)
  spring(barrel,.195,13,.01,steel)
  disk(barrel,0,0,0,.064,.045,gold)
  // The winding barrel sits under an arched three-spoke bridge.
  for(let i=0;i<3;i++){
    const support=group(barrel,0,0,0,i*TAU/3+.52)
    cut(support,polygon([[-.01,-.037],[.132,-.023],[.208,-.063],[.22,0],[.206,.037],[.132,.017],[-.01,.036]]),
      .039,.018,dark,.003,polish)
    screw(support,.205,0,.05,.02)
  }
  disk(barrel,0,0,.046,.062,.017,brush)
  stone(barrel,0,0,.057,.037)
  // Openwork cock with flared ends and two pierced windows.
  const cock=group(fixed,-.312,-.283,.075,-.825)
  const span=new T.Shape()
  span.moveTo(-.335,-.058)
  span.quadraticCurveTo(-.43,.013,-.335,.067)
  span.bezierCurveTo(-.16,.044,-.123,.025,0,.081)
  span.bezierCurveTo(.144,.023,.21,.051,.336,.069)
  span.quadraticCurveTo(.426,0,.336,-.068)
  span.bezierCurveTo(.15,-.038,.105,-.036,0,-.08)
  span.bezierCurveTo(-.147,-.034,-.2,-.038,-.335,-.058)
  for(const side of [-1,1]) {
    const win=new T.Path()
    win.moveTo(.089*side,.027)
    win.lineTo(.263*side,.039)
    win.quadraticCurveTo(.244*side,.001,.264*side,-.037)
    win.lineTo(.089*side,-.027)
    win.quadraticCurveTo(.1*side,0,.089*side,.027)
    span.holes.push(win)
  }
  cut(cock,span,0,.018,gold,.004,gold)
  for(const side of [-1,1]) screw(cock,side*.316,0,.011,.045)
  stone(cock,0,0,.01,.05)
  // Faceted links between jewel bearings.
  function bridge(x,y,X,Y,w,z,mat) {
    const l=Math.hypot(X-x,Y-y),arm=group(fixed,x,y,z,Math.atan2(Y-y,X-x))
    cut(arm,polygon([[0,-w],[l*.67,-w*.49],[l,-w*.8],[l,w*.8],[l*.73,w*.59],[0,w]]),
      0,.023,mat,.004,polish)
    for(const p of [0,l])disk(arm,p,0,0,p?w*.85:w*1.05,.024,mat)
  }
  const train=[[-.582,.302],[-.289,.304],[-.194,.494],[-.051,.445],[.078,.639]]
  for(let i=1;i<train.length;i++)bridge(...train[i-1],...train[i],.044,.048,dark)
  train.forEach(([x,y],i)=>i===0||i===4?screw(fixed,x,y,.061):stone(fixed,x,y,.061,.026))
  bridge(-.289,.304,-.158,.107,.045,.048,dark)
  bridge(-.158,.107,.012,.012,.045,.048,dark)
  stone(fixed,-.158,.107,.061,.027)
  bridge(.002,.004,.455,-.067,.058,.05,brush)
  bridge(.455,-.067,.644,.047,.051,.05,brush)
  bridge(.455,-.067,.354,-.255,.053,.05,brush)
  bridge(.354,-.255,.199,-.589,.062,.05,brush)
  bridge(.354,-.255,.55,-.313,.049,.05,brush)
  bridge(.354,-.255,.036,-.365,.047,.05,brush)
  for (const p of [[.455,-.067],[.354,-.255],[.036,-.365]])stone(fixed,...p,.064,.028)
  for (const p of [[.644,.047],[.199,-.589],[.55,-.313]])screw(fixed,...p,.064,.029)
  // Chamfered bridge highlights and a double track along the balance.
  for (let i=0;i<72;i++){
    const angle=i*TAU/72
    const p=point(angle,.69)
    rail(fixed,p.x,p.y,.091,i%6===0?.024:.01,.0025,.002,steel,angle)
  }
  for(const side of [-1,1]){
    rail(cock,side*.165,side*.049,.010,.204,.004,.002,polish,side>0?.08:-.08)
    ring(cock,.316*side,0,.01,.044,.003,.003,dark)
  }
  disk(fixed,0,0,.066,.078,.028,black)
  disk(fixed,0,0,.087,.053,.031,gold)
  // Reverse side and counterweighted winding rotor.
  const back=group(fixed,0,0,-.049)
  back.rotation.y=Math.PI
  ring(back,0,0,.023,.758,.077,.023,brush)
  ring(back,0,0,.036,.749,.008,.005,polish)
  for(let i=0;i<10;i++) {
    const p=point(TAU*i/10+.11,.713)
    screw(back,p.x,p.y,.037,.029)
  }
  for(const [x,y] of [[.289,.304],[-.3,.292],[.312,-.283],[-.354,-.255]]) {
    const d=Math.hypot(x,y),a=Math.atan2(y,x)
    const bearing=group(back,0,0,.016,a)
    rail(bearing,.337,0,0,.668,.063,.018,brush)
    disk(bearing,d,0,.001,.052,.019,steel)
    stone(bearing,d,0,.012,.028)
  }
  const rotor=group(movement,0,0,-.11)
  rotor.rotation.y=Math.PI
  const arc=new T.Shape()
  arc.absarc(0,0,.636,Math.PI+.19,TAU-.19,false)
  arc.absarc(0,0,.476,TAU-.19,Math.PI+.19,true)
  arc.closePath()
  cut(rotor,arc,0,.036,gold,.004,gold)
  for (let i=-27;i<=27;i++) {
    const a=i*.047-Math.PI/2, p=point(a,.554)
    rail(rotor,p.x,p.y,.018,.119,.006,.002,dark,a+.25)
  }
  for(const dir of [-1,1]) {
    const rib=group(rotor,0,0,0,-Math.PI/2+dir*.872)
    const arm=polygon([[-.01,-.075],[.417,-.045],[.512,-.098],[.555,.102],[.39,.038],[0,.077]])
    arm.holes.push(polygon([[.138,-.029],[.378,-.015],[.378,.013],[.138,.029]]))
    cut(rib,arm,0,.031,dark,.004,polish)
    screw(rib,.47,0,.018,.033)
  }
  disk(rotor,0,0,0,.145,.034,brush,48)
  ring(rotor,0,0,.017,.124,.01,.006,gold)
  for(let i=0;i<12;i++){
    const p=point(i*TAU/12,.088)
    disk(rotor,p.x,p.y,.018,.015,.007,polish,12)
  }
  screw(rotor,0,0,.019,.047)
  batch(rotor)
  batch(fixed)
  // Chapter ring and applied baton hour markers.
  const track=group(dial)
  ring(track,0,0,.111,.76,.097,.009,blue,128)
  ring(track,0,0,.117,.758,.006,.004,polish)
  ring(track,0,0,.115,.667,.007,.004,polish)
  ring(track,0,0,.117,.747,.0016,.001,steel,160)
  ring(track,0,0,.117,.691,.002,.0015,dark,160)
  ring(track,0,0,.119,.673,.002,.002,steel,160)
  // Fine stepped minute track with circular lume pips just inside the indices.
  for(let j=0;j<12;j++) {
    const pos=point(TAU*j/12,.612)
    if(j===3)continue
    disk(track,pos.x,pos.y,.117,.013,.008,polish)
    disk(track,pos.x,pos.y,.122,.009,.003,lume)
  }
  for(let i=0;i<60;i++) {
    const idx=group(track,0,0,0,i*TAU/60)
    if(i%5===0) {
      for(const delta of i===15?[-.02,.02]:[0]) {
        const mount=group(idx,0,delta,0)
        const h=i===15?.016:.019
        cut(mount,polygon([[.631,-h*.72],[.737,-h],[.737,h],[.631,h*.72]]),.118,.009,steel,.002,polish)
        rail(mount,.687,0,.124,.085,.021,.002,lume)
      }
    } else rail(idx,.723,0,.117,.024,.005,.002,steel)
    for(const offset of [-.33,.33]) {
      const a=TAU*offset/60,p=point(a,.739)
      rail(idx,p.x,p.y,.117,.01,.002,.002,steel,a)
    }
  }
  // Letterforms are vector geometry, legible even on a macro zoom.
  const letters={
    A:'001220',S:'220201212000',T:'0222/1210',
    E:'22020020/0111',R:'0002222101/1120',I:'0222/1210/0020',
    O:'0002222000',N:'00022022'
  }
  const label=group(track,0,.569,.111)
  cut(label,polygon([[-.216,-.033],[.216,-.033],[.232,.029],[0,.047],[-.232,.029]]),0,.011,blue,.002,dark)
  ;[...'ASTERION'].forEach((key,i)=>{
    const glyph=group(label,(i-3.5)*.048,0,.006)
    if(key==='A')rail(glyph,0,-.006,0,.018,.004,.002,steel)
    for(const stroke of letters[key].split('/')){
      for(let j=2;j<stroke.length;j+=2){
        const x=(stroke[j-2]-1)*.013,y=(stroke[j-1]-1)*.018
        const X=(stroke[j]-1)*.013,Y=(stroke[j+1]-1)*.018
        rail(glyph,(x+X)/2,(y+Y)/2,0,Math.hypot(Y-y,X-x)+.003,.0045,.002,steel,Math.atan2(Y-y,X-x))
      }
    }
  })
  batch(track)
  function hand(length,width,z) {
    const arm=group(dial,0,0,z)
    const h=width*.5
    const profile=polygon([[-.107,-h*.37],[-.087,-h*.6],[.076,-h*.68],[.134,-h],
      [length-.057,-h*.72],[length,0],[length-.057,h*.72],[.134,h],[.076,h*.68],[-.087,h*.6],[-.107,h*.37]])
    cut(arm,profile,0,.006,gold,.0017,gold)
    cut(arm,polygon([[.135,-h*.49],[length-.054,-h*.37],[length-.031,0],[length-.054,h*.37],[.135,h*.49]]),
      .0035,.0018,lume,0,lume)
    disk(arm,0,0,0,.057,.007,gold)
    batch(arm)
    return arm
  }
  const hour=hand(.433,.07,.129),minute=hand(.628,.048,.139)
  const sweep=group(dial,0,0,.146)
  rail(sweep,.252,0,0,.866,.007,.002,gold)
  disk(sweep,-.148,0,.0003,.021,.002,ruby,16)
  disk(sweep,0,0,0,.041,.003,polish)
  disk(sweep,0,0,.002,.029,.002,black)
  disk(sweep,0,0,.003,.015,.001,gold)
  batch(sweep)
  function tick(seconds,throwAngle=0,wound=0) {
    const t=seconds
    hour.rotation.z=Math.PI/2-TAU*(10+9/60+(t+wound)/3600)/12
    minute.rotation.z=Math.PI/2-TAU*(9+(t+wound)/60)/60
    sweep.rotation.z=Math.PI/2-TAU*(35+t)/60
    wheel.rotation.z=2.75*Math.sin(t*TAU*3)
    rotor.rotation.z=.56*Math.sin(.85*t)+.16*Math.sin(1.65*t)-.24+throwAngle
    for(const {rotor,rate} of wheels)rotor.rotation.z=t*rate
  }
  tick(0)
  return {movement,dial,tick}
}
