// Trennt die Tinte einer Kachel vom Papier (für die Geländeansicht). Läuft als Worker, notfalls auch in der Seite.
// Ergebnis: Einheiten voll deckend mit schmalem hellem Saum, Gewässer blau hervorgehoben, Straßen und Geländestriche
// zurückhaltend, Papier durchsichtig. orte=false zeigt nur die Einheiten. wachs = Strichreichweite (kleiner in Übersichten).
function tinte(id,orte,wachs){
  const w=id.width,h=id.height,D=id.data,N=w*h,B=32,nx=Math.ceil(w/B),ny=Math.ceil(h/B),P=new Float32Array(nx*ny*3),hi=new Uint16Array(256);
  // Papierton: helles Quantil je Block, dazwischen weich verlaufend (gleicht Schatten und Wölbung aus)
  for(let k=0;k<3;k++)for(let j=0;j<ny;j++)for(let i=0;i<nx;i++){
    hi.fill(0);let n=0;const x1=Math.min(w,(i+1)*B),y1=Math.min(h,(j+1)*B);
    for(let y=j*B;y<y1;y+=2)for(let x=i*B;x<x1;x+=2){hi[D[(y*w+x)*4+k]]++;n++}
    let s=0,v=255;while(v>0&&(s+=hi[v])<n*.2)v--;P[(j*nx+i)*3+k]=Math.max(v,k===2?90:110)}
  // Kern der Lagetinte (1 rot, 2 blau, 3 grün, 4 schwarz) suchen und wachsen lassen, damit dünne Striche nicht zerreißen
  let nah=new Uint8Array(N);
  for(let q=0,i=0;i<N;i++,q+=4){const R=D[q],G=D[q+1],b=D[q+2];
    if(R<95&&G<95&&b<95)nah[i]=4;else if(R-G>70&&G<120&&R-b>50)nah[i]=1;else if(b-R>20&&G<118&&R<112&&b-G>G-R)nah[i]=2;else if(G-R>25&&R<105&&G-b>5)nah[i]=3}
  for(const [n,m,sx,sy] of[[h,w,1,w],[w,h,w,1]]){const o=nah.slice();
    for(let a=0;a<n;a++)for(let c=0;c<m;c++){const i=a*sy+c*sx,f=nah[i];if(f)for(let e=-wachs;e<=wachs;e++)if(c+e>=0&&c+e<m&&!o[i+e*sx])o[i+e*sx]=f}
    nah=o}
  const st=(a,b,x)=>{x=(x-a)/(b-a);x=x<0?0:x>1?1:x;return x*x*(3-2*x)},saum=new Float32Array(N),ein=new Uint8Array(N);
  for(let y=0,i=0;y<h;y++){
    let v=Math.max(0,Math.min(ny-1,(y+.5)/B-.5));const j=v|0,j1=Math.min(ny-1,j+1);v-=j;
    for(let x=0;x<w;x++,i++){
      let u=Math.max(0,Math.min(nx-1,(x+.5)/B-.5));const k=u|0,k1=Math.min(nx-1,k+1);u-=k;
      const q=i*4,a0=(j*nx+k)*3,a1=(j*nx+k1)*3,b0=(j1*nx+k)*3,b1=(j1*nx+k1)*3,m=c=>(P[a0+c]*(1-u)+P[a1+c]*u)*(1-v)+(P[b0+c]*(1-u)+P[b1+c]*u)*v;
      const p0=m(0),p1=m(1),p2=m(2),R=D[q],G=D[q+1],b=D[q+2],r=R/p0,g=G/p1,bb=b/p2,d=1-Math.min(r,g),f=nah[i];
      const e=f&&d>.13&&(f===1?R-G>38&&G<165&&(G-b<32||G<110):f===2?b-R>8&&R<175&&b-G>(G-R)*.6:f===3?G-R>12&&R<165:Math.max(R,G,b)-Math.min(R,G,b)<45&&Math.max(R,G,b)<150);
      let a=st(.10,.42,d);
      if(e){a=Math.max(a,st(.13,.45,d));saum[i]=1;ein[i]=1}
      else{
        if(!orte){D[q+3]=0;continue}
        if(bb-r>.045&&g-r>.02&&g-r>(bb-g)*.7){a=st(.08,.38,d)*.9;if(a<.03){D[q+3]=0;continue}D[q]=20;D[q+1]=108;D[q+2]=200;D[q+3]=a*255;continue}
        const stark=st(.42,.62,d);a=stark+(1-stark)*a*(1-.45*st(.05,.22,r-bb));
      }
      if(a<.03){D[q+3]=0;continue}
      D[q]=Math.max(0,Math.min(255,(R-(1-a)*p0)/a));D[q+1]=Math.max(0,Math.min(255,(G-(1-a)*p1)/a));D[q+2]=Math.max(0,Math.min(255,(b-(1-a)*p2)/a));D[q+3]=a*255;
    }}
  // heller Saum unter den Einheiten, hält sie von Flüssen und dunklem Gebirge frei
  const R=wachs>=4?3:wachs>=2?2:1,t=new Float32Array(N);
  for(const [von,nach,n,m,sx,sy] of[[saum,t,h,w,1,w],[t,saum,w,h,w,1]])for(let a=0;a<n;a++){let s=0;const z=a*sy;
    for(let c=-R;c<m;c++){if(c+R<m)s+=von[z+(c+R)*sx];if(c-R-1>=0)s-=von[z+(c-R-1)*sx];if(c>=0)nach[z+c*sx]=s/(2*R+1)}}
  for(let i=0,q=0;i<N;i++,q+=4){const s=Math.min(1,saum[i]*2.6)*.82;if(s<.02)continue;
    const a=D[q+3]/255,al=ein[i]?a:a*(1-s*.75),o=al+s*(1-al);
    D[q]=(D[q]*al+255*s*(1-al))/o;D[q+1]=(D[q+1]*al+251*s*(1-al))/o;D[q+2]=(D[q+2]*al+238*s*(1-al))/o;D[q+3]=o*255}
  return id}
if(typeof document==='undefined')onmessage=async ev=>{const {nr,url,orte,wachs}=ev.data;
  try{const a=await fetch(url);if(!a.ok)throw 0;const bm=await createImageBitmap(await a.blob()),c=new OffscreenCanvas(bm.width,bm.height),g=c.getContext('2d',{willReadFrequently:true});
    g.drawImage(bm,0,0);const id=tinte(g.getImageData(0,0,bm.width,bm.height),orte,wachs);postMessage({nr,id},[id.data.buffer])}
  catch(e){postMessage({nr,fehler:1})}};
