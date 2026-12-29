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
  const k=cv.getContext('2d'), id=m.id, savy=id*67%360, vari=HARVINAISUUDET[m.h].vari;
  cv.width=cv.height=300; k.setTransform(2,0,0,2,0,0);
  const liuku=(x,y,r,a,b)=>{ const l=k.createRadialGradient(x,y,2,x,y,r); l.addColorStop(0,a); l.addColorStop(1,b); return l; };
  const soikio=(x,y,rx,ry,f,viiva=true)=>{ k.fillStyle=f; k.beginPath(); k.ellipse(x,y,rx,ry,0,0,7); k.fill(); if(viiva) k.stroke(); };
  soikio(75,75,72,72,liuku(75,75,72,vari+'99',vari+'00'),false);
  soikio(75,136,45,8,'#0004',false);
  k.strokeStyle=`hsl(${savy} 50% 18%)`; k.lineWidth=3; k.lineJoin='round';
  const iho=liuku(60,65,75,`hsl(${savy} 90% 75%)`,`hsl(${savy} 65% 42%)`);
  const muoto=p=>{ k.fillStyle=iho; k.beginPath(); k.moveTo(...p[0]); k.quadraticCurveTo(...p[1],...p[2]); k.quadraticCurveTo(...p[3],...p[0]); k.fill(); k.stroke(); };
  const korva=16+id%4*9;
  muoto([[38,72],[18,korva],[62,48],[55,65]]); muoto([[112,72],[132,korva],[88,48],[95,65]]);
  muoto([[105,112],[150,115-id%3*20],[138,75],[128,112]]);
  soikio(55,130,14,9,iho); soikio(95,130,14,9,iho);
  soikio(75,92,38+id%3*6,42-id%2*6,iho);
  soikio(75,108,22,20,`hsl(${(savy+40)%360} 85% 85%)`,false);
  for(const x of id%5===0?[75]:[59,91]){
    soikio(x,80,12,14,'#fff'); soikio(x,82,7,9,`hsl(${(savy+180)%360} 70% 30%)`,false);
    soikio(x-3,78,3,3,'#fff',false);
  }
  soikio(48,98,7,4,'#ff6b8a88',false); soikio(102,98,7,4,'#ff6b8a88',false);
  k.beginPath(); k.arc(75,96,9,.3,2.8); k.stroke();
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
const soikio=(x,y,rx,ry,f)=>{ g.fillStyle=f; g.beginPath(); g.ellipse(x,y,rx,ry,0,0,7); g.fill(); };
function piirra(t){
  const W=c.clientWidth, H=c.clientHeight, d=Math.min(2,devicePixelRatio||1);
  if(c.width!==Math.round(W*d)||c.height!==Math.round(H*d)){ c.width=Math.round(W*d); c.height=Math.round(H*d); }
  g.setTransform(d,0,0,d,0,0);
  const R=48, nx=Math.ceil(W/R/2)+1, ny=Math.ceil(H/R/2)+1, puskat=[];
  for(let y=Math.round(p.y)-ny;y<=Math.round(p.y)+ny;y++)
  for(let x=Math.round(p.x)-nx;x<=Math.round(p.x)+nx;x++){
    const r=ruutu(x,y), a=ALUEET[r.alue], v=arpa(x,y,7), w=arpa(x,y,8);
    const sx=Math.floor(W/2+(x-p.x-.5)*R), sy=Math.floor(H/2+(y-p.y-.5)*R);
    g.fillStyle=r.vesi?'#2f97d0':a.maa; g.fillRect(sx,sy,R+1,R+1);
    g.fillStyle=v>.5?'#ffffff12':'#00000010'; g.fillRect(sx,sy,R+1,R+1);
    if(r.vesi){
      const aalto=Math.sin(t/500+x+y*2);
      soikio(sx+24+aalto*6,sy+14+w*20,11,2,'#ffffff66');
      g.fillStyle='#e9f9ffcc';
      if(!ruutu(x,y-1).vesi) g.fillRect(sx,sy,R+1,5+aalto*2);
      if(!ruutu(x-1,y).vesi) g.fillRect(sx,sy,4,R+1);
      if(!ruutu(x+1,y).vesi) g.fillRect(sx+R-4,sy,5,R+1);
    } else if(r.puska) puskat.push([sx,sy,a.puska,x+y]);
    else if(v<.12){
      const kx=sx+10+w*26, ky=sy+12+v*180;
      if(r.alue==='niitty'||r.alue==='metsa'){
        const terä=w>.5?'#fff':'#ff8fc7';
        for(let i=0;i<5;i++) soikio(kx+Math.cos(i*1.26)*4,ky+Math.sin(i*1.26)*4,3,3,terä);
        soikio(kx,ky,2.5,2.5,'#ffd23f');
      } else { soikio(kx+2,ky+4,9,4,'#0002'); soikio(kx,ky,8,6,'#9aa3ab'); soikio(kx-2,ky-2,4,2,'#d5dbe0'); }
    }
  }
  for(const [sx,sy,vari,i] of puskat){
    const h=Math.sin(t/600+i)*2.5;
    soikio(sx+24,sy+40,23,8,'#0003');
    g.lineCap='round';
    for(let n=0;n<9;n++){
      const bx=sx+5+n*4.8, pit=18+(n*7%11);
      g.strokeStyle=n%2?vari:'#ffffff55'; g.lineWidth=n%2?6:2;
      g.beginPath(); g.moveTo(bx,sy+40); g.quadraticCurveTo(bx,sy+28,bx+h+(n-4)*1.6,sy+40-pit); g.stroke();
    }
    soikio(sx+14,sy+36,12,9,vari); soikio(sx+33,sy+36,13,10,vari);
  }
  const liikkuu=veto?(veto.dx||veto.dy):Object.values(nappi).some(Boolean);
  const hyppy=liikkuu&&!ikkuna.open?Math.abs(Math.sin(t/110))*5:0, mx=W/2, my=H/2-hyppy;
  soikio(mx,H/2+16,18,7,'#0005');
  if(hahmo.complete && hahmo.naturalWidth){
    const k=76, l=k*hahmo.naturalWidth/hahmo.naturalHeight;
    g.drawImage(hahmo,mx-l/2,my-k+18,l,k);
  } else {
    soikio(mx-7,my+13,5,6,'#24324a'); soikio(mx+7,my+13,5,6,'#24324a');
    soikio(mx,my+2,13,14,'#e0443a'); soikio(mx,my-17,13,13,'#f7c9a3');
    soikio(mx,my-25,15,8,'#2456a6'); soikio(mx-5,my-16,2,3,'#222'); soikio(mx+5,my-16,2,3,'#222');
  }
  for(let i=0;i<18;i++) soikio((i*137+t/60+Math.sin(t/900+i)*30)%W,(i*241+t/90)%H,2,2,'#fff8');
  const varjo=g.createRadialGradient(W/2,H/2,Math.min(W,H)*.35,W/2,H/2,Math.max(W,H)*.7);
  varjo.addColorStop(0,'#0000'); varjo.addColorStop(1,'#08142a88');
  g.fillStyle=varjo; g.fillRect(0,0,W,H);
  const alue=ALUEET[ruutu(Math.round(p.x),Math.round(p.y)).alue].nimi;
  $('#hud').textContent=`${alue} · Taso ${taso()} · XP ${p.xp} · ${p.raha} € · Palloja ${p.pallot}`;
  // ilmainen apu, ettei peli jää jumiin
  if(!p.pallot && p.raha<30) p.pallot=3;
}
const valikko=$('#valikko'), lista=$('nav');
const naytaValikko=auki=>{ lista.hidden=!auki; valikko.setAttribute('aria-expanded',auki); };
valikko.onclick=()=>{ valikko.blur(); naytaValikko(lista.hidden); };
lista.addEventListener('click',()=>naytaValikko(false));
c.addEventListener('pointerdown',()=>naytaValikko(false));

let aika=0;
function silmukka(t){
  paivita(Math.min(.05,(t-aika)/1000)); aika=t;
  piirra(t); requestAnimationFrame(silmukka);
}
requestAnimationFrame(silmukka);
