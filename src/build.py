import sys
src=open('src.html').read()
src=src.replace('/*DXF_PARSER*/',open('dxf.js').read().replace("if (typeof module !== 'undefined') module.exports = { parseDXF };",''))
src=src.replace('/*DATA*/',open('data.json').read())
open('../index.html','w').write(src)
