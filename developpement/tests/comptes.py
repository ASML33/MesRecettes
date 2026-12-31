"""Recette de la branche dev. OAuth et Drive simulés, profils temporaires.
Depuis la racine du dépôt, lancer python developpement/tests/comptes.py
Avec CHROMIUM_PATH, il est possible de sélectionner un exécutable local.
"""

import os
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
import threading
from playwright.async_api import async_playwright
from pathlib import Path
from urllib.parse import urlsplit, parse_qs
from tempfile import TemporaryDirectory
from copy import deepcopy
import json, asyncio, time, sys, traceback, uuid

SITE = "https://mesrecettes.test/"
ROOT = Path(__file__).resolve().parents[2]
HTML = (ROOT / "index.html").read_bytes()
guide = lambda i: dict(n="6", d="24", insert="20", decor="p", step=i)


def stamp():
    return int(time.time() * 1000)


def view(d):
    f = d.get("fields", {})
    return {
        k: [(s["value"]["step"] if k == "guide" else s["value"]) for s in v]
        for k, v in f.items()
    }


def msg(label, data):
    print(label, json.dumps(data, ensure_ascii=False), flush=True)


class Lab:
    def __init__(self, dir, engine):
        self.loopback = None
        self.path = dir
        self.engine = engine
        self.reset()

    def reset(self):
        self.data = {}
        self.calls = []
        self.writes = []
        self.errors = []
        self.slow = ""
        self.hold = asyncio.Event()
        self.got = asyncio.Event()
        self.down = False
        for k, i, n in [
            ("A", 12, "poire"),
            ("B", 4, "citron jaune"),
            ("C", None, None),
        ]:
            self.data[k] = {}
            if i:
                self.folder(k)
                self.newremote(k, i, "note-" + k, n, stamp() - 86400000)
                self.add(
                    k,
                    "prof" + k,
                    {"mesrecettes": "profile-v1"},
                    dict(format="profile-v1", mode="nick", nick="USER-" + k),
                )

    def folder(self, k):
        m = dict(
            id="home" + k,
            name="MesRecettes",
            appProperties=dict(mesrecettes="home"),
            ownedByMe=True,
            mimeType="application/vnd.google-apps.folder",
            parents=["root"],
        )
        self.data[k][m["id"]] = [m, {}]
        return m

    def add(self, k, fid, props, d):
        m = dict(
            id=fid,
            name=fid,
            appProperties=props,
            ownedByMe=True,
            parents=["home" + k],
            mimeType="application/json",
            version="1",
        )
        self.data[k][fid] = [m, d]
        return m

    def newremote(self, k, i, note, item, t):
        dev = str(uuid.uuid4())
        f = {"guide": guide(i), "note:2": note, "item:" + item: True}
        doc = {
            "format": "mesrecettes/poire/1",
            "device": dev,
            "fields": {
                key: [dict(time=t, seen={}, by=dev, value=v)] for key, v in f.items()
            },
        }
        self.add(k, "remote" + k, dict(mesrecettes="poire-vanille-1", device=dev), doc)

    def update(self, k, i, note=None, t=None):
        meta, doc = self.data[k]["remote" + k]
        meta["version"] = str(int(meta["version"]) + 1)
        for key, val in [("guide", guide(i)), ("note:2", note)]:
            if val is None:
                continue
            old = doc["fields"][key][0]
            doc["fields"][key] = [
                dict(
                    time=t or stamp(),
                    by=old["by"],
                    seen={old["by"]: old["time"]},
                    value=val,
                )
            ]

    def photos(self, k):
        return {x: view(d) for x, (m, d) in self.data[k].items() if "fields" in d}

    async def serve(self, r):
        try:
            req = r.request
            u = urlsplit(req.url)
            p = u.path
            if (
                self.loopback
                and req.url.startswith(self.loopback)
                and p != "/google.json"
            ):
                return await r.continue_()
            if req.url == SITE:
                return await r.fulfill(
                    body=HTML, content_type="text/html; charset=utf-8"
                )
            if req.url == SITE + "google.json":
                return await r.fulfill(
                    json={"clientId": "123456789-testonly.apps.googleusercontent.com"}
                )
            if u.hostname == "accounts.google.com" and p == "/gsi/client":
                return await r.fulfill(
                    content_type="application/javascript",
                    body="""window.google={accounts:{oauth2:{initTokenClient:({callback})=>({requestAccessToken(){callback({access_token:'fake'+window.__auditIdentity,expires_in:window.__lifetime||3600})}}),hasGrantedAllScopes:()=>true}}}""",
                )
            if u.hostname != "www.googleapis.com":
                return await r.abort()
            auth = req.headers.get("authorization", "")
            assert auth in ["Bearer fake" + i for i in self.data]
            k = auth[-1]
            items = self.data[k]
            fid = p.rsplit("/", 1)[1]
            self.calls.append([k, req.method, fid])
            if getattr(self, "reject_write", False) and req.method in ("PATCH", "POST"):
                self.reject_write = False
                return await r.fulfill(status=401, json={})
            if self.down:
                return await r.fulfill(status=503, json={})
            if self.slow == fid:
                self.got.set()
                await asyncio.wait_for(self.hold.wait(), 25)
            if p.endswith("/about"):
                return await r.fulfill(
                    json=dict(
                        user=dict(
                            permissionId=(
                                "pidB"
                                if getattr(self, "mismatch", False)
                                else "pid" + k
                            ),
                            emailAddress=k + "@example.invalid",
                            displayName="USER-" + k,
                        )
                    )
                )
            if req.method == "GET" and fid == "files":
                q = parse_qs(u.query)["q"][0]
                if "mimeType =" in q:
                    res = [m for m, d in items.values() if m["id"] == "home" + k]
                else:
                    assert "'home" + k + "' in parents" in q
                    res = [
                        m
                        for m, d in items.values()
                        if m["id"] != "home" + k
                        and m["appProperties"]["mesrecettes"] in q
                    ]
                return await r.fulfill(json=dict(files=res))
            if req.method == "GET":
                m, d = items[fid]
                return await r.fulfill(json=d if "alt=media" in u.query else m)
            if req.method == "POST" and p == "/drive/v3/files":
                assert k == "C" and not items
                return await r.fulfill(json=self.folder(k))
            assert p.startswith("/upload/drive/v3/files")
            if req.method == "POST":
                parts = req.post_data.split("\r\n\r\n")
                meta, d = [json.loads(part.split("\r\n")[0]) for part in parts[1:]]
                assert meta["parents"] == ["home" + k]
                fid = "copy" + k + str(len(items))
                m = self.add(k, fid, meta["appProperties"], d)
            elif req.method == "PATCH":
                m, prev = items[fid]
                m["version"] = str(int(m["version"]) + 1)
                d = json.loads(req.post_data)
                items[fid][1] = d
            else:
                raise ValueError(req.method)
            self.writes.append([k, fid, req.method, view(d)])
            return await r.fulfill(json=m)
        except Exception as e:
            self.errors.append(traceback.format_exc())
            await r.abort()

    async def launch(self, goto=True):
        opts = dict(
            service_workers="allow" if self.loopback else "block",
            viewport={"width": 390, "height": 844},
        )
        if self.engine == "chromium" and os.getenv("CHROMIUM_PATH"):
            opts.update(
                executable_path=os.environ["CHROMIUM_PATH"],
                args=["--disable-gpu", "--disable-dev-shm-usage"],
            )
        self.ctx = await getattr(pw, self.engine).launch_persistent_context(
            self.path, **opts
        )
        await self.ctx.route("**/*", self.serve)
        self.p = p = self.ctx.pages[0]
        p.set_default_timeout(12000)
        p.on("pageerror", lambda e: self.errors.append(str(e)))
        if goto:
            await p.goto(SITE)

    async def snap(self, label):
        state = await self.p.evaluate(
            """()=>{let doc=owner?JSON.parse(localStorage.getItem(space+'donnees')):null,el=document.querySelector('#step2 [data-note-line]');return [document.querySelector('#accountButton').innerText,document.querySelector('#driveState').textContent,document.getElementById('resume').textContent,el?.textContent,el?.getClientRects().length,[...document.querySelectorAll('#courses input:checked')].map(e=>e.name),doc?.owner,doc?.fields?.guide?.[0].value.step, document.querySelector('#reader').hidden?null:document.querySelector('#photoStep').innerText]}"""
        )
        if label == "failed":
            msg(label, state)
        return state

    async def waittext(self, part):
        await self.p.wait_for_function(
            "s=>document.querySelector('#driveState').textContent.includes(s)", arg=part
        )

    async def synced(self):
        await self.p.wait_for_function(
            "document.querySelector('#accountButton').dataset.mode==='ok'"
        )

    async def login(self, k, first=False, wait=True):
        p = self.p
        await p.evaluate("k=>window.__auditIdentity=k", k)
        await p.click("#accountButton")
        await p.click("#connectDrive")
        if first and k == "C":
            if k == "C":
                await p.click("#createFolder")
            await p.click("#startDrive")
        if wait:
            await self.synced()
        await p.click("#accountPanel [data-close]")

    async def out(self):
        await self.p.click("#accountButton")
        await self.p.click("#menuLogout")

    async def move(self, i, end=True):
        await self.p.click("#step" + str(i) + " .enter")
        if end:
            await self.p.click("#exit")

    async def change(self, i, note, item=2):
        p = self.p
        await self.move(i)
        await p.click("#myNotes")
        await p.select_option("#noteTarget", "2")
        await p.fill("#noteText", note)
        await p.click("#notebook [data-close]")
        await p.locator("#courses input").nth(item).check()

    async def offline(self, yes=True):
        await self.p.evaluate(
            """yes=>{Object.defineProperty(navigator,'onLine',{configurable:true,value:!yes});dispatchEvent(new Event(yes?'offline':'online'))}""",
            yes,
        )
        self.down = yes

    async def pause(self, fid):
        self.got = asyncio.Event()
        self.hold = asyncio.Event()
        self.slow = fid

    async def pending(self):
        await asyncio.wait_for(self.got.wait(), 12)
        await self.p.wait_for_timeout(650)

    def release(self):
        self.slow = ""
        self.hold.set()


