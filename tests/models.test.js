import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'

// A gap at the elbow may only be visible in a few frames of a running cycle.
// Check the actual quantized triangles, including the reduced distant models.
function checkModels(file, stride, names) {
 const bytes=readFileSync(new URL('../assets/'+file,import.meta.url))
 let offset=0
 for(const name of names){
  const n=bytes.readUInt32LE(offset),count=bytes.readUInt32LE(offset+4)
  assert(n>2&&count>0&&count%3===0,name)
  offset+=8+n*stride
  const parent=Uint32Array.from({length:n},(_,i)=>i)
  function root(i){
   while(parent[i]!==i){
    parent[i]=parent[parent[i]]
    i=parent[i]
   }
   return i
  }
  function index(){
   const i=bytes.readUInt16LE(offset)
   offset+=2
   assert(i<n,name+' index out of range')
   return i
  }
  for(let t=0;t<count;t+=3){
   const a=root(index()),b=root(index()),c=root(index())
   parent[b]=parent[c]=a
  }
  for(let i=1;i<n;i++)assert.equal(root(i),root(0),name+' has a disconnected surface')
 }
 assert.equal(offset,bytes.length)
}

const lod=(name,n=3)=>Array.from({length:n},(_,i)=>name+' LOD '+i)
test('Creature limbs and torsos stay connected at all three distances',()=>{
 checkModels('cast.bin',10,['torso','talon','leg','skull','chest','arm','boot'].flatMap(name=>lod(name)))
})
test('Reinforcements and both head sculpts have no detached geometry',()=>{
 checkModels('figures.bin',16,[...lod('guard',2),...lod('titan'),...lod('infected')])
})
