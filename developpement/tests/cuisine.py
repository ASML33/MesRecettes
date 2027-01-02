"""Interface principale DEV. Construire avec node apercu/cuisine.mjs --accueil avant ce test hors ligne."""
from pathlib import Path
import os, re, io, zipfile
import base64, hashlib, time, json
from urllib.parse import parse_qs, urlsplit, urlencode
from playwright.sync_api import sync_playwright, expect
web=Path(__file__).parent.parent/'webdev'
base='https://mesrecettes-dev.simulation.workers.dev/'
def repondre(route):
    url=route.request.url.split('?')[0]
    def js(body):
        route.fulfill(content_type='application/javascript',body=body)
    if url=='https://accounts.google.com/o/oauth2/v2/auth':
        q=parse_qs(urlsplit(route.request.url).query)
        assert q['redirect_uri']==[base+'retour-google']
        assert q['response_type']==['id_token token']
        demandes.append(q['nonce'][0])
        rep=urlencode(dict(state=q['state'][0],scope=q['scope'][0],access_token='essai',id_token='identite',expires_in=3600))
        return route.fulfill(content_type='text/html',body='<script>'+("window.opener=null;" if width==390 and web.name=="webdev" else "")+'location.replace("'+base+'retour-google#'+rep+'")</script>')
    if url==base+'retour-google':
        return route.fulfill(content_type='text/html',body='<body><script src="/retour-google.js"></script>')
    if url=='https://www.googleapis.com/drive/v3/about':
        assert route.request.headers['authorization']=='Bearer essai'
        return route.fulfill(json={'user':{'permissionId':'12345678901234567','emailAddress':'a@example.org'}})
    drive='https://www.googleapis.com/drive/v3/files'
    upload='https://www.googleapis.com/upload/drive/v3/files'
    if url.startswith((drive,upload)):
        req=route.request
        assert req.headers['authorization']=='Bearer essai'
        if url==drive and req.method=='GET':
            q=parse_qs(urlsplit(req.url).query)['q'][0]
            return route.fulfill(json={'files':[m for m in fichiers.values() if m['appProperties']['mesrecettes'] in q]})
        if req.method=='POST':
            if url==drive:
                m=req.post_data_json
                assert m['name']=='MesRecettes · Cuisine DEV' and m['appProperties']=={'mesrecettes':'cuisine-test-v1'}
                assert not fichiers
                cle='dossierDEV'
            else:
                m,doc=[json.loads(line) for line in req.post_data.splitlines() if line.startswith('{')]
                assert m['parents']==['dossierDEV']
                cle='doc'+str(len(fichiers))
                contenus[cle]=doc
            fichiers[cle]=dict(**m,id=cle,ownedByMe=True,shared=False,trashed=False,version='1')
        else:
            cle=url.split('/')[-1]
            if req.method=='PATCH':
                contenus[cle]=req.post_data_json
                fichiers[cle]['version']=str(int(fichiers[cle]['version'])+1)
            if 'alt=media' in req.url:
                lectures.append(cle)
                return route.fulfill(json=contenus[cle])
        return route.fulfill(json=fichiers[cle])
    if not url.startswith(base):
        return route.abort()
    path=url[len(base):]
    if path=='configuration':
        return route.fulfill(json={'client':'dev'})
    if path=='api/lien':
        assert 'authorization' not in route.request.headers
        return route.fulfill(json={'titre':'Tarte publique','description':'Un dessert de saison.','ingredients':'Poires','etapes':['Peler','Cuire'],'auteur':'Atelier A'})
    if path.startswith('api/'):
        assert route.request.headers['authorization']=='Bearer identite'
        if path=='api/discussion':
            d=route.request.post_data_json
            if d['action']=='lire':
                return route.fulfill(json={'notes':list(messages.values()),'seq':len(messages),'lu':0,'vue':0})
            if d['action']=='reduire':
                messages[d['id']]['reduite']=d['reduite']
            if d['action']=='supprimer':
                assert messages[d['id']]['peutSupprimer'] and messages[d['id']]['version']==d['version']
                del messages[d['id']]
            if d['action']=='ecrire':
                messages[d['id']]={**d,'modification':1,'version':d['version']+1,'moi':True,'peutSupprimer':True,'seq':2}
            return route.fulfill(json={'lu':1})
        if path=='api/connexion':
            req=route.request.post_data_json
            assert req['nonce']==demandes[-1]
            if width==320 and len(demandes)==1 and web.name=='webdev':
                if not req.get('surnom'):return route.fulfill(status=428,json={'erreur':'Choisis un surnom'})
                assert req['surnom']=='Atelier A'
            empreinte=base64.urlsafe_b64encode(hashlib.sha256(b'essai').digest()[:16]).decode().rstrip('=')
            return route.fulfill(json={'email':'a@example.org','exp':time.time()+3600,'at_hash':empreinte})
        if path=='api/inscription' and route.request.post_data_json.get('action')=='preferences':
            d=route.request.post_data_json
            assert d['surnom']=='Signature modifiée' and not d['visible'] and d['version']==1
            profil_simule.update(surnom=d['surnom'],version=2)
            return route.fulfill(json={'version':2})
        if path=='api/diffusion':
            d=route.request.post_data_json
            if d['action']=='inviter':
                publications.append(d['fiches'])
                return route.fulfill(json={'acces':[{'nom':d['dest'],'id':'b'}],'items':[]})
            if d['action']=='lien':
                return route.fulfill(json={'acces':[],'items':[{'titre':d['fiches'][0]['titre'],'code':'1234'}]})
            return route.fulfill(json={'acces':[],'items':[],'groupes':[]})
        if path=='api/partages':
            data=route.request.post_data_json
            if data['action']=='publier':
                publications.append(data.get('chemins'))
            if data['action']=='liste':
                return route.fulfill(json={'versions':[{'email':'c@example.org','id':'c','revision':i} for i in [3,1,2]]})
            if data['action']=='lire':
                assert data['revision']==3
                return route.fulfill(json={'valeur':'Tarte aux poires\n\nCrumble','recettes':[
                    {'titre':'Tarte aux poires','fil':'abc','chemin':['Douceurs','Fruits']},
                    {'titre':'Crumble','fil':'def','chemin':['Desserts','Glace']}]})
            return route.fulfill(json={'versions':[],'id':None})
        return route.fulfill(json={'email':'b@example.org'} if path=='api/lecteur' else
            {'email':'a@example.org','profil':'A','role':'superadmin',**profil_simule})
    if path=='drive-personnel.js':
        source=(web/'drive-personnel.js').read_text(encoding='utf8')
        return js(source[:source.index('export async function ouvrirDrive')]+"""
          let data=JSON.parse(localStorage.getItem('mock-drive'))||{profil:'A',notes:'privé',recettes:'poires',recues:'',favoris:'Ancien favori'}
          export const ouvrirDrive=async()=>({lecteurs:[],lire:async()=>{
            data.nouveautes=async()=>window.changementCarnet||null
            window.lecturesCarnet=(window.lecturesCarnet||0)+1
            await window.pauseLecture
            if(window.testIA)Object.defineProperty(data,'stockage',{configurable:true,value:{parTitre:new Map()}})
            return window.lotTest!==undefined?{...data,recettes:window.lotTest}:data
          },
          enregistrer:async (d,medias=[])=>{if(window.testIA)window.medias=medias.map(m=>[m.etape,m.blob.type]);localStorage.setItem('mock-drive',JSON.stringify(d));return data=d},partage:async()=>({lecteurs:['b@example.org'],versions:[],
            chemins:await cheminsPartages(data.classement,data.recettes)}),actualiserAcces:async()=>{},async inviter(email){this.lecteurs=[{id:'b',email}]},
          async retirer(){this.lecteurs=[]},recus:async()=>[{email:'b@example.org',revision:2,lire:async()=>'<b>Pommes</b>'},
          {email:'C@example.org',revision:2,lire:async()=>'Ancienne recette supprimée'}]})""")
    f=web/(path+'index.html' if path.endswith('/') else path)
    if f.is_file():
        return route.fulfill(path=f)
    route.abort()

