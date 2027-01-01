from pathlib import Path
import sys
racine=Path(__file__).resolve().parent.parent
script=(racine/'tests/cuisine.py').read_text(encoding='utf8')
script=script.replace("Path(__file__).parent.parent/'webdev'","Path(sys.argv[1]).resolve()")
script=script.replace('mesrecettes-dev.simulation.workers.dev','mesrecettes.rondolat.com')
script=script.replace("    if not url.startswith(base):","    url=url.replace('https://mesrecettes-prod.laurent-068.workers.dev/',base)\n    if not url.startswith(base):")
script=script.replace("base+'retour-google'","base+'retour-google.html'").replace("base+'retour-google#","base+'retour-google.html#")
script=script.replace("body='<script src=\"/retour-google.js\"></script>'","body=(web/'retour-google.html').read_text(encoding='utf8')")
script=script.replace("'cuisine-test-v1'","'home'").replace("path=url[len(base):]","path=url[len(base):] or 'index.html'")
script=script.replace("base+'cuisine/'+('?session=onglet' if width==320 else '')","base")
script=script.replace('320,390,1366','320,390,580,720,761,1366').replace('p.set_default_timeout(4000)','p.set_default_timeout(10000)')
script=script.split('with sync_playwright()')[0].replace('MesRecettes · Cuisine DEV','MesRecettes')
script=script.replace("        if path=='api/discussion':", """        if path=='api/fiche':
            return route.fulfill(status=200,body=fiche) if proprietaire else route.fulfill(status=204)
        if path=='api/discussion':""")
script=script.replace("'role':'superadmin'","'role':'superadmin' if proprietaire else 'membre','inscrit':True,'version':1")
exec(compile(script,'parcours-production','exec'))
fiche=(racine/'production/service/prive/fiche.bin').read_bytes()
for f in web.glob('*'):
    if f.suffix in ('.html','.js'):
        contenu=f.read_text(encoding='utf8')
        for interdit in ['Champagne,','Prépare les fruits','data:image/jpeg;base64,','Velouté de carottes','Risotto au citron','Crumble aux pommes','mesrecettes-dev.','mrPersoDev1']:
            assert interdit not in contenu,(f,interdit)
with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path=os.getenv('CHROMIUM'))
    for width,proprietaire in [(390,False),(1366,True),(320,True),(1366,False)]:
        p=b.new_page(viewport={'width':width,'height':810},service_workers='block')
        p.set_default_timeout(6000)
        demandes,publications,fichiers,contenus,lectures,messages=[],[],{},{},[],{}
        erreurs=[]
        p.on('pageerror',lambda e:(erreurs.append(str(e)),print('Erreur',e,e.stack[:280])))
        p.on('console',lambda e: print(e.text[:140]) if e.type in ['error','warning'] else None)
        p.context.route('**/*',repondre)
        p.goto(base+'#recette')
        expect(p.locator('#bibliotheque')).to_be_visible()
        expect(p.locator('#step12')).to_have_count(0)
        if width==390:
            p.goto(base+'#fiche=00000000-0000-0000-0000-000000000001')
            expect(p.locator('#titreLecture')).to_have_text('Tarte publique')
            expect(p.locator('#contenuLecture ol li')).to_have_count(2)
            p.click('#ficheLecture [data-fermer]')
        p.goto(base)
        expect(p.locator('#bibliotheque')).to_be_visible()
        expect(p.locator('#vedette')).to_have_count(0)
        p.click('#accountButton')
        p.wait_for_function("!document.querySelector('#connectDrive').hidden || document.querySelector('#driveState').textContent.includes('indisponible')")
        p.click('#connectDrive')
        try:
            expect(p.locator('#driveState')).to_contain_text('Synchronisé à',timeout=5500)
            expect(p.locator('#chargementAccueil')).to_be_hidden()
            expect(p.locator('#vedette')).to_have_count(int(proprietaire))
            expect(p.get_by_text('Confirmer mon inscription')).to_have_count(0)
            expect(p.locator('#menuPartage')).to_have_count(1)
            def rubrique(n):
                p.click('#vueCarnet')
                p.click('.rayons a[href="#'+n+'"]')
            rubrique('publiques')
            expect(p.locator('article:visible')).to_have_count(0)
            rubrique('personnelles')
            expect(p.locator('#autresPlats li')).to_have_count(1)
            p.click('#autresPlats .ouvrirLigne')
            expect(p.locator('#titreLecture')).to_have_text('poires')
            p.click('#ficheLecture [data-fermer]')
            if proprietaire:
                expect(p.locator('#vedette')).to_be_visible()
                expect(p.locator('#vedette .famille')).to_contain_text('Test / Desserts')
                p.click('#vedette .optionsLigne')
                p.click('#vedette .partagerFiche')
                expect(p.locator('#copierSimple')).to_be_hidden()
                p.click('#partageSimple [data-fermer]')
                p.click('#vedette .ouvrirLigne')
                expect(p.locator('#step12')).to_be_visible()
                p.click('#partageRecette')
                expect(p.locator('#copierSimple')).to_be_hidden()
                p.click('#imprimerSimple')
                expect(p.locator('#elementsImpression label')).to_have_count(7)
                p.click('#choixImpression [data-fermer]')
                p.click('#partageSimple [data-fermer]')
                p.click('#retourCarnet')
            p.click('#accountButton')
            p.click('#menuLogout')
            expect(p.locator('#vedette')).to_have_count(0)
            assert not erreurs,erreurs
            print(width,proprietaire,'OK')
        finally:
            p.context.close()
    b.close()
