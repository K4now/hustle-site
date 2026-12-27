"""Check the static export. Add --live to compare it with GitHub Pages."""

import argparse
import gzip
import hashlib
import json
import re
import struct
import time
import xml.etree.ElementTree as ET
import zlib
from collections import defaultdict
from html.parser import HTMLParser
from http.client import HTTPException
from pathlib import Path
from urllib.parse import parse_qs, urljoin, urlsplit
from urllib.request import Request, urlopen

ROOT = Path(__file__).resolve().parents[2]
SITE = "https://k4now.github.io/hustle-site/"
PREVIEW = "art/hustle.jpg"
LANGS = ("en", "ru", "de", "es", "pt", "fr")
ALTERNATES = {lang: SITE + lang + "/" for lang in LANGS}
ALTERNATES["x-default"] = SITE
DOCUMENTS = [url[len(SITE):] for url in ALTERNATES.values()] + ["game/index.html", "sitemap.xml"]


def require(condition, message):
    if not condition:
        raise ValueError(message)


class Page(HTMLParser):
    def __init__(self, path):
        super().__init__()
        self.tags = defaultdict(list)
        self.in_head = False
        self.title = ""
        self.schemas = []
        self.feed(path.read_text(encoding="utf-8"))
        self.close()

    def handle_starttag(self, tag, attrs):
        if tag == "head":
            self.in_head = True
        if tag in ("title", "meta", "link", "base") and not self.in_head:
            return
        self.tags[tag].append(dict(attrs))

    def handle_endtag(self, tag):
        if tag == "head":
            self.in_head = False

    def handle_data(self, data):
        if not self.in_head:
            return
        if self.lasttag == "title":
            self.title += data.strip()
        if self.lasttag == "script" and self.tags["script"][-1].get("type") == "application/ld+json" and data.strip():
            schema = json.loads(data)
            self.schemas.extend(schema if isinstance(schema, list) else schema.get("@graph", [schema]))


def local(path):
    name = path.split("?")[0]
    return ROOT / name / "index.html" if not name or name.endswith("/") else ROOT / name


def check_preview():
    # Read the JPEG frame header without installing an imaging library in CI.
    data = local(PREVIEW).read_bytes()
    require(data.startswith(b"\xff\xd8") and data.endswith(b"\xff\xd9"), f"Invalid JPEG: {PREVIEW}")
    pos = 2
    while pos + 9 <= len(data) and data[pos] == 0xff:
        marker, size = struct.unpack_from(">BH", data, pos + 1)
        require(size >= 2 and pos + 2 + size <= len(data), f"Invalid JPEG segment: {PREVIEW}")
        if marker in (0xc0, 0xc1, 0xc2):
            height, width = struct.unpack_from(">HH", data, pos + 5)
            require((width, height) == (1200, 630), f"{PREVIEW} is {width}x{height}, expected 1200x630")
            return
        pos += 2 + size
    raise ValueError(f"Missing JPEG frame: {PREVIEW}")


