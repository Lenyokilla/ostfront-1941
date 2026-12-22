/* Gemeinsame Steuerleiste aller Kartenseiten: Jahre, Monate und Tage als anklickbare und ziehbare Zeilen.
   Gleiche Datei in ostfront-1941 (originale/, nordafrika/), lage-ost und westfront-1944.
   const leiste = Zeitleiste({tage:[{datum:'JJJJ-MM-TT'},…], wahl:(i,ziehen)=>…, abspielen:true});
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
#zl button:disabled{opacity:.35;cursor:default}
#zl select{padding:0 4px;font-size:13px}
#zl .zeilen{flex:1;min-width:0;display:flex;flex-direction:column;gap:3px}
#zl .zeile{display:flex;gap:2px;touch-action:none;cursor:pointer}
#zl .zeile>div{flex:1 1 0;min-width:0;display:flex;align-items:center;justify-content:center;border-radius:4px;background:#34332f;color:#d8d4c8;white-space:nowrap}
#zl .jahre>div{height:24px;font-size:13px;font-weight:600;background:#2a2926;color:#a9a495}
#zl .monate>div{height:30px;font-size:12px}
#zl .monate>div.neu{margin-left:4px}
#zl .tage{gap:1px}
#zl .tage>div{height:30px;font-size:11px;border-radius:3px;background:#4a4840}
#zl .zeile>div.leer{background:#262624;color:#6d6a61}
#zl .jahre>div.an{background:#5b4d29;color:#fff}
#zl .monate>div.an,#zl .tage>div.an{background:#d9b45a;color:#1a1a1a;font-weight:700}
@media (hover:hover){#zl button:not(:disabled):hover{background:#4a4a4a}#zl .zeile>div:not(.an):not(.leer):hover{background:#66625a;color:#fff}}
@media (max-width:759px){
  #zl{flex-direction:column;align-items:stretch;gap:7px;padding-left:max(8px,env(safe-area-inset-left));padding-right:max(8px,env(safe-area-inset-right))}
  #zl .kopf{flex:none;display:grid;grid-template-columns:minmax(0,1fr) auto;column-gap:8px}
  #zl .datum{font-size:16px;align-self:end}
  #zl .knoepfe{grid-column:2;grid-row:1/3;margin:0}
  #zl button{height:44px;min-width:46px;font-size:17px}
  #zl select{display:none}
  #zl .zeilen{flex:none}
  #zl .jahre.wahl>div{height:30px}
  #zl .monate>div,#zl .tage>div{height:34px}
}
#heim{position:fixed;z-index:15;left:max(10px,env(safe-area-inset-left));top:max(10px,env(safe-area-inset-top));display:flex;align-items:center;height:40px;padding:0 14px;
  background:rgba(24,24,24,.85);border:1px solid rgba(255,255,255,.18);border-radius:9px;color:#eee;text-decoration:none;font:600 14px -apple-system,"Helvetica Neue",Helvetica,Arial,sans-serif;touch-action:manipulation}
`;
window.Zeitleiste=function(o){
  const T=o.tage.map(t=>{const [y,m,d]=t.datum.split('-').map(Number);return {y,m,d}});
  const st=document.createElement('style'); st.textContent=CSS; document.head.appendChild(st);
  const el=document.createElement('div'); el.id='zl';
  el.innerHTML='<div class="kopf"><div class="datum" aria-live="polite"></div><div class="text"></div><div class="knoepfe">'
    +'<button class="z" title="Vorige Karte (←)" aria-label="Vorige Karte">◀\uFE0E</button>'
    +(o.abspielen?'<button class="s" title="Abspielen (Leertaste)" aria-label="Abspielen">Start</button>':'')
    +'<button class="v" title="Nächste Karte (→)" aria-label="Nächste Karte">▶\uFE0E</button>'
    +(o.abspielen?'<select title="Tempo beim Abspielen" aria-label="Tempo"><option value="1500">langsam</option><option value="700" selected>normal</option><option value="300">schnell</option></select>':'')
    +'</div></div><div class="zeilen"><div class="zeile jahre"></div><div class="zeile monate"></div><div class="zeile tage"></div></div>';
  document.body.appendChild(el);
  const q=s=>el.querySelector(s), jahre=q('.jahre'), monate=q('.monate'), tage=q('.tage');
  let idx=0, zusatz='', hinweis='', text='', spielt=null, bau='';

  // Alle Monate zwischen erster und letzter Karte, auch die ohne Karten
  const M=[]; {let y=T[0].y,m=T[0].m; const e=T[T.length-1]; while(y<e.y||(y===e.y&&m<=e.m)){M.push({y,m,i:[]}); if(++m>12){m=1;y++}}}
  const mi=t=>(t.y-M[0].y)*12+t.m-M[0].m;
  T.forEach((t,i)=>M[mi(t)].i.push(i));
  const J=[...new Set(M.map(x=>x.y))];

  function zelle(zeile,txt,kl,titel){const d=document.createElement('div'); d.textContent=txt; if(kl)d.className=kl; if(titel)d.title=titel; zeile.appendChild(d); return d}
  let sicht=[], tagZahl=0;  // sichtbare Monate; Tage im angezeigten Monat
  function zeichne(){
    const t=T[idx], breite=monate.clientWidth, alle=breite/M.length>=24;
    // Passen nicht alle Monate nebeneinander, zeigt die Monatszeile nur das gewählte Jahr
    const neu=[alle,alle||t.y,t.y,t.m,breite].join();
    if(neu!==bau){
      bau=neu;
      sicht=alle?M:Array.from({length:12},(_,k)=>M.find(x=>x.y===t.y&&x.m===k+1)||{y:t.y,m:k+1,i:[]});
      jahre.textContent=''; jahre.classList.toggle('wahl',!alle);
      J.forEach(y=>{const d=zelle(jahre,y,y===t.y?'an':''); if(alle)d.style.flexGrow=M.filter(x=>x.y===y).length});
      monate.textContent='';
      sicht.forEach((x,k)=>{const d=zelle(monate,breite/sicht.length>=78?MON[x.m-1]:KURZ[x.m-1],(x.i.length?'':'leer ')+(x.y===t.y&&x.m===t.m?'an':''),MON[x.m-1]+' '+x.y+(x.i.length?'':' (keine Karten)')); if(alle&&k&&x.m===1)d.classList.add('neu')});
      tagZahl=new Date(t.y,t.m,0).getDate(); tage.textContent='';
      const da=new Set(M[mi(t)].i.map(i=>T[i].d));
      for(let d=1;d<=tagZahl;d++) zelle(tage,'',da.has(d)?'':'leer',d+'. '+MON[t.m-1]+' '+t.y+(da.has(d)?'':' (keine Karte)'));
    }
    const eng=breite/tagZahl<18;
    [...tage.children].forEach((c,k)=>{const d=k+1; c.classList.toggle('an',d===t.d);
      c.textContent=!eng||d===t.d||((d===1||d%5===0)&&Math.abs(d-t.d)>1&&d<31)?d:''});
    q('.datum').textContent=WT[new Date(t.y,t.m-1,t.d).getDay()]+', '+t.d+'. '+MON[t.m-1]+' '+t.y+zusatz;
    q('.z').disabled=idx===0; q('.v').disabled=idx===T.length-1;
  }
  function zeigeText(){const s=[hinweis,text].filter(Boolean).join(' · '); q('.text').textContent=s; q('.text').title=s}
  function gehe(i,ziehen){i=Math.max(0,Math.min(T.length-1,i)); if(i===idx)return; idx=i; zeichne(); o.wahl(i,!!ziehen)}
  function naechste(ziel){ // Karte mit dem kleinsten zeitlichen Abstand
    const w=t=>Date.UTC(t.y,t.m-1,t.d), z=w(ziel); let b=0; T.forEach((t,i)=>{if(Math.abs(w(t)-z)<Math.abs(w(T[b])-z))b=i}); return b}
  function monat(x){const t=T[idx]; if(x.y===t.y&&x.m===t.m)return idx; return x.i.length?x.i[0]:naechste({y:x.y,m:x.m,d:15})}

  function ziehbar(zeile,f){
    let id=null;
    const treffer=ev=>{const c=[...zeile.children]; let k=c.findIndex(e=>ev.clientX<e.getBoundingClientRect().right+1); return k<0?c.length-1:k};
    zeile.addEventListener('pointerdown',ev=>{if(ev.button||id!==null)return; ev.preventDefault(); halt(); id=ev.pointerId; zeile.setPointerCapture(id); f(treffer(ev),false)});
    zeile.addEventListener('pointermove',ev=>{if(ev.pointerId===id)f(treffer(ev),true)});
    ['pointerup','pointercancel'].forEach(n=>zeile.addEventListener(n,ev=>{if(ev.pointerId===id)id=null}));
  }
  ziehbar(jahre,(k,z)=>{const y=J[k], t=T[idx]; if(y===t.y)return;
    const x=M.find(x=>x.y===y&&x.m===t.m); gehe(x?monat(x):naechste({y,m:t.m,d:15}),z)});
  ziehbar(monate,(k,z)=>gehe(monat(sicht[k]),z));
  ziehbar(tage,(k,z)=>{const t=T[idx], im=M[mi(t)].i;
    const gleich=im.filter(i=>T[i].d===k+1);
    if(t.d===k+1){ if(!z&&gleich.length>1)gehe(gleich[(gleich.indexOf(idx)+1)%gleich.length]); return } // mehrere Karten am selben Tag: durchblättern
    gehe(gleich.length?gleich[0]:im.reduce((b,i)=>Math.abs(T[i].d-k-1)<Math.abs(T[b].d-k-1)?i:b,im[0]),z)});

  function halt(){if(spielt){clearInterval(spielt);spielt=null;q('.s').textContent='Start'}}
  function spiel(){
    if(spielt)return halt();
    if(idx>=T.length-1)return;
    q('.s').textContent='Stopp';
    spielt=setInterval(()=>{gehe(idx+1); if(idx>=T.length-1)halt()},+q('select').value);
  }
  q('.z').onclick=()=>{halt();gehe(idx-1)}; q('.v').onclick=()=>{halt();gehe(idx+1)};
  if(o.abspielen){q('.s').onclick=spiel; q('select').onchange=ev=>{ev.target.blur(); if(spielt){halt();spiel()}}}
  function masse(){zeichne(); document.documentElement.style.setProperty('--leiste-h',el.offsetHeight+'px')}
  addEventListener('resize',masse); masse();
  return {setze(i){idx=i;zeichne()}, text(s){text=s;zeigeText()}, info(s){hinweis=s;zeigeText()}, zusatz(s){zusatz=s;zeichne()}, spiel, spielt:()=>!!spielt};
};
})();
