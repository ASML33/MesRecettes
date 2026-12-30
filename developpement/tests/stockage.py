from pathlib import Path
import tempfile, os, zipfile, json
from playwright.sync_api import sync_playwright
page = (Path(__file__).parent.parent / 'MesRecettes-DEV.html').resolve().as_uri()
def verifier(browser):
    p = browser.new_page(viewport={'width':360,'height':750},accept_downloads=True)
    erreurs=[]
    p.on('pageerror',lambda e:erreurs.append(str(e)))
    p.on('request',lambda r:erreurs.append(r.url[:75]) if r.url.startswith("http") else None)
    p.set_default_timeout(4000)
    p.goto(page)
    def ouvrir():
        p.click('#profil')
        p.click('#espace')
    def fermer():
        p.click('#fermer')
    def bouton(t):
        p.get_by_role('button',name=t,exact=True).click()
    def texte():
        return p.locator('#corps').inner_text()
    ouvrir()
    assert 'propriétaire' in texte() and 'Superadministration' in texte() and p.locator('.arbre li:visible').count()==13
    fermer()
    p.select_option('#personne','contrib')
    ouvrir()
    assert 'contributeur' in texte() and 'Superadministration' not in texte() and p.locator('.arbre li:visible').count()==10
    bouton('Sur cet appareil')
    assert p.locator('.arbre li:visible').count()==6
    note=p.locator('#corps textarea')
    note.fill('Test de confidentialité')
    bouton('Enregistrer dans ce navigateur')
    assert 'enregistrés' in texte(), texte()
    fermer()
    p.select_option('#personne','client')
    ouvrir()
    assert 'Administration' not in texte() and p.locator('.arbre li:visible').count()==6
    bouton('Sur cet appareil')
    assert note.input_value()!='Test de confidentialité'
    assert p.evaluate("document.querySelector('dialog').scrollWidth<=document.querySelector('dialog').clientWidth")
    note.fill('Poires fermes · 15 minutes')
    bouton('Enregistrer dans ce navigateur')
    p.reload()
    p.select_option('#personne','client')
    ouvrir()
    assert note.input_value()=='Poires fermes · 15 minutes'
    with p.expect_download() as a:
        bouton('Télécharger le dossier ZIP')
    with tempfile.TemporaryDirectory() as d:
        path=Path(d)/'archive.zip'
        a.value.save_as(path)
        with zipfile.ZipFile(path) as z:
            assert len(z.namelist())==9 and 'MesRecettes/Recettes reçues/' in z.namelist()
            assert not any('Administration' in k for k in z.namelist())
            assert json.loads(z.read('MesRecettes/Notes/entremets.json'))['note']==note.input_value()
            note.fill('Test de lecture')
            p.click('#corps summary')
            for i,f in enumerate(['MesRecettes/Profil/profil.json','MesRecettes/Notes/entremets.json']):
                cible=Path(d)/Path(f).name
                cible.write_bytes(z.read(f))
                p.locator('#corps input[type=file]').nth(i).set_input_files(cible)
            bouton('Prévisualiser les données')
            p.wait_for_function("document.querySelector('textarea').value==='Poires fermes · 15 minutes'")
    fermer()
    p.select_option('#personne','')
    p.click('#profil')
    assert not p.locator('#espace').is_visible()
    assert not erreurs, erreurs
    browser.close()
with sync_playwright() as outil:
    for nom in ['firefox','chromium']:
        opts={'executable_path':os.getenv('CHROMIUM')} if nom=='chromium' else {}
        verifier(getattr(outil,nom).launch(**opts))
        print(nom,'OK')