async def check(a, i, note, items, id):
    state = await a.snap("verification")
    assert state[2] == (
        "Reprendre à l’étape " + str(i) if i != 1 else "Commencer le pas à pas"
    ), state
    assert (
        state[3] == note
        and set(state[5]) == set(items)
        and state[6] == ("pid" + id if id else None)
    ), state
    if not id:
        assert not await a.p.evaluate(
            "document.querySelector('#noteText').value.includes('note-A')"
        )


async def blank(a):
    await check(a, 1, "", [], "")


async def alice(a):
    await check(a, 12, "note-A", ["poire"], "A")


async def switch(a):
    await a.login("A")
    await alice(a)
    await a.out()
    await blank(a)
    await a.p.reload()
    await blank(a)
    acopy = deepcopy(a.data["A"])
    await a.login("B")
    await check(a, 4, "note-B", ["citron jaune"], "B")
    await a.change(6, "B-six", 2)
    await a.synced()
    await check(a, 6, "B-six", ["citron jaune", "champagne brut"], "B")
    await a.out()
    await blank(a)
    await a.login("A")
    await alice(a)
    assert a.data["A"] == acopy
    await a.out()
    await a.login("B")
    await check(a, 6, "B-six", ["citron jaune", "champagne brut"], "B")
    assert "note-A" not in json.dumps(a.photos("B"))


