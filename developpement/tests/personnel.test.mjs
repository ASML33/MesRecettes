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
    if(options.method==='PATCH'){
      const f=fichiers.find(x=>u.pathname.endsWith('/'+x.id))
      f.name=JSON.parse(options.body).name
      return Response.json(f)
    }
    if(options.method==='POST'){
      const corps=options.body instanceof Blob?await options.body.text():options.body
      const parties=corps.split('\r\n').filter(l=>l.startsWith('{')).map(l=>JSON.parse(l))
      const [m,data]=parties
      if(options.body instanceof Blob)parties.push(corps.split('\r\n\r\n').at(-1).split('\r\n')[0])
      const f={...m,id:crypto.randomUUID(),ownedByMe:true,shared:false,trashed:false,version:'1',
        size:parties[1]?'180':undefined,data:parties[1]}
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
    const fichier=fichiers.find(f=>u.pathname.endsWith('/'+f.id))
    return fichier.mimeType==='image/webp'?new Response(fichier.data,{headers:{'Content-Type':'image/webp'}}):Response.json(fichier.data)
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

const espaceV2=(envoyer,k='A',lectureImmediate=false)=>ouvrirDrive({profil:id(k),jeton:k,origine,envoyer,avecFiches:true,avecClassement:true,lectureImmediate,signal:new AbortController().signal})
const sourceV1={...exemple('A'),classement:'',recettes:'Tarte\nSecret\nTitre',fiches:JSON.stringify([
 {titre:'Tarte',etapes:['Mélanger','Cuire'],ingredients:'Poires',infos:{personnes:4}},
 {titre:'Secret',etapes:['Verser'],secrete:true}])}
test('Dossiers privés, migration sans perte, relecture légère et photos liées aux étapes',async()=>{
 const {envoyer,disques,appels}=simulation()
 const d=await espaceV2(envoyer)
 await d.lire()
 await d.enregistrer(sourceV1)
 const origine=structuredClone(disques.A)
 const bilan=await d.organiser()
 assert.deepEqual(bilan,{revision:1,fiches:3,photos:0,miniatures:0})
 const n=disques.A.length
 assert.deepEqual(await d.organiser(),bilan)
 assert.equal(disques.A.length,n)
 const data=await d.lire()
 assert.deepEqual(await selection(data),await selection(sourceV1))
 for(const k of Object.keys(sourceV1))if(k!=='fiches')assert.equal(data[k],sourceV1[k])
 const blob=new Blob(['webptest'],{type:'image/webp'})
 const photos=await d.enregistrer(data,[0,0,1,1].map(etape=>({titre:'Tarte',etape,blob,mini:blob})))
 assert.deepEqual(await d.organiser(),{revision:2,fiches:3,photos:4,miniatures:1})
 for(const name of ['0.1.webp','0.2.webp','1.1.webp','1.2.webp','Miniature.webp','Catalogue.json'])
  assert.equal(disques.A.filter(f=>f.name===name).length,1)
 const tab=JSON.parse(photos.fiches)
 tab[0].etapes.reverse()
 const suite=await d.enregistrer({...photos,fiches:JSON.stringify(tab)})
 assert.ok(disques.A.some(f=>f.name==='2.1.webp'))
 assert.equal(JSON.parse(suite.fiches)[0].etapeIds[1],tab[0].etapeIds[0])
 assert.deepEqual(disques.A.slice(0,origine.length),origine)
 appels.length=0
 const rapide=await (await espaceV2(envoyer,'A',true)).premiereLecture
 assert.ok(!rapide.fiches.includes('Poires'))
 assert.ok(!appels.some(([,path])=>disques.A.some(f=>['fiche','photo'].includes(f.appProperties.mr2)&&path.endsWith(f.id))))
 await assert.rejects(selection(rapide))
 assert.deepEqual((await rapide.stockage.fiche(rapide.stockage.parTitre.get('Tarte'))).etapes,['Cuire','Mélanger'])
 assert.equal((await (await espaceV2(envoyer,'B')).lire()).recettes,'')
 assert.ok(!JSON.stringify(await selection(suite)).includes('fichier'))
})
test('Interruption avant catalogue, reprise puis refus des écritures périmées',async()=>{
 const {envoyer,disques}=simulation()
 let panne=false
 const d=await espaceV2((url,o)=>panne&&o.body?.includes('Recette.json')?new Response(null,{status:503}):envoyer(url,o))
 await d.lire()
 await d.enregistrer(sourceV1)
 panne=true
 await assert.rejects(d.organiser(),/503/)
 assert.deepEqual(await d.lire(),sourceV1)
 panne=false
 await d.organiser()
 const autre=await espaceV2(envoyer)
 const ancien=await autre.lire()
 const data=await d.lire()
 await d.enregistrer({...data,recettes:data.recettes+'\nAjout'})
 await assert.rejects(autre.enregistrer({...ancien,recettes:'Test'}),/Drive a changé/)
 assert.equal(disques.A.filter(f=>f.name==='Tarte').length,1)
})

test('Un partage Drive direct empêche la migration et inversement',async()=>{
 const {envoyer,disques}=simulation()
 const a=await espaceV2(envoyer)
 await a.lire()
 await a.enregistrer({...sourceV1,fiches:'[]'})
 const [b]=await a.inviter('b@example.invalid')
 await assert.rejects(a.organiser(),/accès directs/)
 assert.equal(disques.A.some(f=>f.appProperties.mr2),false)
 await a.retirer(b.id)
 await a.organiser()
 await assert.rejects(a.inviter('b@example.invalid'),/Partage/)
})
test('Photo altérée à la relecture et catalogue à la corbeille',async()=>{
 const {envoyer,disques}=simulation()
 const a=await espaceV2(async(url,o)=>{
  const response=await envoyer(url,o)
  if(response.headers.get('Content-Type')==='image/webp')return new Response('corruption')
  return response
 })
 await a.lire()
 await a.enregistrer(sourceV1)
 await a.organiser()
 const data=await a.lire()
 await assert.rejects(a.enregistrer(data,[{titre:'Tarte',etape:0,blob:new Blob(['image'])}]),/Relecture/)
 assert.deepEqual(await a.lire(),data)
 const edition=await a.enregistrer({...data,recettes:data.recettes+'\nCrème'})
 assert.equal(edition.stockage.cat.revision,2)
 disques.A.find(f=>f.name==='Catalogue.json').trashed=true
 await assert.rejects(a.lire())
})

test('Prompts privés indépendants et lisibles après migration',async()=>{
 const {envoyer}=simulation()
 const espace=k=>ouvrirDrive({profil:id(k),jeton:k,origine,envoyer,avecPrompts:true,signal:new AbortController().signal})
 const d=await espaceV2(envoyer)
 await d.lire()
 await d.enregistrer(sourceV1)
 await d.organiser()
 const a=await espace('A')
 const prompts=JSON.stringify(['Prépare le ZIP',null,'Photos'])
 await a.enregistrer({...await a.lire(),prompts})
 assert.equal((await (await espace('A')).lire()).prompts,prompts)
 assert.equal((await (await espace('B')).lire()).prompts,'')
 assert.deepEqual(await selection(await d.lire()),await selection(sourceV1))
})

test('Réorganiser, copier et retirer sans remplacer les fichiers des anciennes versions',async()=>{
 const {envoyer,disques}=simulation()
 const d=await espaceV2(envoyer)
 await d.lire()
 await d.enregistrer(sourceV1)
 await d.organiser()
 const data=await d.lire()
 const titre='Tarte',blob=new Blob(['original'],{type:'image/webp'})
 const depart=await d.enregistrer(data,[0,0,1,2].map(etape=>({titre,etape,blob,mini:blob})))
 const tab=JSON.parse(depart.fiches),r=tab.find(x=>x.titre===titre)
 const [a,b,c,e]=r.photos
 const plan={titre,etapeIds:[r.etapeIds[1],null,r.etapeIds[0]]}
 r.etapes=['Cuire','Refroidir','Mélanger']
 const mouvements=[{id:b.id,etape:0,mini:blob},{id:a.id,etape:0},{id:c.id,etape:3},{etape:3,blob}].map(m=>({titre,...m}))
 const suite=await d.enregistrer({...depart,fiches:JSON.stringify(tab)},mouvements,plan)
 const verifie=JSON.parse(suite.fiches).find(x=>x.titre===titre)
 const noms=ps=>ps.map(p=>disques.A.find(f=>f.id===p.fichier).name)
 assert.deepEqual(noms(verifie.photos),['0.1.webp','0.2.webp','3.1.webp','3.2.webp'])
 assert.deepEqual(verifie.photos.slice(0,3).map(p=>p.fichier),[b.fichier,a.fichier,c.fichier])
 assert.equal(new Set(verifie.photos.map(p=>p.id)).size,4)
 assert.match(noms([e])[0],/^Archive/)
 assert.equal(suite.stockage.parTitre.get(titre).miniature.id,b.id)
 assert.equal(disques.A.filter(f=>f.name==='Miniature.webp').length,1)
 assert.equal(verifie.photos[2].etape,r.etapeIds[0])
 const controle=()=>suite.stockage.controlerPhotos(suite.stockage.parTitre.get(titre))
 assert.deepEqual((await controle()).split('\n').slice(1).map(l=>l.split(' · ')[0]),noms(verifie.photos))
 const fichier=disques.A.find(f=>f.id===c.fichier)
 fichier.name='3.9.webp'
 await assert.rejects(controle(),/Numérotation/)
 fichier.name='3.1.webp'
 assert.equal(await (await suite.stockage.photo(suite.stockage.parTitre.get(titre),verifie.photos[3])).text(),'original')
 await assert.rejects(d.enregistrer(suite,[{titre,etape:1,id:'intrus'}],{titre,etapeIds:verifie.etapeIds}),/étrangère/)
 const vide=await d.enregistrer(suite,[],{titre,etapeIds:verifie.etapeIds})
 assert.equal(vide.stockage.parTitre.get(titre).miniature,undefined)
 assert.deepEqual(JSON.parse(vide.fiches).find(x=>x.titre===titre).photos,[])
 assert.deepEqual((await d.organiser()).photos,0)
})

test('Deux appareils de B relisent les mêmes six photos après le déplacement de 0.3 vers 2.2',async()=>{
 const {envoyer}=simulation()
 const pc=await espaceV2(envoyer,'B')
 await pc.lire()
 await pc.enregistrer({...sourceV1,...exemple('B'),recettes:sourceV1.recettes})
 await pc.organiser()
 const titre='Tarte'
 const lot=[0,0,0,1,1,2].map((etape,i)=>{
  const blob=new Blob(['photo'+i],{type:'image/webp'})
  return {titre,etape,blob,mini:blob}
 })
 const depart=await pc.enregistrer(await pc.lire(),lot)
 const bilan=d=>d.stockage.controlerPhotos(d.stockage.parTitre.get(titre))
 const mobile=await espaceV2(envoyer,'B')
 const ancien=await mobile.lire()
 const avant=await bilan(ancien)
 assert.match(avant,/3 \/ 2 \/ 1/)
 const r=JSON.parse(depart.fiches).find(x=>x.titre===titre)
 const ordre=[0,1,3,4,5,2]
 const mouvements=ordre.map((k,i)=>({titre,id:r.photos[k].id,etape:Math.floor(i/2)}))
 const fin=await pc.enregistrer(depart,mouvements,{titre,etapeIds:r.etapeIds})
 await assert.rejects(bilan(ancien),/Actualise/)
 const auto=await ancien.nouveautes()
 assert.equal(await auto.nouveautes(),null)
 assert.equal(await bilan(auto),await bilan(fin))
 const apres=await bilan(fin)
 assert.equal(await bilan(await mobile.lire()),apres)
 assert.match(apres,/2 \/ 2 \/ 2/)
 const codes=s=>s.split('\n').slice(1).map(l=>l.split(' · ')[1])
 assert.equal(new Set(codes(avant)).size,6)
 assert.deepEqual(codes(apres),ordre.map(i=>codes(avant)[i]))
 assert.equal(apres.split('\n').at(-1),'2.2.webp · '+codes(avant)[2])
 const actuel=await mobile.lire()
 const retour=r.photos.map((p,i)=>({titre,id:p.id,etape:lot[i].etape}))
 await mobile.enregistrer(actuel,retour,{titre,etapeIds:r.etapeIds})
 const autoPC=await fin.nouveautes()
 assert.deepEqual((await bilan(autoPC)).split('\n').slice(1),avant.split('\n').slice(1))
 assert.equal(await autoPC.nouveautes(),null)
 // Une lecture de fond ne doit pas autoriser un ancien formulaire à écraser la nouvelle version.
 await assert.rejects(pc.enregistrer(fin,mouvements,{titre,etapeIds:r.etapeIds}),/changé/)
})

test('Le bilan photo survit à une actualisation du carnet mais cesse à la déconnexion',async()=>{
 const {envoyer}=simulation()
 const pc=await espaceV2(envoyer)
 await pc.lire()
 await pc.enregistrer(sourceV1)
 await pc.organiser()
 const titre='Tarte',blob=new Blob(['photo'],{type:'image/webp'})
 await pc.enregistrer(await pc.lire(),[{titre,etape:0,blob,mini:blob}])
 const carnet=new AbortController(),session=new AbortController()
 const mobile=await ouvrirDrive({profil:id('A'),jeton:'A',origine,envoyer,avecFiches:true,avecClassement:true,
  signal:carnet.signal,sessionSignal:session.signal})
 const {stockage}=await mobile.lire()
 const bilan=()=>stockage.controlerPhotos(stockage.parTitre.get(titre))
 const enCours=bilan()
 carnet.abort()
 assert.match(await enCours,/0\.1\.webp/)
 assert.equal(await bilan(),await enCours)
 await assert.rejects(mobile.lire(),{name:'AbortError'})
 session.abort()
 await assert.rejects(bilan(),{name:'AbortError'})
})
