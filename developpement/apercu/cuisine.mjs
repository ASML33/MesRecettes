// Construire l'interface principale DEV sans copier google.json, le service worker ou les secrets.
import {readFile,writeFile,copyFile,mkdir} from 'node:fs/promises'
import {build} from 'esbuild'
import {fileURLToPath} from 'node:url'
import {lecteur} from './lecteur.mjs'
import {progression} from './progression.mjs'
const site=new URL('../../',import.meta.url), sortie=new URL('../webdev/cuisine/',import.meta.url)
await mkdir(sortie,{recursive:true})
// Codecs locaux chargés uniquement pour les formats concernés.
for(const [dep,nom] of [['omggif/omggif.js','gif.js'],['libheif-js/libheif/libheif.js','heif.js'],
 ['libheif-js/libheif/LICENSE','licence-heif.txt'],['libheif-js/LICENSE','licence-libheif-js.txt']])
 await copyFile(new URL('../node_modules/'+dep,import.meta.url),new URL(nom,sortie))
const source=await readFile(new URL('index.html',site),'utf8')
const parties=source.match(/^([\s\S]+)<script>([\s\S]+)<\/script>([\s\S]*)$/)
if(!parties||!parties[2].includes('const cuisineDev='))throw Error('Structure de la recette non reconnue')
let html=parties[1]+'<script src="./recette.js?v=catalogue2" data-cuisine-dev></script>'+parties[3]
function change(avant,apres){
 if(html.split(avant).length!==2)throw Error('Ancre absente ou ambiguë '+avant)
 html=html.replace(avant,()=>apres)
}
change('<label for="noteTarget">','<button id="filEtape" hidden>Discussion de la recette</button><button id="copierAuFil" hidden>Partager une copie de ma note…</button><label for="noteTarget">')
change('<dialog id="notebook"',(await readFile(new URL('./discussion.html',import.meta.url),'utf8'))+'<dialog id="notebook"')
change('<title>','<title>DEV · ')
change('<a href="#recipe">','<a href="#pesees"><svg aria-hidden="true" focusable="false" width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M3 4h14v16H6L5 7zM17 7h2a3 3 0 0 1 3 3v2a3 3 0 0 1-3 3h-2M6 9h5m-5 4h3m-3 4h5"/></svg><span>Mesures</span></a><a href="#recipe">')
change('<div id="loginDetails">','<button id="discussionCompte" type="button" hidden>Discussion de la recette</button><div id="loginDetails">')
change('</head>','<link rel="stylesheet" href="/carnet.css"></head>')
change('<div id="mainMenu">','<div id="mainMenu"><button id="monCarnet" type="button" aria-haspopup="dialog">Mes recettes et partages</button>')
change('<div id="folderSetup"','<button id="carnetConnexion" type="button" class="primary" hidden>Mes recettes et partages</button><div id="folderSetup"')
change('value="MesRecettes"','value="MesRecettes · Cuisine DEV"')
change('<div id="loginIntro">','<div id="loginIntro"><strong>DEV · Données d’essai uniquement</strong><p>Ta première connexion Google crée automatiquement ton compte MesRecettes. Le propriétaire conserve ton identifiant Google, ton adresse vérifiée, la date et tes droits dans un registre privé.</p>')
change('Nom du dossier à créer','Synchronisation facultative de la préparation · Dossier privé')
change('<div id="folderSetup" hidden>','<div id="folderSetup" hidden><details><summary>Synchroniser aussi ma progression</summary>')
change('Créer le dossier</button>','Créer le dossier</button></details>')
change('<dialog class="accountDialog" id="accountPanel"',(await readFile(new URL('./carnet.html',import.meta.url),'utf8'))+'<dialog class="accountDialog" id="accountPanel"')
const accueil=process.argv.includes('--accueil')
if(accueil){
 await build({stdin:{contents:"export {inflateSync} from 'fflate'",resolveDir:fileURLToPath(site)+'developpement'},format:'esm',bundle:true,minify:true,outfile:fileURLToPath(new URL('zip.js',sortie))})
 await copyFile(new URL('../node_modules/fflate/LICENSE',import.meta.url),new URL('licence-fflate.txt',sortie))
 const impression=html.match(/<button type="button" class="print".*?<\/button>/)[0]
 change(impression,'<button type="button" id="partageRecette" aria-haspopup="dialog"><span>Partager</span></button>')
 change('</head>','<link rel="stylesheet" href="/impression.css"></head>')
 change('<button id="monCarnet" type="button" aria-haspopup="dialog">Mes recettes et partages</button>','<button id="menuCreer" type="button" aria-haspopup="dialog">Créer une recette</button><button id="monCarnet" type="button" aria-haspopup="dialog">Tableau de bord</button><button id="menuPartage" type="button" aria-haspopup="dialog">Partage</button>')
 const sync=html.match(/<button type="button" id="showSync".*?<\/button>/)[0]
 change(sync,'<button type="button" id="menuQuitter" aria-haspopup="dialog">Désinscription de MesRecettes</button>')
 change('<button type="button" id="menuLogout">',sync.replace('Synchroniser','Synchronisation')+'<button type="button" id="menuLogout">')
 html=html.replaceAll('Profil et synchronisation','Profil')
 change('<button id="connectDrive"', `<p class="aideGoogle">Première connexion ? Si Google affiche une case pour accéder aux fichiers Google Drive que tu utilises avec MesRecettes, pense à la cocher.</p><button id="connectDrive"`)
 change('Ta première connexion Google crée automatiquement ton compte MesRecettes.', 'À ta première connexion, choisis ton surnom MesRecettes. Il signera tes recettes et tes notes partagées et permettra de partager avec toi.')
 change('</body>',(await readFile(new URL('./fiches.html',import.meta.url),'utf8'))+'</body>')
 change('<dialog id="notebook"',`<dialog class="accountDialog" id="depart" aria-labelledby="titreDepart">
 <div class="dlgHead"><h2 id="titreDepart">Me désinscrire</h2></div>
 <p id="etatDepart" role="status"></p>
 <button type="button" id="annulerDepart">Annuler</button>
 <button type="button" id="confirmerDepart" hidden>Confirmer ma désinscription</button>
 </dialog><dialog id="notebook"`)
 parties[2]=lecteur(progression(parties[2].replaceAll('\r\n','\n')))
 change('<button id="carnetConnexion" type="button" class="primary" hidden>Mes recettes et partages</button>','')
 change('<details><summary>Synchroniser aussi ma progression</summary>','<details>')
 change('Synchronisation facultative de la préparation · Dossier privé','Dossier privé DEV')
 change('Reprends la recette à la dernière étape.','Chaque recette reprend automatiquement à sa dernière étape.')
 change('</head>','<link rel="stylesheet" href="/accueil.css"></head>')
 change('<div id="spaceNotice"',(await readFile(new URL('./accueil.html',import.meta.url),'utf8'))+'<div id="spaceNotice"')
 for(const lien of ['logo','brandIcon']){
  const debut='<a class="'+lien+'" href="#accueil"'
  change(debut,debut.replace('#accueil','#toutes'))
 }
 html=html.replace(/(href="#toutes" aria-label=")[^"]+"/g,'$1Accueil MesRecettes"')
 change('id="profileNick" aria-label="Ton surnom" type="text" maxlength="16"','id="profileNick" aria-label="Ton surnom" type="text" maxlength="32"')
 change('<small id="nickHelp">Saisis un surnom pour activer ce choix.</small>',`<small id="nickHelp">Surnom unique, 32 caractères maximum. Il signe tes fiches et tes notes, même anciennes.</small>
   <button id="validerNom" class="primary" type="button" disabled>Enregistrer le surnom</button>
   <small id="etatNom" role="status"></small>`)
 const surnom=await readFile(new URL('./surnom.js',import.meta.url),'utf8')
 function adapter(debut,fin,texte){
  const i=parties[2].indexOf(debut),j=parties[2].indexOf(fin,i+1)
  if(i<0||j<0)throw Error('Profil non reconnu '+debut)
  parties[2]=parties[2].slice(0,i)+texte+'\n'+parties[2].slice(j)
 }
 adapter("nickInput.addEventListener('input'",'function avatar(user)',surnom)
 adapter("$('#showProfile').onclick=",'\n',"$('#showProfile').onclick=ouvrirProfil")
 adapter(" $('#useNick').disabled=!nickInput"," $(mode==='nick'", " $('#useNick').disabled=!s.surnom")
 adapter(" const {mode,nick}=s.pref"," const withPhoto", " const mode=s.pref.mode,nick=s.surnom")
 adapter(" const nick=nickInput.value.trim()", " s.pending=true",` const mode=profileSettings.querySelector('input:checked')?.value||'account'
 s.pref={mode,nick:s.surnom||s.pref.nick}`)
 adapter('  if(nickInput.value.trim()!==pref.nick)','  s.confirmed=true','')
 parties[2]=parties[2].replace('value.nick.length>16','value.nick.length>32')
 .replace('Choix enregistré dans Google Drive.', 'Apparence du bouton enregistrée dans Google Drive.')
 .replace('nickInput.value=s.pref.nick',"nickInput.value=s.surnom||''")
 .replace("value.mode==='nick'&&!nick?'account':value.mode","value.mode")
 .replace('  avatar(user)','  s.appliquerCompte=c=>appliquerCompte(s,c)\n  avatar(user)')
 .replace(' const chosen=s.pref',' if(s.surnom&&s.pref.nick!==s.surnom)s.pref={...s.pref,nick:s.surnom}\n const chosen=s.pref')
 function injecter(ancre,suite){
  if(parties[2].split(ancre).length!==2)throw Error('Ancre accueil inconnue '+ancre)
  parties[2]=parties[2].replace(ancre,()=>ancre+'\n '+suite)
 }
 injecter("$('#monCarnet').onclick=ouvrir",`$('#menuCreer').onclick=()=>{
   returnToBadge()
   document.dispatchEvent(new Event('nouvelleRecette'))
 }
 $('#menuPartage').onclick=async()=>{
   returnToBadge()
   const s=session
   if(!s?.ready)return
   try{const module=await import('/fiches.js');same(s);module.partagerCarnet(s)}
   catch{alert('Partage indisponible.')}
 }
 import('/accueil.js?v=catalogue2').then(({initialiser})=>initialiser({
   session:()=>session?.ready?session:null,reprise:()=>restoring,connecter:openAccount,suivi,
   discussion:()=>config.discussion,expire:s=>{if(session===s)pauseDrive()},
   saisie:()=>carnet?.saisie()||carnet?.dialog.open,
   invalider:()=>carnet?.fermer(true)
 })).catch(()=>{$('#chargementAccueil').hidden=true;console.warn('Catalogue indisponible')})`)
 injecter("async function sync(){","if($('#depart').open){plan(3000);return}")
 injecter("$('#menuLogout').onclick=disconnectAccount",`
 $('#menuQuitter').onclick=async()=>{
   toggleActions(false)
   const s=session
   if(!s?.ready||busy||s.pending||carnet?.saisie()||config?.discussion?.saisie()){
     alert('Termine tes saisies et attends la fin de la synchronisation avant de te désinscrire.')
     return
   }
   try{
     const {ouvrirDepart}=await import('/depart.js')
     same(s)
     if(busy){alert('Synchronisation en cours. Réessaie dans un instant.');return}
     await ouvrirDepart(s,config.clientId,()=>same(s),()=>{
       forget()
       try{
         localStorage.removeItem(keyOf(s.owner))
         localStorage.removeItem(profileKey(s.owner))
         if(!essaiOnglet)localStorage.setItem(exitKey,newID())
       }catch{}
       logout('Désinscription terminée.')
     })
   }catch{alert('Désinscription indisponible. Réessaie dans un instant.')}
 }`)
 injecter("  restoring=false","dispatchEvent(new Event('finRepriseCuisine'))")
 for(const ancre of ['s.ready=true;busy=false','old?.abort.abort()'])
  injecter(ancre,"dispatchEvent(new Event('compteCuisine'))")
}
await writeFile(new URL('index.html',sortie),html)
// Les notes restent interactives même sans synchronisation de la préparation.
const verrou='main > :not(.switch,#spaceNotice),.recipeNav'
if(parties[2].split(verrou).length!==2)throw Error('Verrou de préparation non reconnu')
const invitation='Mon compte → Mes recettes et partages. Active la synchronisation pour enregistrer ta progression.'
if(parties[2].split(invitation).length!==2)throw Error('Invitation à synchroniser non reconnue')
await writeFile(new URL('recette.js',sortie),parties[2].replace(invitation,'').replace(verrou,
 'main > :not(.switch,#spaceNotice,.method'+(accueil?',#bibliotheque,#retourCarnet,#typesDialog':'')+'),.method > :not(#steps),#steps .guideActions,.recipeNav .print'))
for(const f of ['favicon.ico','mesrecettes-192.png','confidentialite.html','conditions.html'])
 await copyFile(new URL(f,site),new URL(f,sortie))
if(accueil){
 const url=new URL('confidentialite.html',sortie)
 const texte=await readFile(url,'utf8')
 const illustrations=JSON.parse(parties[2].match(/const pictures=(\{[^\n]+\});/)[1])
 const photos=['hero','gel','24','1','2','3'].map(k=>illustrations[k])
 const exemples=photos.map(src=>'<img alt="" src="'+src+'">').join('')
 const tete=html.split('</head>')[0].replace(/<title>.*?<\/title>/,'<title>DEV · Galeries</title>')
 await writeFile(new URL('galeries.html',sortie),tete+'</head><body><button id="rouvrir">Rouvrir la fiche d’essai</button><div hidden id="exemples">'+exemples+'</div>'+
  await readFile(new URL('./fiches.html',import.meta.url),'utf8')+'<script type="module" src="/essai-galeries.js"></script></body></html>')
 await writeFile(url,texte.replace('<section id="drive">',`<section><h2>Comptes et partages DEV</h2>
 <p>Ton surnom obligatoire signe tes fiches et tes contributions. Un membre peut te donner accès avec ce surnom. Le registre privé contient ton identifiant Google, ton adresse vérifiée, ton surnom, la date et tes droits.</p>
 <p>Le partage de carnet diffuse les fiches non secrètes et leur classement aux destinataires. Le service Cloudflare DEV conserve une copie des fiches partagées. Un lien de fiche donne à toute personne qui le possède accès au titre, aux ingrédients, aux étapes et au surnom, sans compte. Tu peux révoquer un accès ou un lien depuis Partage. Les copies déjà effectuées ne sont pas effacées.</p>
 <p>Les notes privées restent privées. Les notes de discussion sont visibles par les membres ayant accès à la fiche, y compris les futurs lecteurs. La désinscription conserve les dossiers Drive, retire ton surnom du registre, anonymise les contributions et révoque tes partages et tes autorisations Google DEV.</p></section><section id="drive">`))
}
