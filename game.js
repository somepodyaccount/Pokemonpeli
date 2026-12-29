const $ = s => document.querySelector(s);
const c = $('#peli'), g = c.getContext('2d'), ikkuna = $('#ikkuna');
const RUUTU = 40, AVAIN = 'monsterimaa';

let p = {x:0,y:0,raha:50,xp:0,pallot:10,napatut:{},tasot:{kengat:0,keppi:0,verkko:0,tutka:0},
  siemen:Math.random()*1e5|0, tehtava:{n:0,tavoite:3}};
try { p = Object.assign(p, JSON.parse(localStorage.getItem(AVAIN))); } catch {}
const tallenna = () => { try { localStorage.setItem(AVAIN, JSON.stringify(p)); } catch {} };
const taso = () => 1 + Math.floor(Math.sqrt(p.xp/60));

const hahmo = new Image(); hahmo.src = 'assets/hahmo.png';

// --- satunnainen maailma ---
function arpa(x,y,s=0){
  let h = Math.imul(x,374761393) ^ Math.imul(y,668265263) ^ Math.imul(p.siemen+s,1442695041);
  h = Math.imul(h ^ (h>>>13), 1274126177);
  return ((h ^ (h>>>16))>>>0) / 4294967296;
}
function kohina(x,y,koko,s){
  const fx=x/koko, fy=y/koko, ix=Math.floor(fx), iy=Math.floor(fy);
  const u=fx-ix, v=fy-iy, su=u*u*(3-2*u), sv=v*v*(3-2*v);
  const a=arpa(ix,iy,s), b=arpa(ix+1,iy,s), d=arpa(ix,iy+1,s), e=arpa(ix+1,iy+1,s);
  return a+(b-a)*su + (d+(e-d)*su - a-(b-a)*su)*sv;
}
function ruutu(x,y){
  const lampo=kohina(x,y,28,1), kosteus=kohina(x,y,22,2), alku=Math.hypot(x,y)<4;
  const alue = lampo<.33?'lumi' : lampo>.66?'hiekka' : kosteus>.55?'metsa' : 'niitty';
  return {alue,
    vesi: !alku && kohina(x,y,9,3)>.76,
    puska: !alku && kohina(x,y,4,4)>.57};
}

// --- liike ja kohtaamiset ---
const nappi = {};
addEventListener('keydown', e => nappi[e.key]=true);
addEventListener('keyup', e => nappi[e.key]=false);
addEventListener('blur', () => Object.keys(nappi).forEach(k=>nappi[k]=false));
// sormiohjain: paina mihin tahansa kartalla ja vedä
const tatti = $('#tatti');
let veto = null;
const loppu = () => { veto=null; tatti.hidden=true; };
c.onpointerdown = e => {
  veto={x:e.clientX,y:e.clientY,dx:0,dy:0};
  c.setPointerCapture(e.pointerId);
  tatti.hidden=false; tatti.style.left=e.clientX+'px'; tatti.style.top=e.clientY+'px';
  tatti.firstElementChild.style.translate='0 0';
};
c.onpointermove = e => {
  if(!veto) return;
  let x=e.clientX-veto.x, y=e.clientY-veto.y;
  const m=Math.max(1,Math.hypot(x,y)/40); x/=m; y/=m;
  tatti.firstElementChild.style.translate=`${x}px ${y}px`;
  const kuollut=Math.hypot(x,y)<8;
  veto.dx=kuollut?0:x/40; veto.dy=kuollut?0:y/40;
};
c.onpointerup = c.onpointercancel = loppu;

let matka = 0, ed = 0;
function paivita(dt){
  if(ikkuna.open) return;
  let dx = !!(nappi.ArrowRight||nappi.d) - !!(nappi.ArrowLeft||nappi.a);
  let dy = !!(nappi.ArrowDown||nappi.s) - !!(nappi.ArrowUp||nappi.w);
  if(veto){ dx=veto.dx; dy=veto.dy; }
  if(!dx && !dy) return;
  const askel = (3.5 + p.tasot.kengat*.6)*dt/Math.max(1,Math.hypot(dx,dy));
  const voi = (x,y) => !ruutu(Math.round(x),Math.round(y)).vesi;
  const vx=p.x, vy=p.y;
  if(voi(p.x+dx*askel,p.y)) p.x+=dx*askel;
  if(voi(p.x,p.y+dy*askel)) p.y+=dy*askel;
  const r = ruutu(Math.round(p.x),Math.round(p.y));
  if(!r.puska) return;
  matka += Math.hypot(p.x-vx,p.y-vy);
  if(matka < 1) return;
  matka -= 1;
  ed++;
  // todennäköisyys kasvaa mitä pidempään on kävelty puskissa
  if(Math.random() < Math.min(.6, ed*.025*ALUEET[r.alue].kohtaaminen)){ ed=0; taistelu(r.alue); }
}

