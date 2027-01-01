import test from 'node:test'
import assert from 'node:assert/strict'
import {serveur} from '../api/worker.mjs'
import {espacePour} from '../api/espace.mjs'
const origine='https://dev.example.invalid'
const accord={surnom:'Membre',confirmer:true}
function labo(){
  let table=[]
  const env={
    STAGE:'dev',DEV_ORIGIN:origine,OWNER_SUB:'chef',GOOGLE_CLIENT_ID:'dev',
    REGISTRE:{lire:()=>table,transaction:fn=>table=fn(table)},
    CATALOGUE:{lire:()=>[],transaction:fn=>fn([])}
  }
  const serveurTest=serveur(async sub=>({sub,email:sub==='inconnu'?null:sub+'@example.invalid'}))
  return async (sub,route,body={},options={})=>{
    const headers={'content-type':'application/json',origin:origine}
    if(sub)headers.authorization='Bearer '+sub
    const response=await serveurTest(new Request(origine+'/api/'+route,{
      method:'POST',headers,body:JSON.stringify(body)
    }),{...env,...options})
    assert.match(response.headers.get('cache-control'),/no-store/)
    return {code:response.status,...await response.json()}
  }
}
async function creer(api){
  await api('chef','inscription',{...accord,surnom:'Chef'})
  await api('alice','inscription',accord)
  return (await api('chef','membres')).membres[1]
}
test('Superadministration est privée et séparée des ressources partagées',()=>{
  const plan=espacePour('superadmin')
  assert.deepEqual(plan.superadministration.enfants,['Utilisateurs','Statistiques','Paramètres de l’application'])
  for(const role of ['admin','membre','visiteur'])assert.ok(!espacePour(role)?.superadministration)
  assert.deepEqual(espacePour('admin').administration.enfants,plan.administration.enfants)
})
test('Inscription explicite, identité vérifiée et dédoublonnage par compte Google',async()=>{
  const api=labo()
  assert.equal((await api('alice','compte')).inscrit,false)
  assert.equal((await api(null,'inscription',accord)).code,401)
  assert.equal((await api('alice','inscription',{...accord,confirmer:false})).code,400)
  for(const cle of ['email','sub','admin','role','notes']){
    assert.equal((await api('alice','inscription',{...accord,[cle]:'x'})).code,400)
  }
  assert.equal((await api('inconnu','inscription',accord)).code,403)
  await api('alice','inscription',accord)
  await api('alice','inscription',accord)
  const {membres}=await api('chef','membres')
  assert.equal(membres.length,1)
  assert.equal(membres[0].email,'alice@example.invalid')
  assert.ok(!('sub' in membres[0]))
})
test('Le registre est interdit aux administrateurs et aux visiteurs même avec un rôle fourni',async()=>{
  const api=labo()
  const {id,version}=await creer(api)
  const action={action:'nommer',id,version}
  assert.equal((await api('chef','gestion',action)).code,200)
  assert.equal((await api('alice','compte')).role,'admin')
  for(const sub of ['alice','autre',null]){
    assert.equal((await api(sub,'membres')).code,403)
    assert.equal((await api(sub,'gestion',{...action,role:'superadmin'})).code,403)
    assert.ok(!JSON.stringify(await api(sub,'compte')).includes('example.invalid'))
  }
})
test('Propriétaire immuable, actions périmées et suspension effective dès la requête suivante',async()=>{
  const api=labo()
  const {id}=await creer(api)
  const chef=(await api('chef','membres')).membres[0]
  for(const action of ['suspendre','retirer','supprimer','nommer']){
    assert.equal((await api('chef','gestion',{action,id:chef.id,version:1})).code,403)
  }
  assert.equal((await api('chef','desinscription',{confirmer:true})).code,403)
  const gerer=(action,version)=>api('chef','gestion',{id,action,version})
  await gerer('nommer',1)
  assert.equal((await gerer('suspendre',1)).code,409)
  await gerer('suspendre',2)
  assert.equal((await api('alice','compte')).role,'suspendu')
  assert.equal((await api('alice','inscription',accord)).code,403)
  assert.equal((await api('alice','edition',{action:'ajouter',titre:'Test',resume:'Test'})).code,403)
  assert.equal((await api('alice','contact',{motif:'recette',preuve:'x'})).code,403)
  await gerer('reactiver',3)
  assert.equal((await api('alice','compte')).role,'membre')
  await gerer('supprimer',4)
  assert.equal((await api('alice','compte')).inscrit,false)
  await api('alice','inscription',accord)
  assert.equal((await api('alice','compte')).role,'membre')
  assert.equal((await gerer('nommer',1)).code,404)
})
test('Désinscription limitée à son propre compte et protection en cas de panne du registre',async()=>{
  const api=labo()
  await creer(api)
  assert.equal((await api('alice','desinscription',{confirmer:true,sub:'chef'})).code,400)
  assert.equal((await api('alice','desinscription',{confirmer:true})).code,200)
  assert.equal((await api('chef','membres')).membres.length,1)
  assert.equal((await api('alice','edition',{},{REGISTRE:null})).code,503)
  assert.equal((await api(null,'catalogue',{},{REGISTRE:null})).code,200)
})