async def sole(a):
    del a.data["A"]["remoteA"]
    await a.login("A")
    await a.change(12, "note-A", 0)
    await a.synced()
    await alice(a)
    old = deepcopy(a.data["A"])
    await a.out()
    await a.change(6, "local", 1)
    await a.login("A")
    await alice(a)
    assert a.data["A"] == old
    await a.out()
    await check(a, 6, "local", ["citron jaune"], "")


async def nochange(a):
    await a.login("A")
    await a.out()
    await a.login("B")
    await a.out()
    await a.login("A")
    await alice(a)
    await a.out()
    await a.p.reload()
    await blank(a)
    await a.p.click("#myNotes")
    await a.p.select_option("#noteTarget", "2")
    assert await a.p.input_value("#noteText") == ""


async def fresh(a):
    await a.login("B")
    await check(a, 4, "note-B", ["citron jaune"], "B")
    await a.move(6)
    await a.synced()
    await a.out()
    await a.login("B")
    await check(a, 6, "note-B", ["citron jaune"], "B")


async def seed(a):
    await a.change(9, "invité-local", 2)
    await a.pause("remoteB")
    await a.login("B", wait=False)
    await a.pending()
    await blank(a)
    a.release()
    await a.synced()
    await check(a, 4, "note-B", ["citron jaune"], "B")
    assert "invité-local" not in json.dumps(a.photos("B"), ensure_ascii=False)


