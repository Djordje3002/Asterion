const fs=require('fs'), assert=require('node:assert')
const T=require('node:vm').runInThisContext(fs.readFileSync('three.min.js','utf8')+';THREE')
global.window=global
for(const k of ['studio','case','calibre'])require('./'+k+'.js')
const m=Object.fromEntries('steel polish dark black gold brush glass blue ruby lume'.split(' ').map(k=>[k,new T.MeshStandardMaterial()]))
const c=createCase(m), a=createCalibre(m)
assert.equal(c.crown.parent,c.body)
assert.ok(c.crown.children.length>0)
assert.equal(c.fasteners.length,8)
assert.ok(c.fasteners.every(f=>f.parent===c.bezel && Number.isFinite(f.userData.angle)))
const whole=new T.Group()
whole.add(c.body,c.bracelet,c.bezel,c.glass,c.rear,a.movement,a.dial)
let triangles=0
for(let t of [0,.5,1,5,30]){
 a.tick(t,t/3);whole.updateMatrixWorld()
 whole.traverse(p=>{
  assert(p.matrixWorld.elements.every(Number.isFinite))
  if(!p.isMesh||t)return
  for(let a of Object.values(p.geometry.attributes))assert.ok(a.array.every(Number.isFinite))
  triangles+=p.geometry.index.count/3
 })
}
console.log('Mechanical assembly OK',triangles)
