// Seite "Rückkehr nach dem Exil": alle Zählungen kommen aus data/rueckkehr.json (src/rueckkehr_auswertung.py, als_json).
(function(){
'use strict';
const esc=s=>(s??'').toString().replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const app=document.getElementById('app');
const SCHWELLE=5;

const GRUPPEN={
  'SBZ/DDR und Berlin-Ost':'Sowjetische Zone, DDR und Ostberlin',
  'Westzonen/BRD und Berlin-West':'Westzonen, BRD und Westberlin',
  'Berlin, Ortsname ohne Sektor':'Berlin, ohne Angabe des Sektors im Ort',
  'Deutschland ohne Zone':'Deutschland, Zone nicht erfasst',
  'Österreich':'Österreich',
  'Schweiz':'Schweiz',
  'anderes':'Andere Länder',
  'ohne Land und Ort':'Ziel nicht erfasst'
};

const landName=l=>l==='(Land fehlt)'?'Land nicht erfasst':l;
const ohneAngabe=l=>l==='(kein Land)'?'ohne Angabe':l;
const datum=iso=>{ const m=/^(\d{4})-(\d{2})-(\d{2})$/.exec(iso||''); return m?`${m[3]}.${m[2]}.${m[1]}`:(iso||''); };
const pct=(n,max)=>max>0?Math.max(n>0?1:0,Math.round(1000*n/max)/10):0;

function bar(totPct,fillPct,label){
  const inner=fillPct===null
    ? `<span class="solid" style="width:${totPct}%"></span>`
    : `<span class="tot" style="width:${totPct}%"><span class="fil" style="width:${fillPct}%"></span></span>`;
  return `<span class="bar" role="img" aria-label="${esc(label)}">${inner}</span>`;
}

function zielText(e){
  const z=e.ort||e.land||'Ziel nicht erfasst';
  return e.jahr?`${z}, ${e.jahr}`:z;
}
function personenListe(liste){
  return '<ul class="pers">'+liste.map(e=>
    `<li><a href="person.html?id=${encodeURIComponent(e.name_id)}">${esc(e.nach)}, ${esc(e.vor)}</a>`+
    `<span class="ziel">${esc(zielText(e))}</span></li>`).join('')+'</ul>';
}

function landZeile(l,max){
  const total=pct(l.personen,max);
  const fill=l.personen>0?Math.round(1000*l.mit/l.personen)/10:0;
  const label=`${l.mit} von ${l.personen} Personen mit Rückkehr-Eintrag`;
  const kopf=`<span class="name">${esc(landName(l.land))}</span>${bar(total,fill,label)}`+
             `<span class="cnt">${l.mit} von ${l.personen}</span>`;
  if(l.mit>0){
    return `<details class="land"><summary class="row">${kopf}</summary>${personenListe(l.rueck)}</details>`;
  }
  return `<div class="row leer">${kopf}</div>`;
}

function einfacheZeilen(liste,nenner,benenne){
  const max=Math.max(0,...liste.map(x=>x.n));
  return liste.map(x=>{
    const name=benenne(x);
    const label=`${x.n} von ${nenner}`;
    return `<div class="row"><span class="name">${esc(name)}</span>${bar(pct(x.n,max),null,label)}`+
           `<span class="cnt">${label}</span></div>`;
  }).join('');
}

function render(d){
  const h=[];
  h.push(`<p>Aus welchen Ländern kehrten die Übersetzer:innen zurück, und wohin? Die Datenbank hält für ${d.mit_rueck} von ${d.personen} Personen eine Rückkehr fest. Diese Seite zählt sie nach dem letzten Exilland und nach dem Ziel.</p>`);
  h.push('<div class="hinweis"><b>Ein fehlender Eintrag heißt nicht, dass jemand im Exil blieb.</b> Die Datenbank kennt kein Feld für eine Nicht-Rückkehr. Wo nichts steht, kann die Person geblieben, vor 1945 gestorben oder noch nicht erfasst sein. Die Anteile je Exilland sind deshalb Untergrenzen.</div>');

  h.push('<h2>Aus welchem Exilland</h2>');
  h.push(`<p>Gezählt wird das letzte Exilland, also die letzte Station vor der Rückkehr. ${d.mit_exil} von ${d.personen} Personen haben mindestens eine Exilstation, ${d.rueck_mit_exil} von ihnen einen Rückkehr-Eintrag.</p>`);
  const max=Math.max(0,...d.laender.map(l=>l.personen));
  const gross=d.laender.filter(l=>l.personen>=SCHWELLE), klein=d.laender.filter(l=>l.personen<SCHWELLE);
  h.push(gross.map(l=>landZeile(l,max)).join(''));
  if(klein.length){
    h.push(`<details class="mehr"><summary>Weitere ${klein.length} Einträge mit weniger als ${SCHWELLE} Personen</summary>`+
           klein.map(l=>landZeile(l,max)).join('')+'</details>');
  }
  if(d.ohne_exil.length){
    const n=d.ohne_exil.length;
    h.push(`<p>${n} weitere ${n===1?'Person mit Rückkehr-Eintrag hat':'Personen mit Rückkehr-Eintrag haben'} keine Exilstation in der Datenbank:</p>`);
    h.push(personenListe(d.ohne_exil));
  }

  h.push('<h2>Wohin</h2>');
  h.push('<p>Das Ziel der ersten Rückkehr, zusammengefasst nach dem, was die Datenbank an Ort und Land nennt.</p>');
  h.push(einfacheZeilen(d.ziel_gruppen.filter(g=>g.n>0),d.mit_rueck,g=>GRUPPEN[g.gruppe]||g.gruppe));
  if(d.berlin_land.length){
    const aufz=d.berlin_land.map(b=>`${ohneAngabe(b.land)} ${b.n}`).join(', ');
    const nb=d.berlin_land.reduce((s,b)=>s+b.n,0);
    h.push(`<p>Bei ${nb} von ${d.mit_rueck} Personen steht als Ort nur Berlin, ohne Sektor. Als Land steht daneben: ${esc(aufz)}. Diese Personen sind oben nicht der sowjetischen Zone oder den Westzonen zugerechnet.</p>`);
  }
  h.push('<details class="mehr"><summary>Land der Rückkehr, wie in der Datenbank eingetragen</summary><ul class="zahlen">'+
         d.ziel_land.map(z=>`<li>${esc(ohneAngabe(z.land))} ${z.n}</li>`).join('')+'</ul></details>');

  h.push('<h2>Wann</h2>');
  h.push(einfacheZeilen(d.jahresklassen,d.mit_rueck,k=>k.klasse==='ohne Jahr'?'Jahr nicht erfasst':k.klasse));
  h.push('<p>Die Besatzungszonen bestanden in Deutschland bis 1949, in Österreich bis 1955.</p>');

  h.push(`<p class="fuss">Stand der Daten: ${esc(datum(d.stand))}. Die Orte der Rückkehr zeigt die <a href="index.html">Karte</a> in der Ebene Rückkehr. <a href="ueber-die-daten.html">Über die Daten</a></p>`);
  app.innerHTML=h.join('\n');
}

fetch('data/rueckkehr.json')
  .then(r=>{ if(!r.ok) throw new Error('HTTP '+r.status); return r.json(); })
  .then(render)
  .catch(()=>{ app.innerHTML='<p>Die Daten konnten nicht geladen werden.</p>'; });
})();