async def newuser(a):
    await a.change(9, "invité-local", 2)
    await a.p.reload()
    await check(a, 9, "invité-local", ["champagne brut"], "")
    assert not a.calls
    await a.login("C", True)
    await check(a, 1, "", [], "C")
    assert "invité-local" not in json.dumps(a.photos("C"), ensure_ascii=False)
    await a.out()
    await check(a, 9, "invité-local", ["champagne brut"], "")


async def clean(a):
    await a.login("C", True)
    await check(a, 1, "", [], "C")


async def restart(a):
    await a.login("A")
    await a.ctx.close()
    a.update("A", 15, "mise à jour A")
    await a.pause("about")
    await a.launch()
    await a.pending()
    await blank(a)
    a.release()
    await a.synced()
    await check(a, 15, "mise à jour A", ["poire"], "A")
    a.down = True
    await a.p.reload()
    await a.waittext("Nouvelle tentative")
    a.down = False
    await a.synced()
    await check(a, 15, "mise à jour A", ["poire"], "A")
    a.update("A", 16)
    await a.pause("remoteA")
    await a.p.reload()
    await a.pending()
    await blank(a)
    assert await a.p.evaluate("!!document.querySelector('#resume').closest('[inert]')")
    await a.p.evaluate("document.querySelector('#resume').click()")
    assert await a.p.is_hidden("#reader")
    a.release()
    await a.synced()
    await check(a, 16, "mise à jour A", ["poire"], "A")
    assert all(doc["guide"] == [16] for doc in a.photos("A").values())


async def offline(a):
    await a.login("A")
    await a.offline()
    n = len(a.writes)
    await a.change(14, "A-offline")
    await a.p.reload()
    await a.waittext("Nouvelle tentative")
    await check(a, 14, "A-offline", ["poire", "champagne brut"], "A")
    assert len(a.writes) == n
    await a.offline(False)
    await a.synced()
    await check(a, 14, "A-offline", ["poire", "champagne brut"], "A")
    assert a.writes[-1][-1]["guide"] == [14]
    await a.offline()
    await a.change(17, "A-offline-new", 3)
    await a.p.wait_for_timeout(150)
    a.update("A", 18, "A-other-device-new")
    before = deepcopy(a.data)
    await a.offline(False)
    await a.waittext("Compare les modifications")
    await check(
        a,
        18,
        "A-other-device-new\n\n— Autre version —\n\nA-offline",
        ["poire", "champagne brut", "lait entier"],
        "A",
    )
    assert before == a.data
    await a.p.reload()
    await a.waittext("Compare les modifications")
    await a.p.click("#reviewChanges")
    for _ in range(2):
        await a.p.click(
            "#preferBoth" if await a.p.is_visible("#preferBoth") else "#preferDrive"
        )
    await a.synced()
    await check(
        a,
        18,
        "A-other-device-new\n\n— Autre version —\n\nA-offline\n\n— Autre version —\n\nA-offline-new",
        ["poire", "champagne brut", "lait entier"],
        "A",
    )


async def offnewer(a):
    await a.login("A")
    await a.offline()
    a.update("A", 18, "A-remote-change")
    await a.p.wait_for_timeout(200)
    await a.change(14, "A-offline-change", 2)
    before = deepcopy(a.data)
    await a.offline(False)
    await a.waittext("Compare les modifications")
    await check(a, 18, "A-remote-change", ["poire", "champagne brut"], "A")
    assert before == a.data
    await a.p.click("#reviewChanges")
    await a.p.click("#preferLocal")
    await a.p.click("#preferLocal")
    await a.synced()
    await check(a, 14, "A-offline-change", ["poire", "champagne brut"], "A")
    assert a.writes[-1][-1]["guide"] == [14]


async def plainoffline(a):
    await a.login("A")
    await a.offline()
    await a.change(14, "note-locale", 2)
    await a.p.add_init_script(
        "Object.defineProperty(navigator,'onLine',{configurable:true,value:false})"
    )
    await a.p.reload()
    await a.waittext("Hors connexion")
    await check(a, 14, "note-locale", ["poire", "champagne brut"], "A")
    await a.offline(False)
    await a.synced()
    await check(a, 14, "note-locale", ["poire", "champagne brut"], "A")


async def cleanreader(a):
    await a.login("A")
    await a.move(12, False)
    await a.p.wait_for_timeout(1550)
    await a.synced()
    a.update("A", 19, "nouvelle note")
    await a.offline()
    await a.offline(False)
    await a.synced()
    assert await a.p.inner_text("#photoStep") == "12/30"
    await a.p.click("#exit")
    await a.p.wait_for_timeout(100)
    await check(a, 19, "nouvelle note", ["poire"], "A")


