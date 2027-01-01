"""Vérification des sélections et du rendu papier, sans solliciter une imprimante physique."""
from pathlib import Path
src=(Path(__file__).parent/'cuisine.py').read_text(encoding='utf8')
exec(compile(src.split('with sync_playwright()')[0],'simulation-cuisine','exec'))
import re

with sync_playwright() as pw:
    navigateur=pw.chromium.launch(executable_path=os.getenv('CHROMIUM'))
    p=navigateur.new_page(viewport={'width':390,'height':844})
    erreurs=[]
    p.on('pageerror',lambda e:erreurs.append(str(e)))
    p.set_default_timeout(5000)
    p.context.route('**/*',repondre)
    p.add_init_script('window.print=()=>window.demandePapier=true')
    p.goto(base+'cuisine/#recette')
    expect(p.locator('.recipeNav .print')).to_have_count(0)
    def verifier(labels):
        p.click('#imprimerSimple')
        expect(p.locator('#elementsImpression label')).to_have_text(labels)
        for label in labels:
            c=p.get_by_role('checkbox',name=label,exact=True)
            assert c.is_checked()==(label!='Images des étapes'),label
            assert c.is_disabled()==(label in ('Titre','Préparation')),label
    def lancer():
        p.click('#lancerImpression')
        assert p.evaluate('window.demandePapier')
        p.emulate_media(media='print')
    def sortie(nom):
        pdf=p.pdf(format='A4',print_background=True)
        images=pdf.count(b'/Subtype /Image')
        pages=len(re.findall(rb'/Type /Page\b',pdf))
        assert pages>0
        print(nom,pages,'pages',images,'images')
        p.emulate_media(media='screen')
        p.evaluate('window.demandePapier=false')
        p.click('#choixImpression [data-fermer]')
        p.click('#partageSimple [data-fermer]')
        return images
    labels=['Titre','Description générale','Image de présentation','Ingrédients','Ustensiles','Mesures','Préparation','Images des étapes']
    for mode in ('défaut','sans description','minimal','illustré'):
        p.click('#partageRecette')
        verifier(labels)
        if mode=='sans description':p.get_by_role('checkbox',name='Description générale').uncheck()
        if mode=='minimal':
            for nom in labels[1:-2]:p.get_by_role('checkbox',name=nom,exact=True).uncheck()
        if mode=='illustré':p.get_by_role('checkbox',name=labels[-1]).check()
        lancer()
        assert p.locator('.cover .intro > small').is_visible()==(mode not in ('minimal','sans description'))
        for sel in ['#cover','.shopping','.equipment','.ingredients']:
            assert p.locator(sel).is_visible()==(mode!='minimal'),sel
        expect(p.locator('#steps article:visible')).to_have_count(30)
        expect(p.locator('#steps .photobox b:visible')).to_have_count(30)
        expect(p.locator('#steps img:visible')).to_have_count(30 if mode=='illustré' else 0)
        images=sortie(mode)
        assert images==0 if mode=='minimal' else images>=1
        if mode=='illustré':assert images>20
    p.goto(base+'cuisine/#toutes')
    p.locator('#essais .optionsLigne').first.click()
    p.locator('#essais .partagerFiche').first.click()
    verifier(['Titre','Ingrédients','Préparation'])
    p.get_by_role('checkbox',name='Ingrédients',exact=True).uncheck()
    lancer()
    expect(p.locator('#accueil')).to_be_hidden()
    expect(p.locator('#papierFiche h1')).to_contain_text('Velouté')
    expect(p.locator('#papierFiche li')).to_have_count(3)
    expect(p.locator('#papierFiche p')).to_have_count(0)
    assert sortie('courte')==0
    p.goto(base+'cuisine/#fiche=1234')
    p.click('#contenuLecture .partagerFiche')
    verifier(['Titre','Description générale','Ingrédients','Préparation'])
    lancer()
    expect(p.locator('#papierFiche p').first).to_have_text('Un dessert de saison.')
    expect(p.locator('#papierFiche')).to_contain_text('Poires')
    expect(p.locator('#papierFiche li')).to_have_count(2)
    assert sortie('lien')==0
    assert not erreurs,erreurs
    navigateur.close()
