import test from 'node:test'
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {selection,ouvrirDrive,cleRecette,clePersonnelle,cheminsPartages} from '../webdev/drive-personnel.js'
import {preparer} from '../webdev/depart.js'
import {choisirVue,recevoirClassement,retraitCategorie} from '../webdev/categories.js'

const origine='https://mesrecettes-dev.simulation.workers.dev'
const id=k=>createHash('sha256').update(origine+'|'+k).digest('hex')
const exemple=k=>({profil:k,notes:'Note '+k,recettes:'Recette '+k,recues:'Reçue '+k,favoris:'Favori '+k})
function simulation(retard=false){
  let ancien
  const disques={A:[],B:[]}
  const appels=[]
  const permissions=[]
  async function envoyer(url,options){
    const u=new URL(url)
    assert.equal(u.origin,'https://www.googleapis.com')
    const compte=options.headers.Authorization.split(' ')[1]
    appels.push([compte,u.pathname])
    if(u.pathname==='/oauth2/v3/userinfo')return Response.json({sub:compte,email:compte+'@example.invalid',email_verified:true})
    const fichiers=disques[compte]
    const chemin=u.pathname.match(/^\/drive\/v3\/files\/([^/]+)\/permissions(?:\/([^/]+))?$/)
    if(chemin){
      const cible=fichiers.find(f=>f.id===chemin[1])
      assert.ok(cible)
      const liste=cible.permissions||[]
      if(!options.method)return Response.json({permissions:liste})
      permissions.push([cible.appProperties.rubrique,options.method])
      let resultat
      if(options.method==='POST'){
        const demande=JSON.parse(options.body)
        assert.equal(u.searchParams.get('sendNotificationEmail'),'false')
        assert.equal(demande.type,'user')
        assert.equal(demande.role,'reader')
        resultat={...demande,id:'lecteur'+permissions.length}
        liste.push(resultat)
      }else{
        assert.equal(options.method,'DELETE')
        if(retard)ancien=structuredClone(fichiers.find(f=>f.parents[0]===cible.id))
        const i=liste.findIndex(p=>p.id===chemin[2])
        assert.ok(i>=0)
        liste.splice(i,1)
      }
      for(const f of fichiers)if(f===cible||f.parents[0]===cible.id){
        f.shared=liste.length>0
        f.permissions=[...liste]
      }
      return resultat?Response.json(resultat):new Response(null,{status:204})
    }
    if(options.method==='POST'){
      const parties=options.body.split('\r\n').filter(l=>l.startsWith('{')).map(l=>JSON.parse(l))
      const [m,data]=parties
      const f={...m,id:crypto.randomUUID(),ownedByMe:true,shared:false,trashed:false,version:'1',
        size:data?'180':undefined,data}
      const parent=fichiers.find(x=>x.id===m.parents[0])
      if(parent?.shared)Object.assign(f,{shared:true,permissions:[...parent.permissions]})
      fichiers.push(f)
      return Response.json(f)
    }
    assert.equal(options.method,undefined)
    if(u.searchParams.has('q')){
      const q=u.searchParams.get('q')
      if(compte==='B'&&(q.startsWith('sharedWithMe')||q.startsWith("'")&&!q.includes('root'))){
        const files=disques.A.filter(f=>f.shared&&(q.startsWith('sharedWithMe')?
          f.name==='Mes recettes':q.startsWith("'"+f.parents[0]+"'"))).map(f=>({...f,
          ownedByMe:false,owners:[{emailAddress:'a@example.invalid'}],capabilities:{canEdit:false}}))
        return Response.json({files})
      }
      assert.ok(q.includes(id(compte)))
      if(ancien){
        const copie=fichiers.map(f=>f.id===ancien.id?ancien:f)
        ancien=undefined
        return Response.json({files:copie})
      }
      return Response.json({files:fichiers.filter(x=>!q.includes("'root' in parents")||x.parents[0]==='root')})
    }
    assert.equal(u.searchParams.get('alt'),'media')
    if(compte==='B'){
      const recu=disques.A.find(f=>u.pathname.endsWith('/'+f.id))
      if(recu)return recu.shared?Response.json(recu.data):new Response(null,{status:403})
    }
    return Response.json(fichiers.find(f=>u.pathname.endsWith('/'+f.id)).data)
  }
  const ouvrir=(k,choix=k,signal=new AbortController().signal)=>ouvrirDrive({profil:id(k),jeton:choix,origine,envoyer,signal})
  return {disques,appels,ouvrir,permissions,envoyer}
}
test('Lecture immédiate du catalogue puis relecture fraîche après modification sur un autre appareil',async()=>{
  const {ouvrir,envoyer}=simulation()
  const pc=await ouvrir('A')
  await pc.lire()
  const origineA=exemple('A')
  await pc.enregistrer(origineA)
  const mobile=await ouvrirDrive({profil:id('A'),jeton:'A',origine,envoyer,
    signal:new AbortController().signal,creer:false,lectureImmediate:true,avecClassement:true})
  assert.deepEqual(await mobile.premiereLecture,{...origineA,classement:''})
  await pc.enregistrer({...origineA,recettes:'Tarte DEV'})
  assert.equal((await mobile.lire()).recettes,'Tarte DEV')
})
test('Classement privé par compte, compatible avec le carnet et absent du partage',async()=>{
  const {ouvrir,envoyer,disques}=simulation()
  const catalogue=(k,creer=true)=>ouvrirDrive({profil:id(k),jeton:k,origine,envoyer,
    signal:new AbortController().signal,avecClassement:true,creer})
  assert.equal(await catalogue('A',false),null)
  assert.equal(disques.A.length,0)
  const a=await catalogue('A'),b=await catalogue('B')
  await a.lire()
  const donnees={...exemple('A'),classement:'{"types":["Pizza"]}'}
  assert.deepEqual(await a.enregistrer(donnees),donnees)
  const ancien=await ouvrir('A')
  assert.deepEqual(await ancien.lire(),exemple('A'))
  await ancien.inviter('b@example.invalid')
  assert.equal(disques.A.find(f=>f.name==='classement-1.json').shared,false)
  assert.equal((await b.lire()).classement,'')
  assert.deepEqual((await b.recus()).map(v=>v.revision),[1])
  const frais=await catalogue('A',false)
  assert.deepEqual(await frais.lire(),donnees)
  await frais.enregistrer({...donnees,classement:'{}'})
  await assert.rejects(a.enregistrer({...donnees,classement:'concurrent'}),/Drive a changé/)
})
test('Supprimer une sous-catégorie conserve les autres et empêche le reclassement à la relecture',async()=>{
  const {envoyer}=simulation()
  const ouvrir=()=>ouvrirDrive({profil:id('A'),jeton:'A',origine,envoyer,
    signal:new AbortController().signal,avecClassement:true})
  const d=await ouvrir()
  await d.lire()
  const entrees=[{cle:'une',chemin:['Plats','Viande']},{cle:'deux',chemin:['Plats','Pizza']}]
  const source=JSON.parse(recevoirClassement(choisirVue('','#toutes'),entrees))
  const {prochain,nombre}=retraitCategorie(source,'viande')
  assert.equal(nombre,1)
  assert.ok(source.types.some(c=>c.id==='viande'))
  assert.ok(prochain.types.some(c=>c.id==='plat'))
  assert.ok(!prochain.types.some(c=>c.id==='viande'))
  assert.deepEqual(prochain.choix,[['une','libre'],['deux','pizza']])
  assert.equal(retraitCategorie(prochain,'libre'),null)
  const data={...exemple('A'),classement:JSON.stringify(prochain)}
  await d.enregistrer(data)
  const relu=await (await ouvrir()).lire()
  assert.deepEqual(relu,data)
  assert.equal(recevoirClassement(relu.classement,entrees),relu.classement)
})
test('La vue du carnet suit le compte Drive entre deux ouvertures et reste privée',async()=>{
  const {envoyer}=simulation()
  const ouvrir=k=>ouvrirDrive({profil:id(k),jeton:k,origine,envoyer,
    signal:new AbortController().signal,avecClassement:true})
  const pc=await ouvrir('A')
  await pc.lire()
  const initial=recevoirClassement('',[{cle:'recue',chemin:['Buffet','Froid']}])
  await pc.enregistrer({...exemple('A'),classement:choisirVue(initial,'#favoris')})
  const mobile=await ouvrir('A')
  const relu=await mobile.lire()
  assert.deepEqual(JSON.parse(relu.classement),{...JSON.parse(initial),vue:'#favoris'})
  await mobile.enregistrer({...relu,classement:choisirVue(relu.classement,'#toutes')})
  assert.equal(JSON.parse((await pc.lire()).classement).vue,'#toutes')
  await pc.inviter('b@example.invalid')
  assert.ok(!JSON.stringify(await pc.partage(true)).includes('#toutes'))
  assert.equal((await (await ouvrir('B')).lire()).classement,'')
})
test('Compatibilité du classement initial de la tarte et priorité au choix actuel',async()=>{
  const titre='A · Tarte aux poires'
  const ancien=await cleRecette('#personnelles','Ingrédients',titre)
  const cle=await cleRecette('#personnelles',null,titre)
  const choix=[[ancien,'f']]
  const types=[{id:'p',nom:'Buffet DEV',parent:''},{id:'f',nom:'Froid DEV',parent:'p'}]
  const chemins=()=>cheminsPartages(JSON.stringify({types,choix}),titre+'\nPC A · Crumble de test')
  assert.equal(await clePersonnelle(titre,new Map()),cle)
  assert.equal(await clePersonnelle(titre,new Map(choix)),ancien)
  assert.deepEqual(await chemins(),{0:['Buffet DEV','Froid DEV']})
  choix.push([cle,'libre'])
  assert.deepEqual(await chemins(),{})
})
test('A partage uniquement le chemin utilisé, B crée les deux niveaux puis reclasse sans toucher A',async()=>{
  const {envoyer}=simulation()
  const ouvrir=k=>ouvrirDrive({profil:id(k),jeton:k,origine,envoyer,
    signal:new AbortController().signal,avecClassement:true})
  const a=await ouvrir('A'),b=await ouvrir('B')
  const cleA=await cleRecette('#personnelles',null,'Tarte')
  const cle=await cleRecette('#partagees','a@example.invalid','Tarte')
  const classement=JSON.stringify({types:[{id:'p',nom:'Buffet',parent:''},{id:'s',nom:'Froid',parent:'p'},
    {id:'x',nom:'Privé',parent:''}],choix:[[cleA,'s']]})
  await a.lire()
  await a.enregistrer({...exemple('A'),recettes:'Tarte',classement})
  await a.inviter('b@example.invalid')
  const contenu=await a.partage(true)
  assert.deepEqual(contenu.chemins,{0:['Buffet','Froid']})
  assert.ok(!JSON.stringify(contenu).includes('Privé'))
  const entrees=[{cle,chemin:contenu.chemins[0]}]
  const data=await b.lire()
  const copie=recevoirClassement(data.classement,entrees)
  const modele=JSON.parse(copie)
  const enfant=modele.types.find(c=>c.id===modele.choix[0][1])
  assert.equal(enfant.nom,'Froid')
  assert.equal(modele.types.find(c=>c.id===enfant.parent).nom,'Buffet')
  assert.equal(recevoirClassement(copie,entrees),copie)
  const autre=JSON.parse(recevoirClassement(copie,[{cle:'autre',chemin:['BUFFET','froid']}]))
  assert.equal(autre.types.length,modele.types.length)
  assert.equal(autre.choix[1][1],enfant.id)
  modele.choix[0][1]='viande'
  await b.enregistrer({...data,classement:JSON.stringify(modele)})
  const relu=(await (await ouvrir('B')).lire()).classement
  assert.equal(recevoirClassement(relu,[{cle,chemin:['Autre']}]),relu)
  assert.equal(JSON.parse(relu).choix[0][1],'viande')
  assert.equal((await (await ouvrir('A')).lire()).classement,classement)
})
test('Les versions reçues sont relues à la demande et une révocation bloque une ancienne sélection',async()=>{
  const {ouvrir}=simulation()
  const a=await ouvrir('A'),b=await ouvrir('B')
  await a.lire()
  await a.enregistrer(exemple('A'))
  assert.deepEqual(await b.recus(),[])
  const [lecteur]=await a.inviter('b@example.invalid')
  await a.enregistrer({...exemple('A'),recettes:'Version suivante'})
  const versions=await b.recus()
  assert.deepEqual(await a.partage(),{lecteurs:['b@example.invalid'],versions:[
    {revision:2,valeur:'Version suivante'},{revision:1,valeur:'Recette A'}]})
  assert.deepEqual(versions.map(v=>v.revision),[2,1])
  assert.equal(await versions[1].lire(),'Recette A')
  assert.equal(await versions[0].lire(),'Version suivante')
  await a.retirer(lecteur.id)
  assert.deepEqual(await b.recus(),[])
  await assert.rejects(versions[1].lire(),/403/)
})
test('Mauvais compte et déconnexion avant accès Drive',async()=>{
  const {ouvrir,appels}=simulation()
  await assert.rejects(ouvrir('A','B'),/correspond pas/)
  await assert.rejects(ouvrir('A','A',AbortSignal.abort()))
  assert.deepEqual(appels,[['B','/oauth2/v3/userinfo']])
})
test('Lecture seule nominative et retrait unique malgré un retard sur les fichiers enfants',async()=>{
  const {ouvrir,disques,permissions}=simulation(true)
  const a=await ouvrir('A')
  await a.lire()
  await a.enregistrer(exemple('A'))
  const ancien=await ouvrir('A')
  await ancien.lire()
  await assert.rejects(a.inviter('a@example.invalid'))
  await assert.rejects(a.inviter('invalide'))
  const [b]=await a.inviter('b@example.invalid')
  assert.equal(b.email,'b@example.invalid')
  await assert.rejects(a.inviter('B@example.invalid'))
  await assert.rejects(ancien.enregistrer({...exemple('A'),recettes:'nouvelle'}),/lecteurs/)
  await a.enregistrer({...exemple('A'),recettes:'nouvelle'})
  assert.deepEqual(disques.A.filter(f=>f.shared).map(f=>f.name),['Mes recettes','recettes-1.json','recettes-2.json'])
  const retour=await ouvrir('A')
  assert.equal((await retour.lire()).recettes,'nouvelle')
  assert.deepEqual(retour.lecteurs,[b])
  await assert.rejects(retour.retirer('inconnu'))
  assert.deepEqual(await retour.retirer(b.id),[])
  assert.deepEqual(permissions,[['recettes','POST'],['recettes','DELETE']])
  assert.equal(disques.A.some(f=>f.shared),false)
})
test('Ni accès public, ni groupe, ni éditeur, ni lecteur hors dossier',async()=>{
  for(const [role,type,cle] of [['writer','user','recettes'],['reader','group','recettes'],
    ['reader','anyone','recettes'],['reader','user','notes'],['reader','user','racine'],['reader','user','recettes-1.json']]){
    const {ouvrir,disques}=simulation()
    const a=await ouvrir('A')
    await a.lire()
    await a.enregistrer(exemple('A'))
    const f=disques.A.find(m=>m.appProperties.rubrique===cle||m.name===cle)
    Object.assign(f,{shared:true,permissions:[{id:'essai',emailAddress:'test@example.invalid',role,type}]})
    await assert.rejects(a.lire())
  }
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
test('La fiche secrète reste dans le profil Drive privé et ne passe ni dans les liens ni dans le carnet diffusé',async()=>{
  const {ouvrir,disques,envoyer}=simulation()
  const prive=()=>ouvrirDrive({profil:id('B'),jeton:'B',origine,envoyer,avecFiches:true,signal:new AbortController().signal})
  const drive=await prive()
  await drive.lire()
  const data={...exemple('B'),recettes:'Crème\nTarte',fiches:JSON.stringify([
    {titre:'Crème',secrete:true,ingredients:'secret',etapes:['secret']},
    {titre:'Tarte',secrete:false,ingredients:'Fruits',etapes:['Cuire']}
  ])}
  await drive.enregistrer(data)
  assert.deepEqual(await (await prive()).lire(),data)
  assert.equal((await (await ouvrir('B')).lire()).fiches,undefined)
  const fichier=disques.B.find(f=>f.appProperties.rubrique==='fiches')
  assert.equal(fichier.parents[0],disques.B.find(f=>f.appProperties.rubrique==='profil'&&f.name==='Profil').id)
  assert.deepEqual(await selection(data),[{titre:'Tarte',ingredients:'Fruits',etapes:['Cuire'],chemin:[]}])
  await assert.rejects(selection(data,'Crème'))
  assert.deepEqual(await selection(data,null,{acces:[],items:[{titre:'Crème'}]}),[])
})
test('Départ B après déplacement sans supprimer les dossiers ni la progression',async()=>{
  const {ouvrir,disques,envoyer}=simulation()
  const b=await ouvrir('B')
  await b.lire()
  await b.enregistrer(exemple('B'))
  disques.B[0].parents=['ailleurs']
  const avant=structuredClone(disques.B)
  const s={abort:new AbortController(),token:'B',identite:'preuve',folder:'cuisine-123',email:'b@example.invalid',ready:true}
  const compte={email:s.email,profil:id('B'),role:'superadmin',inscrit:true}
  const actions=[]
  const service=async(url,o)=>{
    if(url==='/api/compte')return Response.json(compte)
    if(url==='/api/desinscription'){
      actions.push('registre')
      Object.assign(compte,{role:'visiteur',inscrit:false})
      return Response.json(compte)
    }
    if(url==='https://oauth2.googleapis.com/revoke'){
      assert.equal(o.body.get('token'),'B')
      actions.push('google')
      return new Response()
    }
    assert.ok(!o.method||o.method==='GET')
    if(!compte.inscrit)return new Response(null,{status:401})
    return envoyer(url,o)
  }
  const plan=()=>preparer(s,'461961548322-simulation',()=>{},service,origine)
  await assert.rejects(plan(),/propriétaire/)
  compte.role='membre'
  const p=await plan()
  assert.deepEqual(actions,[])
  assert.match(await p.executer(()=>actions.push('fin')),/Ancien accès refusé/)
  assert.deepEqual(actions,['registre','google','fin'])
  assert.deepEqual(avant,disques.B)
})
test('Déplacer le dossier personnel privé conserve les identifiants et les données',async()=>{
  const {ouvrir,disques}=simulation()
  const a=await ouvrir('A')
  await a.lire()
  await a.enregistrer(exemple('A'))
  const root=disques.A.find(f=>f.id===a.racine)
  root.parents=['autre-dossier-prive']
  const suite=await ouvrir('A')
  assert.equal(suite.racine,a.racine)
  assert.equal((await suite.lire()).recettes,exemple('A').recettes)
  root.shared=true
  await assert.rejects(ouvrir('A'))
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