async def mismatch(a):
    await a.login("A")
    n = len(a.writes)
    mark = len(a.calls)
    a.mismatch = True
    await a.pause("about")
    await a.p.reload()
    await a.pending()
    await blank(a)
    a.release()
    await a.waittext("Compte différent")
    await blank(a)
    assert len(a.writes) == n and a.calls[mark:] == [["A", "GET", "about"]]


async def tab(a):
    await a.login("A")
    p = a.p
    q = await a.ctx.new_page()
    await q.goto(SITE)
    a.p = q
    await a.synced()
    await q.click("#myNotes")
    await q.select_option("#noteTarget", "2")
    assert await q.input_value("#noteText") == "note-A"
    a.p = p
    await a.out()
    a.p = q
    await a.waittext("Déconnecté")
    assert await q.is_hidden("#notebook")
    await blank(a)
    await a.move(6)
    a.p = p
    await a.login("B")
    await check(a, 4, "note-B", ["citron jaune"], "B")
    a.p = q
    await a.synced()
    await check(a, 4, "note-B", ["citron jaune"], "B")
    await a.out()
    a.p = p
    await a.waittext("Déconnecté")
    await a.login("A")
    await alice(a)


async def migration(a):
    raw = "mesrecettes:drive:poire-vanille-1"
    legacy = deepcopy(a.data["A"]["remoteA"][1])
    legacy.update(owner="pidA", home="homeA", device=str(uuid.uuid4()))
    legacy["fields"]["guide"][0]["value"] = guide(13)
    legacy["fields"]["note:2"][0]["value"] = "ancienne note"
    old = {
        raw: legacy,
        "poire-guide-v3": guide(13),
        "mesrecettes:poire-champagne-vanille:note:2": "ancienne note",
        "mesrecettes:poire-champagne-vanille:note:3": "note non envoyée",
    }
    await a.p.evaluate(
        """values=>{for(const [k,v] of Object.entries(values))localStorage.setItem(k,typeof v==='string'?v:JSON.stringify(v))}""",
        old,
    )
    await a.p.reload()
    await blank(a)
    await a.login("B")
    await check(a, 4, "note-B", ["citron jaune"], "B")
    assert "ancienne note" not in json.dumps(a.photos("B"))
    await a.out()
    await blank(a)
    before = deepcopy(a.data["A"])
    await a.login("A", wait=False)
    await a.waittext("Compare les modifications")
    await alice(a)
    await a.p.reload()
    await a.waittext("Compare les modifications")
    assert before == a.data["A"]
    await a.p.click("#reviewChanges")
    for _ in range(3):
        await a.p.click("#preferLocal")
    await a.synced()
    await check(a, 13, "ancienne note", ["poire"], "A")
    assert await a.p.evaluate("readNote('3')") == "note non envoyée"
    assert await a.p.evaluate("k=>JSON.parse(localStorage.getItem(k))", raw) == legacy
    await a.out()
    await a.login("B")
    await check(a, 4, "note-B", ["citron jaune"], "B")
    await a.out()
    await a.login("A")
    await check(a, 13, "ancienne note", ["poire"], "A")


async def guest_import(a):
    await a.p.add_init_script(
        """{localStorage.setItem('mesrecettes:poire-champagne-vanille:note:2','brouillon');localStorage.setItem('poire-guide-v3',JSON.stringify({d:'24',insert:'20',n:'6',decor:'p',step:9}))}"""
    )
    await a.p.goto(SITE)
    await check(a, 9, "brouillon", [], "")
    await a.login("A")
    await alice(a)
    await a.p.click("#accountButton")
    await a.p.click("#menuProfile")
    await a.p.click("#showSync")
    a.p.once("dialog", lambda dialog: asyncio.create_task(dialog.accept()))
    await a.p.click("#importGuest")
    await a.p.click("#preferDrive")
    await a.p.click("#preferBoth")
    await a.synced()
    await check(a, 12, "note-A\n\n— Autre version —\n\nbrouillon", ["poire"], "A")


async def offline_switch(a):
    await a.login("A")
    await a.offline()
    await a.change(16, "hors ligne", 2)
    await a.out()
    await blank(a)
    await a.offline(False)
    await a.login("B")
    await check(a, 4, "note-B", ["citron jaune"], "B")
    await a.out()
    await a.login("A")
    await check(a, 16, "hors ligne", ["poire", "champagne brut"], "A")
    assert "hors ligne" not in json.dumps(a.photos("B"))


