#!/bin/sh
# Sube la versión: todos los archivos se piden de nuevo en celulares y PC
N=$(($(cat VERSION 2>/dev/null || echo 7)+1)); echo $N > VERSION
sed -i -E "s/from '\.\/([a-z]+)\.js(\?v=[0-9]+)?'/from '.\/\1.js?v=$N'/g; s/import\('\.\/([a-z]+)\.js(\?v=[0-9]+)?'\)/import('.\/\1.js?v=$N')/g" js/*.js
sed -i -E "s/\?v=[0-9]+/?v=$N/g" index.html
sed -i -E "s/rutea-v[0-9]+/rutea-v$N/; s/js\/([a-z]+)\.js(\?v=[0-9]+)?'/js\/\1.js?v=$N'/g; s/css\/app\.css\?v=[0-9]+/css\/app.css?v=$N/" sw.js
echo "Versión $N"
