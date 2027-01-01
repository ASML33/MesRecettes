import fs from 'node:fs'
export function catalogue({html,script,api,lire,web,ecrire,remplacer}){
 const couper=(s,a,b,v='')=>{
  const i=s.indexOf(a),j=s.indexOf(b,i+1)
  if(i<0||j<0)throw Error('Découpe impossible '+a)
  return s.slice(0,i)+v+s.slice(j)
 }
 const balise='<script src="./recette.js?v=catalogue2" data-cuisine-dev></script>'
 html=html.replaceAll(' · Cuisine DEV','').replace('Dossier privé DEV','Dossier privé')
 html=remplacer(html,'<link rel="stylesheet" href="/accueil.css">','<style>'+lire('webdev/accueil.css')+'</style>')
 web('sw.js',`self.addEventListener('install',e=>e.waitUntil(self.skipWaiting()))
self.addEventListener('activate',e=>e.waitUntil((async()=>{
 for(const nom of await caches.keys())if(nom.startsWith('mesrecettes-poire-vanille-'))await caches.delete(nom)
 await self.clients.claim()
 await self.registration.unregister()
})()))`)
 const catalogue=lire('webdev/accueil.js')
 let accueil=couper(catalogue,'const publicDev=','const local=')
 accueil=couper(accueil,' for(const [i,r]',' const plus=',` for(const r of publicDev){
  r.carte=$('vedette');r.coeur=$('aimerPlat');r.coeur.onclick=()=>basculer(r)
  const cible=ligne(r.carte,r.titre,null,{personnes:$('partsAccueil'),temps:'Sur 2 jours',difficulte:'Technique'},$('photoAccueil'))
  cible.append(r.coeur,boutonPartage(r.titre,()=>partageSimple({titre:r.titre,entiere:true})))
  signature(cible,'MesRecettes')
 }
`)
 accueil=accueil.replace("const parts=document",`const publicDev=$('vedette')?[{titre:$('vedette').dataset.titre,type:'entremets'}]:[]
 let resume=''
 if(publicDev.length){
 const parts=document`).replace("const resume=document","resume=document").replace(" const bouton=$('vueCarnet')"," }\n const bouton=$('vueCarnet')")
 .replace("rayon==='#publiques'||rayon==='#toutes'||rayon==='#favoris'&&aime","!!session()&&(rayon==='#personnelles'||rayon==='#toutes'||rayon==='#favoris'&&aime)")
 .replace("'public:'+r.type+':'+r.titre","'fiche:1'")
 .replace('const hash=location.hash||defaut','const hash=(!publicDev.length&&!location.hash.startsWith("#fiche=")&&!connue(location.hash))?defaut:location.hash||defaut')
 .replace("if(restaurer&&!suivi.filtre())",`if(publicDev.length&&espaceLu.proprietaire){
     const classementPrive=recevoirClassement(data.classement,[{cle:'fiche:1',chemin:['Test','Desserts']}])
     if(classementPrive!==data.classement){
      data=await drive.enregistrer({...data,classement:classementPrive})
      signal.throwIfAborted()
      retenir(s,data)
     }
    }
    if(restaurer&&!suivi.filtre())`)
 .replace("return {drive,relais:","return {drive,proprietaire:c.role==='superadmin',relais:")
 .replace("espace(s,signal,['#personnelles'", "espace(s,signal,!!publicDev.length||['#personnelles'")
 .replaceAll("fetch('/api/","fetch('"+api+"/api/")
 .replace('DEV · MesRecettes','MesRecettes').replace('mr-accueil-dev','mr-accueil')
 .replace("'Aucune recette pour le moment.'","session()?'Aucune recette pour le moment.':'Connecte-toi pour retrouver tes recettes.'")
 .replace(/  const demo=.*\n/,'').replace('rayon=demo||','rayon=').replace(/  if\(demo\)lire.*\n/,'')
 .replaceAll('publicDev','fichesPrivees')
 web('accueil.js',accueil)
 script=script.replace("'/accueil.js?v=catalogue2'","'/accueil.js?v=prive1'")
 .replace("Choisis ton compte, puis le dossier où enregistrer tes données.","Choisis ton compte Google pour retrouver ton carnet.")
 .replace("/^recette:(?:veloute|risotto|crumble|[a-zA-Z0-9+/]{43}=)$/","/^recette:[a-zA-Z0-9+/]{43}=$/")
 const reel=html.replace('<article id="vedette">','<article id="vedette" data-titre="Champagne, poire &amp; vanille" hidden>')
 const prive=script.replace("await import('/discussion.js')","await import('/discussion.js?prive=1')")
 .replace("function logout(message,expired=false,keepLocal=false){",`function logout(message,expired=false,keepLocal=false){
 if(!keepLocal&&!expired){document.documentElement.hidden=true;location.replace('/');return}`)
 .replace("const duration=until-Date.now()",`if(!saved){
  const rep=await fetch('${api}/api/fiche',{method:'POST',headers:{Authorization:'Bearer '+identite,'Content-Type':'application/json'},body:'{}',redirect:'error',cache:'no-store'})
  if(rep.status!==200){forget();location.replace('/');return}
  await rep.body?.cancel()
 }
 const duration=until-Date.now()`)
 .replace('async function prepareOffline(){','async function prepareOffline(){offlineButton.hidden=true;return;')
 .replace("if(!keepLocal&&!expired)","if(!keepLocal)")
 fs.mkdirSync('production/service/prive',{recursive:true})
 ecrire('production/service/prive/fiche.bin',remplacer(reel,balise,'<script>'+prive+'</script>'))
 let page=couper(html,'<nav class="recipeNav"','</header>')
 page=couper(page,'<article id="vedette"','<div id="essais"')
 page=couper(page,'<button id="running"','<dialog class="accountDialog" id="resolvePanel"',`</main><section id="reader" hidden><div id="steps"></div><div id="instructions"></div></section>`)
 page=couper(page,'<dialog id="notebook"',balise,'<dialog id="notebook"><button id="filEtape"></button><button id="copierAuFil"></button></dialog>')
 page=page.replace(/<title>.*?<\/title>/,'<title>MesRecettes · Le carnet de recettes</title>').replace('id="discussionCompte"','id="discussionCompte" style="display:none!important"')
 page=page.replace(/<meta name="description" content="[^"]+">/,'<meta name="description" content="MesRecettes · Recettes personnelles, favoris et partages">')
 const moteur=script.slice(script.indexOf(';(()=>{\n// Garder les ancres'))
 if(!moteur.startsWith(';(()=>'))throw Error('Moteur non trouvé')
 let publicJS=couper(moteur,'function legacyView()','const profileSettings=',`function hasGuestData(){return false}
 function guestData(){return {}}
 function migrateGuest(){}
 `)
 publicJS=couper(publicJS,'function restoreGuide(','function restore(doc)','function restoreGuide(){}\n')
 publicJS=couper(publicJS,'function settings(){','function valid(key','function settings(){return defaultGuide()}\n')
 publicJS=couper(publicJS," if(key==='guide')return v&&","\n}",` if(key==='guide')return v&&typeof v==='object'&&Number.isInteger(v.step)&&v.step>0
 if(key.startsWith('note:'))return typeof v==='string'
 return key.startsWith('item:')&&typeof v==='boolean'`)
 publicJS=publicJS.replace(/const products=.*/,"const products=new Set()")
 .replace('Entremets poire • ','MesRecettes • ')
 .replace('if(!saved)await persist(s)',`if(!saved)await persist(s)
  same(s)
  const privee=await fetch('${api}/api/fiche',{method:'POST',headers:{Authorization:'Bearer '+identite,'Content-Type':'application/json'},body:'{}',redirect:'error',cache:'no-store',signal:s.abort.signal})
  same(s)
  if(privee.status===200){
   if(!s.savedId)throw tip('Autorise le stockage de session sur cet appareil pour ouvrir le carnet privé.')
   const fiche=await privee.text()
   same(s)
   if(!fiche.startsWith('<!doctype html>'))throw tip('Fiche indisponible.')
   document.open()
   document.write(fiche)
   document.close()
   return
  }
  if(privee.status!==204)throw tip('Accès au carnet non confirmé. Reconnecte-toi.')`)
 publicJS=lire('production/portail.js')+'\n'+publicJS
 web('index.html',remplacer(page,balise,'<script>(()=>{\n'+publicJS+'\n})()</script>').replace(/[ \t]+$/gm,''))
}
