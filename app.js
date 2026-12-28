'use strict'
;(() => {
const $=s=>document.querySelector(s), all=s=>[...document.querySelectorAll(s)]
const css=document.documentElement.style, canvas=$('#watch'), handle=$('#handle'), input=$('#handle input')
const dialog=$('dialog'), action=$('#action'), reduced=matchMedia('(prefers-reduced-motion:reduce)')
const anchors=all('.anchors div'), swatches=all('.metals button'), pi=Math.PI
const chapters=[
  // name, line one, line two, eyebrow, action, paper, ink, accent, size, orientation XYZ
  ['Blueprint','Arc','One','Openworked automatic','Explore the watch','f4f4ef','0d172f','1646c1',.359,.026,-.12,-.112],
  ['Openwork','Open','Heart','The balance wheel','Separate the case','153fb4','ffffff','cfddff',.634,-.09,-.12,.15],
  ['Assembly','41','mm','Case study','Isolate movement','f2f1ec','0b132b','1742b5',.211,.325,1.125,-.19],
  ['Calibre','Cal.','A01','Automatic movement','Follow the balance','1039aa','ffffff','cadcff',.525,.05,.02,.04],
  ['Balance','3','Hz','Balance frequency','Turn it over','111c38','ffffff','ebba81',1.32,-.21,-.22,.18],
  ['Winding rotor','Self','Winding','Oscillating weight','Switch off lights','1238a1','ffffff','c4d6ff',.536,.14,pi+.15,-.27],
  ['Luminescence','After','Dark','Luminous inlays','See night vision','090f1c','ffffff','71ffda',.332,-.053,2*pi+.43,.08],
  ['Night vision','Night','Vision','Photoluminescent dial','Inspect crown','020710','e7f5f8','69ffca',.631,.05,2*pi-.035,-.014],
  ['Crown','Fine','Cut','Fluted winding crown','Change finish','19191c','fff9ef','e7b486',1.78,-.31,2*pi-1.12,-.26],
  ['Finishes','Rose','Gold','Choose a finish','Replay','e7e6e1','111a2e','1847b9',.276,-.035,2*pi-.21,-.08]
]
const clamp=(n,a=0,b=1)=>Math.max(a,Math.min(n,b))
const ease=n=>{const t=clamp(n);return t*t*(3-2*t)}
const lerp=(a,b,t)=>a+(b-a)*t
const color=(a,b,t)=>'rgb('+[0,2,4].map(i=>Math.round(lerp(parseInt(a.slice(i,i+2),16),parseInt(b.slice(i,i+2),16),t))).join(',')+')'
const num=i=>String(i+1).padStart(2,'0')
let w,h,step,narrow,index=-1,time=0,pose=0,last=0,frame=0,paused=reduced.matches
let drag=null, yaw=0, pitch=0, tx=0,ty=0, lookX=0,lookY=0,finish=1,tint=1, studio
let flow=0,pan=0,tilt=0,offsetX=0,windStart=0,windStep=0,wound=0,windProgress=1,hue=0
const lastScene=chapters.length-1
const pigments=['69ffca','60d3ff','ffab42']
const lights=all('.lumens button'),wind=$('#wind')
function setPigment(i){
  hue=i
  lights.forEach((b,j)=>b.setAttribute('aria-pressed',i===j))
  request()
}
lights.forEach((b,i)=>b.onclick=()=>{interrupt();setPigment(i)})
function turnCrown(){
  if(windProgress<1)return
  windStart=wound
  windStep=300
  windProgress=paused||reduced.matches?1:0
  if(windProgress===1)wound+=300
  request()
}
wind.onclick=()=>{interrupt();turnCrown()}
const tour=$('#tour'),stage=$('#stage'),copy=$('#copy')
let destination=null, journey=null, playing=false, cursor=0, intro=reduced.matches?4:0
let userSplit=false, colorMotion=1, prevFinish=1
const setPlay=on=>{
  playing=on
  tour.classList.toggle('running',on)
  tour.setAttribute('aria-label',on?'Stop tour':'Play tour')
  $('#tour span').textContent=on?'Stop tour':'Play tour'
  if(!on)$('#filmBar').style.transform='scaleX(0)'
}
function navigate(n){
  const i=(n+chapters.length)%chapters.length
  if(dialog.open) dialog.close()
  setPlay(false)
  resetAngle()
  flow=0
  destination=i
  journey={from:pose,to:i,elapsed:0,duration:1.32+Math.min(2.4,Math.max(0,Math.abs(pose-i)-1)*.49)}
  anchors[i].scrollIntoView({behavior:'instant'})
  request()
}
function interrupt(endIntro=true){
  if(playing){
    anchors[Math.round(pose)].scrollIntoView({behavior:'instant'})
    setPlay(false)
  }
  destination=null
  journey=null
  if(endIntro)intro=4
  request()
}
tour.onclick=()=>{
  if(playing){interrupt();return}
  setPause(false)
  journey=destination=null
  cursor=intro=pose=flow=wound=windStart=windStep=0
  windProgress=1
  setPigment(0)
  userSplit=false
  chooseMetal(1,false)
  resetAngle()
  anchors[0].scrollIntoView({behavior:'instant'})
  setPlay(true)
  request()
}
const advance=dir=>navigate((destination??index)+dir)
for(const b of all('[data-go]')) b.onclick=()=>navigate(+b.dataset.go)
for(let i=0;i<chapters.length;i++){
  const label=chapters[i][0]
  const b=document.createElement('button')
  b.title=label
  b.setAttribute('aria-label','View '+label)
  b.onclick=()=>navigate(i)
  $('.progress').append(b)
  const entry=document.createElement('button')
  entry.innerHTML='<small>'+num(i)+'</small>'+label
  entry.onclick=()=>navigate(i)
  $('#chapters').append(entry)
}
const stops=all('.progress button'), entries=all('#chapters button')
$('#index').onclick=()=>{interrupt();dialog.showModal()}
$('.top button').onclick=()=>dialog.close()
dialog.onclick=e=>{const b=dialog.getBoundingClientRect();if(e.target===dialog&&(e.clientX<b.left||e.clientX>b.right||e.clientY<b.top||e.clientY>b.bottom))dialog.close()}
const pauseButton=$('#pause')
function setPause(val){
  paused=val
  if(val)interrupt()
  pauseButton.textContent=paused?'Resume animation':'Pause animation'
  request()
}
pauseButton.onclick=()=>{setPause(!paused);dialog.close()}
reduced.onchange=()=>setPause(reduced.matches)
all('.buttons button').forEach((b,i)=>b.onclick=()=>advance(i?1:-1))
action.onclick=()=>advance(1)
const metals=[['Brushed','Steel','254695'],['Rose','Gold','a35532'],['Black','Onyx','3b4454']]
function chooseMetal(i,motion=true){
  prevFinish=tint
  finish=i
  colorMotion=motion&&!reduced.matches&&!paused?0:1
  if(colorMotion===1)tint=i
  swatches.forEach((s,j)=>s.setAttribute('aria-pressed',j===i))
  $('output').textContent=swatches[i].title
  if(index===lastScene)display(lastScene)
  request()
}
swatches.forEach((b,i)=>b.onclick=()=>{interrupt();chooseMetal(i)})
window.addEventListener('keydown',e=>{
  if(e.defaultPrevented||e.altKey||e.ctrlKey||e.metaKey||dialog.open||e.target===input)return
  const dir={ArrowRight:1,ArrowLeft:-1,ArrowUp:-1,ArrowDown:1}[e.key]
  if(dir){e.preventDefault();advance(dir)}
})
$('#ticks').innerHTML=Array.from({length:120},(_,i)=>'<path transform="rotate('+i*3+')" d="M0 -209v-'+(i%10?i%2?6:11:21)+'" />').join('')
function fit(){
  const title=$('h1')
  title.style.transform='none'
  const width=Math.max(...all('h1 span').map(b=>b.offsetWidth))
  const scale=narrow?Math.min(1,w*.86/title.offsetWidth):Math.min(1,w*(index===5?.316:.338)/width)
  title.style.transform='scaleX('+scale+')'
}
function display(i){
  index=i
  stage.dataset.scene=i
  const [name,first,second,eyebrow,cta]=i===lastScene
    ? ['Finishes',...metals[finish].slice(0,2),'Choose a finish','Replay']:chapters[i]
  $('h1 span').textContent=first
  $('h1 span+span').textContent=second
  $('.eyebrow span').textContent=eyebrow
  $('.fig strong').textContent='Fig. '+num(i)
  $('.fig span').textContent=name
  $('.hint label').textContent=i&&i!==2?'Drag to rotate':'Drag to reveal'
  $('.metals').hidden=i!==lastScene
  $('.lumens').hidden=i!==7
  wind.hidden=i!==8
  $('#beat').hidden=i!==4
  action.hidden=i===lastScene
  $('#action span').textContent=cta
  handle.hidden=i!==0&&i!==2
  canvas.setAttribute('aria-label','Arc One — '+name)
  titleCurrent(stops,i)
  titleCurrent(entries,i)
  titleCurrent(all('nav button'),i<2?0:i<lastScene?1:2)
  fit()
  if(!reduced.matches){
    for(const [j,el] of all('.eyebrow,h1 span,#action,.metals,.lumens,#wind,.fig').entries()){
      el.getAnimations().forEach(a=>a.cancel())
      el.animate([{opacity:0,translate:'0 .55em',clipPath:'inset(0 0 96% 0)'},{opacity:1,translate:'0 0',clipPath:'inset(0 -4% -12% -4%)'}],
        {duration:480,delay:j*29,fill:'backwards',easing:'cubic-bezier(.2,.8,.16,1)'})
    }
  }
}
function titleCurrent(items,n){items.forEach((b,i)=>i===n?b.setAttribute('aria-current','true'):b.removeAttribute('aria-current'))}
function resize(){
  w=canvas.clientWidth;h=canvas.clientHeight;step=anchors[1].offsetTop
  narrow=matchMedia('(max-width:760px),(max-aspect-ratio:9/10)').matches&&!matchMedia('(max-height:520px) and (orientation:landscape)').matches
  offsetX=stage.offsetLeft
  studio?.resize()
  fit();request()
}
function resetAngle(){drag=null;tx=ty=yaw=pitch=0}
function syncUserRotation(dt){
  const amount=drag||paused?1:1-Math.exp(-dt*9)
  pan=lerp(pan,yaw,amount)
  tilt=lerp(tilt,pitch,amount)
}
canvas.onpointerdown=e=>{
  if(!e.isPrimary)return
  if(playing)interrupt()
  intro=4
  canvas.setPointerCapture(e.pointerId)
  drag={x:e.clientX,y:e.clientY,yaw,pitch,id:e.pointerId}
}
canvas.onpointermove=e=>{
  if(drag?.id===e.pointerId){
    yaw=drag.yaw+(e.clientX-drag.x)/Math.min(w,h)*5
    pitch=clamp(drag.pitch+(e.clientY-drag.y)/h*3,-1.25,1.25)
  }else if(e.pointerType==='mouse'&&!paused){
    tx=(e.clientX/w-.55)*.22;ty=(e.clientY/innerHeight-.5)*.18
  }
  request()
}
canvas.onlostpointercapture=()=>drag=null
canvas.onpointerleave=()=>{tx=ty=0;request()}
canvas.ondblclick=()=>{resetAngle();request()}
input.oninput=()=>{interrupt();userSplit=true;request()}
const grip=$('#handle span')
function slide(e){
  const box=handle.getBoundingClientRect()
  input.value=clamp((e.clientX-box.left)/box.width)*100
  request()
}
grip.onpointerdown=e=>{interrupt();userSplit=true;grip.setPointerCapture(e.pointerId);slide(e)}
grip.onpointermove=e=>{if(grip.hasPointerCapture(e.pointerId))slide(e)}
function request(){if(studio&&!frame&&!document.hidden)frame=requestAnimationFrame(render)}
window.addEventListener('scroll',()=>{
  if(!journey&&!playing) {
    if(Math.abs(scrollY/step-pose)>.01){
      resetAngle()
    }
    request()
  }
},{passive:true})
window.addEventListener('wheel',e=>{if(!e.ctrlKey&&!dialog.open)interrupt(false)},{passive:true})
window.addEventListener('touchstart',e=>{if(!e.target.closest('button'))interrupt(false)},{passive:true})
window.addEventListener('resize',resize)
document.addEventListener('visibilitychange',request)
document.fonts.ready.then(()=>{fit();request()})
// Each beat has a hold and a travel time. Manual and automatic playback
// use the same poses, including the moving pivot for the balance detail.
const beats=[[3.5,1.6],[1.4,1.95],[2.4,1.65],[1.2,1.6],[1.5,2.3],[1.6,2.05],[1.9,1.6],[2.6,2.2],[2.6,1.9]]
const finalStart=beats.reduce((sum,[hold,travel])=>sum+hold+travel,0)
const lumeStart=finalStart-beats[8][0]-beats[8][1]-beats[7][0]-beats[7][1]
const duration=finalStart+5.4
function play(dt){
  cursor+=dt
  $('#filmBar').style.transform='scaleX('+clamp(cursor/duration)+')'
  let n=cursor
  for(let i=0;i<beats.length;i++){
    const [hold,travel]=beats[i]
    if(n<hold+travel)return i+clamp((n-hold)/travel)
    n-=hold+travel
  }
  const next=n<1.4?1:n<3.4?2:0
  if(finish!==next)chooseMetal(next)
  if(cursor>=duration){
    setPlay(false)
    anchors[lastScene].scrollIntoView({behavior:'instant'})
  }
  return lastScene
}
function render(now){
  frame=0
  const dt=Math.min(.075,(now-last)/1000);last=now
  const target=clamp(scrollY/step,0,lastScene)
  const smoothing=1-Math.exp(-dt*7.6)
  if(!paused){time+=dt;intro=Math.min(4,intro+dt)}
  if(reduced.matches){pose=Math.round(target);flow=0;journey=destination=null}
  else if(playing)pose=play(dt)
  else if(journey){
    journey.elapsed+=dt
    const t=clamp(journey.elapsed/journey.duration)
    pose=lerp(journey.from,journey.to,t)
    if(t===1)journey=destination=null
  }else{
    // Exact critically damped step. Preserve velocity across wheel events and
    // touch inertia, even if the browser snaps to a new anchor mid-flight.
    const omega=4.25
    const error=clamp(pose-target,-1.04,1.04)
    const force=flow+omega*error
    const decay=Math.exp(-omega*dt)
    pose=clamp(pose+(error+force*dt)*decay-error,0,lastScene)
    flow=(flow-omega*force*dt)*decay
    if(Math.abs(target-pose)<.001&&Math.abs(flow)<.01){pose=target;flow=0}
  }
  syncUserRotation(dt)
  lookX=lerp(lookX,playing?0:tx,smoothing);lookY=lerp(lookY,playing?0:ty,smoothing)
  colorMotion=clamp(colorMotion+dt/1.35)
  tint=lerp(prevFinish,finish,ease((colorMotion-.17)*1.6))
  if(Math.round(pose)!==index){
    display(Math.round(pose))
  }
  if(playing&&index===7){
    const pigment=cursor<lumeStart+.85?0:cursor<lumeStart+1.8?1:2
    if(hue!==pigment)setPigment(pigment)
  }
  if(playing&&index===8&&windStep===0&&cursor>=lumeStart+beats[7][0]+beats[7][1])turnCrown()
  windProgress=clamp(windProgress+dt/1.9)
  wound=windStart+windStep*ease((windProgress-.18)/.64)
  const winding=ease(windProgress/.19)*(1-ease((windProgress-.81)/.19))
  if(index===8)$('#wind svg').style.rotate=(wound*1.2)+'deg'
  const k=Math.min(lastScene-1,Math.floor(pose)),phase=pose-k,t=ease(phase),a=chapters[k],b=chapters[k+1]
  const mix=i=>lerp(a[i],b[i],t)
  const strength=i=>1-ease(Math.abs(pose-i))
  const hero=strength(0),large=strength(1),explosion=strength(2),bare=strength(3)
  const zoom=strength(4),rotor=strength(5),vision=strength(7),detail=strength(8),finale=strength(9)
  const night=strength(6)+vision
  const traveling=Math.sin(t*pi)
  const ink=phase<.5?a:b
  css.setProperty('--bg',color(a[5],b[5],ease((phase-.22)/.56)))
  css.setProperty('--ink','#'+ink[6])
  css.setProperty('--accent','#'+(index===lastScene?metals[finish][2]:index===7?pigments[hue]:ink[7]))
  copy.style.opacity=1-ease((traveling-.65)/.35)
  const open=ease((pose-1.1)/.87)*(1-ease((pose-4.24)/.7))
  const release=ease((pose-1)/.74)*(1-ease((pose-4.39)/.58))
  const isolate=ease((pose-2.04)/.49)*(1-ease((pose-4.36)/.38))
  const backs=ease((pose-2)/.49)*(1-ease((pose-5.3)/.36))
  const enter=hero*(1-ease(intro/2.45))
  const flare=Math.sin(pi*ease(colorMotion))*finale
  const x=w*(narrow ? .5-.064*finale+.058*(night-vision)+.04*explosion :
    .693+large*.051-.122*explosion-.415*rotor-.017*finale+.037*(night-vision)+.035*detail)
  const y=h*(narrow ? .627+large*.052 : .5-.016*explosion)
  const size=narrow
    ? Math.min(h*(.614-.128*large-.092*hero-.068*night-.085*detail),w*(1.15-.41*explosion-.115*bare-.305*rotor-.042*finale-.084*hero))
    : Math.min(h,w*(.693-.192*large-.162*bare-.25*rotor-.128*finale+.033*explosion))
  const r=size*mix(8)*(1+.15*enter-.16*flare-.24*traveling*(k===4||k===5?1:0))
  const cutaway=narrow?large+rotor+zoom+vision+detail:zoom+vision+detail
  if(cutaway>.001){
    const angle=narrow?'bottom':'right'
    canvas.style.maskImage='linear-gradient(to '+angle+',transparent '+(cutaway*(narrow?26:34))+'%,black '+(cutaway*(narrow?36:48))+'%)'
  }else canvas.style.maskImage='none'
  $('.hint').style.opacity=clamp(1-large-rotor-zoom-explosion-vision-detail)
  const guide=$('#guide')
  stage.style.setProperty('--cx',x-offsetX+'px')
  stage.style.setProperty('--cy',y+'px')
  guide.style.width=guide.style.height=(size*(1.005+.105*bare))+'px'
  guide.style.opacity=(.14+.31*hero+.22*finale)*(1-zoom-detail-vision)
  guide.style.rotate=(pose*67+enter*95+time*1.1)+'deg'
  guide.style.scale=1+.21*traveling
  const shadow=$('.footprint')
  shadow.style.opacity=bare+explosion*.74+finale*.62
  shadow.style.setProperty('--shadow',Math.min(w*.7,r*(1.55+explosion*3))+'px')
  $('#ghost').style.opacity=.095*explosion
  $('#ghost').style.transform='translateX('+((pose-2)*18)+'%)'
  $('#ruler').style.opacity=explosion
  $('#ruler').style.scale=explosion+' 1'
  $('#beat svg').style.translate=(-20*((time*3)%1))+'% 0'
  const span=explosion>.5?Math.min(w*.76,7*r):Math.min(size*.88,w*.9)
  if(!userSplit){
    let value=76-71*ease((intro-.23)/1.76)+39*ease((intro-2)/1.45)
    if(index===2)value=playing?lerp(75,16,ease((cursor-8.15)/2.75)):41
    input.value=Math.round(value)
  }
  const split=input.valueAsNumber
  const cut=x+(split/100-.5)*span
  const height=Math.min(h*.91,size*(index===2?1.2:1))
  handle.style.width=span+'px'
  handle.style.height=height+'px'
  handle.style.setProperty('--rule',(height-15)+'px')
  handle.style.setProperty('--split',split+'%')
  const draft=ease((hero+explosion-.42)/.52)
  handle.style.opacity=draft
  let turn=mix(10)
  if(k===2)turn=lerp(a[10],b[10],ease((phase-.32)/.68))
  if(k===4)turn=lerp(a[10],b[10],ease((phase-.04)/.91))
  if(k===5)turn=lerp(a[10],b[10],ease(phase))
  // The first pass uncovers the steel. At rest, the automatic watch rocks
  // slightly under the softboxes. Dragging takes over the same axes.
  const rocking=drag||reduced.matches?0:Math.sin(time*.92)
  const orbit=-flare*(narrow?.35:.7)
  const rx=mix(9)+tilt+lookY*.62+.26*enter+.045*rocking+.16*traveling
  const ry=turn+pan+lookX-.91*enter+orbit+rocking*(.076+.085*bare+.09*finale+.054*detail)
  const rz=mix(11)-.29*enter+.044*Math.sin(time*.62)+traveling*.12
  const spin=pi*2*ease((pose-4)/1.52)
  const flash=flare>.01?lerp(-1.6,1.6,colorMotion):1.62*Math.sin(time*1.26+pose*2)
  studio.draw({x,y,r,rx,ry,rz,open,isolate,backs,release,night,zoom,cut,draft,time,finish:tint*finale,flash,spin,vision,detail,wound,winding,hue})
  if(!paused||journey||playing||colorMotion<1||windProgress<1||(!reduced.matches&&Math.abs(target-pose)>.001))request()
}
try{
  studio=createStudio(canvas)
  resize()
  pose=clamp(scrollY/step,0,lastScene)
  if(pose>.1)intro=4
  chooseMetal(1,false)
  setPause(paused)
}catch(error){
  console.error(error)
  $('.hint').textContent='Enable WebGL 2 to view the watch'
  handle.hidden=tour.hidden=true
}
})()
