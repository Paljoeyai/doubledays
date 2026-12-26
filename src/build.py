"""Builds ../worker.js from the files in this folder."""
import base64, json, pathlib
d = pathlib.Path(__file__).parent
s = (d/"worker.src.js").read_text()
for k, f in {"PAGE":"page.html","ADMIN":"admin.html","LOGIN":"login.html","EDITOR":"editor.html","CABINET":"epilogue.html","RECIPES":"epilogue-editor.html"}.items():
    s = s.replace(f"__{k}__", json.dumps((d/f).read_text()))
for k, f in {"KITCHEN":"kitchen.webp","OG":"og.jpg","FONT":"bitter.woff","CARDO":"cardo.woff","CITAL":"cardo-italic.woff"}.items():
    s = s.replace(f"__{k}__", json.dumps(base64.b64encode((d/f).read_bytes()).decode()))
(d.parent/"worker.js").write_text(s)
print("worker.js", len(s)//1024, "KB")
