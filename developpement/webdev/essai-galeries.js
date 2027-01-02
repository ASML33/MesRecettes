import {initialiserFiches,voir,nettoyerLecture} from './fiches.js'
const sources=[...document.querySelectorAll('#exemples img')]
await Promise.all(sources.map(img=>img.decode()))
const images=sources.map(img=>{
 const d=document.createElement('canvas')
 d.width=img.naturalWidth;d.height=img.naturalHeight
 d.getContext('2d').drawImage(img,0,0)
 return new Promise(ok=>d.toBlob(ok,'image/webp'))
})
const fiche={url:new URL(location.pathname,location.origin).href,titre:'Dessert aux poires · Essai DEV',description:'Démonstration locale des galeries et de l’impression. Cette fiche n’est pas enregistrée.',
 detailsEtapes:[{phase:'La veille · Pochage',titre:'Prépare les fruits',ingredients:['Environ 650 g de poires entières','18 ml de jus de citron']},{phase:'Finition',titre:'Décore le dessert',ingredients:['20 g d’amandes']}],
 ingredients:'Environ 650 g de poires entières\n18 ml de jus de citron\n20 g d’amandes',etapes:['Préparer les ingrédients.','Terminer la préparation.'],etapeIds:['a','b'],
 photos:[null,null,null,'a','a','b'].map((etape,i)=>({etape,i}))}
initialiserFiches(()=>null)
const ouvrir=()=>voir(fiche,'MesRecettes',p=>images[p.i])
document.getElementById('rouvrir').onclick=ouvrir
ouvrir()

if(new URLSearchParams(location.search).has('edition')){
 const {editeurPhotos}=await import('./photos.js')
 const exemples=await Promise.all(images)
 const form=document.getElementById('editionFiche'),dlg=document.getElementById('ficheLecture')
 const titre=document.getElementById('titreLecture')
 const stockage={parTitre:new Map([[fiche.titre,{}]]),photo:(_,p)=>exemples[p.i]}
 const base={...fiche,photos:fiche.photos.map((p,i)=>({...p,id:'demo'+i}))}
 function modifier(){
  titre.textContent='Essai photo · sans Drive'
  nettoyerLecture()
  form.hidden=false
  for(const enfant of form.children)enfant.hidden=!enfant.matches('#photosDrive,.primary')&&!enfant.querySelector('[name=etapes]')
  form.elements.etapes.value=base.etapes.join('\n')
  form.querySelector('button.primary').textContent='Voir le résultat local'
  const preparer=editeurPhotos(form,base,stockage)
  form.onsubmit=async e=>{
   e.preventDefault()
   try{
    const {medias,detailsEtapes}=await preparer(base.titre)
    const etapes=form.elements.etapes.value.split('\n').map(t=>t.trim()).filter(Boolean)
    const etapeIds=etapes.map((_,i)=>String(i+1))
    const photos=medias.map(m=>({etape:etapeIds[m.etape-1]||null,m}))
    voir({...fiche,etapes,detailsEtapes,etapeIds,photos},'MesRecettes',p=>p.m.blob||images[Number(p.m.id.slice(4))])
   }catch(e){document.getElementById('etatFiche').textContent=e.message}
  }
 }
 document.getElementById('rouvrir').onclick=()=>{ouvrir();modifier()}
 modifier()
}
