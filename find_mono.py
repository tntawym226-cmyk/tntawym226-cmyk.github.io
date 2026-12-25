import re
s = open("index.html", encoding="utf-8").read()
for m in re.finditer(r'<a class="tile" href="([^"]*)"><span class="tile-art"><span class="tile-monogram">([^<]*)</span></span>', s):
    print(m.group(1), "|", m.group(2))
