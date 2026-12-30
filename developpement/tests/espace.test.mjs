import test from 'node:test'
import assert from 'node:assert/strict'
import {espacePour,fichiersPrives,importerDocuments,exporterDossier} from '../api/espace.mjs'
const exemple={format:'mesrecettes-dev/1',surnom:'Démo',note:'Poires mûres'}
test('Espace privé commun et vue Administration selon le rôle',()=>{
  const perso=espacePour('membre')
  assert.equal(perso.administration,null)
  assert.equal(perso.personnel.length,6)
  for(const role of ['superadmin','admin']){
    const plan=espacePour(role)
    assert.deepEqual(plan.personnel,perso.personnel)
    assert.deepEqual(plan.administration.enfants,['Contributions','Recettes publiques','Corbeille','Archives'])
    assert.equal(plan.administration.acces,role==='admin'?'contributeur':'propriétaire')
  }
  assert.equal(espacePour('visiteur'),null)
  assert.equal(espacePour('autre'),null)
})
test('Import personnel, rejet des droits et vérification des formats',()=>{
  const fichiers=fichiersPrives(exemple)
  const p=JSON.parse(fichiers.get('MesRecettes/Profil/profil.json'))
  const n=JSON.parse(fichiers.get('MesRecettes/Notes/entremets.json'))
  assert.deepEqual(importerDocuments(p,n),exemple)
  assert.throws(()=>importerDocuments({...p,role:'admin'},n))
  assert.throws(()=>importerDocuments(p,{...n,etape:1}))
  assert.throws(()=>fichiersPrives({...exemple,administration:[]}))
  assert.ok([...fichiers.keys()].every(k=>!k.includes('Administration')))
})
test('Le sélecteur conserve les dossiers existants et respecte les refus',async()=>{
  for(const probleme of [null,'NotAllowedError']) {
    let n=0
    const parent={name:'Documents',getDirectoryHandle:async()=>{
      n++
      if(probleme)throw new DOMException('Refus',probleme)
      return {}
    }}
    await assert.rejects(exporterDossier(parent,exemple))
    assert.equal(n,1)
  }
})
test('Écriture dans un dossier de test avec six sous-dossiers et deux fichiers',async()=>{
  const resultat=new Map()
  function repertoire(base=''){
    return {name:'Documents', getDirectoryHandle:async(nom,opts)=>{
      if(!opts?.create)throw new DOMException('Absent','NotFoundError')
      const path=base+nom+'/'
      resultat.set(path,null)
      return repertoire(path)
    },getFileHandle:async nom=>({createWritable:async()=>({
      write:async x=>resultat.set(base+nom,x),close:async()=>{}
    })})}
  }
  await exporterDossier(repertoire(),exemple)
  assert.deepEqual(resultat,fichiersPrives(exemple))
})

