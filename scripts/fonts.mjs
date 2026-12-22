// Downloads the two typefaces from Fontshare when they are missing. They are not kept in the repository.
import fs from 'fs';
fs.mkdirSync('src/fonts',{recursive:true});
for(const [file,query] of [['bebas-neue','bebas-neue@400'],['switzer-variable','switzer@1']]){const to=`src/fonts/${file}.woff2`;if(fs.existsSync(to))continue;
 const css=await(await fetch(`https://api.fontshare.com/v2/css?f[]=${query}&display=swap`)).text(),url=css.match(/url\('([^']+\.woff2)'\)/)?.[1];if(!url)throw Error('No font file found for '+file);
 const r=await fetch(url.startsWith('//')?'https:'+url:url);if(!r.ok)throw Error(`${file}: ${r.status}`);fs.writeFileSync(to,Buffer.from(await r.arrayBuffer()));console.log('downloaded',file)}
