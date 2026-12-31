// Ce parcours s’exécute dans la fermeture de synchronisation de la copie en mémoire.
const qa = (() => {
  const run = '__RUN__', key = 'parcours-' + run
  const state = JSON.parse(sessionStorage.getItem(key) || '{"phase":0,"ids":{},"folders":{},"results":[]}')
  const save = () => sessionStorage.setItem(key,JSON.stringify(state))
  const expiration = '__MODE__' === 'expiration'
  const letters = expiration?['A','A']:['A','B','A','A','B']
  const labels = expiration?['Expiration locale · étape 12 puis 16','Reprise Drive · étape 16']:['A · étape 12','B · étapes 4 puis 6','Retour de A · étape 12','Rechargement automatique de A','Retour de B · étape 6']
  const person = () => letters[state.phase]
  const note = who => 'Essai DEV ' + who + ' ' + run.slice(0,8) + (state.edited?' reprise':'')
  const item = who => (who==='A')!==!!state.edited ? 'poire' : 'citron jaune'
  const box = document.createElement('section')
  box.id = 'qa'
  box.innerHTML = `<style>
    #qa{position:fixed;inset:0;background:#f8f6ef;z-index:2147483647;overflow:auto;color:#153f36;padding:clamp(12px,4vw,48px);font:16px/1.5 system-ui}
    #qa article{max-width:620px;margin:auto;border:1px solid #d5dacd;border-radius:20px;background:white;padding:clamp(16px,4vw,34px);display:block}
    #qa h1{font:700 26px/1.2 Georgia;margin:14px 0;color:#153f36}
    #qa button{background:#11584c;color:white;border:0;border-radius:28px;padding:12px 19px;font:600 16px system-ui}
    #qa p{margin:14px 0;font:inherit;color:inherit}
    #qa ol{margin:12px 0;padding-left:22px}
    #qa [role=status]{font-weight:600}
    #qa button[hidden]{display:none}
  </style><article><strong>MesRecettes · TEST DEV</strong><h1></h1>
    <p>Un dossier privé « __FOLDER__ » sera créé dans chaque Drive avec une note fictive à l’étape 2 et un ingrédient coché. Les dossiers resteront disponibles après le test.</p>
    <p>Garde ce seul onglet ouvert. Choisis les comptes indiqués, dans l’ordre A → B → A → B. Le test vérifie les fichiers Drive et déconnecte chaque compte de MesRecettes.</p>
    <ol></ol><p role="status" aria-live="polite"></p><button type="button" hidden></button>
    <p><small>Ne communique que les résultats ci-dessus. Aucun code Google ni fichier de configuration.</small></p></article>`
  document.body.append(box)
  if(expiration)box.querySelectorAll('p')[1].textContent='Choisis deux fois le même compte A. Seule l’échéance locale est avancée. La seconde connexion doit envoyer les modifications et relire le fichier privé.'
  const title = box.querySelector('h1'), info = box.querySelector('[role=status]'), button = box.querySelector('button')
  const say = message => {info.textContent=message}
  function render(){
    title.textContent = labels[state.phase] || 'Essai terminé'
    box.querySelector('ol').replaceChildren(...state.results.map(text=>{
      const li=document.createElement('li');li.textContent=text;return li
    }))
  }
  function requireOK(ok,message){if(!ok)throw tip(message)}
  function identity(id){
    const who = person()
    requireOK(who && state.active && (state.ids[who] ? id===state.ids[who] : !Object.values(state.ids).includes(id)),
      'Compte inattendu. Sélectionne le compte '+who+'.')
    state.ids[who] = id
    save()
  }
  // Contrôler aussi les états transitoires du DOM de la recette sous le panneau.
  let leak=false
  const monitor=new MutationObserver(()=>{
    const who=person()
    if(!who)return
    const other=who==='A'?'B':'A'
    if((owner && owner!==state.ids[who]) || (who==='B' ? current===12 : [4,6].includes(current)) ||
      document.querySelector('#step2 [data-note-line]')?.textContent.includes(note(other)) ||
      noteText.value.includes(note(other)) ||
      [...document.querySelectorAll('#courses input:checked')].some(c=>c.name===item(other)))leak=true
  })
  monitor.observe(document.body,{childList:true,subtree:true,characterData:true,attributes:true,attributeFilter:['hidden']})
  const pause = () => new Promise(resolve=>setTimeout(resolve,100))
  async function until(predicate,delay=75000){
    const end=Date.now()+delay
    while(!predicate()){
      requireOK(!status.hasAttribute('data-error'),status.textContent)
      requireOK(Date.now()<end,'Délai dépassé. '+status.textContent)
      await pause()
    }
  }
  function checkUI(step){
    const who=person()
    requireOK(!leak,'Données d’un autre compte détectées pendant le changement.')
    requireOK(owner===state.ids[who] && current===step && index+1===step,'Compte ou étape affichée incorrecte.')
    requireOK($('#resume').textContent===(step===1?'Commencer le pas à pas':'Reprendre à l’étape '+step) &&
      $('#step2 [data-note-line]').textContent===readNote('2'),'Étape ou note affichée incorrecte.')
    requireOK(readNote('2')===(step===1?'':note(who)) && noteIDs.every(id=>id==='2'||!readNote(id)), 'Note incorrecte ou étrangère.')
    const checked=[...document.querySelectorAll('#courses input:checked')].map(el=>el.name)
    requireOK(step===1 ? !checked.length : checked.length===1 && checked[0]===item(who),'Ingrédient incorrect ou étranger.')
  }
  // Copie volontairement divergente, sans modification en attente. Le test
  // échoue si une de ces valeurs locales plus récentes survit à la lecture.
  function challenge(){
    const id=state.ids.A, doc=getAccount(id)
    requireOK(id && doc?.owner===id && doc.home===state.folders.A && keyOf(id).startsWith('essai-'+run+':') &&
      !Object.keys(doc.pending).length && doc.fields.guide[0].value.step===12 && doc.fields['note:2'][0].value===note('A'),
      'Impossible de préparer le contrôle de priorité Drive.')
    edit(doc,'guide',{...doc.fields.guide[0].value,step:9})
    edit(doc,'note:2','Copie locale DEV')
    edit(doc,'item:poire',false)
    localStorage.setItem(keyOf(id),JSON.stringify(doc))
  }
  function editRecipe(step,initial){
    $('#step'+step+' .enter').click()
    $('#exit').click()
    if(initial){
      $('#myNotes').click()
      noteTarget.value='2'
      noteTarget.dispatchEvent(new Event('change'))
      noteText.value=note(person())
      noteText.dispatchEvent(new Event('input',{bubbles:true}))
      $('#notebook [data-close]').click()
      const input=[...document.querySelectorAll('#courses input')].find(el=>el.name===item(person()))
      requireOK(input && !input.checked,'Ingrédient de départ incorrect.')
      input.click()
    }
    checkUI(step)
  }
  async function verify(step){
    await until(()=>!busy && badge.dataset.mode==='ok')
    checkUI(step)
    const s=session, who=person()
    requireOK(s.folder===state.folders[who] && s.owner===state.ids[who],'Dossier ou compte incorrect.')
    // Lecture supplémentaire sans le cache recent ni les valeurs du navigateur.
    const files = await list(s,"'"+s.folder+"' in parents and appProperties has { key='mesrecettes' and value='"+project+"' }")
    requireOK(files.length===1 && mustPrivate(files[0]).parents?.includes(s.folder),'Fichier de recette absent ou en double.')
    const data=await request(s,root+'files/'+files[0].id+'?alt=media')
    const fields=parse(data).fields
    const values=Object.entries(fields).filter(([k,v])=>k.startsWith('item:')&&v.some(x=>x.value))
    requireOK(fields.guide?.length===1 && fields.guide[0].value.step===step,'Étape incorrecte dans Drive.')
    requireOK(fields['note:2']?.length===1 && fields['note:2'][0].value===note(who) &&
      !Object.keys(fields).some(k=>k.startsWith('note:')&&k!=='note:2'),'Note incorrecte dans Drive.')
    requireOK(values.length===1 && values[0][0]==='item:'+item(who),'Ingrédient incorrect dans Drive.')
    checkUI(step)
  }
  function leaveAccount(){
    if(session)$('#menuLogout').click()
    requireOK(!session && !owner && !marker() && current===1 && !readNote('2') && !checkedItems.size,'Retour au mode local incomplet.')
  }
  async function runPhase(){
    const who=person(), first=state.phase<(expiration?1:2)
    say('Vérification du compte '+who+' et du dossier d’essai…')
    await until(()=>session?.ready&&!busy || !connecting&&!restoring&&!session,180000)
    requireOK(session?.ready && session.owner===state.ids[who],status.textContent)
    if(first){
      requireOK(!session.folder && !getAccount(session.owner),'Ce compte a déjà un dossier pour cet essai. Relance le fichier CMD.')
      $('#createFolder').click()
      await until(()=>session?.folder&&!busy)
      state.folders[who]=session.folder
      save()
      $('#startDrive').click()
    }
    await until(()=>!busy && badge.dataset.mode==='ok')
    requireOK(session.folder===state.folders[who], 'Mauvais dossier au retour.')
    if(first){
      checkUI(1)
      editRecipe(who==='A'?12:4,true)
      if(who==='B'){
        say('Vérification de l’étape 4 dans Drive…')
        await verify(4)
        editRecipe(6,false)
      }
    }
    say('Comparaison de l’écran avec une nouvelle lecture du fichier Drive…')
    await verify(state.edited?16:who==='A'?12:6)
    if(expiration){
      if(first){
        $('#step12 .enter').click()
        session.until=Date.now()
        document.dispatchEvent(new Event('visibilitychange'))
        requireOK(!session&&paused&&owner===state.ids.A&&!reader.hidden&&current===12,'Interruption à l’échéance.')
        $('#exit').click()
        document.querySelector('#courses input:checked').click()
        state.edited=true
        editRecipe(16,true)
        requireOK(!session&&Object.keys(getAccount(owner).pending).length>=4,'Changements locaux non conservés.')
        state.results.push('Drive relu à 12, lecteur ouvert à l’échéance, étape 16, note et citron enregistrés localement.')
      }else{
        requireOK(!Object.keys(getAccount(owner).pending).length,'Modifications encore en attente.')
        leaveAccount()
        state.results.push('Étape 16, note et citron relus dans Drive. Déconnexion terminée.')
      }
      state.phase++
      state.active=false
      save()
      return ready()
    }
    if(state.phase===2){
      requireOK(marker() && session.savedId===marker(),'Session non mémorisée.')
    }else leaveAccount()
    if(state.phase===1 || state.phase===2)challenge()
    state.results.push(labels[state.phase]+' · écran et Drive conformes')
    state.phase++
    state.active=state.phase===3
    save()
    if(state.phase===3){location.reload();return}
    await ready()
  }
  function failed(e){
    button.hidden=true
    for(const d of document.querySelectorAll('dialog[open]'))d.close()
    if(session)$('#menuLogout').click()
    say('Essai arrêté · '+(e.userText||'Erreur technique pendant le contrôle.')+' Relance le fichier CMD pour un nouvel essai.')
    info.style.color='#9b2620'
    if(!session && !marker() && (state.phase<2 && !state.folders[person()] || [2,4].includes(state.phase))){
      say((e.userText||'Connexion interrompue.')+' Tu peux réessayer ici.')
      state.active=false
      save()
      button.hidden=false
      button.textContent='Réessayer avec '+person()
      button.onclick=()=>ready().catch(failed)
    }
  }
  async function ready(){
    render()
    if(!person()){
      say(expiration?'2/2 · Reprise après expiration locale vérifiée.':'5/5 · Deux comptes distincts, reprise de session, progression, notes et ingrédients vérifiés. Déconnexion terminée.')
      monitor.disconnect()
      sessionStorage.removeItem(key)
      return
    }
    info.style.color=''
    say('Préparation de Google…')
    button.hidden=true
    await prepare()
    requireOK(!$('#connectDrive').hidden && !$('#connectDrive').disabled,status.textContent)
    say('Sélectionne le compte '+person()+' dans la fenêtre Google.')
    button.textContent='Choisir le compte '+person()
    button.hidden=false
    button.onclick=()=>{
      button.hidden=true
      state.active=true
      save()
      $('#connectDrive').click()
      runPhase().catch(failed)
    }
  }
  render()
  queueMicrotask(()=>{
    if(state.phase===3 && state.active && marker())runPhase().catch(failed)
    else if(state.active || marker())failed(tip('Interruption du parcours.'))
    else ready().catch(failed)
  })
  return {identity,guard(method){
    if(method && method!=='GET')requireOK(!leak && state.active && state.phase<2 && state.ids[person()]===session?.owner,
      'Écriture inattendue pendant la relecture. Opération bloquée.')
  }}
})()