with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path=os.getenv('CHROMIUM'))
    for width in [320,390,1366]:
        p=b.new_page(viewport={'width':width,'height':800},is_mobile=width==390,has_touch=width==390)
        p.set_default_timeout(4000)
        errs=[]
        p.on('pageerror',lambda e:errs.append(str(e)))
        p.on('dialog',lambda d:d.accept())
        demandes=[]
        profil_simule={'surnom':'Atelier A','version':1}
        publications=[]
        fichiers,contenus,lectures={},{},[]
        messages={'autre':dict(id='autre',moi=False,proprietaire=True,nom='B',texte='<b>Test B</b>',etape=12,version=1,seq=1,modification=1)}
        p.context.route('**/*',repondre)
        p.goto(base+'cuisine/'+('?session=onglet' if width==320 else ''))
        expect(p.locator('#bibliotheque')).to_be_visible()
        def vue(nom):
            p.click('#vueCarnet')
            expect(p.locator('#rubriques a')).to_have_text(['Toutes les recettes','Mes recettes','Recettes secrètes','Mes favoris','Recettes publiques','Recettes partagées avec moi'])
            if os.getenv('CAPTURE') and nom=='publiques' and not demandes:
                p.screenshot(path=Path(os.environ['CAPTURE'])/('menu-'+str(width)+'.png'))
            p.click('.rayons a[href="#'+nom+'"]')
            expect(p.locator('#rubriques')).to_be_hidden()
            expect(p.locator('#vueCarnet')).to_have_attribute('data-vue',nom)
            expect(p.locator('#vueCarnet')).to_be_enabled()
            expect(p.locator('#infoAccueil')).not_to_contain_text('Enregistrement de la vue')
        expect(p.locator('#vueCarnet')).to_have_attribute('aria-label','Toutes les recettes')
        expect(p.locator('#bibliotheque article:visible')).to_have_count(4)
        expect(p.locator('#rubriques')).to_be_hidden()
        vue('publiques')
        expect(p.locator('#typePlat option')).to_have_text(['Toutes les catégories','Entrées','Plats','Desserts','↳ Entremets'])
        assert p.evaluate('document.documentElement.scrollWidth<=innerWidth')
        if os.getenv('CAPTURE'):
            p.screenshot(path=Path(os.environ['CAPTURE'])/('catalogue-'+str(width)+'.png'))
        cartes=p.locator('#bibliotheque article:visible')
        expect(cartes).to_have_count(4)
        def outils(carte):
            expect(carte).to_be_visible()
            if not carte.locator('.actionsLigne').is_visible():
                carte.locator('.optionsLigne').click()
        def verifier_hauteurs():
            p.wait_for_function('''()=> {
                const lignes=[...document.querySelectorAll('#bibliotheque .ouvrirLigne')].filter(e=>e.offsetHeight)
                return lignes.length>1 && new Set(lignes.map(e=>e.getBoundingClientRect().height)).size===1
            }''',timeout=3000)
        verifier_hauteurs()
        assert cartes.evaluate_all('els=>els.every(e=>e.offsetHeight<=100 && e.scrollWidth<=e.clientWidth)')
        expect(p.locator('#vedette .famille')).to_have_text('Desserts / Entremets')
        expect(p.locator('#bibliotheque article .metaLigne svg:visible')).to_have_count(12)
        expect(p.locator('#vedette .metaLigne>span')).to_have_text(['Sur 2 jours','Technique',re.compile('.*parts')])
        assert p.locator('.titreLigne').evaluate_all("""els=>els.every(e=>{
            const range=document.createRange(), box=e.getBoundingClientRect()
            range.selectNodeContents(e)
            return [...range.getClientRects()].every(r=>r.right<=box.right+1 && r.bottom<=box.bottom+1)
        })""")
        assert cartes.evaluate_all("""els=>els.every(e=>new Set([...e.querySelectorAll('.metaLigne svg')].map(i=>i.getBoundingClientRect().top)).size===1)""")
        if width<=390:
            assert p.locator('#essais .titreLigne').last.evaluate('e=>e.offsetHeight>parseFloat(getComputedStyle(e).lineHeight)*1.8')
        outils(p.locator('#vedette'))
        p.select_option('#vedette .classer','nouveau')
        p.fill('#nomType','Brunch')
        p.click('#sauverType')
        expect(p.locator('#vedette .classer option:checked')).to_have_text('Brunch')
        outils(p.locator('#vedette'))
        p.select_option('#vedette .classer','nouveau')
        p.select_option('#parentType',label='Brunch')
        p.fill('#nomType','Salé')
        p.click('#sauverType')
        expect(p.locator('#vedette .classer option:checked')).to_have_text('↳ Salé')
        p.reload()
        p.select_option('#typePlat',label='Brunch')
        expect(cartes).to_have_count(1)
        outils(p.locator('#vedette'))
        p.select_option('#vedette .classer','entremets')
        expect(p.locator('#typePlat option',has_text='Brunch')).to_have_count(0)
        expect(p.locator('#vedette .classer option',has_text='Brunch')).to_have_count(1)
        outils(p.locator('#vedette'))
        p.select_option('#vedette .classer','supprimer')
        p.select_option('#typeChoisi',label='Brunch')
        expect(p.locator('#impactType')).to_contain_text('vide')
        expect(p.locator('#impactType')).to_contain_text('Salé')
        p.click('#finTypes')
        expect(p.locator('#vedette .classer option',has_text='Brunch')).to_have_count(1)
        outils(p.locator('#vedette'))
        p.select_option('#vedette .classer','supprimer')
        p.select_option('#typeChoisi',label='Brunch')
        p.click('#supprimerType')
        expect(p.locator('#vedette .classer option',has_text='Brunch')).to_have_count(0)
        expect(p.locator('#vedette .classer option',has_text='Salé')).to_have_count(0)
        expect(p.locator('#vedette .classer')).to_have_value('entremets')
        expect(cartes).to_have_count(4)
        for cat,n in [('entree',1),('plat',1),('dessert',2)]:
            p.select_option('#typePlat',cat)
            expect(cartes).to_have_count(n)
        p.fill('#recherchePlat','cannelle')
        expect(cartes).to_have_count(1)
        p.click('#essais article:visible .ouvrirLigne')
        expect(p.locator('#contenuLecture ol:visible')).to_have_count(1)
        p.click('#ficheLecture [data-fermer]')
        p.fill('#recherchePlat','introuvable')
        expect(p.locator('#titreVide')).to_have_text('Aucun résultat')
        expect(cartes).to_have_count(0)
        p.click('#effacerFiltres')
        p.fill('#recherchePlat','veloute')
        expect(cartes).to_have_count(1)
        outils(p.locator('#essais article:visible'))
        p.click('#essais article:visible button[aria-pressed]')
        vue('favoris')
        assert p.locator('#vueCarnet svg').evaluate("e=>getComputedStyle(e).fill")=='rgb(197, 45, 63)'
        expect(cartes).to_have_count(1)
        vue('personnelles')
        expect(p.locator('#accueilVide')).to_be_visible()
        expect(p.locator('#creerAccueil')).to_be_visible()
        expect(p.locator('#gererCarnet')).to_have_text('Se connecter')
        vue('publiques')
        p.click('#vedette .ouvrirLigne')
        expect(p.locator('.cover')).to_be_visible()
        p.click('#accountButton')
        expect(p.locator('.aideGoogle')).to_be_visible()
        p.click('#connectDrive')
        if width==320 and len(demandes)<=1:
            p.fill('#choisirNom input','Atelier A')
            p.click('#choisirNom button[type=submit]')
        expect(p.locator('#driveState')).to_contain_text('Synchronisé à',timeout=12000)
        expect(p.locator('#folderSetup')).to_be_hidden()
        expect(p.locator('#accountPanel')).to_be_hidden(timeout=12000)
        assert len(fichiers)==3 and not errs,errs
        expect(p.locator('#carnetConnexion')).to_have_count(0)
        p.click('#accountButton')
        expect(p.locator('#mainMenu button')).to_have_text(['Créer une recette','Tableau de bord','Partage','Profil','Synchronisation','Déconnexion'])
        p.click('#menuCreer')
        p.click('#manuel')
        expect(p.locator('#nouveauTitre input')).to_be_visible()
        expect(p.locator('#editionFiche [name=secrete]')).to_be_checked()
        p.click('#ficheLecture [data-fermer]')
        p.click('#accountButton')
        p.click('#menuProfile')
        expect(p.locator('#profileMenu button:not(.backMenu)')).to_have_text(['Affichage du compte','Sonnerie des minuteurs','Désinscription de MesRecettes','Informations légales'])
        if web.name=='webdev':
            p.click('#showProfile')
            expect(p.locator('#profileNick')).to_have_value('Atelier A')
            p.fill('#profileNick','Signature modifiée')
            p.click('#validerNom')
            expect(p.locator('#etatNom')).to_contain_text('Surnom enregistré')
            p.click('#profilePanel [data-close]')
            p.click('#accountButton')
            p.click('#menuProfile')
        p.click('#showAlarm')
        expect(p.locator('#alarmVolume')).to_have_value('80')
        p.check('input[name=alarmTone][value=bell]')
        p.locator('#alarmVolume').press('End')
        expect(p.locator('#alarmLevel')).to_have_text('100 %')
        p.click('#alarmPanel [data-close]')
        p.click('#accountButton')
        p.click('#menuProfile')
        p.click('#menuQuitter')
        expect(p.locator('#depart')).to_be_visible()
        expect(p.locator('#confirmerDepart')).to_be_hidden()
        p.click('#annulerDepart')
        expect(p.locator('#depart')).to_be_hidden()
        if width==1366:
            p.reload()
        p.click('#accountButton[aria-controls=accountActions]')
        p.click('#monCarnet')
        expect(p.locator('#editerCarnet [name=recettes]')).to_have_value('poires')
        p.fill('#editerCarnet [name=recettes]','crumble')
        p.click('#editerCarnet .primary')
        expect(p.locator('#etatEdition')).to_contain_text('vérifié')
        p.click('#carnet [data-close]')
        for dest in ['Atelier B','b@example.org']:
            p.click('#accountButton')
            p.click('#menuPartage')
            p.click('#donnerAcces')
            p.fill('#destinataire [name=dest]',dest)
            p.click('#destinataire button')
            expect(p.locator('#etatDiffusion')).to_contain_text('Lecture seule confirmée')
            p.click('#voirAcces')
            assert p.locator('#diffusion').evaluate('e=>e.scrollWidth<=e.clientWidth')
            p.click('#droitsActifs .ligneAcces button')
            expect(p.locator('#etatDiffusion')).to_contain_text('Accès retiré')
            p.click('#diffusion [data-fermer]')
        p.click('#accountButton')
        p.click('#monCarnet')
        p.click('[data-page=recu]')
        expect(p.locator('#lectures h3')).to_have_text(['b@example.org','c@example.org'])
        expect(p.locator('#lectures li')).to_have_count(3)
        assert p.locator('#lectures li').evaluate_all('els=>els.map(e=>e.firstChild.textContent)')==['<b>Pommes</b>','Tarte aux poires','Crumble']
        expect(p.locator('#lectures textarea')).to_have_count(0)
        assert 'Version' not in p.locator('#lectures').inner_text()
        p.click('#lirePartages')
        expect(p.locator('#lectures li')).to_have_count(3)
        p.click('#carnet [data-close]')
        p.click('#accountButton')
        p.click('#monCarnet')
        assert len(demandes)==1
        p.click('#carnet [data-close]')
        p.click('#retourCarnet')
        vue('personnelles')
        expect(p.locator('#creerAccueil')).to_be_visible()
        expect(p.locator('#accueilVide')).to_be_hidden()
        expect(p.locator('#autresPlats li')).to_contain_text('crumble')
        outils(p.locator('#autresPlats li:visible'))
        expect(p.locator('#autresPlats .classer,#bibliotheque .suiviPlat')).to_have_count(0)
        p.get_by_role('button',name='Modifier',exact=True).click()
        expect(p.locator('#bibliotheque')).to_be_hidden()
        expect(p.locator('#ficheLecture .partagerFiche,dialog#ficheLecture')).to_have_count(0)
        p.fill('#editionFiche [name=categorie]','Desserts')
        p.fill('#editionFiche [name=sousCategorie]','Glace')
        p.fill('#editionFiche [name=etapes]','Essai')
        p.click('#editionFiche button.primary')
        expect(p.locator('#autresPlats .famille')).to_contain_text('Glace')
        outils(p.locator('#autresPlats li:visible'))
        expect(p.locator('#gererCarnet')).to_be_hidden()
        expect(p.locator('#relireAccueil')).to_have_attribute('title','Actualiser')
        assert p.evaluate("Math.abs(vueCarnet.getBoundingClientRect().top-relireAccueil.getBoundingClientRect().top)<2 && relireAccueil.getBoundingClientRect().left>vueCarnet.getBoundingClientRect().left")
        expect(p.locator('#autresPlats .signatureFiche')).to_contain_text('Signature modifiée' if web.name=='webdev' else 'Atelier A')
        outils(p.locator('#autresPlats li:visible'))
        p.click('#autresPlats .partagerFiche')
        p.click('#imprimerPerso')
        expect(p.locator('#elementsImpression label')).to_have_text(['Titre','Préparation'])
        p.click('#choixImpression [data-fermer]')
        p.click('#diffusion [data-fermer]')
        outils(p.locator('#autresPlats li:visible'))
        p.get_by_role('button',name='Modifier',exact=True).click()
        expect(p.locator('#editionFiche [name=categorie]')).to_have_value('Desserts')
        expect(p.locator('#editionFiche [name=sousCategorie]')).to_have_value('Glace')
        p.evaluate('window.scrollTo(0,document.body.scrollHeight)')
        expect(p.locator('.switch')).to_be_in_viewport()
        assert p.evaluate('document.documentElement.scrollWidth<=innerWidth')
        p.fill('#editionFiche [name=personnes]','6')
        p.fill('#editionFiche [name=minutes]','55')
        p.select_option('#editionFiche [name=difficulte]','Moyenne')
        p.fill('#editionFiche [name=description]','Pommes et cannelle.')
        p.fill('#editionFiche [name=ingredients]','Pommes')
        p.fill('#editionFiche [name=etapes]','Peler\nCuire')
        p.locator('#editionFiche [name=etapes]').blur()
        p.locator('[data-detail=phase]').first.fill('La veille · Pochage')
        p.locator('[data-detail=titre]').first.fill('Prépare les fruits')
        p.locator('[data-detail=ingredients]').first.fill('650 g de poires\n18 ml de jus de citron')
        p.click('#editionFiche button.primary')
        expect(p.locator('#ficheLecture')).to_be_hidden()
        outils(p.locator('#autresPlats li:visible'))
        expect(p.locator('#autresPlats .metaLigne>span')).to_have_text(['55 min','Moyenne','6 pers.'])
        p.click('#autresPlats .ouvrirLigne')
        expect(p.locator('#contenuLecture p').first).to_have_text('Pommes et cannelle.')
        expect(p.locator('#contenuLecture ol li h3')).to_have_text(['Prépare les fruits','Cuire'])
        expect(p.locator('#contenuLecture .qty span')).to_have_text(['650 g de poires','18 ml de jus de citron'])
        p.locator('#contenuLecture .enter').last.click()
        expect(p.locator('#reader')).to_be_visible()
        expect(p.locator('#now')).to_have_text('2 / 2')
        p.click('#prev')
        expect(p.locator('#instructions')).to_contain_text('Peler')
        expect(p.locator('#instructions .qty span')).to_have_text(['650 g de poires','18 ml de jus de citron'])
        p.select_option('#picker','1')
        expect(p.locator('#instructions')).to_contain_text('Cuire')
        p.locator('#prev').focus()
        p.keyboard.press('ArrowLeft')
        expect(p.locator('#now')).to_have_text('1 / 2')
        p.keyboard.press('Escape')
        expect(p.locator('#ficheLecture')).to_be_visible()
        expect(p.locator('#reader')).to_be_hidden()
        p.locator('#contenuLecture .coursesFiche input').first.check()
        p.locator('#contenuLecture .cartButtons button').first.click()
        expect(p.locator('#contenuLecture .coursesFiche input').first).not_to_be_checked()
        expect(p.locator('#sommaireFiche button')).to_have_text(['Ingrédients','Préparation','Partager'])
        expect(p.locator('#contenuLecture .intro header')).to_contain_text('Glace')
        expect(p.locator('#contenuLecture .meta > span')).to_have_text(['55 min','2 étapes','6 pers.','Moyenne'])
        p.get_by_role('navigation',name='Sommaire de la recette').get_by_text('Préparation').click()
        expect(p.locator('#contenuLecture ol')).to_be_in_viewport()
        assert p.evaluate('document.documentElement.scrollWidth<=innerWidth')
        expect(p.locator('#bibliotheque')).to_be_hidden()
        p.go_back()
        expect(p.locator('#bibliotheque')).to_be_visible()
        p.click('#autresPlats .ouvrirLigne')
        if web.name=='webdev':
            p.click('#sommaireFiche .partagerFiche')
            expect(p.locator('#destinataire')).to_be_visible()
            p.click('#diffusion [data-fermer]')
        p.click('#ficheLecture [data-fermer]')
        p.click('#autresPlats .partagerFiche')
        p.fill('#destinataire [name=dest]','b@example.org')
        p.click('#imprimerPerso')
        expect(p.locator('#elementsImpression label')).to_have_text(['Titre','Description de la recette','Ingrédients','Préparation'])
        p.click('#choixImpression [data-fermer]')
        assert p.locator('#destinataire [name=dest]').input_value()=='b@example.org'
        p.click('#destinataire button')
        expect(p.locator('#etatDiffusion')).to_contain_text('Lecture seule confirmée')
        assert publications[-1][0]['etapes']==['Peler','Cuire']
        assert publications[-1][0]['chemin']==['Desserts','Glace'],publications
        assert p.locator('#diffusion').evaluate('e=>e.scrollWidth<=e.clientWidth')
        p.click('#creerLien')
        expect(p.locator('#urlFiche')).to_have_value(base+'cuisine/#fiche=1234')
        p.click('#diffusion [data-fermer]')
        expect(p.locator('#autresPlats .famille')).to_contain_text('Glace')
        icone=p.locator('#autresPlats li').evaluate("e=>getComputedStyle(e,'::before').backgroundImage")
        # Changer de filtre ne doit plus attendre une lecture de Drive.
        p.context.set_offline(True)
        vue('favoris')
        expect(p.locator('#autresPlats li')).to_contain_text('Ancien favori')
        vue('personnelles')
        expect(p.locator('#autresPlats .famille')).to_contain_text('Glace')
        p.context.set_offline(False)
        vue('partagees')
        expect(p.locator('#autresPlats li')).to_have_count(3)
        assert p.locator('#autresPlats .titreLigne').all_text_contents()==['<b>Pommes</b>','Tarte aux poires','Crumble']
        assert icone!='none' and icone!=p.locator('#autresPlats li').last.evaluate("e=>getComputedStyle(e,'::before').backgroundImage")
        recu=p.locator('#autresPlats .classer').nth(1)
        expect(recu.locator('option:checked')).to_have_text('↳ Fruits')
        expect(p.locator('#autresPlats .classer').last).to_have_value('glace')
        p.select_option('#typePlat',label='Douceurs')
        expect(p.locator('#autresPlats li:visible')).to_have_count(1)
        outils(p.locator('#autresPlats li:visible'))
        p.click('#autresPlats .ouvrirLigne')
        expect(p.locator('#titreLecture')).to_have_text('Tarte aux poires')
        p.click('#ficheLecture [data-fermer]')
        p.select_option('#autresPlats .classer','viande')
        expect(p.locator('#typePlat option',has_text='Douceurs')).to_have_count(0)
        p.click('#relireAccueil')
        expect(recu).to_have_value('viande')
        expect(p.locator('#typePlat option',has_text='Fruits')).to_have_count(0)
        p.select_option('#typePlat','plat')
        expect(p.locator('#autresPlats li:visible')).to_contain_text('Tarte aux poires')
        assert p.evaluate('document.documentElement.scrollWidth<=innerWidth')
        vue('toutes')
        expect(cartes).to_have_count(4)
        expect(p.locator('#autresPlats .personnelles li')).to_have_count(1)
        expect(p.locator('#autresPlats .recues li')).to_have_count(3)
        expect(p.locator('#autresPlats .recues .classer').nth(1)).to_have_value('viande')
        compteur=p.evaluate('window.lecturesCarnet')
        p.select_option('#typePlat','dessert')
        expect(cartes).to_have_count(2)
        expect(p.locator('#chargementAccueil')).to_be_hidden()
        p.select_option('#typePlat',index=0)
        assert p.evaluate('window.lecturesCarnet')==compteur
        expect(p.locator('#autresPlats .recues li')).to_have_count(3)
        p.evaluate("window.lotTest=Array.from({length:16},(_,i)=>i===12?'Gratin de légumes de saison aux herbes fraîches et au fromage de chèvre accompagné de pommes de terre':'Essai '+(i+1)).join('\\n')")
        p.evaluate("()=>{window.pauseLecture=new Promise(ok=>window.continuerLecture=ok)}")
        p.click('#relireAccueil')
        expect(p.locator('#chargementAccueil')).to_be_visible()
        expect(p.locator('#chargementAccueil')).to_have_text('Chargement en cours...')
        p.evaluate("window.continuerLecture()")
        expect(p.locator('#chargementAccueil')).to_be_hidden()
        if os.getenv('CAPTURE'):
            p.screenshot(path=Path(os.environ['CAPTURE'])/('lot-'+str(width)+'.png'))
        lot=p.locator('#bibliotheque article:visible,#autresPlats li')
        expect(lot).to_have_count(10)
        p.click('#plusAccueil')
        expect(lot).to_have_count(20)
        verifier_hauteurs()
        p.click('#plusAccueil')
        expect(lot).to_have_count(23)
        verifier_hauteurs()
        expect(p.locator('#plusAccueil')).to_be_hidden()
        p.fill('#recherchePlat','Tarte aux poires')
        expect(lot).to_have_count(1)
        p.fill('#recherchePlat','')
        expect(lot).to_have_count(10)
        p.evaluate("delete window.lotTest")
        p.click('#relireAccueil')
        expect(lot).to_have_count(8)
        if width==1366:
            expect(p.locator('#driveState')).to_contain_text('Synchronisé à',timeout=9000)
            doc=next(d for d in contenus.values() if d['format']=='mesrecettes/poire/1')
            assert doc['fields']['filtre'][0]['value']=='#toutes'
            assert 'vue' not in json.loads(p.evaluate("JSON.parse(localStorage.getItem('mock-drive')).classement"))
            p.reload()
            expect(p.locator('#vueCarnet')).to_have_attribute('data-vue','toutes')
            expect(p.locator('#autresPlats li')).to_have_count(4)
        vue('publiques')
        outils(p.locator('#vedette'))
        p.click('#aimerPlat')
        expect(p.locator('#aimerPlat')).to_have_attribute('aria-pressed','true')
        vue('favoris')
        expect(cartes).to_have_count(1)
        expect(p.locator('#autresPlats li')).to_contain_text('Ancien favori')
        outils(p.locator('#vedette'))
        p.click('#aimerPlat')
        expect(cartes).to_have_count(0)
        vue('publiques')
        p.select_option('#typePlat','dessert')
        outils(p.locator('#vedette'))
        p.select_option('#vedette .classer','supprimer')
        p.select_option('#typeChoisi','dessert')
        expect(p.locator('#impactType')).to_contain_text('4 recettes')
        expect(p.locator('#impactType')).to_contain_text('Glace')
        assert p.locator('#typesDialog').evaluate('e=>e.scrollWidth<=e.clientWidth')
        if os.getenv('CAPTURE'):
            p.screenshot(path=Path(os.environ['CAPTURE'])/('retrait-'+str(width)+'.png'))
        p.click('#supprimerType')
        expect(p.locator('#vedette .classer')).to_have_value('')
        expect(p.locator('#typePlat option[value=dessert]')).to_have_count(0)
        vue('toutes')
        expect(p.locator('#autresPlats .recues .classer').last).to_have_value('')
        expect(p.locator('#autresPlats .personnelles .famille')).to_contain_text('Sans catégorie')
        expect(p.locator('#autresPlats .recues .classer').nth(1)).to_have_value('viande')
        p.select_option('#typePlat','libre')
        expect(cartes).to_have_count(2)
        expect(p.locator('#autresPlats li:visible')).to_have_count(3)
        vue('publiques')
        p.click('#vedette .ouvrirLigne')
        assert len(demandes)==1
        inline=p.locator('#step12 .notesEtape')
        expect(inline.locator('p')).to_have_text('<b>Test B</b>')
        expect(inline.locator('strong')).to_have_text('Note du propriétaire')
        expect(p.locator('#spaceNotice')).to_be_hidden()
        expect(p.locator('.recipeNav a')).to_have_text(['Ingrédients','Ustensiles','Mesures','Préparation'])
        assert p.locator('.recipeNav').evaluate('e=>e.scrollWidth<=e.clientWidth')
        p.get_by_role('link',name='Mesures').click()
        expect(p.locator('#pesees')).to_be_in_viewport()
        expect(p.locator('#step11 .notesEtape,#step13 .notesEtape')).to_have_count(0)
        expect(inline.get_by_text('Modifier')).to_have_count(0)
        expect(inline.get_by_text('Supprimer')).to_have_count(0)
        inline.get_by_role('button',name='Réduire la note de B').click(timeout=4000)
        expect(inline.locator('p')).to_have_count(0)
        inline.get_by_role('button',name='Afficher la note de B').click()
        expect(inline.locator('p')).to_have_text('<b>Test B</b>')
        p.click('#nouvelleNote')
        expect(p.locator('#discussion')).not_to_be_visible()
        expect(inline.get_by_role('button',name='Réduire la note de B')).to_be_focused()
        expect(p.locator('#discuter')).to_have_count(0)
        inline.get_by_role('button',name='Répondre').click()
        expect(p.locator('#etapeFil')).to_have_value('12')
        expect(p.locator('#messagesFil p')).to_have_text('<b>Test B</b>')
        expect(p.locator('#messagesFil b')).to_have_count(0)
        p.locator('#messagesFil').get_by_role('button',name='Réduire la note de B').click()
        expect(p.locator('#messagesFil p')).to_have_count(0)
        p.locator('#messagesFil').get_by_role('button',name='Afficher la note de B').click()
        expect(p.locator('#messagesFil p')).to_have_count(1)
        p.select_option('#etapeFil','12')
        p.fill('#texteFil','Essai A')
        p.click('#envoyerFil')
        expect(p.locator('#etatFil')).to_have_text('Note envoyée.')
        expect(p.locator('#messagesFil p')).to_have_text(['<b>Test B</b>','Essai A'])
        p.locator('#messagesFil').get_by_role('button',name='Modifier').click()
        p.fill('#texteFil','Essai A corrigé')
        p.click('#envoyerFil')
        expect(p.locator('#etatFil')).to_have_text('Note modifiée.')
        assert p.locator('#discussion').evaluate('e=>e.scrollWidth<=e.clientWidth')
        p.fill('#texteFil','Brouillon')
        p.click('#discussion [data-close]')
        inline.get_by_role('button',name='Répondre').click()
        expect(p.locator('#texteFil')).to_have_value('Brouillon')
        p.fill('#texteFil','')
        p.click('#discussion [data-close]')
        expect(inline.locator('p')).to_have_text(['<b>Test B</b>','Essai A corrigé'])
        inline.get_by_role('button',name='Modifier').click()
        expect(p.locator('#texteFil')).to_have_value('Essai A corrigé')
        p.click('#annulerFil')
        p.click('#discussion [data-close]')
        # Le guide doit être actif après la première synchronisation automatique.
        p.click('#step2 .enter')
        expect(p.locator('#instructions .stepTools button')).to_have_count(1)
        p.click('#instructions .editStep')
        expect(p.locator('#notebook')).to_be_visible()
        p.locator('#notebook [data-close]').first.click()
        p.click('#next')
        p.click('#prev')
        chrono=p.locator('#timed .startTimer[data-clock=pear]')
        for texte in ['Démarrer','Pause','Reprendre','Pause']:
            expect(chrono).to_have_text(texte)
            chrono.click()
        p.click('#timed [data-edit=pear]')
        p.click('#setAlarm')
        expect(p.locator('input[name=alarmTone]:checked')).to_have_value('bell')
        expect(p.locator('#alarmVolume')).to_have_value('100')
        p.click('#alarmPanel [data-close]')
        p.click('#clockRows [data-action=reset][data-clock=pear]')
        p.click('#closeClock')
        expect(chrono).to_have_text('Démarrer')
        p.click('#exit')
        p.click('#step12 .enter')
        guide=p.locator('#instructions .notesEtape')
        expect(guide.locator('p')).to_have_text(['<b>Test B</b>','Essai A corrigé'])
        p.click('#next')
        expect(guide).to_have_count(0)
        p.click('#prev')
        expect(guide).to_have_count(1)
        if width==320:
            guide.get_by_role('button',name='Supprimer').click()
            expect(guide.locator('p')).to_have_text(['<b>Test B</b>'])
        p.click('#exit')
        if width==390:
            inline.get_by_role('button',name='Supprimer').click()
        if width==1366:
            inline.get_by_role('button',name='Répondre').click()
            p.locator('#messagesFil').get_by_role('button',name='Supprimer').click()
            expect(p.locator('#messagesFil p')).to_have_text(['<b>Test B</b>'])
            p.click('#discussion [data-close]')
        expect(inline.locator('p')).to_have_text(['<b>Test B</b>'])
        p.click('#retourCarnet')
        vue('publiques')
        def avancer(page,ligne,attendu,*actions):
            ligne.locator('.ouvrirLigne').click(timeout=15000)
            zone=page.locator('#contenuLecture .suiviPlat')
            if actions and page.locator('#contenuLecture .start .primary').count():
                page.locator('#contenuLecture .start .primary').click()
                expect(page.locator('#reader')).to_be_visible()
                for nom in actions:
                    if nom in ('Suivante','Terminer'):
                        page.click('#next')
                if page.locator('#reader').is_visible():
                    page.click('#exit')
            else:
                for nom in actions:
                    zone.get_by_role('button',name=nom,exact=True).click()
            expect(zone).to_contain_text(attendu,timeout=12000)
            if 'sur 3' in attendu:
                expect(page.locator('#contenuLecture li[aria-current=step]:visible')).to_have_count(1)
            page.click('#ficheLecture [data-fermer]')
        soupe=p.locator('#essais article').filter(has_text='Velouté')
        riz=p.locator('#essais article').filter(has_text='Risotto')
        avancer(p,soupe,'Étape 2 sur 3','Pas à pas','Suivante')
        avancer(p,riz,'Étape 1 sur 3','Commencer')
        expect(p.locator('#driveState')).to_contain_text('Synchronisé à',timeout=9000)
        cle=next(k for k,d in contenus.items() if d['format']=='mesrecettes/poire/1')
        def suivi():
            return {k:v[0]['value'] for k,v in contenus[cle]['fields'].items()}
        assert suivi()['guide']['step']==12
        assert suivi()['recette:veloute']==2 and suivi()['recette:risotto']==1
        if width==1366:
            lectures.clear()
            p.reload()
            avancer(p,soupe,'Étape 2 sur 3')
            avancer(p,riz,'Étape 1 sur 3')
            assert cle in lectures
            avancer(p,riz,'Terminée','Suivante','Suivante','Terminer')
            expect(p.locator('#driveState')).to_contain_text('Synchronisé à',timeout=9000)
            assert suivi()['recette:risotto']==-1 and suivi()['recette:veloute']==2
            assert suivi()['guide']['step']==12
            vue('toutes')
            perso=p.locator('#autresPlats .personnelles li')
            partage=p.locator('#autresPlats .recues li').last
            avancer(p,perso,'Étape 1','Commencer')
            avancer(p,partage,'Étape 2','Commencer','Suivante')
            expect(p.locator('#driveState')).to_contain_text('Synchronisé à',timeout=9000)
            p.reload()
            avancer(p,perso,'Étape 1')
            avancer(p,partage,'Étape 2')
            avancer(p,soupe,'Étape 2 sur 3')
            avancer(p,riz,'Terminée')
            # Appareil vierge, sans reprise de localStorage ni des cookies.
            second=b.new_page(viewport={'width':390,'height':820},is_mobile=True,has_touch=True)
            second.context.route('**/*',repondre)
            second.on('pageerror',lambda e:errs.append(str(e)))
            second.goto(base+'cuisine/')
            lectures.clear()
            second.click('#accountButton')
            second.click('#connectDrive')
            expect(second.locator('#driveState')).to_contain_text('Synchronisé à',timeout=15000)
            expect(second.locator('#accountPanel')).to_be_hidden()
            assert cle in lectures
            second.click('#vueCarnet')
            second.click('.rayons a[href="#publiques"]')
            soupe2=second.locator('#essais article').filter(has_text='Velouté')
            riz2=second.locator('#essais article').filter(has_text='Risotto')
            avancer(second,soupe2,'Étape 2 sur 3')
            avancer(second,riz2,'Terminée')
            avancer(second,soupe2,'Étape 3 sur 3','Suivante')
            expect(second.locator('#driveState')).to_contain_text('Synchronisé à',timeout=9000)
            second.close()
            p.reload()
            avancer(p,soupe,'Étape 3 sur 3')
            avancer(p,riz,'Terminée')
            expect(p.locator('#vueCarnet')).to_have_attribute('data-vue','publiques')
            vue('toutes')
            avancer(p,partage,'Étape 2')
            avancer(p,perso,'Étape 1')
            assert suivi()['guide']['step']==12
        if width==390 and web.name=='webdev':
            # Google revient dans une fenêtre sans opener. Un refus lors de la
            # reprise doit rester visible sans effacer la progression locale.
            about='https://www.googleapis.com/drive/v3/about*'
            p.context.route(about,lambda r:r.fulfill(status=401,json={}))
            p.reload()
            expect(p.locator('#accountButton')).to_contain_text('Relancer Drive')
            p.click('#accountButton')
            p.context.unroute(about)
            p.context.route(about,lambda r:r.fulfill(status=403,json={}))
            p.click('#connectDrive')
            expect(p.locator('#driveState')).to_contain_text('Google Drive refuse')
            p.wait_for_timeout(800)
            expect(p.locator('#driveState')).to_contain_text('Google Drive refuse')
            p.context.unroute(about)
            # L'ancien dossier a disparu, avec une note locale à conserver.
            local=p.evaluate("""()=>{
                const k=Object.keys(localStorage).find(k=>k.endsWith(':donnees')&&JSON.parse(localStorage[k]).home==='dossierDEV')
                const d=JSON.parse(localStorage[k])
                d.home='ancienDEV'
                d.fields['note:0']=[{by:d.device,time:Date.now(),value:'Note locale à préserver',seen:{}}]
                d.pending['note:0']=[]
                localStorage[k]=JSON.stringify(d)
                return k
            }""")
            p.context.route('https://www.googleapis.com/drive/v3/files/ancienDEV*',lambda r:r.fulfill(status=404,json={}))
            avant=json.dumps(contenus,sort_keys=True)
            sauvegarde=fichiers.pop('dossierDEV')
            p.click('#connectDrive')
            expect(p.locator('#driveState')).to_contain_text('Aucun dossier DEV actif')
            fichiers['dossierDEV']=sauvegarde
            fichiers['double']={**fichiers['dossierDEV'],'id':'double'}
            p.click('#connectDrive')
            expect(p.locator('#driveState')).to_contain_text('Plusieurs dossiers DEV actifs')
            assert p.evaluate("k=>JSON.parse(localStorage[k]).home",local)=='ancienDEV'
            del fichiers['double']
            fichiers['dossierDEV']['shared']=True
            p.click('#connectDrive')
            expect(p.locator('#driveState')).to_contain_text('emplacement privé')
            fichiers['dossierDEV']['shared']=False
            p.context.route('https://www.googleapis.com/drive/v3/files/ancienDEV*',lambda r:r.fulfill(json={'id':'ancienDEV','trashed':True}))
            p.click('#connectDrive')
            expect(p.locator('#driveState')).to_contain_text('Compare les modifications',timeout=12000)
            relu=p.evaluate("k=>JSON.parse(localStorage[k])",local)
            assert relu['home']=='dossierDEV' and relu['fields']['guide'][0]['value']['step']==12
            assert relu['review']['note:0'][0]['value']=='Note locale à préserver'
            assert json.dumps(contenus,sort_keys=True)==avant
            p.click('#reviewDrive')
            expect(p.locator('#localValue')).to_contain_text('Note locale à préserver')
            p.click('#preferDrive')
            expect(p.locator('#driveState')).to_contain_text('Synchronisé à',timeout=12000)
            p.keyboard.press('Escape')
            expect(p.locator('#accountPanel')).to_be_hidden()
            assert suivi()['guide']['step']==12
        vue('personnelles')
        p.evaluate("window.lotTest=''")
        p.click('#relireAccueil')
        expect(p.locator('#accueilVide')).to_be_visible()
        expect(p.locator('#titreVide')).to_have_text('Ta première recette')
        if os.getenv('CAPTURE'):
            p.screenshot(path=Path(os.environ['CAPTURE'])/('vide-'+str(width)+'.png'))
        p.evaluate('delete window.lotTest')
        p.click('#creerAccueil')
        p.click('#manuel')
        p.fill('#nouveauTitre input','Crumble')
        p.fill('#editionFiche [name=etapes]','Mélanger')
        p.click('#editionFiche button.primary')
        expect(p.locator('#etatFiche')).to_contain_text('existe déjà')
        p.fill('#nouveauTitre input','Soupe du soir')
        p.fill('#editionFiche [name=ingredients]','Courge')
        p.fill('#editionFiche [name=personnes]','4')
        p.fill('#editionFiche [name=minutes]','35')
        p.select_option('#editionFiche [name=difficulte]','Facile')
        if os.getenv('CAPTURE'):
            p.locator('#ficheLecture').evaluate('el=>el.scrollTop=0')
            p.screenshot(path=Path(os.environ['CAPTURE'])/('creation-'+str(width)+'.png'))
        p.click('#editionFiche button.primary')
        expect(p.locator('#ficheLecture')).to_be_hidden()
        p.click('#relireAccueil')
        expect(p.locator('#autresPlats .titreLigne')).to_have_text(['crumble','Soupe du soir'])
        assert p.evaluate("JSON.parse(JSON.parse(localStorage.getItem('mock-drive')).fiches).find(r=>r.titre==='Soupe du soir').secrete")
        expect(p.locator('#autresPlats .cadenas')).to_have_count(1)
        vue('secretes')
        expect(p.locator('#autresPlats .titreLigne')).to_have_text(['Soupe du soir'])
        expect(p.locator('#autresPlats .cadenas')).to_be_visible()
        p.locator('#autresPlats .ouvrirLigne').last.click()
        expect(p.locator('#contenuLecture')).to_contain_text('Mélanger')
        p.evaluate('''() => {
          const d=JSON.parse(localStorage.getItem('mock-drive'))
          d.fiches=d.fiches.replace('Mélanger','Retour Android')
          window.changementCarnet=d
          document.dispatchEvent(new Event('visibilitychange'))
        }''')
        expect(p.locator('#contenuLecture')).to_contain_text('Retour Android')
        p.evaluate('window.changementCarnet=null')
        p.click('#ficheLecture [data-fermer]')
        vue('personnelles')
        p.locator('#autresPlats .ouvrirLigne').last.click()
        p.click('#ficheLecture [data-fermer]')
        if web.name=='webdev':
            p.evaluate('window.testIA=true')
            p.click('#creerAccueil')
            p.click('#avecIA')
            expect(p.locator('#zipIA')).to_be_enabled()
            p.click('#importIA summary')
            p.fill('#promptIA','Mon modèle de recette')
            p.click('#sauverPrompt')
            expect(p.locator('#etatPrompt')).to_contain_text('relu dans Drive')
            p.click('#creation [data-fermer]')
            p.click('#creerAccueil')
            p.click('#avecIA')
            expect(p.locator('#zipIA')).to_be_enabled()
            expect(p.locator('#promptIA')).to_have_value('Mon modèle de recette')
            mem=io.BytesIO()
            with zipfile.ZipFile(mem,'w',zipfile.ZIP_DEFLATED) as z:
                z.writestr('Recette.json',json.dumps({'titre':'Sorbet IA','etapes':[{'instruction':'Mixer','phase':'La veille','titre':'Mixe les fruits','ingredients':['300 g de fruits','30 g de sucre']},'Glacer'],'categorie':'Essai IA','sousCategorie':'Fruits','ustensiles':'Mixeur','mesures':'200 ml'}))
                for path_img in ['0.1.png','0.2.png','2.1.png']:
                    z.writestr(path_img,(web/'cuisine/mesrecettes-192.png').read_bytes())
            p.set_input_files('#zipIA',{'name':'import.zip','mimeType':'application/zip','buffer':mem.getvalue()})
            expect(p.locator('#etatIA')).to_contain_text('Sorbet IA')
            p.click('#preparerIA')
            expect(p.locator('#nouveauTitre input')).to_have_value('Sorbet IA')
            expect(p.locator('#editionFiche [name=secrete]')).to_be_checked()
            expect(p.locator('#apercuIA img')).to_have_count(3)
            expect(p.locator('[data-detail=ingredients]').first).to_have_value('300 g de fruits\n30 g de sucre')
            p.locator('[data-detail=ingredients]').first.fill('300 g de fruits\n25 g de sucre')
            p.locator('#apercuIA .vuePhoto').nth(1).click()
            p.click('.optionsPhoto .retirerPhoto')
            p.fill('#editionFiche [name=description]','Modifiée avant import')
            p.click('#editionFiche button.primary')
            expect(p.locator('#contenuLecture')).to_contain_text('Modifiée avant import')
            expect(p.locator('#contenuLecture .qty span')).to_have_text(['300 g de fruits','25 g de sucre'])
            p.click('#ficheLecture [data-fermer]')
            expect(p.locator('#autresPlats .titreLigne').last).to_have_text('Sorbet IA')
            assert p.evaluate('window.medias')==[[0,'image/webp'],[2,'image/webp']]
            assert p.evaluate("JSON.parse(localStorage.getItem('mock-drive')).classement.includes('Fruits')")
            p.locator('#autresPlats .ouvrirLigne').last.click()
            expect(p.locator('#contenuLecture')).to_contain_text('Modifiée avant import')
            expect(p.locator('#contenuLecture .qty span')).to_have_text(['300 g de fruits','25 g de sucre'])
            p.click('#ficheLecture [data-fermer]')
            def mode_zip():
                p.click('#creerAccueil')
                p.click('#avecIA')
                expect(p.locator('#zipIA')).to_be_enabled()
            def envoyer_zip(nom,contenu):
                mem=io.BytesIO()
                with zipfile.ZipFile(mem,'w',zipfile.ZIP_DEFLATED) as z:
                    z.writestr(nom,contenu)
                p.set_input_files('#zipIA',{'name':'import.zip','mimeType':'application/zip','buffer':mem.getvalue()})
            mode_zip()
            precedent=p.evaluate("localStorage.getItem('mock-drive')")
            envoyer_zip('Recette.json','{')
            expect(p.locator('#etatIA')).to_contain_text('valide')
            expect(p.locator('#preparerIA')).to_be_disabled()
            assert p.evaluate("localStorage.getItem('mock-drive')")==precedent
            envoyer_zip('Recette.json',json.dumps({'titre':'Sorbet IA','etapes':['Mélanger']}))
            expect(p.locator('#etatIA')).to_contain_text('Sorbet IA')
            p.click('#preparerIA')
            p.click('#editionFiche button.primary')
            expect(p.locator('#etatFiche')).to_contain_text('existe déjà')
            assert p.evaluate("localStorage.getItem('mock-drive')")==precedent
            p.fill('#nouveauTitre input','Sorbet sans photos')
            p.click('#editionFiche button.primary')
            expect(p.locator('#contenuLecture')).to_contain_text('Mélanger')
            assert p.evaluate('window.medias')==[]
            p.click('#ficheLecture [data-fermer]')
            mode_zip()
            envoyer_zip('1.1.png',(web/'cuisine/mesrecettes-192.png').read_bytes())
            expect(p.locator('#etatIA')).to_contain_text('Photos seules')
            p.click('#preparerIA')
            expect(p.locator('#etatIA')).to_contain_text('Choisis la recette')
            p.select_option('#destinationIA','Sorbet sans photos')
            p.click('#preparerIA')
            expect(p.locator('#editionFiche [name=etapes]')).to_have_value('Mélanger')
            p.click('#editionFiche button.primary')
            expect(p.locator('#contenuLecture')).to_contain_text('Mélanger')
            assert p.evaluate('window.medias')==[[1,'image/webp']]
            p.click('#ficheLecture [data-fermer]')
        p.click('#accountButton')
        p.click('#menuLogout')
        expect(inline).to_have_count(0)
        expect(p.locator('#editerCarnet [name=notes]')).to_have_value('')
        assert not errs,errs
        p.goto(base+'cuisine/#fiche=1234')
        expect(p.locator('#contenuLecture')).to_contain_text('Atelier A')
        expect(p.locator('#contenuLecture li')).to_have_count(2)
        expect(p.locator('#contenuLecture')).not_to_contain_text('Discussion')
        expect(p.locator('#editionFiche')).to_be_hidden()
        assert not errs,errs
        print(width,'OK')
        p.close()
    b.close()
