# Visite VR (WebXR, Meta Quest)

Prototype three.js / WebXR : génère une maison 3D depuis un plan DXF (murs extrudés par calque, planchers, toiture, terrain) et permet de la visiter dans le navigateur du Quest, en VR ou en réalité mixte.

- `index.html` : la page publiée (tout-en-un).
- `src/` : sources. `python3 src/build.py` (lancé depuis `src/`) régénère `index.html` à partir de `src.html`, `dxf.js` et `data.json`.
