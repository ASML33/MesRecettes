"""Position du retour de sauvegarde sur le tableau DEV, sans accès réseau."""
import os
from pathlib import Path
from playwright.sync_api import sync_playwright, expect

web = Path(__file__).parent.parent / 'webdev'
base = 'https://tableau.invalid/'
scripts = {
    'app.js': """
        import {espacePersonnel} from './personnel.js'
        document.getElementById('app').hidden=false
        window.google={accounts:{oauth2:{initTokenClient:({callback})=>({
            requestAccessToken:()=>callback({scope:'simulation',access_token:'simulation'})
        })}}}
        espacePersonnel().afficher({profil:'A',role:'membre'},'simulation')
    """,
    'drive-personnel.js': """
        export const portee='simulation', limites={notes:1500}
        export const ouvrirDrive=async()=>({
            lecteurs:[], lire:async()=>({notes:'origine'}),
            enregistrer:data=>new Promise((resolve,reject)=>{
                window.fin=()=>data.notes==='refus'?reject(Error('Refus simulé')):resolve(data)
            })
        })
    """
}

def repondre(route):
    path = route.request.url.removeprefix(base) or 'index.html'
    if path in scripts:
        return route.fulfill(content_type='application/javascript', body=scripts[path])
    if path in ('index.html', 'personnel.js', 'style.css'):
        return route.fulfill(path=web / path)
    route.abort()

with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.getenv('CHROMIUM'))
    for largeur in (320, 390, 1366):
        p = browser.new_page(viewport={'width':largeur, 'height':700})
        p.route('**/*', repondre)
        p.set_default_timeout(4000)
        p.goto(base)
        p.click('#autoriser')
        statut = p.locator('#etatDrive')
        bouton = p.get_by_role('button', name='Enregistrer dans mon Drive')
        for note, resultat in [('test','Enregistrement vérifié par relecture de Drive'),
                               ('refus','Refus simulé')]:
            p.fill('[name=notes]', note)
            bouton.evaluate('b=>b.scrollIntoView({block:"end"})')
            bouton.click()
            expect(statut).to_contain_text('Enregistrement puis relecture')
            p.evaluate('window.fin()')
            expect(statut).to_contain_text(resultat)
            expect(statut).to_be_in_viewport(ratio=1)
            rect = bouton.bounding_box()
            assert 0 <= statut.bounding_box()['y'] - rect['y'] - rect['height'] <= 24
            expect(p.locator('[name=notes]')).to_have_value(note)
        p.on('dialog', lambda d:d.accept())
        p.click('#relire')
        expect(p.locator('#etatDrive + #prive')).to_be_visible()
        expect(statut).to_contain_text('Données relues')
        p.close()
        print(largeur, 'OK')
    browser.close()
