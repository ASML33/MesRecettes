import test from 'node:test'
import assert from 'node:assert/strict'
import {discussion,indexer} from '../api/discussions.mjs'
const fil='poire-vanille-1'
function labo(){
  const m=new Map(),liste=[{sub:'b',surnom:'B'}]
  const stock={
    get:k=>structuredClone(m.get(k)),
    put:(k,v)=>{for(const [id,x] of typeof k==='string'?[[k,v]]:Object.entries(k))m.set(id,structuredClone(x))},
    list:({prefix})=>new Map([...m].filter(([k])=>k.startsWith(prefix)))}
  const appel=(sub,d)=>discussion(stock,{sub,email:sub+'@example.invalid'},'a',liste,{fil,...d})
  const lire=(sub,depuis=0,vue=0)=>appel(sub,{action:'lire',depuis,vue})
  const note={action:'ecrire',id:crypto.randomUUID(),requete:crypto.randomUUID(),etape:12,texte:'Test',version:0}
  return {appel,lire,note,liste}
}
test('Alerte initiale, accusé de lecture et préférence œil propres à chaque lecteur',async()=>{
  const {appel,lire,note}=labo()
  await lire('b')
  await appel('a',note)
  const retour=await lire('b')
  assert.equal(retour.notes[0].moi,false)
  assert.equal(retour.notes[0].proprietaire,true)
  assert.ok(retour.notes[0].seq>retour.lu)
  assert.equal((await lire('a')).lu,1)
  await appel('b',{action:'vu',seq:1})
  assert.deepEqual(await lire('b',1),{lu:1,seq:1,vue:0})
  const masquer={action:'reduire',id:note.id,reduite:true}
  await appel('b',masquer)
  assert.equal((await lire('b',1)).notes[0].reduite,true)
  assert.equal((await lire('a')).notes[0].reduite,false)
  await appel('b',{...masquer,reduite:false})
  assert.equal((await lire('b')).notes[0].reduite,false)
})
test('Auteur imposé, correction concurrente refusée, réessai sans doublon et suspension',async()=>{
  const {appel,lire,note,liste}=labo()
  await appel('b',note)
  await appel('b',note)
  assert.equal((await lire('a')).seq,1)
  const correction={...note,version:1,texte:'Corrigé',requete:crypto.randomUUID()}
  await assert.rejects(appel('a',correction),{status:403})
  await assert.rejects(appel('a',{...correction,auteur:'b'}),{status:400})
  await appel('b',correction)
  await assert.rejects(appel('b',{...correction,requete:crypto.randomUUID()}),{status:409})
  const [n]=(await lire('a')).notes
  assert.equal(n.texte,'Corrigé')
  assert.equal(n.version,2)
  assert.equal(n.auteur,undefined)
  liste[0].suspendu=true
  await assert.rejects(lire('b'),{status:403})
  await assert.rejects(appel('b',note),{status:403})
  await assert.rejects(lire('tiers'),{status:403})
})
test('Deux recettes, changement d’ordre et remplacement sans reprise du fil voisin',()=>{
  const recettes=indexer([{revision:1,valeur:'Tarte\nCrumble'}])
  const suite=indexer([{revision:2,valeur:'Crumble\nGâteau'}],{recettes})
  assert.equal(suite[0].fil,recettes[1].fil)
  assert.ok(!recettes.some(r=>r.fil===suite[1].fil))
})
test('Contenu mal formé, étape inconnue et fil inexistant refusés',async()=>{
  const {appel,note}=labo()
  for(const p of [{texte:''},{texte:'x'.repeat(1501)},{etape:37},{etape:-1},{fil:'autre'}])
    await assert.rejects(appel('a',{...note,...p}),{status:400})
  await assert.rejects(appel('a',{...note,fil:crypto.randomUUID()}),{status:403})
})
