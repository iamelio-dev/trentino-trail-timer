import {load,graph,comps} from './graph.mjs';
const show=(t,ways)=>{const N=graph(ways);console.log('\n'+t);for(const c of comps(N).slice(0,9)){let m=0;for(const k of c)for(const d of N.get(k).e.values())m+=d/2;
 console.log(' ',(m/1000).toFixed(1)+'km ends',c.filter(k=>N.get(k).e.size===1).slice(0,8).join(' | '),' junctions',c.filter(k=>N.get(k).e.size>2).length)}};
show('TRT',load('o1.json')[0].members.filter(m=>m.geometry));
const W=load('o3.json');for(const n of ['Floating Island / Mount Tallac Trail','Granite Chief Trail','Shirley Canyon Trail','Marlette Lake Trail','Marlette Flume Trail','Eagle Falls Trail','Ellis Peak Trail'])show(n,W.filter(w=>w.tags.name===n));
show('Rubicon shore',W.filter(w=>w.tags.name==='Rubicon Trail'&&w.geometry[0].lon>-120.16));
