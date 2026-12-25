import re

p = "styles.css"
s = open(p, encoding="utf-8").read()

# The :root block keeps the olive as the fallback for pages with no data-sec.
m = re.search(r":root\{.*?\n\}", s, re.S)
head, rest = s[:m.end()], s[m.end():]

# give every palette an rgb triple for the translucent washes
head = head.replace(
    "  --c-mahrab:#0E6A70;    --c-mahrab-ink:#0A5156;    --c-mahrab-wash:#E6F3F3; --c-mahrab-line:#BFDEDF;",
    "  --c-mahrab:#0E6A70;    --c-mahrab-ink:#0A5156;    --c-mahrab-wash:#E6F3F3; --c-mahrab-line:#BFDEDF;\n"
    "  --accent-rgb:92,107,46;")

pairs = [
    ("home", "138,90,22"), ("tools", "29,79,168"), ("software", "95,58,168"),
    ("games", "176,36,106"), ("books", "31,107,74"), ("articles", "166,58,30"),
    ("mahrab", "14,106,112"),
]
for sec, rgb in pairs:
    pat = re.compile(r'(html\[data-sec="%s"\]\{)' % sec)
    head = pat.sub(lambda mo, rgb=rgb: mo.group(1) + "\n  --accent-rgb:%s;" % rgb, head, count=1)

rest = rest.replace("rgba(92,107,46,", "rgba(var(--accent-rgb),")
rest = rest.replace("#5C6B2E", "var(--accent)")
rest = rest.replace("#4A5724", "var(--accent-2)")
rest = rest.replace("#46521F", "var(--accent-ink)").replace("#46531F", "var(--accent-ink)")
rest = rest.replace("#F2F3E7", "var(--accent-wash)")
rest = rest.replace("#E0E3CB", "var(--accent-line)")
rest = rest.replace("#F2F1E9", "var(--accent-wash)")

open(p, "w", encoding="utf-8").write(head + rest)
print("replaced; remaining hardcoded olive:", (head + rest).count("#5C6B2E"))
