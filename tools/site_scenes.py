"""Exports Mxdify's scene shaders and scene-theme list for the website (docs/scenes.js and docs/themes.json).
Run after changing scenes in runtime/mxdify.js:  python3 tools/site_scenes.py [out_dir]"""
import json, os, re, sys
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
out = sys.argv[1] if len(sys.argv) > 1 else os.path.join(ROOT, 'docs')
src = open(os.path.join(ROOT, 'runtime', 'mxdify.js'), encoding='utf-8').read()
a = src.index('  const GLSL_HEAD = `'); b = src.index('  const rgb01 = ')
engine = src[a:b]
js = ('/* Generated from runtime/mxdify.js by tools/site_scenes.py: the same shaders Mxdify draws inside Spotify. */\n'
      '(() => {\n' + engine + '  window.MxScenes = { SCENES, makeSceneRenderer };\n})();\n')
os.makedirs(out, exist_ok=True)
open(os.path.join(out, 'scenes.js'), 'w', encoding='utf-8').write(js)
scenes = {m[0]: {'name': m[1], 'desc': m[2], 'tex': bool(m[3]), 'cat': m[4]}
          for m in re.findall(r"^    (\w+): \{ name: '([^']+)', desc: '([^']+)', (tex: true, )?cat: '(\w+)'", src, re.M)}
themes = []
for block in re.findall(r"\.\.\.\[\n((?:      \[.*\],\n)+)    \]\.map\(\(\[id, name, sc, c\]\)", src):
    for m in re.findall(r"\['(\w+)', '([^']+)', '(\w+)', \[([^\]]+)\]\]", block):
        cols = [c.strip().strip("'") for c in m[3].split(',')]
        themes.append({'id': m[0], 'name': m[1], 'scene': m[2], 'accent': cols[6], 'bg': cols[1], 'frame': cols[0]})
open(os.path.join(out, 'themes.json'), 'w').write(json.dumps({'scenes': scenes, 'themes': themes}, indent=1))
print(len(scenes), 'scenes,', len(themes), 'themes ->', out)
