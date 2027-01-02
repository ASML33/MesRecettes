import test from 'node:test'
import assert from 'node:assert/strict'
import {archive,modeles} from '../webdev/archive.js'
import {zipSync,inflateSync,strToU8} from 'fflate'
const r={titre:'Salade',ingredients:['Sel','Poires'],etapes:['Couper','Servir'],categorie:'Entrées',sousCategorie:'Froid',secrete:false}
const json=strToU8(JSON.stringify(r)),img=new Uint8Array([0xff,0xd8,0xff])
const ouvrir=(contenu,level=6)=>archive(zipSync(contenu,{level}),inflateSync)
test('ZIP mixte, tri numérique des galeries et confidentialité imposée par la fiche',()=>{
 const d=ouvrir({'Lot/Recette.json':json,'Lot/2.1.jpeg':img,'Lot/0.2.webp':img,'Lot/0.1.png':img})
 assert.equal(d.fiche.ingredients,'Sel\nPoires')
 assert.equal(d.fiche.secrete,undefined)
 assert.equal(d.fiche.sousCategorie,'Froid')
 assert.deepEqual(d.images.map(p=>p.nom),['0.1.png','0.2.webp','2.1.jpeg'])
 assert.equal(modeles.length,3)
 for(const i of [0,2]){
  assert.match(modeles[i].texte,/plat terminé/)
  assert.match(modeles[i].texte,/0\.1\.jpg/)
  assert.match(modeles[i].texte,/3\.2\.png/)
 }
 assert.match(modeles[1].texte,/sans image/)
 assert.ok(modeles.every(m=>m.texte.length<=4200))
})
test('ZIP sans compression, fiche seule, photos seules',()=>{
 assert.equal(ouvrir({'Recette.json':json},0).fiche.titre,r.titre)
 assert.equal(ouvrir({'1.1.gif':img}).fiche,null)
})
test('ZIP refusés avant la moindre écriture',()=>{
 for(const fichiers of [{},{'../Recette.json':json},{'code.js':img},{'1.1.jpg':img,'1.1.png':img},
 {'recette.json':img},{'Recette.json':strToU8('{"titre":"A","etapes":[]}')}])assert.throws(()=>ouvrir(fichiers))
 const altere=zipSync({'1.1.webp':img},{level:0})
 altere[38]^=1
 assert.throws(()=>archive(altere,inflateSync))
})

test('Le modèle IA importe les quantités par étape sans toucher aux anciens ZIP',()=>{
 for(const m of modeles.slice(0,2)){
  const exemple=JSON.parse(m.texte.match(/\{[\s\S]*\}/)[0])
  const lire=()=>ouvrir({'Recette.json':strToU8(JSON.stringify(exemple))}).fiche
  assert.deepEqual(lire().detailsEtapes[0].ingredients,['2 poires'])
  assert.deepEqual(lire().detailsEtapes[1].ingredients,['20 g de sucre'])
  exemple.etapes[1].ingredients=[{nom:'sucre'}]
  assert.throws(lire)
 }
 assert.equal(ouvrir({'Recette.json':json}).fiche.detailsEtapes,undefined)
})
