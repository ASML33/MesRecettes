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
  return {appel,lire,note,liste,stock}
}
test('Seuls auteur et propriétaire de la fiche peuvent supprimer, sans droit de correction pour le propriétaire',async()=>{
  const {appel,note,liste,stock}=labo()
  liste.push({sub:'c',surnom:'C'})
  const fil=crypto.randomUUID()
  stock.put('diffusion:b',{sub:'b',items:[{fil,revision:1,etapes:['Goûter']}],
    acces:['a','c'].map(x=>({email:x+'@example.invalid'}))})
  const lire=(sub,depuis=0)=>appel(sub,{action:'lire',fil,depuis,vue:0})
  for(const etape of [0,1]){
    const message={...note,fil,etape,id:crypto.randomUUID(),texte:'Il manque du sucre'}
    await appel('c',message)
    const retirer={action:'supprimer',fil,id:message.id,version:1}
    for(const compte of ['a','b','c']){
      const [n]=(await lire(compte)).notes
      assert.equal(n.peutSupprimer,compte!=='a')
      assert.equal(n.moi,compte==='c')
    }
    // A administre le site, B possède la fiche, C a écrit la note.
    await assert.rejects(appel('a',retirer),{status:403})
    await assert.rejects(appel('a',{...retirer,peutSupprimer:true}),{status:400})
    const correction={...message,texte:'Un peu de sucre',version:1,requete:crypto.randomUUID()}
    for(const autre of ['a','b'])await assert.rejects(appel(autre,correction),{status:403})
    await appel('c',correction)
    await assert.rejects(appel('b',retirer),{status:409})
    const avant=await lire('a')
    await appel(etape?'b':'c',{...retirer,version:2})
    assert.deepEqual((await lire('a',avant.seq)).notes,[])
    await assert.rejects(appel('c',message),{status:409})
    assert.deepEqual(stock.get('discussion:'+fil+':note:'+message.id),{supprimee:true})
  }
})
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

test('La signature des notes anciennes suit le surnom, sans changer auteur ni version',async()=>{
 const {appel,lire,note,liste}=labo()
 await appel('b',note)
 const [avant]=(await lire('a')).notes
 assert.equal(avant.nom,'B')
 liste[0].surnom='User B'
 const [apres]=(await lire('a')).notes
 assert.deepEqual(apres,{...avant,nom:'User B'})
 assert.equal((await lire('b')).notes[0].moi,true)
})

test('Un partage suit l’identifiant interne, même si le surnom est repris par un tiers',async()=>{
 const {diffusion,autorisation,depart,consulter}=await import('../api/diffusion.mjs')
 const {stock,liste}=labo()
 stock.delete=k=>{}
 const a={sub:'a',id:crypto.randomUUID(),surnom:'User A',email:'a@example.invalid'}
 const b=Object.assign(liste[0],{id:crypto.randomUUID(),email:'b@example.invalid',surnom:'User B'})
 liste.push(a)
 const demande=(id,d)=>diffusion(stock,id,'a',liste,d)
 const fiches=[{titre:'Tarte',ingredients:'Poires',etapes:['Cuire'],chemin:[]}]
 const resultat=await demande(a,{action:'inviter',dest:'User B',fiches})
 const fil=resultat.items[0].fil
 const lien=(await demande(a,{action:'lien',fiches})).items[0].code
 const c={...b,sub:'c',id:crypto.randomUUID()}
 liste.push(c)
 b.surnom='Nouveau B'
 b.email='nouveau@example.invalid'
 a.surnom='Nouveau A'
 assert.equal((await consulter(stock,lien,liste,'a')).auteur,'Nouveau A')
 assert.equal((await demande(a,{action:'etat'})).acces[0].nom,'Nouveau B')
 assert.equal((await demande(b,{action:'recues'})).groupes[0].nom,'Nouveau A')
 assert.deepEqual((await demande(c,{action:'recues'})).groupes,[])
 assert.equal(await autorisation(stock,c,liste,'a',fil),undefined)
 assert.equal((await autorisation(stock,b,liste,'a',fil)).titre,'Tarte')
 await depart(stock,b,b.id)
 assert.deepEqual((await demande(a,{action:'etat'})).acces,[])
})