function arvoMonsteri(alue){
  // onni kasvaa alueen, tutkan ja etäisyyden mukaan
  const onni = ALUEET[alue].onni * (1+p.tasot.tutka*.25) * (1+Math.min(1,Math.hypot(p.x,p.y)/300));
  const painot = Object.entries(HARVINAISUUDET).map(([k,h],i)=>[k, h.paino*(i<2?1:onni)]);
  let r = Math.random()*painot.reduce((s,a)=>s+a[1],0), valittu='common';
  for(const [k,w] of painot){ if((r-=w)<0){ valittu=k; break; } }
  const lista = MONSTERIT.filter(m=>m.h===valittu);
  return lista[Math.random()*lista.length|0];
}

function piirraMonsteri(cv,m){
  const k=cv.getContext('2d'), id=m.id;
  cv.width=cv.height=150;
  k.fillStyle=`hsl(${id*67%360} 65% 55%)`;
  k.strokeStyle='#1d2b24'; k.lineWidth=4;
  const muoto = pts => { k.beginPath(); pts.forEach(([x,y])=>k.lineTo(x,y)); k.closePath(); k.fill(); k.stroke(); };
  const kulma = 20+id%4*8;
  muoto([[35,70],[30,kulma],[70,45]]); muoto([[115,70],[120,kulma],[80,45]]);
  k.beginPath(); k.ellipse(75,90,40+id%3*8,45-id%2*8,0,0,7); k.fill(); k.stroke();
  for(const x of id%5===0?[75]:[58,92]){
    k.fillStyle='#fff'; k.beginPath(); k.arc(x,78,11,0,7); k.fill(); k.stroke();
    k.fillStyle='#1d2b24'; k.beginPath(); k.arc(x,80,5,0,7); k.fill();
  }
  k.beginPath(); k.arc(75,100,14,.2,2.9); k.stroke();
}

// --- taistelu ---
function taistelu(alue){
  Object.keys(nappi).forEach(k=>nappi[k]=false);
  loppu();
  navigator.vibrate?.(200);
  const m=arvoMonsteri(alue), h=HARVINAISUUDET[m.h];
  let hp=h.hp, ohi=false;
  const nayta = teksti => {
    ikkuna.innerHTML = `<h2 style="color:${h.vari}">${m.nimi}</h2><p>${h.nimi}</p><canvas></canvas>
      <progress max="${h.hp}" value="${hp}" style="width:100%"></progress><p>${teksti}</p><div class="napit">
      ${ohi?'<button id="sulje">Jatka matkaa</button>':`<button id="lyo">Heikennä</button>
      <button id="heita" ${p.pallot?'':'disabled'}>Heitä pallo (${p.pallot})</button><button id="pakene">Pakene</button>`}</div>`;
    piirraMonsteri(ikkuna.querySelector('canvas'),m);
    if(ohi){ $('#sulje').onclick=()=>ikkuna.close(); return; }
    $('#lyo').onclick=()=>{
      hp=Math.max(1, hp-Math.round(8+p.tasot.keppi*5+taso()+Math.random()*8));
      vuoro('Monsteri heikkeni.');
    };
    $('#heita').onclick=()=>{
      p.pallot--;
      const mahis = Math.min(.95, h.nappaus*(1+2*(1-hp/h.hp))+p.tasot.verkko*.06);
      if(Math.random()<mahis){
        ohi=true;
        p.napatut[m.id]=(p.napatut[m.id]||0)+1;
        p.raha+=h.raha; p.xp+=h.xp;
        let lisa='';
        if(++p.tehtava.n>=p.tehtava.tavoite){
          const palkinto=p.tehtava.tavoite*30;
          p.raha+=palkinto; p.pallot+=5; p.tehtava={n:0,tavoite:p.tehtava.tavoite+2};
          lisa=` Tehtävä valmis: +${palkinto} € ja 5 palloa!`;
        }
        tallenna(); nayta(`Nappasit! +${h.raha} € ja +${h.xp} XP.${lisa}`);
      } else vuoro('Se karkasi pallosta!');
    };
    $('#pakene').onclick=()=>ikkuna.close();
  };
  const vuoro = teksti => {
    if(Math.random()<.12){ ohi=true; teksti+=' Monsteri pakeni.'; }
    tallenna(); nayta(teksti);
  };
  nayta('Puskasta tupsahti monsteri!');
  ikkuna.showModal();
}
ikkuna.oncancel = e => e.preventDefault();

