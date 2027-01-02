import {convertir} from './images.js'
const $=id=>document.getElementById(id)
async function afficher(id,blob){
 const img=$(id)
 const url=await new Promise((ok,non)=>{
  const lecteur=new FileReader()
  lecteur.onload=()=>ok(lecteur.result)
  lecteur.onerror=non
  lecteur.readAsDataURL(blob)
 })
 await new Promise((ok,non)=>{
  img.onload=ok
  img.onerror=()=>non(Error('Le navigateur ne peut pas afficher le WebP.'))
  img.hidden=false
  img.src=url
 })
 return img
}
function animation(){
 const b=new Uint8Array(100000)
 const g=new GifWriter(b,280,96,{loop:0,palette:[0xf6f1e4,0xb63534,0xdc9017,0x12624a]})
 for(const i of [1,2,3]){
  const p=new Uint8Array(280*96)
  for(let y=0;y<96;y++)for(let x=0;x<280;x++)if((x-(i*90-40))**2+(y-48)**2<32**2)p[y*280+x]=i
  g.addFrame(0,0,280,96,p,{delay:55})
 }
 return new Blob([b.subarray(0,g.end())],{type:'image/gif'})
}
async function tester(){
 $('relancer').disabled=true
 $('image').hidden=true
 $('tests').replaceChildren()
 $('bilan').textContent='Conversion en cours…'
 let etat=''
 try{
  for(const type of ['jpeg','png','webp','gif']){
   etat=type.toUpperCase()+' · conversion'
   const c=document.createElement('canvas')
   c.width=2400;c.height=1200
   c.getContext('2d').fillRect(0,0,2400,1200)
   const source=type==='gif'?animation():await new Promise(ok=>c.toBlob(ok,'image/'+type))
   if(source?.type!=='image/'+type)throw Error('Format indisponible sur cet appareil.')
   const {blob,mini}=await convertir(source)
   const anime=type==='gif'
   etat=type.toUpperCase()+' · miniature'
   const b=await createImageBitmap(mini)
   if(b.width!==224)throw Error('Miniature incorrecte.')
   b.close()
   etat=type.toUpperCase()+' · structure WebP'
   if(blob.type!=='image/webp')throw Error('Format incorrect.')
   if(anime){
    const contenu=new DataView(await blob.arrayBuffer())
    let n=0
    for(let i=12;i+8<=blob.size;){
     if(contenu.getUint32(i)===0x414e4d46)n++
     const taille=contenu.getUint32(i+4,true)
     i+=8+taille+taille%2
    }
    if(n!==3)throw Error('Animation incomplète.')
    etat='GIF · affichage des trois images'
    const img=await afficher('image',blob)
    if(img.naturalWidth!==280||img.naturalHeight!==96)throw Error('Dimensions incorrectes.')
   }else{
    const a=await createImageBitmap(blob)
    if(a.width!==1600||a.height!==800)throw Error('Dimensions incorrectes.')
    a.close()
   }
   const li=document.createElement('li')
   li.textContent=type.toUpperCase()+' → WebP '+(anime?'animé · 3 images':'· 1 600 × 800')+' ✓'
   $('tests').append(li)
  }
  $('bilan').textContent='4 sur 4 réussis. Le disque doit passer du rouge à l’orange puis au vert, en boucle.'
 }catch(e){$('bilan').textContent=etat+' — '+e.message}
 finally{$('relancer').disabled=false}
}
$('relancer').onclick=tester
$('essai').onchange=async e=>{
 const f=e.target.files[0]
 if(!f)return
 $('apercu').hidden=true
 $('info').textContent='Conversion en cours…'
 try{
  const {blob}=await convertir(f,false)
  const img=await afficher('apercu',blob)
  $('info').textContent='WebP · '+img.naturalWidth+' × '+img.naturalHeight+' · '+Math.ceil(blob.size/1000)+' ko'
 }catch(err){$('info').textContent=err.message}
}
tester()
