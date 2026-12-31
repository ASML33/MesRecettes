import test from 'node:test'
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {ouvrirDrive} from '../webdev/drive-personnel.js'

const origine='https://mesrecettes-dev.simulation.workers.dev'
const id=k=>createHash('sha256').update(origine+'|'+k).digest('hex')
const exemple=k=>({profil:k,notes:'Note '+k,recettes:'Recette '+k,recues:'Reçue '+k,favoris:'Favori '+k})
function simulation(){
  const disques={A:[],B:[]}
  const appels=[]
  async function envoyer(url,options){
    const u=new URL(url)
    assert.equal(u.origin,'https://www.googleapis.com')
    const compte=options.headers.Authorization.split(' ')[1]
    appels.push([compte,u.pathname])
    if(u.pathname==='/oauth2/v3/userinfo')return Response.json({sub:compte,email_verified:true})
    const fichiers=disques[compte]
    if(options.method==='POST'){
      const parties=options.body.split('\r\n').filter(l=>l.startsWith('{')).map(l=>JSON.parse(l))
      const [m,data]=parties
      const f={...m,id:crypto.randomUUID(),ownedByMe:true,shared:false,trashed:false,version:'1',
        size:data?'180':undefined,data}
      fichiers.push(f)
      return Response.json(f)
    }
    assert.equal(options.method,undefined)
    if(u.searchParams.has('q')){
      const q=u.searchParams.get('q')
      assert.ok(q.includes(id(compte)))
      return Response.json({files:fichiers.filter(x=>!q.includes("'root' in parents")||x.parents[0]==='root')})
    }
    assert.equal(u.searchParams.get('alt'),'media')
    return Response.json(fichiers.find(f=>u.pathname.endsWith('/'+f.id)).data)
  }
  const ouvrir=(k,choix=k,signal=new AbortController().signal)=>ouvrirDrive({profil:id(k),jeton:choix,origine,envoyer,signal})
  return {disques,appels,ouvrir}
}
test('Mauvais compte et déconnexion avant accès Drive',async()=>{
  const {ouvrir,appels}=simulation()
  await assert.rejects(ouvrir('A','B'),/correspond pas/)
  await assert.rejects(ouvrir('A','A',AbortSignal.abort()))
  assert.deepEqual(appels,[['B','/oauth2/v3/userinfo']])
})
test('Deux racines distinctes, six dossiers privés et relecture indépendante de cinq rubriques',async()=>{
  const {ouvrir,disques}=simulation()
  for(const k of ['A','B']){
    const espace=await ouvrir(k)
    assert.equal(disques[k].length,7)
    assert.equal((await espace.lire()).profil,'')
    assert.deepEqual(await espace.enregistrer(exemple(k)),exemple(k))
  }
  assert.notEqual(disques.A[0].id,disques.B[0].id)
  for(const k of ['B','A']){
    const espace=await ouvrir(k)
    assert.deepEqual(await espace.lire(),exemple(k))
    await espace.enregistrer(exemple(k))
    assert.equal(disques[k].length,12)
  }
})
test('Concurrence, relecture et anciennes versions sans écrasement',async()=>{
  const {ouvrir,disques}=simulation()
  const a=await ouvrir('A'),b=await ouvrir('A')
  const x=await a.lire(),y=await b.lire()
  await a.enregistrer({...x,notes:'une'})
  await assert.rejects(b.enregistrer({...y,notes:'deux'}),/changé/)
  assert.equal((await b.enregistrer({...y,profil:'b'})).notes,'une')
  await b.enregistrer({...await b.lire(),notes:'deux'})
  const f=disques.A.filter(m=>m.data?.rubrique==='notes')
  assert.deepEqual(f.map(m=>m.data.valeur),['une','deux'])
  disques.A.push({...f[1],id:crypto.randomUUID()})
  await assert.rejects(a.lire(),/concurrentes/)
})
test('Partage, déplacement, corbeille, mauvais propriétaire et contenu croisé bloqués',async()=>{
  for(const modification of [{shared:true},{ownedByMe:false},{trashed:true},{parents:['ailleurs']},{name:'autre'}]){
    const {ouvrir,disques}=simulation()
    const a=await ouvrir('A')
    await a.lire()
    Object.assign(disques.A[1],modification)
    await assert.rejects(a.enregistrer(exemple('A')))
    assert.equal(disques.A.length,7)
  }
  const {ouvrir,disques}=simulation()
  const a=await ouvrir('A')
  await a.lire()
  await a.enregistrer(exemple('A'))
  disques.A.at(-1).data.profil=id('B')
  await assert.rejects(a.lire())
})