// --- valikot ---
const valikot = {
  kauppa(){
    const rivit = Object.entries(VARUSTEET).map(([k,v])=>{
      const t=p.tasot[k], hinta=v.hinta*(t+1), lukko=taso()<t*2+1;
      return `<div class="rivi"><span>${v.nimi} ${t}/5<br><small>${v.kuvaus}${lukko&&t<5?`, vaatii tason ${t*2+1}`:''}</small></span>
      <button data-osta="${k}" ${t>=5||lukko||p.raha<hinta?'disabled':''}>${t>=5?'Täysi':hinta+' €'}</button></div>`;
    }).join('');
    return `<h2>Kauppa (${p.raha} €)</h2>${rivit}<div class="rivi"><span>5 palloa</span>
      <button data-osta="pallot" ${p.raha<30?'disabled':''}>30 €</button></div>`;
  },
  dex(){
    return `<h2>Monsterikirja ${Object.keys(p.napatut).length}/${MONSTERIT.length}</h2>`+
      MONSTERIT.map(m=>`<div class="rivi"><span>${p.napatut[m.id]?m.nimi+' ×'+p.napatut[m.id]:'???'}</span>
      <span style="color:${HARVINAISUUDET[m.h].vari}">${HARVINAISUUDET[m.h].nimi}</span></div>`).join('');
  },
  tehtava(){ return `<h2>Tehtävä</h2><p>Nappaa monstereita: ${p.tehtava.n}/${p.tehtava.tavoite}</p>`; }
};
function avaa(nimi){
  ikkuna.innerHTML = valikot[nimi]()+'<div class="napit"><button id="sulje">Sulje</button></div>';
  $('#sulje').onclick=()=>ikkuna.close();
  ikkuna.querySelectorAll('[data-osta]').forEach(b=>b.onclick=()=>{
    const k=b.dataset.osta;
    if(k==='pallot'){ p.raha-=30; p.pallot+=5; }
    else { p.raha-=VARUSTEET[k].hinta*(p.tasot[k]+1); p.tasot[k]++; }
    tallenna(); avaa(nimi);
  });
  if(!ikkuna.open) ikkuna.showModal();
}
document.querySelectorAll('[data-avaa]').forEach(b=>b.onclick=()=>{ b.blur(); avaa(b.dataset.avaa); });

// --- piirto ---
function piirra(){
  const W=c.width=innerWidth, H=c.height=innerHeight;
  const nx=Math.ceil(W/RUUTU/2)+1, ny=Math.ceil(H/RUUTU/2)+1;
  for(let y=Math.round(p.y)-ny;y<=Math.round(p.y)+ny;y++)
  for(let x=Math.round(p.x)-nx;x<=Math.round(p.x)+nx;x++){
    const r=ruutu(x,y), a=ALUEET[r.alue];
    const sx=Math.floor(W/2+(x-p.x-.5)*RUUTU), sy=Math.floor(H/2+(y-p.y-.5)*RUUTU);
    g.fillStyle=r.vesi?'#4aa8d8':a.maa; g.fillRect(sx,sy,RUUTU+1,RUUTU+1);
    if(r.puska && !r.vesi){
      g.fillStyle=a.puska;
      for(const [i,j] of [[4,8],[18,3],[12,20]]){
        g.beginPath(); g.moveTo(sx+i,sy+j+18); g.lineTo(sx+i+9,sy+j); g.lineTo(sx+i+18,sy+j+18); g.fill();
      }
    }
  }
  if(hahmo.complete && hahmo.naturalWidth){
    const k=64, l=k*hahmo.naturalWidth/hahmo.naturalHeight;
    g.drawImage(hahmo,W/2-l/2,H/2-k+16,l,k);
  } else {
    g.fillStyle='#d9342b'; g.fillRect(W/2-11,H/2-10,22,24);
    g.fillStyle='#f2c29b'; g.beginPath(); g.arc(W/2,H/2-18,11,0,7); g.fill();
  }
  const alue=ALUEET[ruutu(Math.round(p.x),Math.round(p.y)).alue].nimi;
  $('#hud').textContent=`${alue} | Taso ${taso()} | XP ${p.xp} | ${p.raha} € | Palloja ${p.pallot}`;
  // ilmainen apu, ettei peli jää jumiin
  if(!p.pallot && p.raha<30) p.pallot=3;
}
let aika=0;
function silmukka(t){
  paivita(Math.min(.05,(t-aika)/1000)); aika=t;
  piirra(); requestAnimationFrame(silmukka);
}
requestAnimationFrame(silmukka);
