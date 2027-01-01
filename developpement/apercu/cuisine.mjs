// Construire l'interface principale DEV sans copier google.json, le service worker ou les secrets.
import {readFile,writeFile,copyFile,mkdir} from 'node:fs/promises'
import {progression} from './progression.mjs'
const site=new URL('../../',import.meta.url), sortie=new URL('../webdev/cuisine/',import.meta.url)
await mkdir(sortie,{recursive:true})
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
 change('<button type="button" id="menuLogout">Déconnexion</button>','<button type="button" id="menuLogout">Déconnexion</button><button type="button" id="menuQuitter" aria-haspopup="dialog">Me désinscrire de MesRecettes</button>')
 change('<dialog id="notebook"',`<dialog class="accountDialog" id="depart" aria-labelledby="titreDepart">
 <div class="dlgHead"><h2 id="titreDepart">Me désinscrire</h2></div>
 <p id="etatDepart" role="status"></p>
 <button type="button" id="annulerDepart">Annuler</button>
 <button type="button" id="confirmerDepart" hidden>Confirmer ma désinscription</button>
 </dialog><dialog id="notebook"`)
 parties[2]=progression(parties[2].replaceAll('\r\n','\n'))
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
 function injecter(ancre,suite){
  if(parties[2].split(ancre).length!==2)throw Error('Ancre accueil inconnue '+ancre)
  parties[2]=parties[2].replace(ancre,()=>ancre+'\n '+suite)
 }
 injecter("$('#monCarnet').onclick=ouvrir",`import('/accueil.js?v=catalogue2').then(({initialiser})=>initialiser({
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
