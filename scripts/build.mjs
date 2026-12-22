// dist/site: hostable, loads terrain piece by piece.  dist/index.html: everything in one file.
import {build} from 'esbuild';import fs from 'fs';
const r=await build({entryPoints:['src/boot.js'],bundle:true,minify:true,write:false,format:'esm',target:'es2022'});
const font=f=>fs.readFileSync(`src/fonts/${f}.woff2`).toString('base64'),js=r.outputFiles[0].text.replaceAll('</script','<\\/script');
const page=d=>fs.readFileSync('src/index.html','utf8').replace('/*CSS*/',()=>fs.readFileSync('src/style.css','utf8').replace('BEBAS)',()=>font('bebas-neue')+')').replace('SWITZER)',()=>font('switzer-variable')+')')).replace('<!--DATA-->',()=>d).replace('/*JS*/',()=>js);
const index=fs.readFileSync('data/all/index.json','utf8'),blocks=JSON.parse(fs.readFileSync('data/all/chunks.json'));
fs.mkdirSync('dist/site/data/t',{recursive:true});fs.writeFileSync('dist/site/index.html',page(''));fs.writeFileSync('dist/site/data/index.json',index);for(const k in blocks)fs.writeFileSync(`dist/site/data/t/${k}.bin`,Buffer.from(blocks[k],'base64'));
const one=page(`<script type="application/json" id="data">${`{"index":${index},"blocks":${JSON.stringify(blocks)}}`.replaceAll('<','\\u003c')}</script>`);fs.writeFileSync('dist/index.html',one);
console.log('single file',(one.length/1e6).toFixed(1)+'MB, blocks',Object.keys(blocks).length);
