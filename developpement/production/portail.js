// Le portail sans fiche utilise le même moteur de session et de synchronisation.
const $=s=>document.querySelector(s)
const recipeRoot='mesrecettes:v2:poire-vanille-1:',guest=recipeRoot+'local:',stateKey=guest+'guide'
const preset=new URLSearchParams(location.search),book=$('#notebook'),reader=$('#reader')
const unsavedNotes=new Set(),cartUnsaved=false
const recipe=[],checkedItems=new Set(),noteHeading=()=>'',noteText=null
let space='',owner='',driveEdit,activeFields
function switchSpace(next,user=''){space=next;owner=user}
function readCart(){}
function applyCart(){}
function refreshNotes(){}
for(const bouton of document.querySelectorAll('[data-close]'))bouton.onclick=()=>bouton.closest('dialog').close()
if('serviceWorker' in navigator)navigator.serviceWorker.getRegistration().then(r=>r?.update()).catch(()=>{})
