// independent check of the Windows <-> WSL link: 1 packet every 20 ms, log anything late or lost
import dgram from 'node:dgram';import os from 'node:os';import fs from 'node:fs';
const [ip,secs,out]=process.argv.slice(2);const s=dgram.createSocket('udp4');const w=new Map();let n=0,worst=0,late=0,timer=performance.now();const L=[];
s.on('message',(b)=>{const k=b.readUInt32BE(0);const t=w.get(k);if(t===undefined)return;w.delete(k);const r=performance.now()-t;if(r>60){late++;L.push(`${Date.now()%1e6} rtt ${r|0}`);}worst=Math.max(worst,r);});
let cpu=os.cpus();setInterval(()=>{const c=os.cpus();let i=0,t=0;c.forEach((x,k)=>{for(const m in x.times){const d=x.times[m]-cpu[k].times[m];t+=d;if(m==='idle')i+=d;}});cpu=c;const p=100-100*i/t;if(p>75)L.push(`${Date.now()%1e6} cpu ${p|0}%`);},500);
setInterval(()=>{const g=performance.now()-timer;timer=performance.now();if(g>150)L.push(`${Date.now()%1e6} windows-timer-gap ${g|0}`);const b=Buffer.alloc(200);b.writeUInt32BE(++n);w.set(n,performance.now());s.send(b,5999,ip);},20);
setInterval(()=>fs.writeFileSync(out,L.join('\n')+'\n'),3000);setTimeout(()=>{const lost=[...w.values()].filter(t=>performance.now()-t>3000).length;fs.writeFileSync(out,L.join('\n')+`\nsent ${n} lost ${lost} late ${late} worst ${worst|0} ms\n`);process.exit();},secs*1000);