requests = []


class Handler(BaseHTTPRequestHandler):
    wbufsize = 65536
    disable_nagle_algorithm = True

    def do_GET(self):
        p = urlsplit(self.path).path
        requests.append(p)
        if p not in ["/", "/mesrecettes-192.png", "/favicon.ico", "/sw.js"]:
            return self.send_error(404)
        body = (ROOT / (p[1:] or "index.html")).read_bytes()
        self.send_response(200)
        self.send_header(
            "Content-Type",
            {
                "/": "text/html; charset=utf-8",
                "/sw.js": "application/javascript",
                "/favicon.ico": "image/x-icon",
                "/mesrecettes-192.png": "image/png",
            }[p],
        )
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        for start in range(0, len(body), self.wbufsize):
            self.wfile.write(body[start:start+self.wbufsize])

    def log_message(self, *a):
        pass


async def cache(a):
    global SITE
    oldsite = SITE
    server = ThreadingHTTPServer(("127.0.0.1", 0), Handler)
    SITE = a.loopback = "http://127.0.0.1:" + str(server.server_port) + "/"
    threading.Thread(target=server.serve_forever, daemon=True).start()
    try:
        await a.launch()
        p = a.p
        await p.wait_for_function(
            "document.querySelector('#offlineInfo').dataset.state==='ok' && !!navigator.serviceWorker.controller"
        )
        await a.login("A")
        await alice(a)
        await a.ctx.unroute_all()
        await a.ctx.route("https://**/*", a.serve)
        server.shutdown()
        server.server_close()
        await a.offline()
        await p.add_init_script(
            "Object.defineProperty(navigator,'onLine',{configurable:true,value:false})"
        )
        await a.change(14, "note-14-offline", 2)
        old = len(requests)
        count = len(a.writes)
        await p.reload()
        await a.waittext("Hors connexion")
        await check(a, 14, "note-14-offline", ["poire", "champagne brut"], "A")
        assert len(requests) == old and len(a.writes) == count
        await a.ctx.route(SITE + "google.json", a.serve)
        await a.offline(False)
        await a.synced()
        await check(a, 14, "note-14-offline", ["poire", "champagne brut"], "A")
        assert a.writes[-1][-1]["guide"] == [14]
    finally:
        SITE = oldsite
        server.shutdown()
        server.server_close()


async def expire(a):
    # Simule le réveil d'un onglet dont l'autorisation est arrivée à échéance.
    await a.p.evaluate("""() => {
        const now = Date.now()
        Date.now = () => now + 3600001
        document.dispatchEvent(new Event('visibilitychange'))
    }""")
    await a.waittext("Drive en pause")


async def expired_reader(a):
    await a.login("A")
    await a.move(14, False)
    await expire(a)
    assert await a.p.inner_text("#photoStep") == "14/30"
    assert await a.p.is_visible("#reader")
    await a.p.click("#exit")
    before = len(a.calls)
    await a.change(16, "après expiration")
    await check(a, 16, "après expiration", ["poire", "champagne brut"], "A")
    assert len(a.calls) == before
    await a.login("A")
    await check(a, 16, "après expiration", ["poire", "champagne brut"], "A")
    assert a.writes[-1][-1]["guide"] == [16]
    assert a.writes[-1][-1]["note:2"] == ["après expiration"]
    assert a.writes[-1][-1]["item:champagne brut"] == [True]
    await a.p.reload()
    await a.synced()
    await check(a, 16, "après expiration", ["poire", "champagne brut"], "A")


async def expired_editor(a):
    p = a.p
    await p.evaluate("window.__lifetime=22")
    await a.login("A")
    await p.click("#myNotes")
    await p.select_option("#noteTarget", "2")
    await p.fill("#noteText", "avant")
    await a.waittext("Drive en pause")
    assert await p.is_visible("#notebook") and await p.input_value("#noteText") == "avant"
    await p.fill("#noteText", "après")
    await p.click("#notebook [data-close]")
    before = len(a.calls)
    await p.reload()
    await a.waittext("Drive en pause")
    await check(a, 12, "après", ["poire"], "A")
    assert len(a.calls) == before
    await a.login("B", wait=False)
    await a.waittext("Compte différent")
    assert a.calls[before:] == [["B", "GET", "about"]]
    await check(a, 12, "après", ["poire"], "A")
    await a.login("A")
    assert a.writes[-1][0] == "A" and a.writes[-1][-1]["note:2"] == ["après"]