def validate():
    check_preview()
    assets = {"art/entrances/b1.mp4", "art/onest.woff2", "art/matinee.woff2",
              "sound/foley.mp3?v=2", "art/film/gate-phone.webp", "art/casting.svg", "art/enamels.webp", "art/charms.webp?v=2", "art/style-pips.svg", "art/wardrobe-file.js", PREVIEW}
    for boss in (1, 44, 0, 3, 6, 7, 41, 48, 49):
        track = f"sound/entrances/b{boss}.m4a"
        data = local(track).read_bytes()
        require(b"mp4a" in data and b"vide" not in data[:384], f"Invalid film audio: {track}")
        assets.add(track)
    for lang in LANGS:
        folder = "" if lang == "ru" else lang + "/"
        for frame in ("shop", "synergy", "shield"):
            assets.update(f"art/arena/{folder}{size}-{frame}.webp?v=181" for size in ("m", "d"))
    titles, descriptions = set(), set()
    for locale, url in ALTERNATES.items():
        path = url[len(SITE):]
        page = Page(local(path))
        tags = page.tags
        lang = locale if path else "en"
        require([t.get("lang") for t in tags["html"]] == [lang], f"{url} wrong html lang")
        desc = [t.get("content", "").strip() for t in tags["meta"] if t.get("name") == "description"]
        require(len(tags["title"]) == 1 and page.title and len(desc) == 1 and desc[0],
                f"{url} missing or duplicate title or description")
        if path:
            titles.add(page.title)
            descriptions.add(desc[0])
        links = tags["link"]
        require([t.get("href") for t in links if t.get("rel") == "canonical"] == [url], f"{url} canonical")
        alternate = [(t["hreflang"], t.get("href")) for t in links if t.get("rel") == "alternate" and "hreflang" in t]
        require(len(alternate) == len(ALTERNATES) and dict(alternate) == ALTERNATES, f"{url} hreflang")
        expected = {
            "og:url": url, "og:title": page.title, "og:description": desc[0],
            "og:image": SITE + PREVIEW, "og:image:width": "1200", "og:image:height": "630",
            "twitter:card": "summary_large_image",
        }
        for key, value in expected.items():
            attr = "property" if key.startswith("og:") else "name"
            require([t.get("content") for t in tags["meta"] if t.get(attr) == key] == [value],
                    f"{url} missing, duplicate or inconsistent {key}")
        games = [s for s in page.schemas if s.get("@type") == "VideoGame"]
        require(len(games) == 1, f"{url} missing or duplicate VideoGame JSON-LD")
        game = games[0]
        require(game.get("name") == "HUSTLE" and game.get("isAccessibleForFree") is True
                and game.get("url") == url and game.get("image") == SITE + PREVIEW,
                f"{url} inconsistent VideoGame JSON-LD")
        base = urljoin(url, next((t["href"] for t in tags["base"] if "href" in t), ""))
        targets = {urljoin(base, t.get("href", "")).split("?")[0] for t in tags["a"]}
        require(SITE + "game/index.html" in targets, f"{url} missing game link")
        sources = [t["src"] for t in tags["script"] + tags["img"] if "src" in t]
        sources += [t["href"] for t in links if t.get("rel") == "stylesheet"]
        for name in ("story.js", "lib/three.js", "styles.css", "previews.css", "art/poster.webp"):
            src = next((s for s in sources if urljoin(base, s).split("?")[0] == SITE + name), None)
            require(src, f"{url} bad asset reference: {name}")
            assets.add(urljoin(base, src)[len(SITE):])
    require(len(titles) == len(descriptions) == len(LANGS), "Duplicate localized title or description")
    sitemap = ET.parse(local("sitemap.xml"))
    locations = {node.text for node in sitemap.findall("{*}url/{*}loc")}
    require(locations >= set(ALTERNATES.values()), "Sitemap missing a canonical URL")
    game = Page(local("game/index.html"))
    loader = next((t["src"] for t in game.tags["script"] if t.get("src", "").split("?")[0] == "index.js"), None)
    require(loader and game.tags["canvas"], "Missing game loader or canvas")
    loader_bytes = local("game/index.js").read_bytes()
    # A stock Godot re-export used to resume at touchstart, before activation.
    # Reject only the known unguarded callback. The guard may be refactored.
    unguarded_resume = r"""function\s+_godot_audio_resume\s*\(\s*\)\s*\{\s*
        if\s*\(\s*GodotAudio\.ctx\s*&&\s*GodotAudio\.ctx\.state\s*!==?\s*['"]running['"]\s*\)\s*
        (?:\{\s*GodotAudio\.ctx\.resume\(\)\s*;?\s*\}|GodotAudio\.ctx\.resume\(\)\s*;?)\s*\}"""
    loader_js = loader_bytes.decode("utf-8")
    require(not re.search(unguarded_resume, loader_js, re.X),
            "Stock Godot audio callback restored. Guard resume() until user activation.")
    stamp = parse_qs(urlsplit(loader).query).get("v", [""])[0]
    if re.fullmatch("[a-f0-9]{20}", stamp):
        require(hashlib.sha256(loader_bytes).hexdigest()[:20] == stamp, "Stale game index.js version")
    assets.add("game/" + loader)
    parts = re.findall(r'"(index\.(?:wasm|pck\.part\d+)\.bin(?:\?[^"]*)?)"', loader_js)
    # Validate the game's gzip streams locally in the exact order used by its loader.
    for kind, signature in (("wasm", b"\x00asm"), ("pck", b"GDPC")):
        packed = b"".join(local("game/" + part).read_bytes() for part in parts if part.startswith("index." + kind))
        require(gzip.decompress(packed).startswith(signature), f"Invalid game {kind} data")
    assets.update("game/" + part for part in parts)
    for path in assets:
        require(local(path).stat().st_size >= 64, f"{path} empty or truncated")
    print(f"Validated {len(DOCUMENTS)} documents and {len(assets)} assets")
    return DOCUMENTS + sorted(assets)


def check_live(path, retry):
    url = SITE + path
    if retry:
        url += ("&" if "?" in url else "?") + f"check={int(time.time())}"
    document = path in DOCUMENTS
    headers = {"Accept-Encoding": "gzip"} if document else {"Range": "bytes=0-63", "Accept-Encoding": "identity"}
    with urlopen(Request(url, headers=headers), timeout=12) as res:
        require(res.url == url, "unexpected redirect")
        expected = local(path)
        if document:
            require(res.status == 200, f"HTTP {res.status}")
            data = res.read(1024 * 1024)
            if res.headers.get("Content-Encoding") == "gzip":
                data = gzip.decompress(data)
            require(data == expected.read_bytes(), "content differs from the checked-out page")
        else:
            size = expected.stat().st_size
            if res.status == 206:
                require(res.headers.get("Content-Range") == f"bytes 0-63/{size}", "wrong file length")
            else:
                require(res.status == 200 and res.headers.get("Content-Length") == str(size), "wrong response size")
            with expected.open("rb") as src:
                require(res.read(64) == src.read(64), "wrong file signature")


def monitor(paths):
    # Retry only failures, including stale 200 responses during CDN propagation.
    for delay in (0, 15, 45, 105):
        if delay:
            print(f"Retrying {len(paths)} failed checks in {delay}s")
            time.sleep(delay)
        failed = []
        for path in paths:
            try:
                check_live(path, delay)
            except (OSError, EOFError, HTTPException, ValueError, zlib.error) as error:
                print(f"{SITE}{path} — {type(error).__name__}: {error}")
                failed.append(path)
        if not failed:
            print(f"{SITE} matches the static export")
            return
        paths = failed
    raise SystemExit(f"Failed after retries: {', '.join('/' + path for path in paths)}")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--live", action="store_true", help="also check GitHub Pages")
    args = parser.parse_args()
    files = validate()
    if args.live:
        monitor(files)
