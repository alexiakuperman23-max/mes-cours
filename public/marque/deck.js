/* Moteur commun des deux journées : navigation, interactions, téléphones, sons, édition */
{
const CFG=window.DECK||{};const IX=CFG.ix||{};
const $=s=>document.querySelector(s), $$=(s,r=document)=>[...r.querySelectorAll(s)];
const esc=t=>String(t==null?'':t).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const rnd=a=>a[Math.floor(Math.random()*a.length)];
const shuf=a=>{a=a.slice();for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
const LS={get(k,d){try{const v=localStorage.getItem(CFG.key+'-'+k);return v==null?d:JSON.parse(v)}catch(e){return d}},set(k,v){try{localStorage.setItem(CFG.key+'-'+k,JSON.stringify(v))}catch(e){}}};
const LET='ABCDEFGHIJ';
const FAUX=['Inès','Tom','Sacha','Nour','Yanis','Chloé','Malo','Lina','Jade','Samy'];
const slides=$$('.slide');let cur=0;
const isTel=location.hash==='#tel';
const SL={};slides.forEach((s,i)=>{const e=s.querySelector('.ix');if(e&&IX[e.dataset.id])SL[i]=e.dataset.id});
const PHONE_T=new Set(['vote','scale','cloud','wall','qa','tap','quiz','test','rate']);

/* mise à l'échelle */
const fit=()=>{const w=innerWidth||1600,h=innerHeight||900;const s=Math.max(.05,Math.min(w/1600,h/900));$('#stage').style.transform='translate(-50%,-50%) scale('+s+')'};
addEventListener('resize',fit);addEventListener('load',fit);fit();setTimeout(fit,300);

/* état partagé */
const LIVE={on:false,seen:new Map()};
const AG={};            // agrégats des téléphones, par id
const LOC={};           // saisies faites sur l'écran, par id
const DRAW={};          // fonctions de rendu, par id
const REDRAW=()=>Object.values(DRAW).forEach(f=>{try{f()}catch(e){}});
let SC=LS.get('sc',{}); // points de quiz de la journée
const saveSC=()=>LS.set('sc',SC);
const QS={};            // état des quiz
const RT=LS.get('rt',{});// notations : {id:{r,lab,hist:[]}}
let presOut=()=>{};

/* ---------- navigation ---------- */
const hooks=[];
const show=(i,toutVoir)=>{
  i=Math.max(0,Math.min(slides.length-1,i));
  slides[cur].classList.remove('on');cur=i;const s=slides[cur];s.classList.add('on');
  $$('.pas',s).forEach(p=>p.classList.toggle('vu',!!toutVoir||document.body.classList.contains('edit')));
  $('#partie').textContent=s.dataset.p||'';
  const t=`${cur+1} / ${slides.length}`;$('#pos').textContent=t;$('#pos2').textContent=t;
  $('#prog').style.width=((cur+1)/slides.length*100)+'%';
  try{history.replaceState(null,'','#'+cur)}catch(e){}
  hooks.forEach(f=>f(s));presOut();
};
const next=()=>{const p=$$('.pas:not(.vu)',slides[cur]);if(p.length){p[0].classList.add('vu');return}
  const d=slides[cur].querySelector('.ix[data-t="draw"]');if(d&&d.__next&&d.__next())return;show(cur+1)};
const prev=()=>show(cur-1,true);
addEventListener('keydown',e=>{
  if(isTel||e.target.tagName==='INPUT'||e.target.isContentEditable||(e.target.tagName==='VIDEO'&&e.key===' '))return;
  if(e.key==='e'||e.key==='E'){toggleEdit();return}
  if(['ArrowRight','PageDown',' '].includes(e.key)){e.preventDefault();next()}
  else if(['ArrowLeft','PageUp'].includes(e.key)){e.preventDefault();prev()}
  else if(e.key==='s'||e.key==='S')$('#som').classList.toggle('on');
  else if(e.key==='f'||e.key==='F')fs();
  else if(e.key==='Escape'){$('#som').classList.remove('on');$('#qrbig').classList.remove('on')}
});
$('#b-next').onclick=next;$('#b-prev').onclick=prev;
const fs=()=>{try{document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen().catch(()=>{})}catch(e){}};
$('#b-fs').onclick=fs;
$('#piste').onclick=e=>{const r=e.currentTarget.getBoundingClientRect();show(Math.floor((e.clientX-r.left)/r.width*slides.length),true)};
$('#som-l').innerHTML=slides.map((s,i)=>`<li data-i="${i}" class="${s.dataset.ch?'ch':''}">${esc(s.dataset.t||'')}</li>`).join('');
$('#som-l').onclick=e=>{const li=e.target.closest('li');if(li){show(+li.dataset.i,true);$('#som').classList.remove('on')}};
$('#b-som').onclick=()=>$('#som').classList.toggle('on');
const t0=Date.now();setInterval(()=>{const s=Math.floor((Date.now()-t0)/1000);$('#horloge').textContent=Math.floor(s/3600)+':'+String(Math.floor(s/60)%60).padStart(2,'0')},1000);

/* ---------- sons ---------- */
let sonOn=true;const AU={ac:null};
const ac=()=>{try{AU.ac=AU.ac||new (window.AudioContext||window.webkitAudioContext)();if(AU.ac.state==='suspended')AU.ac.resume();return AU.ac}catch(e){return null}};
const bip=(f,d,type='sine',v=.1,at=0)=>{const c=sonOn&&ac();if(!c)return;const t=c.currentTime+at,o=c.createOscillator(),g=c.createGain();o.type=type;o.frequency.value=f;g.gain.setValueAtTime(v,t);g.gain.exponentialRampToValueAtTime(.0001,t+d);o.connect(g);g.connect(c.destination);o.start(t);o.stop(t+d+.05)};
const bruit=(d,v,at=0,freq=500,type='lowpass')=>{const c=sonOn&&ac();if(!c)return;const t=c.currentTime+at,n=Math.floor(c.sampleRate*d),b=c.createBuffer(1,n,c.sampleRate),x=b.getChannelData(0);for(let i=0;i<n;i++)x[i]=Math.random()*2-1;const s=c.createBufferSource();s.buffer=b;const f=c.createBiquadFilter();f.type=type;f.frequency.value=freq;const g=c.createGain();g.gain.setValueAtTime(v,t);g.gain.exponentialRampToValueAtTime(.0001,t+d);s.connect(f);f.connect(g);g.connect(c.destination);s.start(t)};
const note=(f,at,d,type='square',v=.08,to=null,vib=0)=>{const c=sonOn&&ac();if(!c)return;const t=c.currentTime+at,o=c.createOscillator(),g=c.createGain();o.type=type;o.frequency.setValueAtTime(f,t);if(to)o.frequency.exponentialRampToValueAtTime(to,t+d);
  if(vib){const l=c.createOscillator(),lg=c.createGain();l.frequency.value=vib;lg.gain.value=f*.03;l.connect(lg);lg.connect(o.frequency);l.start(t);l.stop(t+d+.05)}
  g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(v,t+.015);g.gain.setValueAtTime(v,t+Math.max(.02,d-.06));g.gain.exponentialRampToValueAtTime(.0001,t+d);o.connect(g);g.connect(c.destination);o.start(t);o.stop(t+d+.05)};
const kick=at=>note(150,at,.18,'sine',.5,40);
const hat=at=>bruit(.04,.06,at,7000,'highpass');
const hz=n=>440*Math.pow(2,(n-69)/12);
const applause=(at,d)=>{for(let x=0;x<d;x+=.025)bruit(.03,.03+Math.random()*.05,at+x,2500+Math.random()*3000,'bandpass')};
const ding=()=>{note(hz(84),0,.12,'triangle',.08);note(hz(88),.1,.35,'triangle',.08)};
const AMB=[
 {nom:'Roulement de tambour',spin(d){let k=0,at=0;while(at<d){bruit(.12,.05+.18*(at/d),at,260);at+=Math.max(.045,.16-k*.006);k++}note(55,0,d,'sawtooth',.06,82)},fin(){bruit(1.4,.5,0,120);bip(55,1.2,'sine',.45);[60,64,67,72].forEach((n,i)=>note(hz(n),.08+i*.1,i===3?.9:.12,'square',.07))}},
 {nom:'Jeu télévisé',spin(d){const arp=[60,64,67,72];let at=0,k=0;while(at<d){note(hz(arp[k%4]+(at>d/2?12:0)),at,.07,'square',.05);at+=.085;k++}for(let b=0;b<d;b+=.34)kick(b)},fin(){note(hz(72),0,.15,'square',.09);note(hz(79),.16,.6,'square',.09);applause(.2,1.6)}},
 {nom:'Dessin animé',spin(d){note(300,0,d,'sine',.08,1400,6);for(let b=.4;b<d;b+=.55+Math.random()*.3)note(700,b,.25,'sine',.12,90)},fin(){note(420,0,.12,'square',.12,380);note(420,.18,.22,'square',.12,360);note(hz(74),.5,.12,'sawtooth',.06,null,9);note(hz(72),.62,.35,'sawtooth',.06,null,9)}},
 {nom:'Jeu vidéo 8 bits',spin(d){const sc=[0,2,4,7,9];let at=0,k=0;while(at<d){note(hz(64+sc[Math.floor(Math.random()*5)]+12*(Math.floor(k/12)%2)),at,.08,'square',.05);at+=.1;k++}for(let b=0;b<d;b+=.4)note(hz(40),b,.15,'triangle',.15)},fin(){[60,64,67,72,76,79,84].forEach((n,i)=>note(hz(n),i*.05,.12,'square',.07))}},
 {nom:'Disco',spin(d){const bass=[36,48,36,48,41,53,43,55];let k=0;for(let b=0;b<d;b+=.25){if(k%2===0)kick(b);else hat(b);note(hz(bass[k%8]),b,.2,'sawtooth',.07);k++}},fin(){[0,.3,.6].forEach((at,i)=>[466,470,587].forEach(f=>note(f,at,i===2?.8:.22,'sawtooth',.06)))}},
 {nom:'Ascenseur',spin(d){const ch=[[60,64,67,71],[57,60,64,67],[62,65,69,72],[55,59,62,65]];let k=0;for(let b=0;b<d;b+=.6){ch[k%4].forEach(n=>note(hz(n),b,.55,'sine',.04));k++}},fin(){note(hz(84),0,1.2,'sine',.15);note(hz(88),0,1.2,'sine',.08)}}];
let ambOrdre=[];const prochaineAmb=()=>{if(!ambOrdre.length)ambOrdre=shuf([...AMB.keys()]);return AMB[ambOrdre.shift()]};
const tic=()=>bip(1500+Math.random()*300,.03,'square',.02);

/* chronos et musique d'attente */
const ATT={it:null,k:0,on:true};
const attBar=()=>{const k=ATT.k++;const prog=[[57,60,64,67],[62,65,69,72],[55,59,62,65],[60,64,67,71]];const ch=prog[k%4];
  ch.forEach(n=>note(hz(n),0,1.95,'sine',.035));note(hz(ch[0]-24),0,.45,'triangle',.12);note(hz(ch[0]-17),1,.45,'triangle',.1);
  for(let b=0;b<2;b+=.5)bruit(.03,.025,b+.25,8000,'highpass');
  const sc=[0,2,4,7,9];for(let i=0;i<4;i++)if(Math.random()<.6)note(hz(72+sc[Math.floor(Math.random()*5)]+(Math.random()<.3?-12:0)),i*.5+Math.random()*.1,.4,'triangle',.05)};
const attStart=()=>{if(!ATT.on)return;clearInterval(ATT.it);ATT.k=0;attBar();ATT.it=setInterval(attBar,2000)};
const attStop=()=>{clearInterval(ATT.it);ATT.it=null};
const attFin=()=>{attStop();[72,76,79,84].forEach((n,i)=>note(hz(n),i*.12,i===3?1:.15,'triangle',.1));note(hz(84),.5,1.2,'sine',.08)};
$$('.chrono').forEach(c=>{let r=+c.dataset.s,on=false,it=null;const mus=c.dataset.music==='1';const f=()=>c.textContent=String(Math.floor(r/60)).padStart(2,'0')+':'+String(r%60).padStart(2,'0');f();
  c.onclick=()=>{if(r<=0){r=+c.dataset.s;c.classList.remove('fin');f();return}on=!on;clearInterval(it);
    if(mus){on?attStart():attStop()}
    if(on)it=setInterval(()=>{r--;f();if(r<=0){clearInterval(it);on=false;c.classList.add('fin');attFin()}},1000)}});
$$('.att-son').forEach(b=>b.onclick=()=>{ATT.on=!ATT.on;$$('.att-son').forEach(x=>x.textContent='Musique : '+(ATT.on?'activée':'coupée'));if(!ATT.on)attStop()});
hooks.push(s=>{if(!s.querySelector('[data-music]'))attStop()});
/* ---------- musiques d'ouverture et de fin (fichiers partagés avec /lundi/) ---------- */
const mkAud=src=>{try{const a=new Audio(src);a.loop=true;a.preload='auto';a.volume=0;return a}catch(e){return null}};
const AUD={intro:mkAud('../lundi/intro.mp3'),fin:mkAud('../lundi/fin.mp3')};const FADE={};
const LBL={intro:["♪ Lancer la musique d'ouverture",'intro-btn'],fin:['♪ Lancer la musique de fin','outro-btn']};
const fadeTo=(k,v,ms,then)=>{const a=AUD[k];if(!a)return;clearInterval(FADE[k]);const from=a.volume,t0=Date.now();FADE[k]=setInterval(()=>{const p=Math.min(1,(Date.now()-t0)/ms);a.volume=Math.max(0,Math.min(1,from+(v-from)*p));if(p>=1){clearInterval(FADE[k]);then&&then()}},40)};
const musStop=k=>{const a=AUD[k];const b=document.getElementById(LBL[k][1]);if(b)b.textContent=LBL[k][0];if(!a||a.paused)return;fadeTo(k,0,700,()=>a.pause())};
const musPlay=k=>{const a=AUD[k];const b=document.getElementById(LBL[k][1]);if(!a)return;const p=a.play();const ok=()=>{if(b)b.textContent='♪ Couper la musique';fadeTo(k,.9,1200)};if(p&&p.then)p.then(ok).catch(()=>{if(b)b.textContent='Musique indisponible'});else ok()};
['intro','fin'].forEach(k=>{const b=document.getElementById(LBL[k][1]);if(b)b.onclick=e=>{e.stopPropagation();const a=AUD[k];if(a&&!a.paused&&a.volume>0)musStop(k);else musPlay(k)}});
hooks.push(s=>{if(!s.querySelector('#intro-btn'))musStop('intro');if(!s.querySelector('#outro-btn'))musStop('fin')});


$$('.tambour').forEach(b=>b.onclick=()=>{AMB[0].spin(3.2);setTimeout(()=>{AMB[0].fin();applause(.5,2.5)},3200)});

/* respiration */
$$('.souffle').forEach(w=>{const bu=w.querySelector('.bulle'),tx=bu.querySelector('b'),btn=w.querySelector('button'),cp=w.querySelector('.cpt');let it=null,k=0;
  const stop=()=>{clearInterval(it);it=null;bu.classList.remove('in');tx.textContent='Prêts ?';btn.textContent='Lancer une minute'};
  const pas=()=>{const inn=k%2===0;bu.classList.toggle('in',inn);tx.textContent=inn?'Inspirez':'Expirez';cp.textContent='Cycle '+(Math.floor(k/2)+1)+' / 6';k++;if(k>12){stop();tx.textContent='Bravo';note(hz(76),0,.8,'sine',.06)}};
  btn.onclick=()=>{if(it)return stop();k=0;pas();it=setInterval(pas,5000);btn.textContent='Arrêter'};
  hooks.push(s=>{if(!s.contains(w))stop()})});

/* ---------- rendus des interactions (écran) ---------- */
const nbTxt=n=>n+(n>1?' réponses':' réponse');
const R={};

R.vote=(el,c,id)=>{const n=c.o.length;LOC[id]=LOC[id]||Array(n).fill(0);
  el.innerHTML=(c.q&&!c.noq?`<p class="question petit"${n>4?' style="font-size:32px"':''}>${esc(c.q)}</p>`:'')+
   `<div class="opts ${n>4?'compact':''}">${c.o.map((t,k)=>`<button class="opt" data-k="${k}"><b>${LET[k]}</b><span>${esc(t)}</span><em>0 %</em><i></i></button>`).join('')}</div>
   <div class="ctl"><button class="btn simu">Simuler la salle</button>${c.x?`<button class="btn v rev">${c.ok!=null?'Révéler la réponse':'Notre lecture'}</button>`:''}<span class="nb">0 réponse</span></div>
   ${c.x?`<div class="reponse cache"><b>${c.ok!=null?'Réponse':'À retenir'}</b><span>${c.x}</span></div>`:''}`;
  DRAW[id]=()=>{const a=AG[id]||[];const all=LOC[id].map((v,k)=>v+(a[k]||0));const tot=all.reduce((x,y)=>x+y,0);
    $$('.opt',el).forEach((o,k)=>{const p=tot?Math.round(all[k]/tot*100):0;o.querySelector('em').textContent=p+' %';o.querySelector('i').style.width=p+'%'});el.querySelector('.nb').textContent=nbTxt(tot)};
  $$('.opt',el).forEach(o=>o.onclick=()=>{LOC[id][+o.dataset.k]++;DRAW[id]()});
  el.querySelector('.simu').onclick=()=>{for(let i=0;i<20;i++){const k=c.ok!=null&&Math.random()<.5?c.ok:(c.w?wpick(c.w):Math.floor(Math.random()*n));LOC[id][k]++}DRAW[id]()};
  const rv=el.querySelector('.rev');if(rv)rv.onclick=()=>{el.querySelector('.reponse').classList.remove('cache');if(c.ok!=null)$$('.opt',el).forEach(o=>o.classList.toggle('bon',+o.dataset.k===c.ok))};
};
const wpick=w=>{const t=w.reduce((a,b)=>a+b,0);let r=Math.random()*t;for(let i=0;i<w.length;i++){r-=w[i];if(r<0)return i}return 0};

R.scale=(el,c,id)=>{const mn=c.min||1,mx=c.max||10;const V=[];for(let v=mn;v<=mx;v++)V.push(v);LOC[id]=LOC[id]||{};
  el.innerHTML=(c.q?`<p class="question petit">${esc(c.q)}</p>`:'')+`<div class="ixgrid"><div><div class="histo">${V.map(v=>`<div><em>0</em><i style="height:0"></i></div>`).join('')}</div><div class="histo-l">${V.map(v=>`<span>${v}</span>`).join('')}</div><div class="histo-b"><span>${esc(c.lo||'')}</span><span>${esc(c.hi||'')}</span></div></div><div><div class="moy">–<small>MOYENNE · 0 réponse</small></div><div class="ctl" style="margin-top:22px"><button class="btn simu">Simuler la salle</button></div>${c.x?`<p class="note" style="margin-top:22px">${c.x}</p>`:''}</div></div>`;
  DRAW[id]=()=>{const a=AG[id]||{};const cnt=V.map(v=>(LOC[id][v]||0)+(a[v]||0));const tot=cnt.reduce((x,y)=>x+y,0),mxc=Math.max(1,...cnt);
    $$('.histo>div',el).forEach((d,k)=>{d.querySelector('em').textContent=cnt[k];d.querySelector('i').style.height=(cnt[k]/mxc*100)+'%'});
    const m=tot?cnt.reduce((s,n,k)=>s+n*V[k],0)/tot:null;el.querySelector('.moy').innerHTML=(m==null?'–':m.toFixed(1).replace('.',','))+`<small>MOYENNE · ${nbTxt(tot)}</small>`};
  el.querySelector('.simu').onclick=()=>{for(let i=0;i<18;i++){const v=Math.max(mn,Math.min(mx,Math.round((mn+mx)/2+(Math.random()+Math.random()+Math.random()-1.5)*(mx-mn)/2.2)));LOC[id][v]=(LOC[id][v]||0)+1}DRAW[id]()};
};

const cols=['#fff','#FFD84D','#14121c','#3BD98A','#5AA9FF'];
R.cloud=(el,c,id)=>{LOC[id]=LOC[id]||{...(c.seed||{})};
  el.innerHTML=(c.q?`<p class="question petit">${esc(c.q)}</p>`:'')+`<div class="ecran"><span class="lbl">ÉCRAN DE LA SALLE · NUAGE DE MOTS</span><div class="nuage"></div></div><div class="ctl"><button class="btn simu">Simuler la salle</button><span class="ajout"><input maxlength="20" placeholder="Ajouter un mot dit à l'oral"></span></div>`;
  const add=w=>{w=String(w).trim().toLowerCase().split(/\s+/)[0];if(!w)return;LOC[id][w]=(LOC[id][w]||0)+1;DRAW[id]()};
  DRAW[id]=()=>{const m={...LOC[id]};for(const[w,n]of Object.entries(AG[id]||{}))m[w]=(m[w]||0)+n;const e=Object.entries(m).sort((a,b)=>b[1]-a[1]).slice(0,28);
    el.querySelector('.nuage').innerHTML=e.map((x,i)=>({w:x[0],n:x[1],c:cols[i%cols.length]})).sort((a,b)=>a.w.localeCompare(b.w)).map(x=>`<span style="font-size:${Math.min(96,22+x.n*7)}px;color:${x.c}">${esc(x.w)}</span>`).join('')};
  const inp=el.querySelector('input');inp.onkeydown=e=>{if(e.key==='Enter'){add(inp.value);inp.value=''}};
  el.querySelector('.simu').onclick=()=>{for(let i=0;i<10;i++)add(rnd(c.pool||Object.keys(c.seed||{a:1})))};
};

const pc=['#FFD84D','#FF5A4F','#3BD98A','#5AA9FF','#fff'];
R.wall=(el,c,id)=>{const hid=new Set(LS.get('hid-'+id,[]));let pi=0,T=null;
  el.innerHTML=(c.q?`<p class="question petit">${esc(c.q)}</p>`:'')+`<div class="ecran"><span class="lbl">ÉCRAN DE LA SALLE · ${esc(c.tag||'LE MUR')}</span><div class="mur"></div></div><div class="ctl"><span class="ajout"><input maxlength="110" placeholder="Ajouter une phrase dite à l'oral" style="width:520px"></span><span>Survolez un message et cliquez ✕ pour le retirer.</span></div>`;
  const mur=el.querySelector('.mur');
  const addPost=(n,m,key)=>{if(key&&hid.has(key))return;const d=document.createElement('div');d.className='post';d.innerHTML=`<div class="qui"><i style="background:${rnd(pc)}">${esc((n||'?')[0]).toUpperCase()}</i>${esc(n)}</div>${esc(m)}${c.tag?` <span class="h">${esc(c.tag)}</span>`:''}<button class="x" title="Retirer">✕</button>`;
    d.querySelector('.x').onclick=()=>{if(key){hid.add(key);LS.set('hid-'+id,[...hid])}d.remove()};mur.prepend(d);$$('.post',mur).slice(12).forEach(x=>x.remove())};
  const seed=c.seed||[];for(;pi<Math.min(3,seed.length);pi++)addPost(seed[pi][0],seed[pi][1]);
  hooks.push(s=>{clearInterval(T);if(s.contains(el))T=setInterval(()=>{if(pi<seed.length){addPost(seed[pi][0],seed[pi][1]);pi++}else clearInterval(T)},3500)});
  const inp=el.querySelector('input');inp.onkeydown=e=>{if(e.key==='Enter'&&inp.value.trim()){addPost('En salle',inp.value.trim());inp.value=''}};
  el.__add=addPost;
};

R.qa=(el,c,id)=>{const Q=(c.seed||[]).map(x=>({q:x[0],n:x[1],a:x[2]||'En salle'}));const hid=new Set(LS.get('hid-'+id,[]));
  el.innerHTML=(c.q?`<p class="question petit">${esc(c.q)}</p>`:'')+`<div class="ecran"><span class="lbl">ÉCRAN DE LA SALLE · LES PLUS VOTÉES EN HAUT</span><div class="qa"></div></div><div class="ctl"><button class="btn simu">Simuler la salle</button><span class="ajout"><input maxlength="90" placeholder="Ajouter une question dite à l'oral" style="width:460px"></span></div>`;
  const all=()=>{const m=Q.map(x=>({...x}));for(const r of (AG[id]||[])){const f=m.find(y=>y.q===r.q);if(f)f.n+=r.n;else m.push({...r})}return m.filter(x=>!hid.has(x.q)).sort((a,b)=>b.n-a.n)};
  el.__list=()=>all().slice(0,8).map(x=>[String(x.q).slice(0,90),x.n]);
  DRAW[id]=()=>{el.querySelector('.qa').innerHTML=all().slice(0,6).map((x,i)=>`<div class="it ${i===0?'top':''}"><button data-q="${esc(x.q)}">▲ ${x.n}</button><span>${esc(x.q)}<small>${esc(x.a)}</small></span><button class="del" data-del="${esc(x.q)}" title="Retirer">✕</button></div>`).join('');presOut()};
  el.querySelector('.qa').onclick=e=>{const d=e.target.closest('[data-del]');if(d){hid.add(d.dataset.del);LS.set('hid-'+id,[...hid]);DRAW[id]();return}const b=e.target.closest('button');if(!b)return;let x=Q.find(y=>y.q===b.dataset.q);if(!x){x={q:b.dataset.q,n:0,a:'En salle'};Q.push(x)}x.n++;DRAW[id]()};
  const inp=el.querySelector('input');inp.onkeydown=e=>{if(e.key==='Enter'&&inp.value.trim()){Q.push({q:inp.value.trim(),n:1,a:'En salle'});inp.value='';DRAW[id]()}};
  el.querySelector('.simu').onclick=()=>{for(let i=0;i<8;i++)if(Q.length)rnd(Q).n++;DRAW[id]()};
};

const vole=(x,big)=>{const f=document.createElement('span');f.className='vol';f.textContent=x;if(big)f.style.cssText='font-family:var(--display);font-weight:900;color:#fff';f.style.left=(120+Math.random()*1200)+'px';f.style.setProperty('--dx',(Math.random()*160-80)+'px');$('#stage').appendChild(f);setTimeout(()=>f.remove(),2700)};
R.tap=(el,c,id)=>{const B=c.b;LOC[id]=LOC[id]||{};const base={};let last={};
  el.innerHTML=(c.q?`<p class="question petit">${esc(c.q)}</p>`:'')+`<div class="taps">${B.map(b=>`<button data-b="${esc(b)}"><span>${esc(b)}</span><em>0</em></button>`).join('')}</div><div class="ctl"><button class="btn raz">Remettre les compteurs à zéro</button><span>${esc(c.aide||'Touchez un bouton ici ou sur les téléphones.')}</span></div>`;
  const tot=b=>(LOC[id][b]||0)+((AG[id]||{})[b]||0)-(base[b]||0);
  DRAW[id]=()=>{$$('.taps button',el).forEach(x=>{const b=x.dataset.b,v=tot(b);x.querySelector('em').textContent=Math.max(0,v);
    const d=v-(last[b]==null?v:last[b]);if(d>0&&slides[cur].contains(el))for(let k=0;k<Math.min(d,5);k++)setTimeout(()=>vole(b,b.length>2),k*120);last[b]=v})};
  el.querySelector('.taps').onclick=e=>{const x=e.target.closest('button');if(!x)return;const b=x.dataset.b;LOC[id][b]=(LOC[id][b]||0)+1;DRAW[id]()};
  el.querySelector('.raz').onclick=()=>{B.forEach(b=>{base[b]=(LOC[id][b]||0)+((AG[id]||{})[b]||0);last[b]=0});DRAW[id]()};
};

R.test=(el,c,id)=>{const K=Object.keys(c.prof);LOC[id]=LOC[id]||{};
  el.innerHTML=`<div class="profs" style="--n:${K.length}">${K.map(k=>{const p=c.prof[k];return`<div class="prof" data-k="${k}"><span class="e">${p[0]}</span><h3>${esc(p[1])}</h3><p>${esc(p[2])}</p><span class="pc">0 %</span><span class="bar"><i></i></span></div>`}).join('')}</div>
   <div class="ctl"><button class="btn simu">Simuler la salle</button><span class="nb">0 réponse</span><span>· ${c.qs.length} questions sur vos téléphones, le profil s'affiche à la fin.</span></div>`;
  DRAW[id]=()=>{const a=AG[id]||{};const n=K.map(k=>(LOC[id][k]||0)+(a[k]||0));const tot=n.reduce((x,y)=>x+y,0),mx=Math.max(...n);
    $$('.prof',el).forEach((d,i)=>{const p=tot?Math.round(n[i]/tot*100):0;d.querySelector('.pc').textContent=p+' %';d.querySelector('.bar i').style.width=p+'%';d.classList.toggle('top',tot>0&&n[i]===mx)});el.querySelector('.nb').textContent=nbTxt(tot)};
  el.querySelector('.simu').onclick=()=>{for(let i=0;i<16;i++){const k=rnd(K);LOC[id][k]=(LOC[id][k]||0)+1}DRAW[id]()};
};

R.rate=(el,c,id)=>{const C=c.crit;RT[id]=RT[id]||{r:0,lab:'',hist:[]};const st=RT[id];LOC[id]=[];
  el.innerHTML=(c.q?`<p class="question petit">${esc(c.q)}</p>`:'')+`<div class="ctl"><input class="lab-in" maxlength="30" placeholder="Qui passe ? (ex. Studio 3)"><span class="nb">0 note</span></div>
   <div class="notes" style="--n:${C.length}">${C.map(x=>`<div><b>${esc(x)}</b><strong>–</strong><span></span></div>`).join('')}</div>
   <div class="ixgrid" style="grid-template-columns:minmax(0,1fr) 520px;gap:24px"><div class="ctl"><button class="btn r suiv">Passage suivant</button><button class="btn simu">Simuler la salle</button><button class="btn efface">Effacer l'historique</button></div><div class="passages"></div></div>`;
  const lab=el.querySelector('.lab-in');lab.value=st.lab||'';lab.oninput=()=>{st.lab=lab.value;LS.set('rt',RT)};
  const notesNow=()=>{const L=[...LOC[id]];for(const[,tp]of LIVE.seen){const a=(tp.a||{})[id];if(a&&a.r===st.r&&Array.isArray(a.v))L.push(a.v.slice(0,C.length).map(v=>Math.max(1,Math.min(5,+v||0))))}return L};
  const moy=L=>C.map((_,k)=>L.length?L.reduce((s,v)=>s+(v[k]||0),0)/L.length:null);
  const f1=v=>v==null?'–':v.toFixed(1).replace('.',',');
  const drawH=()=>{el.querySelector('.passages').innerHTML=[...st.hist].sort((a,b)=>b.m-a.m).map((h,i)=>`<div><span>${i+1}. ${esc(h.lab)}</span><span>${f1(h.m)} / 5 · ${h.n} votes</span></div>`).join('')};
  DRAW[id]=()=>{const L=notesNow(),M=moy(L);$$('.notes>div',el).forEach((d,k)=>{d.querySelector('strong').textContent=f1(M[k]);d.querySelector('span').textContent=M[k]==null?'':'★'.repeat(Math.round(M[k]))+'☆'.repeat(5-Math.round(M[k]))});el.querySelector('.nb').textContent=L.length+(L.length>1?' notes':' note');drawH()};
  el.querySelector('.suiv').onclick=()=>{const L=notesNow(),M=moy(L);if(L.length){const ok=M.filter(x=>x!=null);st.hist.push({lab:st.lab||('Passage '+(st.hist.length+1)),m:ok.reduce((a,b)=>a+b,0)/ok.length,n:L.length})}
    st.r++;st.lab='';lab.value='';LOC[id]=[];LS.set('rt',RT);ding();DRAW[id]();presOut()};
  el.querySelector('.simu').onclick=()=>{for(let i=0;i<12;i++)LOC[id].push(C.map(()=>Math.max(1,Math.min(5,Math.round(3.4+(Math.random()-.4)*2.4)))));DRAW[id]()};
  let cf=0;el.querySelector('.efface').onclick=e=>{if(Date.now()-cf>3000){cf=Date.now();e.target.textContent='Confirmer ?';setTimeout(()=>e.target.textContent="Effacer l'historique",3000);return}st.hist=[];LS.set('rt',RT);DRAW[id]()};
};

/* quiz chronométré + classement de la journée */
const clasHTML=(n=8)=>{const L=Object.entries(SC).sort((a,b)=>b[1]-a[1]).slice(0,n);return L.length?L.map((j,i)=>`<div><span>${i+1}. ${esc(j[0])}</span><span>${j[1]}</span></div>`).join(''):'<div><span>Personne pour l\'instant</span><span>0</span></div>'};
const drawClas=()=>$$('.clas').forEach(x=>x.innerHTML=clasHTML());
R.quiz=(el,c,id)=>{const T=c.time||15;const S=QS[id]={qi:-1,open:false,sim:false,tmr:null,t:0};
  el.innerHTML=`<div class="qzg"><div class="ecran" style="display:flex;flex-direction:column;gap:16px"><span class="lbl">${esc(c.titre||'QUIZ')} · <span class="ql">${c.qs.length} QUESTIONS</span></span><p class="qz-q"></p><div class="qz-im"></div><div class="qz-t"><i></i></div><div class="qz-o"></div><p class="note qz-exp" style="min-height:26px"></p></div>
   <div class="ecran"><span class="lbl">CLASSEMENT DE LA JOURNÉE</span><div class="clas"></div></div></div>
   <div class="ctl"><button class="btn r go">Lancer le quiz</button><button class="btn nx">Question suivante</button><button class="btn rv">Arrêter et révéler</button><button class="btn simu">Simuler la salle</button></div>`;
  const q=el.querySelector('.qz-q'),o=el.querySelector('.qz-o'),ex=el.querySelector('.qz-exp'),bar=el.querySelector('.qz-t i'),im=el.querySelector('.qz-im');
  const setIm=Q=>{const l=Q&&Q.img?[Q.img]:(Q&&Q.imgs)||[];im.innerHTML=l.map(s=>`<figure><img src="${esc(s)}" alt="Exemple de marque"></figure>`).join('');im.style.display=l.length?'':'none'};setIm(null);
  const intro=()=>{q.textContent=c.intro||`${c.qs.length} questions, ${T} secondes chacune. Répondez sur votre téléphone : plus vous êtes rapide, plus vous marquez.`;o.innerHTML='';ex.textContent='';setIm(null)};intro();
  const fin=()=>{if(!S.open)return;S.open=false;clearInterval(S.tmr);const Q=c.qs[S.qi];
    $$('button',o).forEach((b,i)=>b.classList.add(i===Q.b?'oui':'non'));
    for(const[,tp]of LIVE.seen){const a=(tp.a||{}).qz;if(!a||a.k!==id+':'+S.qi)continue;if(a.c===Q.b){const nm=(tp.n||'Anonyme').slice(0,18);SC[nm]=(SC[nm]||0)+500+Math.round(Math.max(0,Math.min(T,+a.t||0))/T*500)}}
    if(S.sim)FAUX.slice(0,7).forEach(nm=>{if(Math.random()<.65)SC[nm]=(SC[nm]||0)+500+Math.round(Math.random()*450)});
    saveSC();ex.textContent=Q.x||'';drawClas();ding();presOut()};
  const lance=()=>{S.qi++;if(S.qi>=c.qs.length){q.textContent='Fin du quiz ! Regardez le classement.';o.innerHTML='';ex.textContent='';setIm(null);S.open=false;presOut();applause(0,1.4);return}
    const Q=c.qs[S.qi];el.querySelector('.ql').textContent=`QUESTION ${S.qi+1} / ${c.qs.length}`;q.textContent=Q.q;ex.textContent='';setIm(Q);
    o.innerHTML=Q.o.map((t,i)=>`<button data-i="${i}">${esc(t)}</button>`).join('');S.t=T;S.open=true;presOut();clearInterval(S.tmr);
    S.tmr=setInterval(()=>{S.t-=.1;bar.style.width=Math.max(0,S.t/T*100)+'%';if(S.t<=0)fin()},100)};
  el.querySelector('.go').onclick=()=>{S.qi=-1;lance()};
  el.querySelector('.nx').onclick=()=>{if(S.open)return;lance()};
  el.querySelector('.rv').onclick=fin;
  el.querySelector('.simu').onclick=e=>{S.sim=!S.sim;e.target.textContent=S.sim?'Salle simulée : oui':'Simuler la salle'};
  hooks.push(s=>{if(!s.contains(el)&&S.open){clearInterval(S.tmr);S.open=false;S.qi--;intro()}});
};
R.podium=(el,c,id)=>{el.innerHTML=`<div class="podium"><div class="p2"><span class="nm">–</span><span class="pt"></span><div class="marche">2</div></div><div class="p1"><span class="nm">–</span><span class="pt"></span><div class="marche">1</div></div><div class="p3"><span class="nm">–</span><span class="pt"></span><div class="marche">3</div></div></div><div class="suite"></div><div class="ctl" style="justify-content:center"><button class="btn fanf">♪ Fanfare</button></div>`;
  DRAW[id]=()=>{const L=Object.entries(SC).sort((a,b)=>b[1]-a[1]);[[1,0],[2,1],[3,2]].forEach(([p,i])=>{const d=el.querySelector('.p'+p);d.querySelector('.nm').textContent=L[i]?L[i][0]:'–';d.querySelector('.pt').textContent=L[i]?L[i][1]+' pts':''});
    el.querySelector('.suite').innerHTML=L.slice(3,12).map((j,i)=>`<span>${i+4}. ${esc(j[0])} · ${j[1]}</span>`).join('')};
  el.querySelector('.fanf').onclick=()=>{[60,64,67,72,67,72].forEach((n,i)=>note(hz(n),i*.14,i===5?1.2:.13,'square',.08));applause(.9,2)};
};

/* tirage au sort (écran seulement) */
R.draw=(el,c,id)=>{const unit=c.unit;let nb=c.nb||6,TIR=[],roule=false;
  const pool=()=>c.ordre?Array.from({length:nb},(_,i)=>[(i+1)+(i?'e':'er')+' passage','']):c.pool;
  el.innerHTML=`<div class="tir-cols" style="${unit?'':'grid-template-columns:minmax(0,1fr)'}"><div class="tir-g"><div class="tir-fen"><div class="tir-agence">${unit?esc(unit)+' 1':esc(c.titre||'Tirage')}</div><div class="tir-nom">?</div><div class="tir-ev"></div><div class="tir-ct">${esc(c.aide||'Cliquez sur « Tirer »')}</div></div>
    ${unit?`<div class="tir-nb"><span>Nombre de ${esc(c.units||'groupes')}</span><div class="nbs"></div></div>`:''}
    <div class="ctl"><button class="btn r tirer">Tirer</button><button class="btn son">Son : activé</button><button class="btn raz">Recommencer</button></div>${unit?'':'<div class="tir-hist"></div>'}</div>${unit?'<div class="tir-liste"></div>':''}</div>`;
  const fen=el.querySelector('.tir-fen'),nom=el.querySelector('.tir-nom'),ev=el.querySelector('.tir-ev'),ct=el.querySelector('.tir-ct'),ag=el.querySelector('.tir-agence');
  const drawL=()=>{if(unit){el.querySelector('.nbs').innerHTML=[2,3,4,5,6,7,8,9,10,11,12].map(n=>`<button data-n="${n}" class="${n===nb?'on':''}">${n}</button>`).join('');
      el.querySelector('.tir-liste').innerHTML=Array.from({length:nb},(_,i)=>{const m=TIR[i];return`<div class="tir-l ${m?'ok':i===TIR.length?'cur':''}"><b>${esc(unit.toUpperCase())} ${i+1}</b><span>${m?esc(m[0]):'…'}</span>${m&&m[1]?`<i style="opacity:1">${esc(m[1])}</i>`:''}</div>`}).join('');
      el.querySelector('.tirer').textContent=TIR.length<nb?`Tirer pour ${unit.toLowerCase()} ${TIR.length+1}`:'Tout est tiré'}
    else el.querySelector('.tir-hist').innerHTML=TIR.map(x=>`<span>${esc(x[0])}</span>`).join('')};
  if(unit)el.querySelector('.nbs').onclick=e=>{const b=e.target.closest('button');if(!b||roule)return;nb=+b.dataset.n;TIR=TIR.slice(0,nb);drawL()};
  el.querySelector('.son').onclick=e=>{sonOn=!sonOn;e.target.textContent='Son : '+(sonOn?'activé':'coupé')};
  el.querySelector('.raz').onclick=()=>{if(roule)return;TIR=[];nom.textContent='?';ev.textContent='';ct.textContent=c.aide||'Cliquez sur « Tirer »';ag.textContent=unit?unit+' 1':(c.titre||'Tirage');fen.classList.remove('pose');drawL()};
  const spin=(fin,tours,done)=>{let k=0;const P=pool();const pas=()=>{k++;nom.textContent=k<tours?rnd(P)[0]:fin;tic();if(k<tours)setTimeout(pas,40+k*k*.45);else done()};pas()};
  const tirer=()=>{if(roule||(unit&&TIR.length>=nb))return false;roule=true;
    const pris=new Set(TIR.map(x=>x[0]));let reste=pool().filter(x=>!pris.has(x[0]));if(!reste.length){if(unit){roule=false;return false}TIR=[];reste=pool().slice()}
    const e=rnd(reste);const amb=prochaineAmb();if(unit)ag.textContent=unit+' '+(TIR.length+1);ct.textContent='♪ '+amb.nom;
    fen.classList.remove('pose');fen.classList.add('roule');if(sonOn&&ac())amb.spin(3.9);ev.textContent='';
    spin(e[0],26,()=>{fen.classList.remove('roule');fen.classList.add('pose');if(sonOn&&ac())amb.fin();ev.textContent=e[1]||'';ct.textContent='';TIR.push(e);roule=false;drawL()});return true};
  el.querySelector('.tirer').onclick=tirer;el.__next=()=>roule||(unit&&TIR.length<nb?tirer():false);drawL();
};

/* montage */
$$('.ix').forEach(el=>{const id=el.dataset.id,c=IX[id];if(!c){el.textContent='Interaction inconnue : '+id;return}el.dataset.t=c.t;if(!isTel&&R[c.t])R[c.t](el,c,id)});
drawClas();REDRAW();

/* ---------- édition des textes ---------- */
const HORS='.ix,.chrono,.ctl,.reponse>b,.kick,.tag,.souffle,.mslide';
const eds=[];
slides.forEach((s,si)=>{let k=0;$$('h1,h2,h3,p,li,.reponse span,.carte .n,.frise .h',s).forEach(el=>{
  if(el.closest(HORS))return;if(el.parentElement.closest('.ed'))return;if(el.querySelector('h1,h2,h3,p,li'))return;
  el.classList.add('ed');el.dataset.id=si+'-'+(k++);el.dataset.orig=el.innerHTML;eds.push(el)})});
let saved=LS.get('edits',{});
eds.forEach(el=>{if(saved[el.dataset.id]!=null){el.innerHTML=saved[el.dataset.id];el.classList.add('modif')}});
const msg=t=>{$('#edmsg').textContent=t;clearTimeout(msg.t);msg.t=setTimeout(()=>$('#edmsg').textContent='',2500)};
const toggleEdit=()=>{const on=document.body.classList.toggle('edit');$('#b-ed').classList.toggle('on',on);
  eds.forEach(el=>on?el.setAttribute('contenteditable','true'):el.removeAttribute('contenteditable'));
  if(on)$$('.slide.on .pas').forEach(p=>p.classList.add('vu'));else document.activeElement?.blur?.()};
$('#b-ed').onclick=toggleEdit;
document.addEventListener('input',e=>{const el=e.target.closest?.('.ed');if(!el)return;
  if(el.innerHTML===el.dataset.orig){delete saved[el.dataset.id];el.classList.remove('modif')}else{saved[el.dataset.id]=el.innerHTML;el.classList.add('modif')}LS.set('edits',saved);msg('Enregistré')});
document.addEventListener('paste',e=>{if(!e.target.closest?.('.ed'))return;e.preventDefault();document.execCommand('insertText',false,(e.clipboardData||window.clipboardData).getData('text/plain'))});
$('#ed-copy').onclick=async()=>{const txt=s=>{const d=document.createElement('div');d.innerHTML=s;return d.textContent.trim()};
  const l=eds.filter(el=>saved[el.dataset.id]!=null).map(el=>{const si=+el.dataset.id.split('-')[0];return`Slide ${si+1} (${slides[si].dataset.t})\n  avant : ${txt(el.dataset.orig)}\n  après : ${txt(saved[el.dataset.id])}`});
  const out=l.length?`Mes modifications sur « ${CFG.nom} » :\n\n`+l.join('\n\n'):'Aucune modification.';
  try{await navigator.clipboard.writeText(out);msg(l.length+' modif. copiée'+(l.length>1?'s':''))}catch(err){msg('Copie refusée par le navigateur')}};
let conf=0;$('#ed-reset').onclick=()=>{if(Date.now()-conf>3000){conf=Date.now();msg('Cliquez encore pour confirmer');return}eds.forEach(el=>{el.innerHTML=el.dataset.orig;el.classList.remove('modif')});saved={};LS.set('edits',saved);msg("Textes d'origine restaurés")};

/* ---------- QR et remise à zéro ---------- */
const SELF=!!document.querySelector('meta[name="relais"]');
const makeWsRoom=(nom)=>{let ws=null,me=null,conn=false;const pres={};let peers=new Map(),quand=new Map();const hs=[],cs=[];let tm=0;
  const snap=()=>[...peers.entries()].map(([peer,p])=>({peer,presence:p,isMe:peer===me,sameTab:peer===me,updatedAt:quand.get(peer)||0}));
  const fire=()=>{if(tm)return;tm=setTimeout(()=>{tm=0;const s=snap();hs.forEach(f=>{try{f({peers:s})}catch(e){}})},60)};
  const setC=c=>{conn=c;cs.forEach(f=>{try{f(c)}catch(e){}})};
  const open=()=>{try{ws=new WebSocket((location.protocol==='https:'?'wss://':'ws://')+location.host+'/ws?room='+encodeURIComponent(nom))}catch(e){setTimeout(open,3000);return}
    ws.onopen=()=>{setC(true);ws.send(JSON.stringify({t:'p',p:pres}))};
    ws.onmessage=e=>{let m;try{m=JSON.parse(e.data)}catch(x){return}
      if(m.t==='hello'){me=m.you;peers=new Map((m.peers||[]).map(x=>[x.id,x.p||{}]));quand=new Map([...peers.keys()].map(k=>[k,Date.now()]));peers.set(me,{...pres});fire()}
      else if(m.t==='u'){peers.set(m.peer,m.p||{});quand.set(m.peer,Date.now());fire()}else if(m.t==='l'){peers.delete(m.peer);quand.delete(m.peer);fire()}};
    ws.onclose=()=>{setC(false);if(me)peers.delete(me);me=null;setTimeout(open,1500)};ws.onerror=()=>{}};
  open();setInterval(()=>{if(ws&&ws.readyState===1)ws.send('{"t":"ping"}')},25000);
  return{presence:async patch=>{for(const k in patch){if(patch[k]===null)delete pres[k];else pres[k]=patch[k]}if(me)peers.set(me,{...pres});fire();if(ws&&ws.readyState===1)ws.send(JSON.stringify({t:'p',p:pres}))},
    onPeers:f=>{hs.push(f);setTimeout(()=>f({peers:snap()}),0);return()=>{}},
    onConnection:f=>{cs.push(f);setTimeout(()=>f(conn),0);return()=>{}}}};
const TEL_URL=SELF?location.origin+location.pathname.replace(/index\.html$/,'')+'#tel':CFG.telUrl;
const drawQR=(el,size)=>{el.innerHTML='';try{new QRCode(el,{text:TEL_URL,width:size,height:size,colorDark:'#14121c',colorLight:'#ffffff',correctLevel:QRCode.CorrectLevel.M})}catch(e){el.textContent='QR indisponible';el.style.cssText+='font:12px monospace;color:#111'}};
if(!isTel){
  Object.keys(SL).forEach(i=>{const s=slides[i];if(!PHONE_T.has(IX[SL[i]].t)||s.querySelector('.qr-auto'))return;const d=document.createElement('div');d.className='qrmini';d.innerHTML='<div class="qrbox"></div><span>Répondez ici</span>';d.onclick=()=>$('#qrbig').classList.add('on');s.appendChild(d)});
  setTimeout(()=>{$$('.qrmini .qrbox').forEach(b=>drawQR(b,180));$$('.qr-auto').forEach(b=>drawQR(b,300));drawQR($('#qr-l'),420)},50);
  $('#qr-url').textContent=TEL_URL;
  $('#b-qr').onclick=()=>$('#qrbig').classList.toggle('on');$('#qr-x').onclick=()=>$('#qrbig').classList.remove('on');
}
let EP=LS.get('ep','0');
if(!isTel){let rz=0;$('#b-raz').onclick=()=>{if(Date.now()-rz>3000){rz=Date.now();$('#b-raz').textContent='Tout effacer ?';setTimeout(()=>$('#b-raz').textContent='Remise à zéro',3000);return}
  LS.set('ep',String(Date.now()));LS.set('sc',{});LS.set('rt',{});Object.keys(IX).forEach(id=>LS.set('hid-'+id,[]));try{location.reload()}catch(e){}}}
const getRoom=async()=>{if(SELF)return makeWsRoom(CFG.key||'cours');try{return window.claude&&window.claude.use?await window.claude.use('room'):null}catch(e){return null}};

/* ---------- écran de la salle : réception des téléphones ---------- */
if(!isTel)(async()=>{
  const room=await getRoom();if(!room){$('#nbtel').textContent='direct indisponible';return}
  LIVE.on=true;let lastP='';
  presOut=()=>{const id=SL[cur]||null,c=id&&IX[id];const P={role:'scene',s:cur,id,ep:EP};
    if(c&&c.t==='quiz'){const S=QS[id];P.qz={k:id+':'+S.qi,open:S.open}}
    if(c&&c.t==='rate')P.r=(RT[id]||{r:0}).r;
    if(c&&c.t==='qa'){const el=slides[cur].querySelector('.ix');P.qa=el.__list?el.__list():[]}
    const j=JSON.stringify(P);if(j===lastP)return;lastP=j;room.presence(P).catch(()=>{lastP=''})};
  presOut();
  const vu=new Set();
  const agg=()=>{for(const k in AG)delete AG[k];
    for(const[pid,tp]of LIVE.seen){const A=tp.a||{};
      for(const id in A){const c=IX[id];if(!c)continue;const x=A[id];
        if(c.t==='vote'&&Number.isInteger(x)&&x>=0&&x<c.o.length){(AG[id]=AG[id]||[])[x]=((AG[id]||[])[x]||0)+1}
        else if(c.t==='scale'&&Number.isInteger(x)){(AG[id]=AG[id]||{})[x]=(AG[id][x]||0)+1}
        else if(c.t==='test'&&typeof x==='string'&&c.prof[x]){(AG[id]=AG[id]||{})[x]=(AG[id][x]||0)+1}
        else if(c.t==='cloud'&&Array.isArray(x)){AG[id]=AG[id]||{};x.slice(0,5).forEach(w=>{w=String(w).toLowerCase().trim().split(/\s+/)[0].slice(0,20);if(w)AG[id][w]=(AG[id][w]||0)+1})}
        else if(c.t==='tap'&&x&&typeof x==='object'){AG[id]=AG[id]||{};for(const b of c.b)AG[id][b]=(AG[id][b]||0)+Math.max(0,Math.min(9999,+x[b]||0))}
        else if(c.t==='qa'&&x&&typeof x==='object'){const m=AG[id]=AG[id]||[];const put=(q,a)=>{q=String(q).slice(0,90);let f=m.find(y=>y.q===q);if(!f){f={q,n:0,a};m.push(f)}f.n++};(x.q||[]).slice(0,3).forEach(q=>put(q,(tp.n||'Anonyme')+' · téléphone'));(x.up||[]).slice(0,30).forEach(q=>put(q,'Salle'))}
        else if(c.t==='wall'&&Array.isArray(x)){const el=document.querySelector(`.ix[data-id="${id}"]`);x.slice(-3).forEach(m=>{const key=pid+'|'+(m&&m.k);if(m&&m.m&&!vu.has(key)){vu.add(key);el&&el.__add&&el.__add(tp.n||'Anonyme',String(m.m).slice(0,110),key)}})}
      }}
    REDRAW();};
  room.onPeers(ch=>{let n=0;const vus=new Set();for(const p of ch.peers){const pr=p.presence||{};if(pr.role==='tel'&&!p.sameTab){const sid=typeof pr.cid==='string'?pr.cid.slice(0,20):p.peer;if(pr.ep!==EP)continue;n++;vus.add(sid);LIVE.seen.set(sid,{n:String(pr.n||'').slice(0,20),a:pr.a&&typeof pr.a==='object'?pr.a:{}})}}
    for(const k of [...LIVE.seen.keys()])if(!vus.has(k))LIVE.seen.delete(k);
    $('#nbtel').textContent=n+' tél.';agg()});
})();

/* ---------- téléphone ---------- */
if(isTel){
  document.body.classList.add('mtel');
  let nom=LS.get('nom','');const A={};let room=null,scene=null,lastKey='',qzSeen={},myEp=null;
  let cid=LS.get('cid','');if(!cid){cid=Math.random().toString(36).slice(2,12);LS.set('cid',cid)}
  const TST=LS.get('tests',{});
  const send=()=>{if(room)room.presence({role:'tel',n:nom,a:A,ep:myEp,cid}).catch(()=>{})};
  const st=(ok,t)=>{$('#t-st').classList.toggle('ok',ok);$('#t-st span').textContent=t};
  const M=$('#tm');const ok=t=>{const o=M.querySelector('.ok');if(o)o.textContent=t};
  let lastList='';
  const updList=(L,K)=>{const box=$('#t-list');if(!box)return;L=Array.isArray(L)?L:[];const j=JSON.stringify(L);if(j===lastList&&box.childElementCount)return;lastList=j;const up=(A[K]&&A[K].up)||[];
    box.innerHTML=L.length?L.map(x=>`<div class="qq"><button class="${up.includes(x[0])?'sel':''}" data-q="${esc(x[0])}">▲ ${esc(x[1])}</button><span>${esc(x[0])}</span></div>`).join(''):'<p>Aucune question pour l\'instant.</p>'};
  const render=force=>{
    if(!nom){if(lastKey==='nom'&&!force)return;lastKey='nom';
      M.innerHTML='<p class="k">BIENVENUE</p><h1>Votre prénom, pour les quiz et le mur</h1><input id="t-nom" maxlength="18" placeholder="Prénom" autocomplete="off"><button class="go" id="t-go">C\'est parti</button>';
      $('#t-go').onclick=()=>{const v=$('#t-nom').value.trim();if(!v)return;nom=v;LS.set('nom',v);send();render(true)};return}
    if(!room){M.innerHTML='<div class="att"><span>🔒</span>Connexion impossible.<br><small style="font-weight:400">Vérifiez votre connexion Internet puis rechargez la page. Sinon, ouvrez ce lien en étant connecté à votre compte Claude, avec un accès à la présentation.</small></div>';return}
    const sp=scene&&scene.presence||null;
    if(!sp){if(lastKey==='wait'&&!force)return;lastKey='wait';M.innerHTML='<div class="att"><span>📡</span>En attente de la présentation…</div>';return}
    const K=typeof sp.id==='string'&&IX[sp.id]?sp.id:null,c=K&&IX[K];
    const key=sp.s+'|'+K+'|'+(sp.qz?sp.qz.k+sp.qz.open:'')+'|'+(sp.r!=null?sp.r:'');
    if(key===lastKey&&!force){if(c&&c.t==='qa')updList(sp.qa,K);return}lastKey=key;M.onclick=null;
    if(!c||!PHONE_T.has(c.t)){M.innerHTML='<div class="att"><span>👀</span>Regardez l\'écran.<br>La prochaine question arrive ici toute seule.</div>';return}
    const H=(k,q)=>`<p class="k">${k}</p><h1>${esc(q||'')}</h1>`;
    if(c.t==='vote'){M.innerHTML=H(c.ok!=null?'QUESTION':'VOTE',c.q)+c.o.map((t,k)=>`<button class="ch ${A[K]===k?'sel':''}" data-k="${k}"><b>${LET[k]}</b>${esc(t)}</button>`).join('')+'<p class="ok"></p>';
      M.onclick=e=>{const b=e.target.closest('.ch');if(!b)return;A[K]=+b.dataset.k;$$('.ch',M).forEach(x=>x.classList.toggle('sel',x===b));send();ok("Réponse enregistrée. Vous pouvez changer d'avis.")}}
    else if(c.t==='scale'){const mn=c.min||1,mx=c.max||10;let h='';for(let v=mn;v<=mx;v++)h+=`<button class="${A[K]===v?'sel':''}" data-v="${v}">${v}</button>`;
      M.innerHTML=H('ÉCHELLE',c.q)+`<div class="sc">${h}</div><div class="lbls"><span>${esc(c.lo||'')}</span><span>${esc(c.hi||'')}</span></div><p class="ok"></p>`;
      M.onclick=e=>{const b=e.target.closest('.sc button');if(!b)return;A[K]=+b.dataset.v;$$('.sc button',M).forEach(x=>x.classList.toggle('sel',x===b));send();ok('Réponse enregistrée.')}}
    else if(c.t==='tap'){A[K]=A[K]||{};M.innerHTML=H('EN DIRECT',c.qtel||c.q)+`<div class="tp">${c.b.map(b=>`<button data-b="${esc(b)}">${esc(b)}</button>`).join('')}</div><p class="ok">Touchez autant que vous voulez.</p>`;
      M.onclick=e=>{const b=e.target.closest('button');if(!b)return;const x=b.dataset.b;A[K][x]=(A[K][x]||0)+1;send()}}
    else if(c.t==='cloud'){A[K]=A[K]||[];M.innerHTML=H('NUAGE DE MOTS',c.q)+`<input id="t-in" maxlength="20" placeholder="Un mot" autocomplete="off"><button class="go" id="t-ok">Envoyer</button><p class="ok"></p>`;
      const go=()=>{const v=$('#t-in').value.trim().split(/\s+/)[0];if(!v)return;A[K]=[...A[K],v].slice(-5);$('#t-in').value='';send();ok('« '+v+' » est sur l\'écran ! ('+A[K].length+'/5)')};
      $('#t-ok').onclick=go;$('#t-in').onkeydown=e=>{if(e.key==='Enter')go()}}
    else if(c.t==='wall'){A[K]=A[K]||[];M.innerHTML=H('LE MUR',c.q)+`<p style="margin:-6px 0 14px;line-height:1.4">${esc(c.aide||'Une phrase. Elle s\'affiche sur l\'écran avec votre prénom.')}</p><input id="t-in" maxlength="110" placeholder="${esc(c.ph||'Votre phrase')}" autocomplete="off"><button class="go" id="t-ok">Publier sur l'écran</button><p class="ok"></p>`;
      const go=()=>{const v=$('#t-in').value.trim();if(!v)return;A[K]=[...A[K],{m:v.slice(0,110),k:Date.now()%1e9}].slice(-3);$('#t-in').value='';send();ok('Publié sur le grand écran !')};
      $('#t-ok').onclick=go;$('#t-in').onkeydown=e=>{if(e.key==='Enter')go()}}
    else if(c.t==='qa'){A[K]=A[K]||{q:[],up:[]};
      M.innerHTML=H('QUESTIONS',c.q)+`<input id="t-in" maxlength="90" placeholder="Votre question" autocomplete="off"><button class="go" id="t-ok">Envoyer</button><p class="ok"></p><p class="k" style="margin:18px 0 8px">VOTEZ POUR LES QUESTIONS (▲)</p><div id="t-list"></div>`;
      const go=()=>{const v=$('#t-in').value.trim();if(!v)return;A[K].q=[...A[K].q,v.slice(0,90)].slice(-3);$('#t-in').value='';send();ok("Question envoyée !")};
      $('#t-ok').onclick=go;$('#t-in').onkeydown=e=>{if(e.key==='Enter')go()};
      M.onclick=e=>{const b=e.target.closest('.qq button');if(!b)return;const q=b.dataset.q,u=A[K].up;const i=u.indexOf(q);if(i<0)u.push(q);else u.splice(i,1);b.classList.toggle('sel',i<0);send()};
      lastList='';updList(sp.qa,K)}
    else if(c.t==='quiz'){const qz=sp.qz||{};const qn=parseInt(String(qz.k||'').split(':').pop());const Q=c.qs[qn];
      if(!Q||!qz.open){M.innerHTML='<div class="att"><span>⏱️</span>'+(qn>=c.qs.length?'Quiz terminé ! Regardez le classement.':Q?'Temps écoulé. La réponse est à l\'écran.':'Le quiz va commencer. Soyez prêt !')+'</div>';return}
      const kk=K+':'+qn;if(!qzSeen[kk])qzSeen[kk]=Date.now();const mine=A.qz&&A.qz.k===kk?A.qz.c:-1;
      M.innerHTML=`<p class="k">QUIZ · QUESTION ${qn+1} / ${c.qs.length}</p><h1>${esc(Q.q)}</h1>${Q.img?`<img class="qz-ph" src="${esc(Q.img)}" alt="">`:''}<div class="qz ${mine>=0?'done':''}">`+Q.o.map((o,i)=>`<button class="${mine===i?'sel':''}" data-i="${i}">${esc(o)}</button>`).join('')+'</div><p class="ok"></p>';
      M.onclick=e=>{const b=e.target.closest('.qz button');if(!b||(A.qz&&A.qz.k===kk))return;A.qz={k:kk,c:+b.dataset.i,t:Math.round((c.time||15)-(Date.now()-qzSeen[kk])/1000)};b.classList.add('sel');M.querySelector('.qz').classList.add('done');send();ok('Réponse envoyée !')}}
    else if(c.t==='test'){const T=TST[K]=TST[K]||{i:0,s:{}};
      const fin=()=>{const best=Object.keys(c.prof).reduce((a,b)=>(T.s[b]||0)>(T.s[a]||0)?b:a);A[K]=best;send();const p=c.prof[best];
        M.innerHTML=`<p class="k">VOTRE PROFIL</p><div class="res"><span class="e">${p[0]}</span><h2>${esc(p[1])}</h2><p>${esc(p[2])}</p><p><b>Votre défi :</b> ${esc(p[3]||'')}</p></div><p class="ok">Votre profil s'ajoute, sans votre prénom, au résultat de la salle.</p><button class="go" id="t-re" style="margin-top:12px;background:rgba(0,0,0,.3);color:#fff">Refaire le test</button>`;
        $('#t-re').onclick=()=>{TST[K]={i:0,s:{}};LS.set('tests',TST);delete A[K];send();render(true)}};
      const step=()=>{LS.set('tests',TST);if(T.i>=c.qs.length)return fin();const Q=c.qs[T.i];
        M.innerHTML=`<p class="k">${esc(c.titre||'TEST')} · ${T.i+1} / ${c.qs.length}</p><div class="prog"><i style="width:${T.i/c.qs.length*100}%"></i></div><h1>${esc(Q.q)}</h1>`+shuf(Q.o.map((o,i)=>[o,i])).map(([o,i])=>`<button class="ch" data-i="${i}">${esc(o[0])}</button>`).join('');
        M.onclick=e=>{const b=e.target.closest('.ch');if(!b)return;const k=Q.o[+b.dataset.i][1];T.s[k]=(T.s[k]||0)+1;T.i++;step()}};
      step()}
    else if(c.t==='rate'){const r=sp.r||0;const mine=A[K]&&A[K].r===r?A[K].v:null;const v=mine?[...mine]:c.crit.map(()=>0);
      M.innerHTML=H('LE JURY, C\'EST VOUS',c.qtel||c.q)+c.crit.map((x,k)=>`<div class="stars" data-c="${k}"><p>${esc(x)}</p><div>${[1,2,3,4,5].map(n=>`<button data-n="${n}" class="${v[k]>=n?'sel':''}">${n}</button>`).join('')}</div></div>`).join('')+`<button class="go" id="t-ok">${mine?'Modifier ma note':'Envoyer ma note'}</button><p class="ok">${mine?'Note envoyée.':''}</p>`;
      M.onclick=e=>{const b=e.target.closest('.stars button');if(!b)return;const k=+b.closest('.stars').dataset.c;v[k]=+b.dataset.n;$$('button',b.parentElement).forEach(x=>x.classList.toggle('sel',+x.dataset.n<=v[k]))};
      $('#t-ok').onclick=()=>{if(v.some(x=>!x))return ok('Notez chaque critère.');A[K]={r,v};send();ok('Note envoyée !')}}
  };
  render();
  (async()=>{room=await getRoom();if(!room){st(false,'hors ligne');render(true);return}
    st(true,'connecté');send();room.onConnection&&room.onConnection(c=>st(c,c?'connecté':'reconnexion…'));
    room.onPeers(ch=>{let sc=null;for(const p of ch.peers){if(p.presence&&p.presence.role==='scene'&&!p.sameTab&&(!sc||p.updatedAt>sc.updatedAt))sc=p}scene=sc;
      if(sc&&sc.presence.ep!==undefined&&sc.presence.ep!==myEp){const first=myEp===null;myEp=sc.presence.ep;if(!first){for(const k in A)delete A[k];qzSeen={};lastKey='';for(const k in TST)delete TST[k];LS.set('tests',{})}send()}render()});
  })();
}

/* ---------- vidéos et QR (ajouts de ce cours) ---------- */
setInterval(()=>{$$('video').forEach(v=>{if(!slides[cur].contains(v)&&!v.paused)v.pause()})},400);
addEventListener('keydown',e=>{if(isTel||e.target.tagName==='INPUT'||e.ctrlKey||e.metaKey)return;if(e.key==='q'||e.key==='Q')$('#qrbig').classList.toggle('on')});

/* départ */
if(!isTel){const h=parseInt(location.hash.slice(1));show(isNaN(h)?0:h,!isNaN(h)&&h>0)}
addEventListener('hashchange',()=>{if(isTel)return;const n=parseInt(location.hash.slice(1));if(!isNaN(n)&&n!==cur)show(n,true)});
}
