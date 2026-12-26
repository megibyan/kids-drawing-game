#!/bin/bash
# build-world.sh <id> [tag]: one world alone (garden, wild, dress) or `all` (router, door and every world). Makes out/w-<id><tag>.js and out/w-<id><tag>.html,
# so nobody's build disturbs another one. The files of other worlds are only read for `all`.
cd "$(dirname "$0")"; id=${1:?id of the world}; n=w-$id$2; mkdir -p out
if [ "$id" = all ]; then body="export { worlds as game } from '../worlds.js';"
else body="import { ${id}World as w } from '../$id.js'; import { solo } from '../worldkit.js'; export const game = (o) => solo(w, o);"; fi
echo "$body export * as voice from '../voice.js';" > "out/$n.entry.js"
npx esbuild "out/$n.entry.js" --loader:.txt=text --loader:.jpg=dataurl --bundle --minify --format=iife --global-name=TreeLab --outfile="out/$n.js" --log-level=warning || exit 1
cat > "out/$n.html" <<PAGE
<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><style>html,body{margin:0;height:100%;overflow:hidden;background:#0c1438;touch-action:none}#h{position:fixed;inset:0}</style><div id="h"></div>
<script>window.S=[];window.onerror=(m,s,l,c,e)=>S.push(m+(e&&e.stack||'').slice(0,500));window.onunhandledrejection=e=>S.push('rej '+(e.reason&&e.reason.stack||e.reason));for(const k of ['error','warn']){const f=console[k];console[k]=(...a)=>{S.push(k+' '+a.map(q=>q&&q.stack||q).join(' ').slice(0,400));f(...a)}}
for(const q of location.hash.slice(1).split('&')){if(q==='de')window.LANG_OVERRIDE='de';if(q==='en')window.LANG_OVERRIDE='en';if(q==='notch')window.NOTCH=()=>innerWidth>innerHeight?[0,59,21,59]:[59,0,34,0]}</script>
<script src="$n.js"></script><script>window.G=TreeLab.game({host:document.getElementById('h')});</script>
PAGE
echo "out/$n.html"
