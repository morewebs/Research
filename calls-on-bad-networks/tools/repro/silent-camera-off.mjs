// A stream with sound and a video track that never starts: does a <video> element play the sound? Does an <audio> element?
import { createRequire } from 'module';
import http from 'http';
const require = createRequire(import.meta.url);
const pw = require(process.argv[2] || 'playwright-core');
const srv = http.createServer((q,r)=>{r.setHeader('content-type','text/html');r.end('<!doctype html><body>x</body>')}).listen(5341,'127.0.0.1');
async function run(name, args, opt){
  const b = await pw.chromium.launch({executablePath:process.env.CHROME || 'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true,args:['--mute-audio','--use-fake-device-for-media-stream','--use-fake-ui-for-media-stream',...args],ignoreDefaultArgs:['--autoplay-policy=no-user-gesture-required']});
  try{
    const p = await (await b.newContext()).newPage(); await p.goto('http://127.0.0.1:5341/');
    const r = await p.evaluate(async (opt)=>{
      const wait=ms=>new Promise(r=>setTimeout(r,ms));
      const A=new RTCPeerConnection(),B=new RTCPeerConnection();
      A.onicecandidate=e=>e.candidate&&B.addIceCandidate(e.candidate);B.onicecandidate=e=>e.candidate&&A.addIceCandidate(e.candidate);
      const at=A.addTransceiver('audio',{direction:'sendonly'}); const vt=opt.videoTrack?A.addTransceiver('video',{direction:'sendonly'}):null;
      // synthetic tone: needs no mic permission, so no permission-based autoplay exemption
      const s=await (async()=>{ if(opt.mic) return navigator.mediaDevices.getUserMedia({audio:true}); const pc=null; const c=new AudioContext(); const o=c.createOscillator(); const d=c.createMediaStreamDestination(); o.connect(d); o.start(); return d.stream; })();
      await at.sender.replaceTrack(s.getAudioTracks()[0]);
      const ms=new MediaStream(); B.ontrack=e=>ms.addTrack(e.track);
      await A.setLocalDescription(await A.createOffer()); await B.setRemoteDescription(A.localDescription);
      await B.setLocalDescription(await B.createAnswer()); await A.setRemoteDescription(B.localDescription);
      for(let i=0;i<50&&B.connectionState!=='connected';i++) await wait(100);
      const mk=(tag,stream)=>{const e=document.createElement(tag);e.autoplay=true;e.playsInline=true;document.body.append(e);e.srcObject=stream;const o={el:e,play:'pending'};e.play().then(()=>o.play='ok',x=>o.play=x.name);return o};
      const v=mk('video',ms), a=mk('audio',new MediaStream(ms.getAudioTracks()));
      await wait(6000);
      const st=o=>({play:o.play,paused:o.el.paused,ready:o.el.readyState,time:+o.el.currentTime.toFixed(2)});
      let bytes=0;(await B.getStats()).forEach(x=>{if(x.type==='inbound-rtp'&&x.kind==='audio')bytes=x.bytesReceived});
      return {pc:B.connectionState,tracks:ms.getTracks().map(t=>t.kind+(t.muted?':muted':'')),audioBytes:bytes,videoEl:st(v),audioEl:st(a)};
    },opt);
    return name+' '+JSON.stringify(r);
  } catch(e){return name+' ERROR '+e.message.split('\n')[0]} finally{await b.close()}
}
const free='--autoplay-policy=no-user-gesture-required', strict='--autoplay-policy=document-user-activation-required';
console.log((await Promise.all([
 run('camera off, sound allowed   ',[free],{videoTrack:true,mic:true}),
 run('audio only, sound allowed   ',[free],{videoTrack:false,mic:true}),
 run('camera off, strict, mic on  ',[strict],{videoTrack:true,mic:true}),
 run('camera off, strict, no mic  ',[strict],{videoTrack:true,mic:false}),
])).join('\n')); srv.close();
