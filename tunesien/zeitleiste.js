/* Gemeinsame Steuerleiste aller Kartenseiten: ein durchgehender Zeitstrahl mit Teilstrichen für Jahre, Monate und (wo Platz ist) Tage.
   Gleiche Datei in ostfront-1941 (originale/, nordafrika/), lage-ost und westfront-1944.
   const leiste = Zeitleiste({tage:[{datum:'JJJJ-MM-TT'},…], wahl:(i,ziehen)=>…, abspielen:true});
   Wahlweise bereit:()=>true/false – Abspielen wartet, bis die aktuelle Karte geladen ist.
   leiste.setze(i)      Stand anzeigen (ruft wahl nicht auf)
   leiste.text(s)       kleine Zeile unter dem Datum
   leiste.zusatz(s)     Anhang am Datum
   leiste.info(s)       kurzer Hinweis, z. B. „lädt …“
   leiste.spiel()       Abspielen an/aus;  leiste.spielt() liefert den Zustand
   Die Höhe der Leiste steht in der CSS-Variablen --leiste-h. */
(function(){
'use strict';
const MON=['Januar','Februar','März','April','Mai','Juni','Juli','August','September','Oktober','November','Dezember'];
const KURZ=['Jan','Feb','Mär','Apr','Mai','Jun','Jul','Aug','Sep','Okt','Nov','Dez'];
const WT=['So','Mo','Di','Mi','Do','Fr','Sa'];
const CSS=`
#zl{position:fixed;left:0;right:0;bottom:0;z-index:20;display:flex;align-items:center;gap:18px;box-sizing:border-box;
  padding:8px max(14px,env(safe-area-inset-right)) max(8px,env(safe-area-inset-bottom)) max(14px,env(safe-area-inset-left));
  background:#1d1d1d;border-top:1px solid #3a3a3a;color:#eee;font:14px/1.25 -apple-system,"Helvetica Neue",Helvetica,Arial,sans-serif;-webkit-user-select:none;user-select:none}
#zl *{box-sizing:border-box}
#zl .kopf{flex:0 0 250px;min-width:0}
#zl .datum{font-size:19px;font-weight:600;white-space:nowrap}
#zl .text{font-size:12px;color:#aaa;height:15px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
#zl .knoepfe{display:flex;gap:6px;margin-top:5px;align-items:center}
#zl button,#zl select{height:36px;margin:0;background:#3a3a3a;color:#eee;border:1px solid #555;border-radius:7px;font:inherit;font-size:15px;cursor:pointer;touch-action:manipulation}
#zl button{min-width:46px;padding:0 10px}
#zl button.aus{opacity:.35;cursor:default}
#zl select{padding:0 4px;font-size:16px}
#zl .strahl{flex:1;min-width:0;position:relative;height:66px;touch-action:none;cursor:pointer}
#zl .ic{width:20px;height:20px;fill:currentColor;display:block;margin:auto;pointer-events:none}
#zl button.s{background:#d9b45a;border-color:#d9b45a;color:#1a1a1a;min-width:56px}
#zl .strahl svg{position:absolute;left:0;top:0;width:100%;height:100%;overflow:visible;display:block}
#zl .bahn{stroke:#3b3a36;stroke-width:8;stroke-linecap:round}
#zl .karten{stroke:#8d8673;stroke-width:8;fill:none}
#zl .st{fill:none;stroke-width:1}
#zl .sj{stroke:#d8d4c8;stroke-width:2}#zl .sm{stroke:#a39e90}#zl .sd{stroke:#6b675d}
#zl text{fill:#c9c4b6;font-size:12px;text-anchor:middle}
#zl text.j{fill:#eee;font-size:14px;font-weight:700}
#zl text.an{fill:#e8c266;font-weight:700}
#zl .griff{position:absolute;left:0;top:1px;width:22px;height:22px;margin-left:-11px;border-radius:50%;background:#d9b45a;border:3px solid #1d1d1d;box-shadow:0 0 0 2px #d9b45a;pointer-events:none}
#zl .blase{position:absolute;bottom:calc(100% + 14px);left:0;padding:6px 12px;border-radius:8px;background:#d9b45a;color:#1a1a1a;font-size:16px;font-weight:700;white-space:nowrap;pointer-events:none;opacity:0;transition:opacity .15s}
#zl .blase.an{opacity:1}
@media (hover:hover){#zl button:not(.aus):hover{background:#4a4a4a}#zl button.s:hover{background:#e8c266}}
@media (max-width:759px),(max-width:999px) and (min-height:500px){
  #zl{flex-direction:column;align-items:stretch;gap:12px;padding-left:max(18px,env(safe-area-inset-left));padding-right:max(18px,env(safe-area-inset-right))}
  #zl .kopf{flex:none;display:grid;grid-template-columns:minmax(0,1fr) auto;column-gap:8px}
  #zl .datum{font-size:16px;align-self:end}
  #zl .knoepfe{grid-column:2;grid-row:1/3;margin:0}
  #zl button{height:44px;min-width:46px;font-size:17px}
  #zl select{display:none}
  #zl .strahl{flex:none}
  #zl .blase{bottom:calc(100% + 72px)}
}
#heim{position:fixed;z-index:15;left:max(10px,env(safe-area-inset-left));top:max(10px,env(safe-area-inset-top));display:flex;align-items:center;height:40px;padding:0 14px;
  background:rgba(24,24,24,.85);border:1px solid rgba(255,255,255,.18);border-radius:9px;color:#eee;text-decoration:none;font:600 14px -apple-system,"Helvetica Neue",Helvetica,Arial,sans-serif;touch-action:manipulation}
`;
const bild=d=>'<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="'+d+'"/></svg>';
const ZURUECK=bild('M15.5 4 7.5 12l8 8 2-2-6-6 6-6z'), VOR=bild('M8.5 4l8 8-8 8-2-2 6-6-6-6z'), PLAY=bild('M7 4v16l13-8z'), PAUSE=bild('M6 4h4.5v16H6zM13.500 4H18v16h-4.500z');
// Seitenzoom auf iPhone/iPad: Safari und Apps ignorieren user-scalable=no und teils touch-action.
// Deshalb bekommt der Browser Berührungen gar nicht erst als Geste; Karte und Zeitstrahl arbeiten mit Zeiger-Ereignissen weiter.
(function(){
  const fest={passive:false}, nah=(e,sel)=>e.target.closest&&e.target.closest(sel);
  ['gesturestart','gesturechange','gestureend'].forEach(t=>document.addEventListener(t,e=>e.preventDefault(),fest)); // Trackpad-Zoom übernimmt die Karte
  document.addEventListener('touchstart',e=>{if(e.touches.length>1||!nah(e,'a,button,select,input,label'))e.preventDefault()},fest);
  document.addEventListener('touchmove',e=>{if(e.touches.length>1||!nah(e,'input'))e.preventDefault()},fest);
  // Knöpfe selbst auslösen, damit schnelles Tippen kein Doppeltipp-Zoom wird
  document.addEventListener('touchend',e=>{
    const b=nah(e,'button,label'); if(!b||!e.cancelable)return;
    e.preventDefault();
    const t=e.changedTouches[0], ziel=document.elementFromPoint(t.clientX,t.clientY);
    if(!e.touches.length&&ziel&&b.contains(ziel))b.click();
  },fest);
  // Notbremse: Ist die Seite trotzdem vergrößert, erst zurücksetzen, sonst die Vergrößerung herausrechnen
  const vv=window.visualViewport, mv=document.querySelector('meta[name=viewport]'); if(!vv||!mv)return;
  const normal=mv.content; let zeit=0, finger=false;
  function rechne(){const b=document.body.style;
    if(vv.scale<1.01){b.transform=b.transformOrigin='';return}
    b.transformOrigin='0 0'; b.transform='translate('+vv.offsetLeft+'px,'+vv.offsetTop+'px) scale('+1/vv.scale+')'}
  function pruefe(){clearTimeout(zeit); if(finger)return; zeit=setTimeout(()=>{
    if(vv.scale<1.01)return rechne();
    mv.content='width=device-width,initial-scale=1,minimum-scale=1,maximum-scale=1,user-scalable=no,viewport-fit=cover';
    zeit=setTimeout(()=>{mv.content=normal; rechne()},120)},60)}
  vv.addEventListener('resize',pruefe); vv.addEventListener('scroll',pruefe);
  document.addEventListener('touchstart',()=>{finger=true},{passive:true,capture:true});
  ['touchend','touchcancel'].forEach(t=>document.addEventListener(t,e=>{finger=e.touches.length>0; if(!finger&&vv.scale>=1.01)pruefe()},{passive:true,capture:true}));
})();
window.Zeitleiste=function(o){
  const T=o.tage.map(t=>{const [y,m,d]=t.datum.split('-').map(Number);return {y,m,d}});
  const st=document.createElement('style'); st.textContent=CSS; document.head.appendChild(st);
  const el=document.createElement('div'); el.id='zl';
  el.innerHTML='<div class="kopf"><div class="datum" aria-live="polite"></div><div class="text"></div><div class="knoepfe">'
    +'<button class="z" title="Vorige Karte (←)" aria-label="Vorige Karte">'+ZURUECK+'</button>'
    +(o.abspielen?'<button class="s" title="Abspielen '+(o.taste||'(Leertaste)')+'" aria-label="Abspielen">'+PLAY+'</button>':'')
    +'<button class="v" title="Nächste Karte (→)" aria-label="Nächste Karte">'+VOR+'</button>'
    +(o.abspielen?'<select title="Tempo beim Abspielen" aria-label="Tempo"><option value="1500">langsam</option><option value="700" selected>normal</option><option value="300">schnell</option></select>':'')
    +'</div></div><div class="strahl"><svg aria-hidden="true"></svg><div class="griff"></div><div class="blase"></div></div>';
  document.body.appendChild(el);
  const q=s=>el.querySelector(s), strahl=q('.strahl'), svg=q('.strahl svg'), griff=q('.griff'), blase=q('.blase');
  let idx=0, zusatz='', hinweis='', text='', spielt=null, breite=0;

  // Zeitachse in Tagen: vom Ersten des ersten bis zum Letzten des letzten Monats
  const tagNr=(y,m,d)=>Date.UTC(y,m-1,d)/864e5, N=T.map(t=>tagNr(t.y,t.m,t.d)), E=T[T.length-1];
  const A=tagNr(T[0].y,T[0].m,1), Z=tagNr(E.y,E.m+1,1);
  const M=[]; for(let y=T[0].y,m=T[0].m;y<E.y||(y===E.y&&m<=E.m);){M.push({y,m,a:tagNr(y,m,1),z:tagNr(y,m+1,1)}); if(++m>12){m=1;y++}}
  const x=n=>(n-A)/(Z-A)*breite;
  const datumText=(t,kurz)=>t.d+'. '+(kurz?KURZ:MON)[t.m-1]+' '+t.y;

  function skala(){
    breite=strahl.clientWidth;
    const jeTag=breite/(Z-A), jeMonat=breite/M.length, r=n=>Math.round(x(n)*10)/10;
    const schritt=[1,2,3,6].find(k=>k*jeMonat>=(k===1?25:30))||12;   // jeden, jeden 2., 3. oder 6. Monat beschriften
    const lang=jeMonat>=82;
    let karten='',sj='',sm='',sd='',tx='';
    for(let i=0;i<N.length;){let k=i; while(k+1<N.length&&N[k+1]-N[k]<=1)k++; karten+='M'+r(N[i])+' 12H'+Math.max(r(N[k]+1),r(N[i])+1); i=k+1}
    M.forEach((q,k)=>{
      const jahr=q.m===1||k===0;
      if(jahr)sj+='M'+r(q.a)+' 20V64'; else sm+='M'+r(q.a)+' 20V32';
      if(jeTag>=4){for(let n=q.a+1;n<q.z;n++){const d=n-q.a+1; sd+='M'+r(n)+' 20V'+(d===10||d===20?28:24)}}
      else if(jeTag>=1)[8,15,22].forEach(d=>{sd+='M'+r(q.a+d-1)+' 20V25'});
      const eng=jeMonat<25&&(q.m===1||q.m===12||k===0||k===M.length-1); // sonst läuft der Name in den Jahresstrich
      if((q.m-1)%schritt===0&&!eng)tx+='<text data-m="'+q.y+'-'+q.m+'" x="'+r((q.a+q.z)/2)+'" y="45">'+(lang?MON:KURZ)[q.m-1]+'</text>';
    });
    sj+='M'+r(Z)+' 20V64';
    [...new Set(M.map(q=>q.y))].forEach(y=>{const j=M.filter(q=>q.y===y); tx+='<text class="j" data-j="'+y+'" x="'+r((j[0].a+j[j.length-1].z)/2)+'" y="63">'+y+'</text>'});
    svg.innerHTML='<line class="bahn" x1="0" x2="'+breite+'" y1="12" y2="12"/><path class="karten" d="'+karten+'"/><path class="st sd" d="'+sd+'"/><path class="st sm" d="'+sm+'"/><path class="st sj" d="'+sj+'"/>'+tx;
  }
  function zeichne(){
    const t=T[idx];
    if(strahl.clientWidth!==breite)skala();
    griff.style.left=x(N[idx]+.5)+'px';
    svg.querySelectorAll('text').forEach(e=>e.classList.toggle('an',e.dataset.m===t.y+'-'+t.m||e.dataset.j===String(t.y)));
    q('.datum').textContent=WT[new Date(t.y,t.m-1,t.d).getDay()]+', '+datumText(t)+zusatz;
    aus(q('.z'),idx===0); aus(q('.v'),idx===T.length-1);
  }
  // Kein echtes disabled: gesperrte Knöpfe melden keine Berührung, iOS würde dort die Seite zoomen
  function aus(b,ja){b.classList.toggle('aus',ja); b.setAttribute('aria-disabled',ja)}
  function zeigeText(){const s=[hinweis,text].filter(Boolean).join(' · '); q('.text').textContent=s; q('.text').title=s}
  function gehe(i,ziehen){i=Math.max(0,Math.min(T.length-1,i)); if(i===idx)return; idx=i; zeichne(); o.wahl(i,!!ziehen)}
  function beiX(px){ // Karte mit dem kleinsten zeitlichen Abstand zur Stelle auf dem Strahl
    const n=A+Math.max(0,Math.min(breite,px))/breite*(Z-A)-.5;
    let b=0; N.forEach((w,i)=>{if(Math.abs(w-n)<Math.abs(N[b]-n))b=i}); return b}
  function zeigeBlase(i){blase.textContent=datumText(T[i],true); blase.classList.add('an');
    const h=blase.offsetWidth/2; blase.style.left=Math.max(0,Math.min(breite-2*h,x(N[i]+.5)-h))+'px'}
  let zug=null;
  const ort=ev=>beiX(ev.clientX-strahl.getBoundingClientRect().left);
  strahl.addEventListener('pointerdown',ev=>{if(ev.button||zug!==null)return; ev.preventDefault(); halt(); zug=ev.pointerId; strahl.setPointerCapture(zug); const i=ort(ev); gehe(i,true); zeigeBlase(i)});
  strahl.addEventListener('pointermove',ev=>{if(zug!==null&&ev.pointerId!==zug)return; if(zug===null&&ev.pointerType!=='mouse')return; const i=ort(ev); if(zug!==null)gehe(i,true); zeigeBlase(i)});
  const ab=ev=>{if(ev.pointerId!==zug)return; zug=null; blase.classList.remove('an')};
  strahl.addEventListener('pointerup',ab); strahl.addEventListener('pointercancel',ab);
  strahl.addEventListener('pointerleave',()=>{if(zug===null)blase.classList.remove('an')});

  function halt(){if(spielt){clearInterval(spielt);spielt=null;knopf()}}
  function knopf(){const b=q('.s'); b.innerHTML=spielt?PAUSE:PLAY; b.setAttribute('aria-label',spielt?'Anhalten':'Abspielen')}
  function spiel(){
    if(spielt)return halt();
    if(idx>=T.length-1)gehe(0);   // am Ende: wieder von vorn
    // Erst weiter, wenn die aktuelle Karte zu sehen ist (höchstens 6 s warten)
    let seit=Date.now();
    spielt=setInterval(()=>{if(o.bereit&&!o.bereit()&&Date.now()-seit<6000)return; seit=Date.now(); gehe(idx+1); if(idx>=T.length-1)halt()},+q('select').value);
    knopf();
  }
  // Pfeile: ein Tipp = eine Karte, gedrückt halten = weiterlaufen
  [['.z',-1],['.v',1]].forEach(([k,r])=>{
    const b=q(k); let t=0, lief=false; const stopp=()=>{clearTimeout(t);t=0};
    const lauf=()=>{lief=true; gehe(idx+r,true); t=setTimeout(lauf,110)};
    b.addEventListener('pointerdown',ev=>{if(ev.button)return; lief=false; stopp(); t=setTimeout(lauf,450)});
    ['pointerup','pointercancel','pointerleave'].forEach(n=>b.addEventListener(n,stopp));
    b.addEventListener('contextmenu',ev=>ev.preventDefault());
    b.onclick=()=>{if(lief){lief=false;return} halt(); gehe(idx+r)};
  });
  if(o.abspielen){q('.s').onclick=spiel; q('select').onchange=ev=>{ev.target.blur(); if(spielt){halt();spiel()}}}
  function masse(){zeichne(); document.documentElement.style.setProperty('--leiste-h',el.offsetHeight+'px')}
  addEventListener('resize',masse); masse();
  return {setze(i){idx=i;zeichne()}, text(s){text=s;zeigeText()}, info(s){hinweis=s;zeigeText()}, zusatz(s){zusatz=s;zeichne()}, spiel, spielt:()=>!!spielt};
};
})();
