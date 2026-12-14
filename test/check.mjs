import { Q1 } from '../dist/q1.js'; import { Q2 } from '../dist/q2.js'; import { Q3 } from '../dist/q3.js';
const Q=[...Q1,...Q2,...Q3]; let bad=0; const pos=[0,0,0,0];
Q.forEach((q,i)=>{ if(!q.c||!q.u||!q.q||!q.t||!q.h||q.a?.length!==4||!(q.ba>=0&&q.ba<4)){console.log('bad',i);bad++}
 q.a.forEach(a=>{if(a.length!==3||typeof a[1]!=='number')console.log('bad a',i)}); pos[q.ba]++;
 const ord=[...q.a].map((a,j)=>[a[1],j]).sort((x,y)=>x[0]-y[0]); });
// BA が最初の回答（一番早い）になっている割合
const early=Q.filter(q=>q.a[q.ba][1]===Math.min(...q.a.map(a=>a[1]))).length;
const longest=Q.filter(q=>q.a[q.ba][2].length===Math.max(...q.a.map(a=>a[2].length))).length;
console.log('count',Q.length,'bad',bad,'ba idx',pos,'earliest',early,'longest',longest);
