// let the title reach the screen before the heavy work starts (a hidden tab draws nothing, so do not wait for long)
const painted=()=>new Promise(r=>{requestAnimationFrame(()=>requestAnimationFrame(r));setTimeout(r,250)});
const say=t=>{const f=document.getElementById('fail');if(t)f.textContent=t;f.hidden=false;document.getElementById('app').classList.remove('intro')};
if(!document.createElement('canvas').getContext('webgl2'))say();else painted().then(()=>import('./main.js')).catch(e=>{console.error(e);say("The map didn't load. Check your connection, then reload the page.")});
