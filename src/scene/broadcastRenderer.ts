// V5 composition and signal effects, ported from the approved source.
export type BroadcastPlate = 'new' | 'mouth' | 'sheet' | 'abstract' | 'room' | 'national' | 'hra' | 'title';
export type BroadcastCut = readonly [at: number, shot: number, label: string];
export type BroadcastLine = { id: string; start: number; speech_end: number; line: string };
export type CaptionSplit = readonly [at: number, startsWith: string];

function context(canvas: HTMLCanvasElement): CanvasRenderingContext2D {
 const result = canvas.getContext('2d');
 if (!result) throw new Error('Broadcast requires a 2D canvas');
 return result;
}
export function createBroadcastRenderer(screenCanvas: HTMLCanvasElement, img: Record<BroadcastPlate, HTMLImageElement>, {
 cuts, duration, titleAt, titleFadeAt, blackAt,
}: { cuts: readonly BroadcastCut[]; duration: number; titleAt: number; titleFadeAt: number; blackAt: number }) {
 screenCanvas.width=1672;screenCanvas.height=941;
 function make(w: number, h: number){let c=document.createElement('canvas');c.width=w;c.height=h;return c}
const clamp=(x: number)=>Math.max(0,Math.min(1,x)),fade=(x: number)=>clamp(x)**2*(3-2*clamp(x)),W=1672,H=941;
const out=context(screenCanvas),b=make(1200,900),g=context(b),grain=make(400,315),ng=context(grain),noise=ng.createImageData(400,315);
for(let i=0;i<noise.data.length;i+=4){let v=Math.random()*255;noise.data.set([v,v,v,255],i)}ng.putImageData(noise,0,0)
const sheet: Partial<Record<BroadcastPlate, readonly [number, number, number]>> = {new:[4,4,9],mouth:[2,2,6],sheet:[3,3,6],abstract:[4,3,5]};
function plate(key: BroadcastPlate,id=0,z=1,x=.5,y=.5){
 let im=img[key], [cols,rows,border]=sheet[key]||[1,1,0],w=im.width/cols,h=im.height/rows,sw=w-2*border,sh=h-2*border;
 let sc=Math.max(800/sw,600/sh)*z,ww=800/sc,hh=600/sc;
 g.drawImage(im,id%cols*w+border+(sw-ww)*x,Math.floor(id/cols)*h+border+(sh-hh)*y,ww,hh,0,0,800,600)
}
function cover(ctx: CanvasRenderingContext2D, color: string | CanvasGradient,x=0,y=0,w=800,h=630){ctx.fillStyle=color;ctx.fillRect(x,y,w,h)}
function card(key: BroadcastPlate, label: string){
 let c=g.createRadialGradient(410,310,50,410,310,520);c.addColorStop(0,'#b9c5b5');c.addColorStop(1,'#64756c');cover(g,c)
 g.globalAlpha=.15;g.drawImage(grain,0,0,800,630);g.globalAlpha=1;
 for(let i of [0,6]){cover(g,'#334439',70,100+i,660,2);cover(g,'#334439',70,518+i,660,2)}
 g.drawImage(img[key],273,139,254,258);g.fillStyle='#1a271f';g.textAlign='center';g.font='bold 28px serif';g.fillText(label,400,463,615)
}
const signalCopy=make(1200,900),signalCtx=context(signalCopy);
const cueFX: readonly (readonly [number, number, number, 'roll' | 'tear' | 'ghost' | 'loss'])[] = [
 [5.31,.28,.32,'roll'],[13.85,.39,.40,'tear'],[21.19,.28,.37,'tear'],
 [25.42,.42,.50,'ghost'],[29.45,.34,.42,'roll'],[32.75,.42,.56,'ghost'],
 [37.32,.40,.48,'tear'],[47.02,.28,.43,'roll'],[50.46,.52,.59,'tear'],
 [65.77,.38,.48,'roll'],[76.65,.28,.40,'ghost'],[82.97,.58,.77,'tear'],
 [86.57,.34,.53,'roll'],[92.14,.26,.53,'tear'],[93.73,.28,.62,'ghost'],
 [96.67,1.37,.83,'loss']
];
function corrupt(t: number){
 if(t<.48||t>=titleAt)return;
 const f=fade((t-19)/75),cue=cueFX.find(([a,d])=>t>=a&&t<a+d);
 // Quiet moving grain and a slow variation in signal luminance.
 g.save();g.setTransform(1,0,0,1,0,0);
 if(cue){
   const[a,d,s,kind]=cue,v=(t-a)/d,amt=s*fade(v/.12)*fade((1-v)/.3);
   signalCtx.clearRect(0,0,1200,900);signalCtx.drawImage(b,0,0);
   if(kind==='ghost'){
     g.globalAlpha=.25*amt;
     g.drawImage(signalCopy,12+Math.sin(v*5)*22,0,1200,900);g.globalAlpha=1;
     let y=180+Math.sin(v*2.5)*180;
     g.drawImage(signalCopy,0,y,1200,110,-34*amt,y,1200,110);
   }
   if(kind==='tear'||kind==='loss'){
     for(let j=0;j<9;j++){
       let y=Math.floor((j*137+a*53)%845),h=12+(j*23%61),
       dx=(Math.sin(j*8.3+v*8)*66+Math.cos(v*11)*18)*amt;
       g.drawImage(signalCopy,0,y,1200,h,dx,y,1200,h);
       if(j%3===0){g.globalAlpha=.26*amt;cover(g,'#020808',0,y,1200,2);g.globalAlpha=1;}
     }
   }
   if(kind==='roll'||kind==='loss'){
     const y=70+(740*v);
     let shadow=g.createLinearGradient(0,y-80,0,y+100);
     shadow.addColorStop(0,'#02050600');shadow.addColorStop(.48,'rgba(1,4,5,'+(.65*amt)+')');shadow.addColorStop(1,'#02050600');
     cover(g,shadow,0,y-80,1200,180);
     g.globalAlpha=.35*amt;g.drawImage(grain,0,90,400,75,0,y,1200,12+22*amt);g.globalAlpha=1;
   }
   if(kind==='loss'){
     g.globalAlpha=.40*amt;cover(g,'#020607',0,0,1200,900);g.globalAlpha=1;
     g.globalAlpha=.24*amt;g.drawImage(grain,0,0,400,315,0,0,1200,900);g.globalAlpha=1;
   }
 }
 // A slight brightness drift keeps the CRT alive between disruptions.
 cover(g,'rgba(2,6,7,'+(.022+(.02+.033*f)*(.5+.5*Math.sin(t*1.7)))+')',0,0,1200,900);
 g.globalAlpha=.022+f*.033;
 const off=Math.floor(t*11)%315;
 g.drawImage(grain,0,off,400,315-off,0,0,1200,900*(315-off)/315);
 if(off)g.drawImage(grain,0,0,400,off,0,900*(315-off)/315,1200,900*off/315);
 g.restore();
}

function render(t: number, reduce=false){
 const next = cuts.findIndex(([at]) => at > t);
 const k = next === -1 ? cuts.length - 1 : Math.max(0, next - 1);
 const [at, i] = cuts[k];
 const u = t - at;
 const p = reduce ? .5 : fade(u / ((cuts[k + 1]?.[0] ?? 107) - at));
 g.setTransform(1.5,0,0,1.5,0,0);
 const clear=fade((t-99.55)/3.25),title=t>=titleAt;
 cover(out,'black',0,0,W,H);
 if(t<blackAt){
 cover(g,'#050607');
 switch(i){
 case 0: if(t>.18){let h=reduce?600:Math.max(4,600*fade((t-.19)/.29));g.drawImage(grain,0,0,400,315,0,(600-h)/2,800,h);cover(g,'#accad64d',0,(600-h)/2,800,h)}break;
 case 1:g.translate(0,-36);card('national','NATIONAL ADMINISTRATION');break;
 case 2:g.translate(0,-36);card('hra','DEPARTMENT OF HUMAN RECOGNITION');break;
 case 3:plate('sheet',5,1.17,p,.44);break;
 case 33:plate('new',0,1+.05*p);break;
 case 4:plate('new',1);break;
 case 5:plate('new',2);break;
 case 6:plate('new',3);break;
 case 7:plate('abstract',0,1,.5,.42);break;
 case 8:plate('sheet',3,1.12,.5,.74);break;
 case 9:plate('sheet',4);break;
 case 10:plate('sheet',3,1.46,.52,.07);break;
 case 11:plate('new',4,1.17,p,.5);break;
 case 12:plate('new',5);break;
 case 13:plate('sheet',0,1.11,.48,p);break;
 case 34:case 14:{
 const f=reduce?0:fade((t-46.75)/.95);plate('new',8,1+.34*f,.92,.35);
 if(i===14){g.globalAlpha=reduce?1:fade(u/.35);g.translate(554,380);g.rotate(-.04);cover(g,'#c3b393',-153,-36,306,72);g.strokeStyle='#5a2e21';g.lineWidth=3;g.strokeRect(-147,-30,294,60);g.fillStyle='#592b1d';g.font='bold 31px monospace';g.textAlign='center';g.fillText('12 MONTHS',0,10);g.setTransform(1.5,0,0,1.5,0,0);g.globalAlpha=1}break}
 case 15:plate('new',6,1+.055*p);break;
 case 16:plate('new',7);break;
 case 17:plate('sheet',6,1+.075*p,.76,.45);break;
 case 18:plate('sheet',7,1.13,.47,p);break;
 case 19:plate('new',9);break;
 case 20:plate('room',0,1+.13*p,.6,.99);break;
 case 21:plate('new',11);break;
 case 22:plate('new',12);break;
 case 23:plate('new',13);break;
 case 24:plate('new',14,1.49-.49*p,1,.95);break;
 case 25:plate('sheet',1);break;
 case 26:plate('new',15);break;
 case 27:plate('mouth',reduce?0:u<.05?0:u<.17?1:u<.29?2:u<.45?3:u<.56?0:u<.7?2:u<.82?1:u<1.05?3:0);break;
 }
 g.setTransform(1.5,0,0,1.5,0,0);
 if(!title){
 g.globalAlpha=.088;g.drawImage(grain,0,0,800,630);g.globalAlpha=1;
 cover(g,'#5d91a315')
 }

 if(!reduce)corrupt(t);
 out.save();out.translate(W/2,H/2);
 const scale=H/900;out.scale(scale,scale);out.translate(-600,-450);
 out.beginPath();out.moveTo(82,19);
 out.bezierCurveTo(340,-6,860,-6,1118,19);
 out.bezierCurveTo(1164,24,1179,40,1184,90);
 out.bezierCurveTo(1205,293,1205,607,1184,810);
 out.bezierCurveTo(1179,860,1164,876,1118,881);
 out.bezierCurveTo(860,906,340,906,82,881);
 out.bezierCurveTo(36,876,21,860,16,810);
 out.bezierCurveTo(-5,607,-5,293,16,90);
 out.bezierCurveTo(21,40,36,24,82,19);out.closePath();out.clip();
 out.globalAlpha=1-clear;out.drawImage(b,0,0);out.globalAlpha=1;
 if(title){
 let w=730+(reduce?0:44*clear);out.globalAlpha=1-fade((t-titleFadeAt)/1.2);out.drawImage(img.title,600-w/2,450-w*.09855,w,w*.1971);out.globalAlpha=1
 }
 out.globalAlpha=(1-clear)*.115;for(let j=0;j<900;j+=4)cover(out,'black',0,j,1200,1.25);
 out.globalAlpha=1-clear;out.translate(600,450);out.scale(1,.75);
 let vig=out.createRadialGradient(0,0,285,0,0,762);vig.addColorStop(0,'#0000');vig.addColorStop(.65,'#02090c36');vig.addColorStop(1,'#000b');cover(out,vig,-600,-600,1200,1200);
 out.restore();
 }
 return k
}


 return { render(t: number, reducedMotion=false){return render(Math.max(0,Math.min(duration - .001,t)),reducedMotion)} };
}
export function broadcastCaption(t: number, lines: readonly BroadcastLine[], splits: Record<string, CaptionSplit>) {
 const line=lines.find(l=>l.start<=t&&t<l.speech_end+.15);
 let text=line?.line||'';
 const cue=line && splits[line.id];
 if(cue){const pos=text.indexOf(cue[1]);text=t<cue[0]?text.slice(0,pos).trim():text.slice(pos)}
 return text;
}
