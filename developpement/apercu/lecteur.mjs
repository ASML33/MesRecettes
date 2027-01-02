// Le carnet fournit les données de l'étape au lecteur d'origine.
// Ne jamais affecter index, current, les notes ou les minuteurs de l'entremets.
export function lecteur(source){
 function remplacer(avant,apres){
  if(source.split(avant).length!==2)throw Error('Ancre lecteur inconnue '+avant)
  source=source.replace(avant,()=>apres)
 }
 remplacer('function show(i){\n if(!space)return',`let ficheGuide=null
const positionGuide=()=>ficheGuide?.position??index
const longueurGuide=()=>ficheGuide?.titres.length??recipe.length
reader.ouvrirFiche=(fiche,i)=>{
 if(!reader.hidden||!fiche.titres.length)return
 ficheGuide=fiche
 $('#picker').replaceChildren(...fiche.titres.map((t,j)=>new Option((j+1)+' · '+t,j)))
 show(i>=0&&i<fiche.titres.length?i:0)
}
reader.fermerFiche=()=>{if(ficheGuide)leave()}
function show(i){
 if(!space&&!ficheGuide)return`)
 remplacer('const dest=index+direction','const dest=positionGuide()+direction')
 remplacer('dest>=recipe.length','dest>=longueurGuide()')
 remplacer('if(i<0||i>=recipe.length)return\n index=i\n const s=recipe[i]\n current=s.id',`if(i<0||i>=longueurGuide())return
 if(ficheGuide)ficheGuide.position=i
 else {index=i;current=recipe[i].id}
 const s=recipe[i]`)
 const debut=source.indexOf(" $('#now').textContent=(i+1)")
 const fin=source.indexOf(' remember();resume();if(previous',debut)
 if(debut<0||fin<0)throw Error('Lecture des étapes inconnue')
 remplacer(source.slice(debut,fin),source.slice(debut,fin)
  .replaceAll('recipe.length','longueurGuide()')
  .replace(" $('#photo').src=pictures[s.pic]"," if(ficheGuide)ficheGuide.afficher(i)\n else {\n $('#photo').src=pictures[s.pic]")
  .replace(' refreshNotes()',' refreshNotes()\n }')+' if(ficheGuide)return\n')
 remplacer(' if(done){index=0;',` if(ficheGuide){
  const fiche=ficheGuide
  ficheGuide=null
  $('#picker').replaceChildren(...recipe.map((s,i)=>new Option((i+1)+' · '+s.title,i)))
  $('#picker').value=index
  $('#instructions').replaceChildren()
  $('#photo').removeAttribute('src')
  $('#photo').alt=''
  $('#photo').hidden=false
  reader.classList.remove('sansPhoto')
  fiche.sortir(done)
  return
 }
 if(done){index=0;`)
 remplacer('function idsHere(){return clockNames','function idsHere(){return ficheGuide?[]:clockNames')
 remplacer('index===recipe.length-1?leave(true):show(index+1)','positionGuide()===longueurGuide()-1?leave(true):show(positionGuide()+1)')
 for(const signe of ['+','-'])source=source.replaceAll('show(index'+signe+'1)','show(positionGuide()'+signe+'1)')
 remplacer("if(e.key==='Escape'){\n  if(immersive())","if(e.key==='Escape'){\n  e.preventDefault()\n  if(immersive())")
 return source
}