async def expired_upload(a):
    await a.login("A")
    before = deepcopy(a.data)
    a.reject_write = True
    await a.move(8)
    await a.waittext("Drive en pause")
    await check(a, 8, "note-A", ["poire"], "A")
    assert a.data == before
    await a.p.click("#accountButton")
    await a.p.click("#forgetAccount")
    await a.p.click("#accountPanel [data-close]")
    await blank(a)
    await a.login("B")
    await check(a, 4, "note-B", ["citron jaune"], "B")
    assert a.data["A"] == before["A"]
    await a.out()
    await a.login("A")
    await check(a, 8, "note-A", ["poire"], "A")
    assert a.writes[-1][-1]["guide"] == [8]


async def expired_restart(a):
    await a.login("A")
    await a.ctx.close()
    before = len(a.calls)
    await a.launch(False)
    await a.p.add_init_script("""{
        const now = Date.now.bind(Date)
        Date.now = () => now() + 31*86400000
    }""")
    await a.p.goto(SITE)
    await a.waittext("Drive en pause")
    await alice(a)
    await a.change(9, "retour après 31 jours")
    await a.p.reload()
    await a.waittext("Drive en pause")
    assert len(a.calls) == before
    await check(a, 9, "retour après 31 jours", ["poire", "champagne brut"], "A")
    await a.login("A")
    assert a.writes[-1][-1]["guide"] == [9]
    assert a.writes[-1][-1]["note:2"] == ["retour après 31 jours"]
    await a.out()
    await a.p.reload()
    await blank(a)


async def expired_conflict(a):
    await a.login("A")
    await expire(a)
    await a.move(16)
    a.update("A", 18)
    before = deepcopy(a.data)
    await a.login("A", wait=False)
    await a.waittext("Compare les modifications")
    assert a.data == before
    await a.p.click("#accountButton")
    await a.p.click("#menuProfile")
    await a.p.click("#showSync")
    for width in (1366, 390, 320):
        await a.p.set_viewport_size({"width":width,"height":768})
        await a.p.wait_for_selector("#accountPanel #reviewDrive")
        assert await a.p.is_visible("#syncDrive")
        assert await a.p.locator("#accountPanel").evaluate("el=>el.scrollWidth<=el.clientWidth")
        await a.p.click("#reviewDrive")
        await a.p.wait_for_selector("#resolvePanel[open]")
        assert "18" in await a.p.inner_text("#driveValue")
        assert "16" in await a.p.inner_text("#localValue")
        await a.p.click("#resolvePanel [data-close]")
        assert a.data == before
    await a.p.click("#reviewDrive")
    await a.p.click("#preferLocal")
    await a.synced()
    assert await a.p.is_hidden("#reviewDrive")
    assert await a.p.is_hidden("#reviewChanges")
    assert a.writes[-1][-1]["guide"] == [16]


audit = [
    switch,
    sole,
    nochange,
    fresh,
    restart,
    offline,
    cleanreader,
    seed,
    newuser,
    clean,
    plainoffline,
    mismatch,
    offnewer,
    tab,
    cache,
]
expiration = [expired_reader, expired_editor, expired_upload, expired_conflict, expired_restart]
additional = [migration, guest_import, offline_switch] + expiration


async def main():
    global pw
    failures = []
    async with async_playwright() as pw:
        for engine in sys.argv[1:] or ["firefox", "chromium"]:
            for test in audit + additional:
                with TemporaryDirectory() as d:
                    a = Lab(d, engine)
                    try:
                        if test != cache:
                            await a.launch(test != guest_import)
                        await test(a)
                        assert not a.errors, a.errors
                        print("OK", engine, test.__name__, flush=True)
                    except Exception:
                        failures.append((engine, test.__name__))
                        print(
                            "ECHEC",
                            engine,
                            test.__name__,
                            traceback.format_exc(),
                            a.errors,
                            a.calls[-12:],
                            flush=True,
                        )
                        try:
                            await a.snap("failed")
                        except Exception:
                            pass
                    finally:
                        if hasattr(a, "ctx"):
                            await a.ctx.close()
    if failures:
        raise SystemExit(str(failures))


if __name__ == "__main__":
    asyncio.run(main())
