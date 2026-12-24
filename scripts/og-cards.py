"""Point every page's share tags at its own 1200x630 card in og/.

Run after site-shell.py and build.py; both write <head> blocks and this keeps the
image tags from drifting back to one shared picture.
"""
import glob, os, re

from site_config import SITE, HOST, LEGACY_SITES
pages = [f for f in glob.glob("*.html") if not f.startswith("article-")]
pages.append("tools/files/index.html")

IMG = re.compile(r'(<meta (?:property="og:image"|name="twitter:image") content=")[^"]*(")')
n = 0
for page in pages:
    slug = "site" if os.path.basename(page) == "index.html" and page == "index.html" \
        else os.path.basename(page)[:-5]
    if page == "tools/files/index.html":
        slug = "tools-files"
    card = "og/%s.jpg" % slug
    if not os.path.exists(card):
        continue
    s = open(page, encoding="utf-8").read()
    url = SITE + "/" + card
    new = IMG.sub(lambda m: m.group(1) + url + m.group(2), s)
    new = new.replace('content="image/png"', 'content="image/jpeg"')
    if new != s:
        open(page, "w", encoding="utf-8").write(new)
        n += 1
print("pages with their own share card:", n)
