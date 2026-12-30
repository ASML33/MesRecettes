from playwright.sync_api import sync_playwright
from pathlib import Path
import os
def verifier(b):
 p=b.new_page(viewport={'width':375,'height':815})
 erreurs=[]
 p.on('pageerror',lambda e:erreurs.append(str(e)))
 p.on('request',lambda r:erreurs.append(r.url[:75]) if r.url.startswith("http") else None)
 p.set_default_timeout(4500)
 p.goto((Path(__file__).parent.parent/'MesRecettes-DEV.html').resolve().as_uri())
 def menu(id):
  p.click('#profil')
  p.click('#'+id)
 def btn(n):p.get_by_role('button',name=n,exact=True).click()
 def change(val):p.select_option('#personne',val)
 def fermer():p.click('#fermer')
 def ok():p.click('#ok')
 def membres():return p.locator('.membre').all_inner_texts()
 def fiche(n):return p.locator('.membre').filter(has_text=n)
 menu('organisation')
 for w in [320,375,700,1280]:
  p.set_viewport_size({'width':w,'height':812})
  assert p.evaluate("document.querySelector('dialog').scrollWidth<=document.querySelector('dialog').clientWidth")
 assert len(membres())==3
 p.fill('input[type=search]','cami')
 assert len(membres())==1
 btn('Suspendre');btn('Annuler')
 assert len(membres())==3
 fiche('Camille').get_by_text('Suspendre').click();ok()
 fermer();change('contrib')
 assert 'Compte suspendu' in p.inner_text('#legende')
 assert p.is_hidden('#organisation') and p.is_hidden('#ajouter')
 change('proprio');menu('organisation');btn('Réactiver');ok()
 assert 'Membre' in fiche('Camille').inner_text()
 fiche('Camille').get_by_text('Nommer administrateur').click();ok()
 assert 'Administrateur' in fiche('Camille').inner_text()
 fiche('Camille').get_by_text('Supprimer').click();ok()
 assert len(membres())==2
 fermer();change('essai');menu('adhesion');ok()
 assert p.is_visible('#profil')
 menu('adhesion');btn('Supprimer mon inscription');ok()
 assert p.input_value('#personne')==''
 change('client');menu('alertes');p.check('dialog input[type=checkbox]');fermer()
 assert p.is_hidden('#avis')
 change('proprio');p.click('#ajouter')
 p.fill('#corps input','Une nouveauté')
 p.fill('#corps textarea','Dessert de saison')
 ok();btn('Publier');ok()
 assert p.is_hidden('#avis')
 change('client');p.click('#avis');btn('Marquer comme lue');fermer()
 assert p.is_hidden('#avis')
 change('proprio')
 p.locator('article').last.get_by_text('Retirer').click();ok()
 btn('Publier');ok()
 change('client')
 assert p.is_hidden('#avis') and not erreurs, erreurs
 b.close()
with sync_playwright() as pw:
 for nom in ['chromium','firefox']:
  opts={'executable_path':os.getenv('CHROMIUM')} if nom=='chromium' else {}
  verifier(getattr(pw,nom).launch(**opts))
  print(nom,'OK')

