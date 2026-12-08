#!/bin/sh
# Change le numéro de version des fichiers JS pour forcer les navigateurs à recharger le site.
V=$(date +%s)
grep -rl "from '\.\.\?/" js | xargs sed -i -E "s#(from '\.{1,2}/[^']+\.js)(\?v=[0-9]+)?'#\1?v=$V'#g"
sed -i -E "s#src=\"js/app\.js(\?v=[0-9]+)?\"#src=\"js/app.js?v=$V\"#" index.html
sed -i -E "s#(css/style\.css)(\?v=[0-9]+)?#\1?v=$V#" index.html
echo "version $V"
