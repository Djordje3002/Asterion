'use strict'
;(() => {
const $=s=>document.querySelector(s), all=s=>[...document.querySelectorAll(s)]
const css=document.documentElement.style, canvas=$('#watch'), handle=$('#handle'), input=$('#handle input')
const dialog=$('dialog'), action=$('#action'), reduced=matchMedia('(prefers-reduced-motion:reduce)')
const anchors=all('.anchors div'), swatches=all('.metals button'), pi=Math.PI
const chapters=[
  // name, line one, line two, eyebrow, action, paper, ink, accent, size, orientation XYZ
  ['Blueprint','Arc','One','Openworked automatic','Explore the watch','f4f4ef','0d172f','1646c1',.291,.012,-.09,-.14],
  ['Openwork','Open','Heart','The balance wheel','Separate the case','153fb4','ffffff','cfddff',.634,-.09,-.12,.15],
  ['Assembly','In','Layers','Exploded assembly','Isolate movement','e2e6eb','0b132b','1742b5',.281,-.38,1.03,-.18],
  ['Calibre','Cal.','A01','Automatic movement','Turn it over','1039aa','ffffff','cadcff',.525,.05,.02,.04],
  ['Winding rotor','Self','Winding','Oscillating weight','Switch off lights','f3efe5','18191c','a55728',.524,.33,pi+.33,-.22],
  ['Luminescence','After','Dark','Luminous inlays','Change finish','090f1c','ffffff','71ffda',.279,-.05,2*pi+.38,.16],
  ['Finishes','Your','Arc','Choose a finish','Replay','e7e6e1','111a2e','1847b9',.276,-.035,2*pi-.48,-.23]
]
const clamp=(n,a=0,b=1)=>Math.max(a,Math.min(n,b))
const ease=n=>{const t=clamp(n);return t*t*(3-2*t)}
const lerp=(a,b,t)=>a+(b-a)*t
const color=(a,b,t)=>'rgb('+[0,2,4].map(i=>Math.round(lerp(parseInt(a.slice(i,i+2),16),parseInt(b.slice(i,i+2),16),t))).join(',')+')'
const num=i=>'0'+(i+1)
let w,h,step,narrow,index=-1,time=0,pose=0,last=0,frame=0,paused=reduced.matches
let drag=null, yaw=0, pitch=0, tx=0,ty=0, lookX=0,lookY=0,finish=0,tint=0, studio
let destination=null
function navigate(n){
  const i=(n+7)%7
  if(dialog.open)dialog.close()
  destination=i
  yaw=pitch=0
  anchors[i].scrollIntoView({behavior:reduced.matches?'instant':'smooth'})
  request()
}
const advance=dir=>navigate((destination??index)+dir)
for(const b of all('[data-go]')) b.onclick=()=>navigate(+b.dataset.go)
for(let i=0;i<7;i++){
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
$('#index').onclick=()=>dialog.showModal()
$('.top button').onclick=()=>dialog.close()
dialog.onclick=e=>{const b=dialog.getBoundingClientRect();if(e.target===dialog&&(e.clientX<b.left||e.clientX>b.right||e.clientY<b.top||e.clientY>b.bottom))dialog.close()}
const pauseButton=$('#pause')
function setPause(val){
  paused=val
  pauseButton.textContent=paused?'Resume animation':'Pause animation'
  request()
}
pauseButton.onclick=()=>{setPause(!paused);dialog.close()}
reduced.onchange=()=>setPause(reduced.matches)
all('.buttons button').forEach((b,i)=>b.onclick=()=>advance(i?1:-1))
action.onclick=()=>advance(1)
swatches.forEach((b,i)=>b.onclick=()=>{
  finish=i
  swatches.forEach((s,j)=>s.setAttribute('aria-pressed',j===i))
  $('output').textContent=b.title
  request()
})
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
  const scale=narrow?Math.min(1,w*.86/title.offsetWidth):Math.min(1,w*.338/width)
  title.style.transform='scaleX('+scale+')'
}
function display(i){
  index=i
  const [name,first,second,eyebrow,cta]=chapters[i]
  $('h1 span').textContent=first
  $('h1 span+span').textContent=second
  $('.eyebrow span').textContent=eyebrow
  $('.fig strong').textContent='Fig. '+num(i)
  $('.fig span').textContent=name
  $('.hint label').textContent=i?'Drag to rotate':'Drag to reveal'
  $('.metals').hidden=i!==6
  action.hidden=i===6
  $('#action span').textContent=cta
  handle.hidden=i!==0
  canvas.setAttribute('aria-label','Arc One — '+name)
  titleCurrent(stops,i)
  titleCurrent(entries,i)
  titleCurrent(all('nav button'),i<2?0:i<5?1:2)
  fit()
  if(!reduced.matches){
    for(const [j,el] of all('.eyebrow,h1 span,#action,.metals,.fig').entries()){
      el.getAnimations().forEach(a=>a.cancel())
      el.animate([{opacity:0,translate:'0 .29em'},{opacity:1,translate:'0 0'}],
        {duration:490,delay:j*32,fill:'backwards',easing:'cubic-bezier(.2,.8,.16,1)'})
    }
  }
}
function titleCurrent(items,n){items.forEach((b,i)=>i===n?b.setAttribute('aria-current','true'):b.removeAttribute('aria-current'))}
function resize(){
  w=canvas.clientWidth;h=canvas.clientHeight;step=anchors[1].offsetTop
  narrow=matchMedia('(max-width:760px),(max-aspect-ratio:9/10)').matches&&!matchMedia('(max-height:520px) and (orientation:landscape)').matches
  studio?.resize()
  fit();request()
}
function resetAngle(){drag=null;tx=ty=yaw=pitch=0}
canvas.onpointerdown=e=>{
  if(!e.isPrimary)return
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
input.oninput=request
const grip=$('#handle span')
function slide(e){
  const box=handle.getBoundingClientRect()
  input.value=clamp((e.clientX-box.left)/box.width)*100
  request()
}
grip.onpointerdown=e=>{grip.setPointerCapture(e.pointerId);slide(e)}
grip.onpointermove=e=>{if(grip.hasPointerCapture(e.pointerId))slide(e)}
function request(){if(studio&&!frame&&!document.hidden)frame=requestAnimationFrame(render)}
let prevScroll=0, idle
window.addEventListener('scroll',()=>{
  if(Math.abs(scrollY-prevScroll)>1){resetAngle();prevScroll=scrollY}
  clearTimeout(idle)
  idle=setTimeout(()=>{destination=null},160)
  request()
},{passive:true})
window.addEventListener('wheel',()=>destination=null,{passive:true})
window.addEventListener('resize',resize)
document.addEventListener('visibilitychange',request)
document.fonts.ready.then(()=>{fit();request()})
function render(now){
  frame=0
  const dt=Math.min(.08,(now-last)/1000);last=now
  const target=clamp(scrollY/step,0,6)
  if(destination===target)destination=null
  const smoothing=1-Math.exp(-dt*10)
  if(!paused)time+=dt
  pose=reduced.matches?Math.round(target):lerp(pose,target,smoothing)
  if(Math.abs(target-pose)<.001)pose=target
  lookX=lerp(lookX,tx,smoothing);lookY=lerp(lookY,ty,smoothing)
  tint=lerp(tint,finish,reduced.matches?1:smoothing)
  if(Math.abs(tint-finish)<.005)tint=finish
  if(Math.round(pose)!==index)display(Math.round(pose))
  const k=Math.min(5,Math.floor(pose)), t=ease(pose-k),a=chapters[k],b=chapters[k+1]
  const mix=i=>lerp(a[i],b[i],t)
  for(const [i,key] of ['--bg','--ink','--accent'].entries())css.setProperty(key,color(a[5+i],b[5+i],t))
  const open=ease(pose-1)*(1-ease(pose-4))
  const isolate=ease((pose-2)*2.4)*(1-ease((pose-4)*2.2))
  const night=ease(pose-4)*(1-ease(pose-5))
  const draft=1-ease(pose*1.8)
  const hero=1-ease(pose)
  const large=ease(pose)*(1-ease(pose-1))
  const explosion=ease(pose-1)*(1-ease(pose-2))
  const finale=ease(pose-5), bare=ease(pose-2)*(1-ease(pose-4))
  const x=w*(narrow ? .5-.102*finale+.072*night : .692+large*.051-.043*finale+.026*night)
  const y=h*(narrow ? .634+large*.043 : .5)
  const size=narrow
    ? Math.min(h*(.628-.15*large),w*(1.17-.29*explosion-.12*bare-.115*finale))
    : Math.min(h,w*(.71-.207*large-.215*explosion-.115*bare-.105*finale))
  canvas.style.maskImage=narrow?'linear-gradient(to bottom,transparent '+(26*large)+'%,black '+(36*large)+'%)':'none'
  $('.hint').style.opacity=1-large
  const r=size*mix(8)
  const span=Math.min(size*.75,w*.88)
  const cut=x+(input.valueAsNumber/100-.5)*span
  const identity=pose<.5
  const docX=x-$('#stage').offsetLeft
  $('#stage').style.setProperty('--cx',docX+'px')
  $('#stage').style.setProperty('--cy',y+'px')
  $('#guide').style.width=$('#guide').style.height=(size*(.83+.12*(1-hero)))+'px'
  $('#guide').style.opacity=.13+.23*hero
  $('#guide').style.rotate=(pose*39)+'deg'
  handle.style.width=span+'px'
  handle.style.height=(size*.898)+'px'
  handle.style.setProperty('--rule',(size*.908-16)+'px')
  handle.style.setProperty('--split',input.value+'%')
  handle.style.opacity=draft
  const tilt=identity?.5:1
  studio.draw({x,y,r,rx:mix(9)+pitch+lookY*tilt,ry:mix(10)+yaw+lookX*tilt+.042*Math.sin(time*.76),
    rz:mix(11)+.027*Math.sin(time*.55),open,isolate,night,cut,draft,time,finish:tint*ease(pose-5)})
  if(!paused||(!reduced.matches&&Math.abs(target-pose)>.001)||finish!==tint)request()
}
try{
  studio=createStudio(canvas)
  resize()
  pose=clamp(scrollY/step,0,6)
  setPause(paused)
}catch(error){
  console.error(error)
  $('.hint').textContent='Enable WebGL 2 to view the watch'
  handle.hidden=true
}
})()
