// Construire l'interface principale DEV sans copier google.json, le service worker ou les secrets.
import {readFile,writeFile,copyFile,mkdir} from 'node:fs/promises'
const site=new URL('../../',import.meta.url), sortie=new URL('../webdev/cuisine/',import.meta.url)
await mkdir(sortie,{recursive:true})
const source=await readFile(new URL('index.html',site),'utf8')
const parties=source.match(/^([\s\S]+)<script>([\s\S]+)<\/script>([\s\S]*)$/)
if(!parties||!parties[2].includes('const cuisineDev='))throw Error('Structure de la recette non reconnue')
let html=parties[1]+'<script src="./recette.js" data-cuisine-dev></script>'+parties[3]
function change(avant,apres){
 if(html.split(avant).length!==2)throw Error('Ancre absente ou ambiguë '+avant)
 html=html.replace(avant,()=>apres)
}
change('<div id="personalTools">','<div id="personalTools"><button type="button" class="quietAction" id="discuter" hidden>Discussion</button>')
change('<label for="noteTarget">','<button id="filEtape" hidden>Discussion de la recette</button><button id="copierAuFil" hidden>Partager une copie de ma note…</button><label for="noteTarget">')
change('<dialog id="notebook"',(await readFile(new URL('./discussion.html',import.meta.url),'utf8'))+'<dialog id="notebook"')
change('<title>','<title>DEV · ')
change('<div id="loginDetails">','<button id="discussionCompte" type="button" hidden>Discussion de la recette</button><div id="loginDetails">')
change('</head>','<link rel="stylesheet" href="/carnet.css"></head>')
change('<div id="mainMenu">','<div id="mainMenu"><button id="monCarnet" type="button" aria-haspopup="dialog">Mes recettes et partages</button>')
change('<div id="folderSetup"','<button id="carnetConnexion" type="button" class="primary" hidden>Mes recettes et partages</button><div id="folderSetup"')
change('value="MesRecettes"','value="MesRecettes · Cuisine DEV"')
change('<div id="loginIntro">','<div id="loginIntro"><strong>DEV · Données d’essai uniquement</strong>')
change('Nom du dossier à créer','Synchronisation facultative de la préparation · Dossier privé')
change('<div id="folderSetup" hidden>','<div id="folderSetup" hidden><details><summary>Synchroniser aussi ma progression</summary>')
change('Créer le dossier</button>','Créer le dossier</button></details>')
change('<dialog class="accountDialog" id="accountPanel"',(await readFile(new URL('./carnet.html',import.meta.url),'utf8'))+'<dialog class="accountDialog" id="accountPanel"')
await writeFile(new URL('index.html',sortie),html)
// Les notes restent interactives même sans synchronisation de la préparation.
const verrou='main > :not(.switch,#spaceNotice),.recipeNav'
if(parties[2].split(verrou).length!==2)throw Error('Verrou de préparation non reconnu')
await writeFile(new URL('recette.js',sortie),parties[2].replace(verrou,
 'main > :not(.switch,#spaceNotice,.method),.method > :not(#steps),#steps .guideActions,.recipeNav'))
for(const f of ['favicon.ico','mesrecettes-192.png','confidentialite.html','conditions.html'])
 await copyFile(new URL(f,site),new URL(f,sortie))
