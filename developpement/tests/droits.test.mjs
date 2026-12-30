import test from 'node:test'
import assert from 'node:assert/strict'
import {generateKeyPair,SignJWT} from 'jose'
import {serveur,identiteGoogle,turnstile} from '../api/worker.mjs'
import {modifier,vue} from '../api/catalogue.mjs'
import {rolePour} from '../api/membres.mjs'
const origine='https://dev.example.invalid'
const membres=[{sub:'a'},{sub:'b',admin:true},{sub:'c'}]
const base={STAGE:'dev',DEV_ORIGIN:origine,OWNER_SUB:'a',REGISTRE:{lire:()=>membres},
  GOOGLE_CLIENT_ID:'dev',TURNSTILE_SECRET:'valeur-fictive',CONTACT_ALIAS:'essai@example.invalid',
  LIMITE:{limit:async()=>({success:true})}}
const demande={action:'ajouter',titre:'Test',resume:'Description'}
const exemple={motif:'recette',preuve:'preuve-fictive'}
const handler=serveur(async t=>({sub:t}),async()=>{})
async function appel(route,body,sub,env={},backend=handler,origin=origine) {
  const headers={'content-type':'application/json',origin,'CF-Connecting-IP':'192.0.2.1'}
  if(sub) headers.authorization='Bearer '+sub
  return backend(new Request(origine+'/api/'+route,{method:'POST',headers,body:JSON.stringify(body)}),{...base,...env})
}
test('Le propriétaire reste unique, indépendamment de la liste des contributeurs',()=>{
  const droits=[{sub:'a',admin:true},...membres.slice(1)]
  assert.deepEqual(['a','b','c',null].map(s=>rolePour(s,droits,'a')),['superadmin','admin','membre','visiteur'])
})
test('Catalogue public filtré, restauration privée et pas de perte de version',()=>{
  let t=modifier([],'admin',demande)
  assert.deepEqual(vue(t,'membre'),[])
  const action=(a,v)=>modifier(t,'admin',{action:a,id:t[0].id,version:v})
  t=action('publier',1)
  t[0].champPrive='interne'
  assert.equal(vue(t,'visiteur').length,1)
  assert.equal(vue(t,'visiteur')[0].champPrive,undefined)
  assert.throws(()=>action('archiver',1),{status:409})
  t=action('archiver',2)
  assert.deepEqual(vue(t,'visiteur'),[])
  assert.throws(()=>action('publier',3),{status:409})
  t=action('restaurer',3)
  assert.equal(t[0].etat,'brouillon')
  assert.deepEqual(vue(t,'membre'),[])
})
test('Refus des modifications pour tous les non-administrateurs',async()=>{
  for(const s of [null,'c']) for(const action of ['publier','modifier','ajouter','archiver','retirer','restaurer']) {
    assert.equal((await appel('edition',{action,role:'admin'},s)).status,403)
  }
})
test('Deux administrateurs, retrait des droits, édition concurrente et données privées refusées',async()=>{
  let t=[]
  const store={CATALOGUE:{transaction:fn=>t=fn(t),lire:()=>t}}
  const edit=(body,sub='b',options={})=>appel('edition',body,sub,{...store,...options})
  assert.equal((await edit({...demande,notes:[]})).status,400)
  assert.equal((await edit(demande)).status,200)
  const {id,version}=t[0]
  assert.equal((await edit({action:'publier',id,version},'a')).status,200)
  assert.equal((await edit({action:'publier',id,version})).status,409)
  assert.equal((await edit({action:'retirer',id,version:2},'b',{REGISTRE:{lire:()=>[{sub:'b',admin:false}]}})).status,403)
  assert.equal((await edit({action:'modifier',id,version:2,titre:'Nouveau titre',resume:'Une fiche'})).status,200)
  assert.equal((await edit({action:'retirer',id,version:3})).status,200)
  assert.deepEqual(await (await appel('catalogue',{},null,store)).json(),{fiches:[]})
})
test('Aucune écriture sans raccordement, contexte DEV obligatoire',async()=>{
  assert.equal((await appel('edition',demande,'a')).status,503)
  assert.equal((await appel('compte',{},'a',{STAGE:'prod'})).status,503)
  assert.equal((await appel('compte',{},'a',{},handler,'https://autre.invalid')).status,403)
  assert.equal((await appel('compte',{texte:'x'.repeat(8500)},'a')).status,413)
  assert.equal((await appel('compte',{},'a',{},serveur())).status,401)
})
test('La question exige une identité, l’assistance reste joignable, aucun texte reçu',async()=>{
  assert.equal((await appel('contact',exemple,null)).status,401)
  assert.equal((await appel('contact',{...exemple,notes:'confidentiel'},'c')).status,400)
  assert.equal((await appel('contact',{...exemple,motif:'site'},null)).status,200)
  const ok=await appel('contact',exemple,'c')
  assert.deepEqual(await ok.json(),{adresse:base.CONTACT_ALIAS})
  assert.match(ok.headers.get('cache-control'),/no-store/)
})
test('Pas de divulgation si quota, secret manquant ou panne',async()=>{
  for(const [env,status] of [[{LIMITE:{limit:()=>({success:false})}},429],[{TURNSTILE_SECRET:''},503],[{LIMITE:null},503]]) {
    const r=await appel('contact',exemple,'c',env)
    assert.equal(r.status,status)
    assert.ok(!(await r.text()).includes(base.CONTACT_ALIAS))
  }
  assert.equal((await appel('contact',exemple,'c',{},serveur(async t=>({sub:t}),()=>{throw Error()}))).status,503)
})
test('Turnstile doit confirmer le domaine, la réussite et le motif',async()=>{
  const valide={success:true,hostname:'dev.example.invalid',action:'contact_recette'}
  const controle=mod=>turnstile('preuve','secret',valide.hostname,valide.action,async()=>Response.json({...valide,...mod}))
  await controle({})
  for(const mod of [{success:false},{hostname:'autre.invalid'},{action:'contact_site'}])await assert.rejects(controle(mod),{status:403})
})
test('Validation locale d’une identité de test signée, destinée au bon client et non expirée',async()=>{
  const {publicKey,privateKey}=await generateKeyPair('RS256')
  const signer=(aud,exp)=>new SignJWT({sub:'exemple'}).setProtectedHeader({alg:'RS256'})
    .setAudience(aud).setIssuer('https://accounts.google.com').setIssuedAt().setExpirationTime(exp).sign(privateKey)
  assert.deepEqual(await identiteGoogle(await signer('dev','5m'),'dev',publicKey),{sub:'exemple',email:null})
  await assert.rejects(identiteGoogle(await signer('autre','5m'),'dev',publicKey),{status:401})
  await assert.rejects(identiteGoogle(await signer('dev',1),'dev',publicKey),{status:401})
})

