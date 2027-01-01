"""Build the offline handbook and a GitHub Wiki import zip using the Python standard library."""
import re
from html import escape
from pathlib import Path
from zipfile import ZipFile, ZIP_DEFLATED
from urllib.parse import unquote

root = Path(__file__).resolve().parents[2]
wiki = root / "wiki"
docs = root / "docs"
repo = "LHS183019/HappySanta"
# Keep private editorial comments out of both the preview and the public Wiki.
pages = {p.stem:re.sub(r"<!--.*?-->", "", p.read_text(encoding="utf8"), flags=re.S)
         for p in sorted(wiki.glob("*.md"))}
entries = {k:v for k,v in pages.items() if not k.startswith("_")}
links = re.compile(r'(!?)\[([^\]]+)\]\(([^)]+)\)')
images = set()
graph = {}
for slug, text in pages.items():
    graph[slug] = set()
    for image, label, path in links.findall(text):
        if path.startswith("https://"):
            continue
        if image:
            assert path.startswith("images/") and (wiki/path).is_file(), path
            images.add(path)
        else:
            assert path.endswith(".md") and path[:-3] in entries, path
            graph[slug].add(path[:-3])
rules=(root/"game/src/lan-rules.ts").read_text(encoding="utf8")
roster=re.search(r"export const roster=\[([^\]]+)\]",rules)[1].replace("'","").split(",")
for index,name in enumerate(roster):
    profile, = [body for body in entries.values() if body.startswith("# "+name+" · ")]
    assert f"![{name}角色立绘](images/hero-{index}.png)" in profile, name
    assert f"![{name}](images/hero-{index}.png)" in entries["Cast"],name
    assert "undefined" not in profile,name

# Check the roster at each entry point against the individual profiles.
for role in ("幸存者","追捕者"):
    profiles={key for key,body in entries.items() if "| "+role+"　/　" in body}
    for key in ("Cast","_Sidebar"):
        section=pages[key].split("# "+role+"\n",1)[1].split("\n##",1)[0]
        assert {p[:-3] for image,_,p in links.findall(section) if not image and p[:-3] in profiles}==profiles,key

seen = {"Home"}
while seen != (more := seen.union(*(graph[s] for s in seen))):
    seen = more
assert set(entries)==seen, set(entries)-seen
def publish(m):
    mark,label,path=m.groups()
    if path.startswith("https://"):
        return m[0]
    url = (f"https://raw.githubusercontent.com/wiki/{repo}/{path}" if mark else
           f"https://github.com/{repo}/wiki/{path[:-3]}")
    return f"{mark}[{label}]({url})"

archive=root/"HappySanta-Wiki.zip"
with ZipFile(archive,"w",compression=ZIP_DEFLATED,compresslevel=6) as z:
    for k,md in pages.items():
        z.writestr(k+".md",links.sub(publish,md))
    for path in sorted(images):
        z.write(wiki/path,path)
with ZipFile(archive) as z:
    assert not z.testzip()
    for key in pages:
        for img,label,url in links.findall(z.read(key+".md").decode()):
            if img:
                assert url.split(repo+"/")[-1] in z.namelist()
            elif "/wiki/" in url:
                assert url.rsplit("/",1)[-1]+".md" in z.namelist()

# The preview supports the small Markdown subset used in these pages.
def inline(s):
    def fmt(m):
        img,label,path=m.groups()
        if img:
            return f'<img alt="{label}" src="../wiki/{path}">'
        if path.endswith(".md"):
            path = "#"+path[:-3]
        return f'<a href="{path}">{label}</a>'
    return re.sub(r'\*\*(.+?)\*\*',r'<strong>\1</strong>',links.sub(fmt,escape(s)))

def html(text):
    lines=text.splitlines()
    out=[]
    i=0
    while i<len(lines):
        s=lines[i]
        i+=1
        if not s:continue
        if s.startswith('|'):
            out.append('<table>')
            out.append('<tr>'+''.join('<th>'+inline(c.strip())+'</th>' for c in s.strip('|').split('|'))+'</tr>')
            i+=1
            while i<len(lines) and lines[i].startswith('|'):
                out.append('<tr>'+''.join('<td>'+inline(c.strip())+'</td>' for c in lines[i].strip('|').split('|'))+'</tr>')
                i+=1
            out.append('</table>')
        elif s.startswith('#'):
            tag='h'+str(len(s)-len(s.lstrip('#')))
            out.append('<'+tag+'>'+inline(s.lstrip('# '))+'</'+tag+'>')
        elif s=='---':out.append('<hr>')
        elif s.startswith('- '):out.append('<p>◆　'+inline(s[2:])+'</p>')
        else:out.append('<p>'+inline(s)+'</p>')
    return '\n'.join(out)

style="""
*{box-sizing:border-box}
body{margin:0;background:#081b1d;color:#e9e5d7;font:16px/1.85 "Microsoft YaHei",sans-serif}
main{display:grid;grid-template-columns:236px minmax(0,1fr);max-width:1280px;margin:auto}
aside{position:sticky;top:0;max-height:100vh;overflow:auto;background:#0d2729;padding:26px 24px;min-height:100vh;font-size:14px}
aside h3{color:#ffcb80;letter-spacing:3px;font:700 17px STZhongsong,serif;margin:28px 0 9px}
aside p{margin:3px 0}aside h3:first-child{font-size:22px;margin-top:0}
a{color:#99dfcd;text-decoration:none}a:hover,a:focus{color:#ffe1a0;text-decoration:underline}
section{min-width:0;padding:28px 5% 72px}article{display:none}article.current{display:block}
h1,h2{font-family:STZhongsong,SimSun,serif;color:#ffda98;line-height:1.35}
h1{font-size:clamp(28px,4vw,44px);margin:12px 0 26px}h2{font-size:25px;margin-top:34px}
img{display:block;max-width:100%;height:auto;margin:auto}table{width:100%;border-collapse:collapse;margin:18px 0}
th,td{padding:10px 13px;border:1px solid #365254;text-align:left;overflow-wrap:anywhere}
th{background:#12363a;color:#ffdfa4}th:has(img),td:has(strong){text-align:center}
th:has(img){padding:0;background:radial-gradient(ellipse,#33706a,#07242a)}
th img{max-height:285px;object-fit:contain}#Cast table{table-layout:fixed}#Cast td{text-align:center}th:first-child:has(img):nth-last-child(2){width:33%}
hr{border:0;border-top:1px solid #486058;margin-top:36px}
summary{cursor:pointer;color:#ffcd91}details{display:none}
@media(max-width:760px){main{display:block}aside{display:none}details{display:block;background:#12363a;padding:12px 5%}details p{margin:0}section{padding:14px 4%}td,th{padding:6px;font-size:13px}th img{width:100%}h2{font-size:21px}}
"""
nav=html(pages["_Sidebar"])
content="".join(f'<article id="{k}">{html(text)}</article>' for k,text in entries.items())
js="""
function show(){
 const id=location.hash.slice(1)||'Home'
 const page=document.querySelector('article#'+( /^[a-zA-Z]+$/.test(id)?id:'Home'))||document.getElementById('Home')
 document.querySelectorAll('article').forEach(a=>a.classList.toggle('current',a===page))
 document.querySelector('details').open=false
 document.title=page.querySelector('h1').innerText+' · Happy Santa'
 window.scrollTo(0,0)
}
window.addEventListener('hashchange',show);show()
"""
(docs/"wiki-preview.html").write_text('<!doctype html><html lang="zh-CN"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>圣诞夜班百科</title><style>'+style+'</style><main><aside>'+nav+'</aside><details><summary>目录 · 圣诞夜班</summary>'+nav+'</details><section>'+content+'</section></main><script>'+js+'</script></html>',encoding="utf8")
for doc in [root/"README.md", docs/"wiki-guide.md", docs/"bench/README.md"]:
    for _,_,path in links.findall(re.sub(r"`[^`]*`", "", doc.read_text(encoding="utf8"))):
        if not path.startswith(("https://","#")):
            assert (doc.parent/unquote(path.split('#')[0])).is_file(),path

print(len(entries),"articles,",len(images),"images,",sum(len(v) for v in graph.values()),"internal edges, verified",archive.name)
