const $=s=>document.querySelector(s);
const app={playing:false};

/* Boot sequence */
(function(){
 const pre=$('#preloader'),bar=$('#bootProgress'),msg=$('#bootMessage');
 const lines=['Chargement des modules KPS','Initialisation Red Team / Blue Team','Préparation de Pingu Run','Système prêt'];
 let n=0;
 if(matchMedia('(prefers-reduced-motion: reduce)').matches){pre.classList.add('done');document.body.classList.remove('loading');return}
 const t=setInterval(()=>{n=Math.min(100,n+8+Math.random()*12);bar.style.width=n+'%';msg.textContent=lines[Math.min(3,Math.floor(n/26))];if(n>=100){clearInterval(t);setTimeout(()=>{pre.classList.add('done');document.body.classList.remove('loading')},450)}},115);
})();

/* Snow and stars are tiny DOM elements, not a background video. */
(function(){
 const stars=$('#starfield'),snow=$('#snowLayer');
 for(let i=0;i<48;i++){const s=document.createElement('i');s.className='star';s.style.left=Math.random()*100+'%';s.style.top=Math.random()*75+'%';s.style.opacity=(.2+Math.random()*.7).toFixed(2);s.style.transform=`scale(${.5+Math.random()*1.5})`;stars.appendChild(s)}
 for(let i=0;i<28;i++){const f=document.createElement('i');f.className='snowflake';f.style.left=Math.random()*100+'%';f.style.animation=`snowFall ${8+Math.random()*13}s linear ${-Math.random()*18}s infinite`;f.style.opacity=(.25+Math.random()*.65).toFixed(2);f.style.width=f.style.height=(2+Math.random()*4)+'px';snow.appendChild(f)}
})();

/* Navigation and Pingu's single navbar companion */
$('#menuBtn').addEventListener('click',()=>$('#nav').classList.toggle('open'));
$('#nav').querySelectorAll('a').forEach(a=>a.addEventListener('click',()=>$('#nav').classList.remove('open')));
(function(){
 const pingu=$('#scrollPingu'),fill=$('#pageProgressFill'),header=$('.header');
 let previousY=window.scrollY,smileTimer=0,directionTimer=0;
 function smile(){pingu.classList.add('smiling');clearTimeout(smileTimer);smileTimer=setTimeout(()=>pingu.classList.remove('smiling'),1050)}
 function update(){
  const y=window.scrollY,max=document.documentElement.scrollHeight-innerHeight,ratio=max>0?y/max:0;
  fill.style.width=(ratio*100)+'%';header.classList.toggle('scrolled',y>36);
  const usable=Math.max(140,innerHeight-165);
  pingu.style.top=(82+ratio*usable)+'px';
  pingu.classList.toggle('visible',y>120);
  const delta=y-previousY;
  if(Math.abs(delta)>1.2){
   pingu.classList.remove('scroll-up','scroll-down');
   pingu.classList.add(delta>0?'scroll-down':'scroll-up');
   clearTimeout(directionTimer);
   directionTimer=setTimeout(()=>pingu.classList.remove('scroll-up','scroll-down'),440);
   smile();
  }
  previousY=y;
 }
 addEventListener('scroll',update,{passive:true});addEventListener('resize',update);update();
 pingu.addEventListener('mouseenter',smile);pingu.addEventListener('click',smile);pingu.addEventListener('focus',smile);
 addEventListener('pointermove',e=>{
  const r=pingu.getBoundingClientRect(),cx=r.left+r.width/2,dx=(e.clientX-cx)/(Math.max(30,r.width)*1.8);
  pingu.style.setProperty('--scroll-pingu-tilt',Math.max(-10,Math.min(10,dx*8)).toFixed(1)+'deg');
  if(Math.abs(e.clientX-cx)<135&&e.clientY<r.bottom+45&&e.clientY>r.top-45)smile();
 },{passive:true});
})();
const heroPingu=$('#heroPingu');
if(heroPingu)heroPingu.addEventListener('click',()=>{$('#navPingu').classList.add('smiling');setTimeout(()=>$('#navPingu').classList.remove('smiling'),1100)});

/* Soft reveal */
const revealObserver=new IntersectionObserver(entries=>entries.forEach(e=>{if(e.isIntersecting){e.target.classList.add('in-view');revealObserver.unobserve(e.target)}}),{threshold:.12});
document.querySelectorAll('.reveal').forEach(el=>revealObserver.observe(el));
document.querySelectorAll('main section .wrap > *:not(.reveal), .footer-top, .footer-bottom').forEach(el=>{
 el.classList.add('reveal');revealObserver.observe(el);
});

/* GAME — PINGU RUN.
   Local arcade runner with independent Solo / Duo tracks and saved records. */
const stage=$('#stage');
const obstacleLayer=$('#runnerObstacleLayer');
const collectibleLayer=$('#runnerCollectibleLayer');
const effectLayer=$('#runnerEffectLayer');
const scenery=$('#runnerScenery');
const mountainLayer=$('#runnerMountainLayer');
const playerEls=[$('#player1'),$('#player2')];
const BASE_SPEED=430,MAX_SPEED=1050,GRAVITY=1850,JUMP_VELOCITY=620;
const MAX_SURVIVAL_SECONDS=180;
const SECTOR_SECONDS=15;
const safeRead=(key,fallback='')=>{try{return localStorage.getItem(key)??fallback}catch{return fallback}};
const safeWrite=(key,value)=>{try{localStorage.setItem(key,String(value))}catch{}};
const storageRead=(key)=>{try{return Math.max(0,Number(localStorage.getItem(key))||0)}catch{return 0}};
const bestScores={solo:storageRead('penguinverse-run-best-solo'),duo1:storageRead('penguinverse-run-best-duo-p1'),duo2:storageRead('penguinverse-run-best-duo-p2')};

const skins=[
 {id:'classic',name:'Pingu Classic',description:'Le look original de Pingu.',accessory:'✦'},
 {id:'explorer',name:'Pingu Explorer',description:'Prêt pour les crêtes et les tempêtes.',accessory:'🧢'},
 {id:'cyber',name:'Pingu Cyber',description:'Édition KPS · terminal sous zéro.',accessory:'⌘'},
 {id:'aurora',name:'Pingu Aurora',description:'Une lueur boréale dans la nuit.',accessory:'❄'},
 {id:'midnight',name:'Pingu Midnight',description:'Discret, rapide et nocturne.',accessory:'☾'},
 {id:'gold',name:'Pingu Gold',description:'Le skin rare des chasseurs de records.',accessory:'✧'}
];
const selectedSkins={
 1:skins.some(s=>s.id===safeRead('penguinverse-skin-p1','classic'))?safeRead('penguinverse-skin-p1','classic'):'classic',
 2:skins.some(s=>s.id===safeRead('penguinverse-skin-p2','cyber'))?safeRead('penguinverse-skin-p2','cyber'):'cyber'
};
let skinTarget=1;
const sectorNames=[
 'CRÊTE DU DÉPART','FORÊT DE CRISTAL','FJORD ÉLECTRIQUE','MONTAGNES KPS',
 'LABYRINTHE DE GLACE','BLIZZARD VIOLET','VALLÉE DES OMBRES','CHAMP DE MÉTÉORES',
 'ARÊTES NOIRES','TEMPÊTE POLAIRE','FRONTIÈRE ZÉRO','WHITEOUT'
];
const runner={
 mode:'solo',running:false,paused:false,gameOver:false,raf:0,last:0,elapsed:0,
 speed:BASE_SPEED,distance:0,obstacleClock:1.2,crystalClock:.8,shieldClock:16,mountainClock:1.3,
 obstacles:[],crystals:[],shields:[],mountains:[],players:[],lastHud:0,lastBestSave:0,
 obstacleCount:0,nextLane:1,lastObstacleType:'',lastSector:1,whiteout:false,whiteoutElapsed:0,toastTimer:0
};
const obstacleTypes=[
 {type:'spikes',tag:'ul',width:58,height:34,offset:0,minSector:1,label:'RANGÉE DE STALAGMITES'},
 {type:'snowball',tag:'div',width:44,height:44,offset:0,minSector:1,label:'BOULE DE NEIGE'},
 {type:'seal',tag:'div',width:57,height:45,offset:0,minSector:1,label:'PHOQUE DE GLACE'},
 {type:'wall',tag:'button',width:48,height:64,offset:0,minSector:2,label:'PORTE DE GLACE'},
 {type:'icicle',tag:'span',width:34,height:55,offset:50,minSector:2,label:'STALACTITE'},
 {type:'mountain',tag:'div',width:86,height:72,offset:0,minSector:3,label:'MINI-MONTAGNE'},
 {type:'crevasse',tag:'ul',width:92,height:28,offset:-4,minSector:4,label:'CREVASSE À FRANCHIR'},
 {type:'snowdrift',tag:'p',width:76,height:43,offset:0,minSector:5,label:'CONGÈRE'},
 {type:'boulder',tag:'div',width:59,height:54,offset:0,minSector:6,label:'BLOC ERRATIQUE'},
 {type:'avalanche',tag:'div',width:102,height:68,offset:0,minSector:8,label:'AVALANCHE'},
 {type:'springboard',tag:'button',width:66,height:18,offset:-2,minSector:3,label:'TREMPLIN HTML',platform:true}
];
function getSector(seconds=runner.elapsed){return Math.min(12,Math.floor(seconds/SECTOR_SECONDS)+1)}
function formatClock(seconds){
 const n=Math.max(0,Math.floor(seconds)),h=Math.floor(n/3600),m=Math.floor((n%3600)/60),s=n%60;
 return [h,m,s].map(v=>String(v).padStart(2,'0')).join(':');
}
function bestKeyFor(id){return runner.mode==='solo'?'solo':(id===1?'duo1':'duo2')}
function bestStorageKey(key){return key==='solo'?'penguinverse-run-best-solo':key==='duo1'?'penguinverse-run-best-duo-p1':'penguinverse-run-best-duo-p2'}
function readBest(id){return bestScores[bestKeyFor(id)]||0}
function saveBest(p,force=false){
 if(!p||(!p.active&&p.score<=0))return;
 const key=bestKeyFor(p.id);
 if(p.score>bestScores[key]){
  bestScores[key]=p.score;p.newBest=true;
  const now=performance.now();
  if(force||now-runner.lastBestSave>450){safeWrite(bestStorageKey(key),bestScores[key]);runner.lastBestSave=now}
 }
 if(force)safeWrite(bestStorageKey(key),bestScores[key]);
}
function applySkinToPlayer(playerId){
 const p=runner.players[playerId-1],skin=skins.find(s=>s.id===selectedSkins[playerId])||skins[0];
 if(!p)return;
 skins.forEach(s=>p.el.classList.remove('skin-'+s.id));
 p.el.classList.add('skin-'+skin.id);p.el.dataset.skin=skin.id;
 const accessory=p.el.querySelector('.runner-skin-accessory');if(accessory)accessory.textContent=skin.accessory;
}
function renderSkinWheel(){
 const skin=skins.find(s=>s.id===selectedSkins[skinTarget])||skins[0],index=skins.indexOf(skin);
 const wheel=$('#skinWheel');wheel.style.setProperty('--wheel-turn',(-index*60)+'deg');
 wheel.classList.remove('spinning');void wheel.offsetWidth;wheel.classList.add('spinning');
 document.querySelectorAll('.skin-wheel-item').forEach(btn=>btn.classList.toggle('selected',btn.dataset.skin===skin.id));
 document.querySelectorAll('.skin-player-tab').forEach(btn=>btn.classList.toggle('active',Number(btn.dataset.skinPlayer)===skinTarget));
 $('#skinPreview').setAttribute('class','skin-preview skin-'+skin.id);
 $('#skinCoreAccessory').textContent=skin.accessory;
 $('#skinName').textContent=skin.name;
 $('#skinDescription').textContent=skin.description;
 applySkinToPlayer(skinTarget);
}
function setSkinTarget(id){if(id===2&&runner.mode!=='duo')return;skinTarget=id;renderSkinWheel()}
function selectSkin(id){
 if(!skins.some(s=>s.id===id))return;
 selectedSkins[skinTarget]=id;safeWrite('penguinverse-skin-p'+skinTarget,id);renderSkinWheel();
}
function spinSkin(direction=1){
 const current=skins.findIndex(s=>s.id===selectedSkins[skinTarget]);
 const next=(current+direction+skins.length)%skins.length;selectSkin(skins[next].id);
}
document.querySelectorAll('.skin-wheel-item').forEach(btn=>btn.addEventListener('click',()=>selectSkin(btn.dataset.skin)));
document.querySelectorAll('.skin-player-tab').forEach(btn=>btn.addEventListener('click',()=>setSkinTarget(Number(btn.dataset.skinPlayer))));
$('#skinPrev').addEventListener('click',()=>spinSkin(-1));
$('#skinNext').addEventListener('click',()=>spinSkin(1));
$('#skinSpin').addEventListener('click',()=>{
 let next=Math.floor(Math.random()*skins.length),current=skins.findIndex(s=>s.id===selectedSkins[skinTarget]);
 if(next===current)next=(next+1)%skins.length;selectSkin(skins[next].id);
});

function makeRunnerPlayer(id){
 return{id,el:playerEls[id-1],base:19,x:stage.clientWidth*.13,y:0,vy:0,onGround:true,sliding:false,slideInput:false,jumpInput:false,
  active:id===1||runner.mode==='duo',lives:3,crystals:0,distancePoints:0,score:0,invulnerable:0,newBest:false,shieldCharges:0,shieldTimer:0};
}
function updateRunnerControlCopy(){
 const copy=$('#controlCopy');
 if(runner.mode==='duo'){
  copy.innerHTML='<strong>P1 / RED</strong> W / Space : jump · S : slide · E : shield<br><strong>P2 / BLUE</strong> ↑ or I : jump · ↓ or K : slide · Shift : shield';
 }else{
  copy.innerHTML='<strong>P1</strong> W / Space / ↑ : jump · S / ↓ : slide · E : shield<br>Mobile : utilise les boutons tactiles.';
 }
}
function setRunnerMode(mode){
 if(!['solo','duo'].includes(mode))return;
 if(runner.mode===mode)return;
 runner.mode=mode;
 document.querySelectorAll('.mode-btn').forEach(b=>{
  const selected=b.dataset.mode===mode;
  b.classList.toggle('active',selected);
  b.setAttribute('aria-pressed',String(selected));
 });
 document.querySelectorAll('.skin-player-tab').forEach(b=>{
  const p2=Number(b.dataset.skinPlayer)===2;
  b.disabled=p2&&mode!=='duo';
  b.textContent=p2?'P2 · DUO':'P1 · '+(mode==='solo'?'SOLO':'DUO');
 });
 if(mode==='solo'&&skinTarget===2)skinTarget=1;
 resetRunner(true);
 renderSkinWheel();
 updateRunnerControlCopy();
}
document.querySelectorAll('.mode-btn').forEach(b=>b.addEventListener('click',()=>setRunnerMode(b.dataset.mode)));
function runnerToast(message){
 const el=$('#runnerToast');el.textContent=message;el.classList.add('show');
 clearTimeout(runner.toastTimer);runner.toastTimer=setTimeout(()=>el.classList.remove('show'),1250);
}
function updateRunnerOverlay(kind='ready',message=''){
 const overlay=$('#gameOverlay'),title=$('#overlayTitle'),eyebrow=$('#overlayEyebrow'),text=$('#overlayText'),result=$('#overlayResult'),button=$('#startGameBtn');
 result.hidden=true;result.textContent='';
 if(kind==='ready'){
  eyebrow.textContent=runner.mode==='solo'?'KPS CHALLENGE · SOLO':'KPS CHALLENGE · DUO';
  title.textContent=runner.mode==='solo'?'Prêt pour le défi ?':'Deux Pingu. Un duel.';
  text.textContent=runner.mode==='solo'
   ?'3 minutes · 12 secteurs · 3 vies. W / Espace pour sauter, S pour glisser et E pour activer le bouclier. Chaque cristal vaut +100 points. La vitesse et les vagues d’obstacles augmentent à chaque secteur.'
   :'3 minutes · 12 secteurs. P1 : W / Espace pour sauter, S pour glisser, E pour le bouclier. P2 : ↑ / I pour sauter, ↓ / K pour glisser, Shift pour le bouclier. Le meilleur score gagne.';
  button.textContent='Lancer la course ✦';
 }else if(kind==='pause'){
  eyebrow.textContent='PAUSE · LE GLACIER ATTEND';title.textContent='On reprend le run ?';
  text.textContent='Le chronomètre de survie est arrêté. Reprends quand tu es prêt.';button.textContent='Reprendre ▶';
 }else{
  eyebrow.textContent=runner.whiteout?'00:03:00 · KPS CHALLENGE COMPLETE':'FIN DE COURSE · ARCTIC ARCADE';
  title.textContent=runner.whiteout?'Défi relevé !':'Course terminée !';
  text.textContent=message;button.textContent='Rejouer ↻';
  const active=runner.players.filter(p=>runner.mode==='solo'?p.id===1:true);
  const lines=active.map(p=>`P${p.id} : ${p.score.toLocaleString('fr-FR')} points · record ${readBest(p.id).toLocaleString('fr-FR')}`).join('  |  ');
  result.textContent=lines+(active.some(p=>p.newBest)?' · NOUVEAU RECORD !':'');result.hidden=false;
 }
 overlay.classList.remove('hidden');
}
function updateRunnerHud(){
 const p1=runner.players[0],p2=runner.players[1];if(!p1)return;
 $('#scoreP1').textContent=p1.score.toLocaleString('fr-FR');$('#bestP1').textContent=readBest(1).toLocaleString('fr-FR');
 $('#livesP1').textContent='♥ '.repeat(p1.lives).trim()||'OUT';
 $('#p2Hud').style.display=runner.mode==='duo'?'flex':'none';$('#p2BestHud').style.display=runner.mode==='duo'?'flex':'none';
 if(p2){$('#scoreP2').textContent=p2.score.toLocaleString('fr-FR');$('#bestP2').textContent=readBest(2).toLocaleString('fr-FR');$('#livesP2').textContent='♥ '.repeat(p2.lives).trim()||'OUT'}
 $('#speedValue').textContent=(runner.speed/BASE_SPEED).toFixed(1)+'×';
 $('#crystalCount').textContent=(p1.crystals+(runner.mode==='duo'&&p2?p2.crystals:0)).toString();
 $('#runnerModeLabel').textContent=runner.mode==='solo'?'SOLO':'DUO';
 $('#survivalTime').innerHTML=formatClock(runner.elapsed)+' <i>/ 00:03:00</i>';
 $('#survivalProgress').style.width=Math.min(100,runner.elapsed/MAX_SURVIVAL_SECONDS*100)+'%';
 const sector=getSector(),sectorText=String(sector).padStart(2,'0')+' / 12 · '+sectorNames[sector-1];
 $('#sectorLabel').textContent=sectorText;stage.dataset.sector=String(sector);
 if(sector!==runner.lastSector){runner.lastSector=sector;if(runner.elapsed>1)runnerToast('SECTEUR '+String(sector).padStart(2,'0')+' · '+sectorNames[sector-1])}
 $('#p1ShieldCount').textContent=p1.shieldCharges;$('#p2ShieldCount').textContent=p2?p2.shieldCharges:0;
 $('#p2ShieldBtn').style.display=runner.mode==='duo'?'inline-flex':'none';
 $('#pauseGameBtn').disabled=!runner.running;$('#pauseGameBtn').textContent=runner.paused?'Reprendre':'Pause';
}
function positionPlayer(p){
 const height=p.sliding?42:64;p.el.style.height=height+'px';p.el.style.bottom=(p.base+p.y)+'px';
 p.el.classList.toggle('sliding',p.sliding);p.el.classList.toggle('jumping',p.y>3);
 p.el.classList.toggle('running',p.active&&p.y<3&&!p.sliding);p.el.classList.toggle('shielded',p.shieldTimer>0);
}
function clearRunnerObjects(){
 obstacleLayer.innerHTML='';collectibleLayer.innerHTML='';effectLayer.innerHTML='';mountainLayer.innerHTML='';
 runner.obstacles=[];runner.crystals=[];runner.shields=[];runner.mountains=[];
}
function resetRunner(showOverlay=true){
 if(runner.raf)cancelAnimationFrame(runner.raf);
 runner.raf=0;runner.running=false;runner.paused=false;runner.gameOver=false;runner.whiteout=false;runner.whiteoutElapsed=0;app.playing=false;
 runner.elapsed=0;runner.speed=BASE_SPEED;runner.distance=0;runner.obstacleClock=.95;runner.crystalClock=1.15;runner.shieldClock=13;runner.mountainClock=.7;
 runner.last=0;runner.lastHud=0;runner.obstacleCount=0;runner.nextLane=1;runner.lastObstacleType='';runner.lastSector=1;
 clearRunnerObjects();stage.classList.remove('whiteout');stage.dataset.sector='1';
 const duo=runner.mode==='duo';
 runner.players=[makeRunnerPlayer(1),makeRunnerPlayer(2)];
 runner.players[0].active=true;runner.players[1].active=duo;
 runner.players[0].base=duo?stage.clientHeight*.5+3:19;runner.players[1].base=19;
 runner.players.forEach(p=>{
  p.x=stage.clientWidth*.13;p.el.style.left=p.x+'px';
  p.el.classList.remove('eliminated','invulnerable','sliding','jumping','shielded');
  p.el.style.opacity='1';p.slideInput=false;p.jumpInput=false;positionPlayer(p);
 });
 applySkinToPlayer(1);applySkinToPlayer(2);
 playerEls[1].style.display=duo?'block':'none';
 playerEls[1].setAttribute('aria-hidden',String(!duo));
 stage.classList.toggle('duo',duo);$('.runner-shell').classList.toggle('duo',duo);
 $('#p2TouchGroup').style.display=duo?'flex':'none';$('#p1TouchGroup').style.display='flex';
 $('#runnerSpeedLines').style.removeProperty('opacity');
 updateRunnerControlCopy();updateRunnerOverlay('ready');updateRunnerHud();
 $('#pauseGameBtn').disabled=true;
 if(showOverlay)$('#gameOverlay').classList.remove('hidden');else $('#gameOverlay').classList.add('hidden');
}
function buildObstacleElement(type){
 const el=document.createElement(type.tag);el.className='runner-obstacle '+type.type;el.setAttribute('aria-label',type.label);
 if(type.tag==='button'){el.type='button';el.disabled=true;el.tabIndex=-1}
 if(type.type==='spikes'||type.type==='crevasse'){
  const count=type.type==='spikes'?4:5;
  for(let i=0;i<count;i++){const li=document.createElement('li');el.append(li)}
 }else if(type.type==='mountain'){
  const cap=document.createElement('span');cap.className='mountain-snowcap';
  const rock=document.createElement('span');rock.className='mountain-rock';el.append(cap,rock);
 }else if(type.type==='wall')el.textContent='✦';
 else if(type.type==='snowball')el.textContent='❄';
 else if(type.type==='seal')el.textContent='🦭';
 else if(type.type==='icicle')el.textContent='▼';
 else if(type.type==='snowdrift')el.textContent='CONGÈRE';
 else if(type.type==='boulder')el.textContent='🧊';
 else if(type.type==='avalanche')el.textContent='❄';
 else if(type.type==='springboard')el.textContent='↗';
 return el;
}
function spawnObstacle(lane,extraX=0,forcedType=null){
 const p=runner.players[lane-1];
 if(!p||!p.active)return;
 const sector=getSector();let available=obstacleTypes.filter(t=>t.minSector<=sector);
 if(runner.lastObstacleType&&available.length>2)available=available.filter(t=>t.type!==runner.lastObstacleType);
 let type=forcedType?obstacleTypes.find(t=>t.type===forcedType&&t.minSector<=sector):null;
 if(!type)type=available[Math.floor(Math.random()*available.length)];
 if(!forcedType&&Math.random()<.045&&sector>=3)type=obstacleTypes.find(t=>t.type==='springboard');
 const el=buildObstacleElement(type),base=p.base;
 el.style.width=type.width+'px';el.style.height=type.height+'px';el.style.bottom=(base+type.offset)+'px';obstacleLayer.append(el);
 const obj={el,x:stage.clientWidth+35+extraX,lane,type:type.type,width:type.width,height:type.height,bottom:base+type.offset};
 el.style.transform=`translate3d(${obj.x}px,0,0)`;runner.obstacles.push(obj);runner.lastObstacleType=type.type;
}
const obstaclePairs=[
 {types:['spikes','icicle'],minSector:3},
 {types:['icicle','spikes'],minSector:3},
 {types:['wall','snowdrift'],minSector:5},
 {types:['snowdrift','wall'],minSector:5},
 {types:['crevasse','icicle'],minSector:6},
 {types:['icicle','crevasse'],minSector:6},
 {types:['avalanche','icicle'],minSector:8},
 {types:['icicle','avalanche'],minSector:8}
];
function spawnObstacleWave(lane,allowPair=true){
 const player=runner.players[lane-1];
 if(!player||!player.active)return 0;
 const sector=getSector();
 const pairChance=sector>=3?Math.min(.45,.13+(sector-3)*.035):0;
 const pairs=obstaclePairs.filter(pair=>pair.minSector<=sector);
 if(!allowPair||!pairs.length||Math.random()>=pairChance){
  spawnObstacle(lane);
  return 0;
 }
 const pair=pairs[Math.floor(Math.random()*pairs.length)];
 const pairGap=.88+Math.random()*.12;
 spawnObstacle(lane,0,pair.types[0]);
 spawnObstacle(lane,runner.speed*pairGap,pair.types[1]);
 return pairGap;
}
function spawnCrystalGroup(lane){
 const p=runner.players[lane-1];if(!p||!p.active)return;
 const count=Math.random()<.32?3:2,base=p.base,high=Math.random()<.45?82:50,start=stage.clientWidth+35;
 for(let i=0;i<count;i++){
  const el=document.createElement('span');el.className='runner-crystal';el.innerHTML='<span>✦</span>';
  el.setAttribute('aria-label','Cristal : 100 points');
  const y=base+high+(count===3&&i===1?18:0);el.style.bottom=y+'px';collectibleLayer.append(el);
  const obj={el,x:start+i*42,lane,bottom:y,width:28,height:34};el.style.transform=`translate3d(${obj.x}px,0,0)`;runner.crystals.push(obj);
 }
}
function spawnShieldPickup(lane){
 const p=runner.players[lane-1];if(!p||!p.active||p.shieldCharges>0||p.shieldTimer>0)return;
 const el=document.createElement('span');el.className='runner-shield-pickup';el.textContent='⬡';el.setAttribute('aria-label','Noyau de bouclier');
 const y=p.base+74;el.style.bottom=y+'px';collectibleLayer.append(el);
 const obj={el,x:stage.clientWidth+40,lane,bottom:y,width:34,height:38};el.style.transform=`translate3d(${obj.x}px,0,0)`;runner.shields.push(obj);
}
function spawnBackgroundMountain(){
 const el=document.createElement('div');el.className='runner-mountain-bg '+(Math.random()<.5?'mountain-tall':'mountain-wide');
 const w=130+Math.random()*150,h=85+Math.random()*125;
 el.style.width=w+'px';el.style.height=h+'px';el.style.bottom=(68+Math.random()*38)+'px';
 const cap=document.createElement('span');cap.className='runner-mountain-cap';
 const seam=document.createElement('i');seam.className='runner-mountain-seam';el.append(cap,seam);mountainLayer.append(el);
 const obj={el,x:stage.clientWidth+60,width:w,depth:.23+Math.random()*.12};el.style.transform=`translate3d(${obj.x}px,0,0)`;runner.mountains.push(obj);
}
function showScorePop(p,x,y){
 const el=document.createElement('span');el.className='runner-pop';el.textContent='+100';
 el.style.left=x+'px';el.style.bottom=(p.base+y+30)+'px';effectLayer.append(el);setTimeout(()=>el.remove(),850);
}
function updatePlayerPhysics(p,dt){
 if(!p.active)return;
 if(p.jumpInput&&p.onGround){p.vy=JUMP_VELOCITY;p.onGround=false;p.sliding=false}
 p.jumpInput=false;
 if(!p.onGround){p.vy-=GRAVITY*dt;p.y+=p.vy*dt;if(p.y<=0){p.y=0;p.vy=0;p.onGround=true}}
 p.sliding=!!p.slideInput&&p.onGround;positionPlayer(p);
}
function horizontalOverlap(p,obj){
 const playerLeft=p.x+13,playerRight=p.x+49,obstacleLeft=obj.x+5,obstacleRight=obj.x+obj.width-5;
 return playerRight>obstacleLeft&&playerLeft<obstacleRight;
}
function runnerCollision(p,obj){
 if(!horizontalOverlap(p,obj))return false;
 if(obj.type==='crevasse')return p.y<25;
 if(obj.type==='snowdrift'&&p.sliding)return false;
 const playerBottom=p.base+p.y,playerHeight=p.sliding?39:59;
 const obstacleBottom=obj.bottom+3,obstacleTop=obj.bottom+obj.height-3;
 return playerBottom<obstacleTop&&playerBottom+playerHeight>obstacleBottom;
}
function collectCrystal(p,obj){
 if(!horizontalOverlap(p,obj))return false;
 const bottom=p.base+p.y,top=bottom+(p.sliding?40:62);
 return top>obj.bottom+3&&bottom<obj.bottom+obj.height-3;
}
function activateShield(id){
 if(!runner.running)return;
 const p=runner.players[id-1];if(!p||!p.active)return;
 if(p.shieldCharges<=0){runnerToast('P'+id+' · AUCUN NOYAU DE BOUCLIER');return}
 if(p.shieldTimer>0){runnerToast('P'+id+' · BOUCLIER DÉJÀ ACTIF');return}
 p.shieldCharges--;p.shieldTimer=5.2;positionPlayer(p);updateRunnerHud();runnerToast('P'+id+' · BOUCLIER ACTIVÉ');
}
function eliminatePlayer(p,obj){
 if(!p.active||p.invulnerable>0)return;
 if(p.shieldTimer>0){p.shieldTimer=0;positionPlayer(p);p.invulnerable=.55;p.el.classList.add('invulnerable');runnerToast('P'+p.id+' · BOUCLIER ABSORBE LE CHOC');return}
 p.lives--;p.invulnerable=1.05;p.el.classList.add('invulnerable');
 runnerToast('P'+p.id+' · '+(p.lives?'ATTENTION · '+p.lives+' VIE(S)':'ÉLIMINÉ'));
 if(p.lives<=0){
  p.active=false;p.el.classList.remove('invulnerable','running','shielded');p.el.classList.add('eliminated');
  p.slideInput=false;p.jumpInput=false;saveBest(p,true);
 }
 updateRunnerHud();
 const survivors=runner.players.filter(q=>runner.mode==='solo'?q.id===1&&q.active:q.active);
 if(survivors.length===0)finishRunner('crash');
}
function updateRunnerObjects(dt){
 const dx=runner.speed*dt;
 for(let i=runner.obstacles.length-1;i>=0;i--){
  const o=runner.obstacles[i];o.x-=dx;o.el.style.transform=`translate3d(${o.x}px,0,0)`;
  const p=runner.players[o.lane-1];
  if(p&&p.active&&o.type==='springboard'&&p.onGround&&horizontalOverlap(p,o)){
   p.vy=JUMP_VELOCITY*1.24;p.onGround=false;p.sliding=false;o.el.classList.add('spring-triggered');
   runnerToast('TREMPLIN HTML · BOOST !');o.el.remove();runner.obstacles.splice(i,1);positionPlayer(p);continue;
  }
  if(p&&p.active&&o.type!=='springboard'&&runnerCollision(p,o))eliminatePlayer(p,o);
  if(o.x<-120){o.el.remove();runner.obstacles.splice(i,1)}
 }
 for(let i=runner.crystals.length-1;i>=0;i--){
  const c=runner.crystals[i];c.x-=dx;c.el.style.transform=`translate3d(${c.x}px,0,0)`;
  const p=runner.players[c.lane-1];
  if(p&&p.active&&collectCrystal(p,c)){
   c.el.remove();runner.crystals.splice(i,1);p.crystals++;
   p.score=Math.floor(p.distancePoints)+p.crystals*100;showScorePop(p,c.x,c.bottom-p.base);
   saveBest(p,true);updateRunnerHud();continue;
  }
  if(c.x<-55){c.el.remove();runner.crystals.splice(i,1)}
 }
 for(let i=runner.shields.length-1;i>=0;i--){
  const c=runner.shields[i];c.x-=dx;c.el.style.transform=`translate3d(${c.x}px,0,0)`;
  const p=runner.players[c.lane-1];
  if(p&&p.active&&horizontalOverlap(p,c)&&Math.abs((p.base+p.y+30)-(c.bottom+18))<80){
   p.shieldCharges=Math.min(1,p.shieldCharges+1);c.el.remove();runner.shields.splice(i,1);
   runnerToast('P'+p.id+' · NOYAU DE BOUCLIER +1');updateRunnerHud();continue;
  }
  if(c.x<-55){c.el.remove();runner.shields.splice(i,1)}
 }
 for(let i=runner.mountains.length-1;i>=0;i--){
  const m=runner.mountains[i];m.x-=dx*m.depth;m.el.style.transform=`translate3d(${m.x}px,0,0)`;
  if(m.x<-m.width-50){m.el.remove();runner.mountains.splice(i,1)}
 }
}
function updateRunnerScore(dt){
 runner.players.forEach(p=>{if(!p.active)return;p.distancePoints+=runner.speed*dt*.055;p.score=Math.floor(p.distancePoints)+p.crystals*100;saveBest(p)});
}
function triggerWhiteout(){
 if(runner.whiteout)return;
 runner.whiteout=true;runner.whiteoutElapsed=0;stage.classList.add('whiteout');
 const wall=document.createElement('div');wall.className='runner-final-whiteout';
 wall.innerHTML='<span>WHITEOUT</span><b>00:03:00</b><small>KPS CHALLENGE COMPLETE</small>';
 stage.append(wall);runnerToast('00:03:00 · KPS CHALLENGE COMPLETE');
}
function finishRunner(reason='crash'){
 runner.running=false;runner.paused=false;runner.gameOver=true;app.playing=false;
 if(runner.raf)cancelAnimationFrame(runner.raf);runner.raf=0;
 runner.players.filter(p=>runner.mode==='solo'?p.id===1:true).forEach(p=>saveBest(p,true));
 updateRunnerHud();
 let message='Pingu a parcouru '+Math.floor(runner.distance/10)+' mètres. Relance le run pour battre ton record.';
 if(reason==='whiteout'){
  if(runner.mode==='duo'){
   const p1=runner.players[0],p2=runner.players[1];
   const winner=p1.score===p2.score?'Égalité parfaite !':p1.score>p2.score?'Pingu 1 remporte le défi !':'Pingu 2 remporte le défi !';
   message='Trois minutes, douze secteurs et un Whiteout final. '+winner+' Les records restent enregistrés sur cet appareil.';
  }else{
   message='Trois minutes de survie ! Tu as traversé les douze secteurs du KPS Challenge. Fais une capture de ton score final pour le partager.';
  }
 }else if(runner.mode==='duo'){
  const p1=runner.players[0],p2=runner.players[1];
  const winner=p1.score===p2.score?'Égalité !':p1.score>p2.score?'Pingu 1 remporte la course !':'Pingu 2 remporte la course !';
  message=winner+' Chaque joueur conserve son propre record.';
 }
 updateRunnerOverlay('end',message);$('#pauseGameBtn').disabled=true;
}
function startRunner(){
 if(runner.running)return;
 if(runner.paused){
  runner.paused=false;runner.running=true;runner.last=performance.now();
  $('#gameOverlay').classList.add('hidden');$('#pauseGameBtn').textContent='Pause';
  runner.raf=requestAnimationFrame(runnerLoop);return;
 }
 if(runner.gameOver)resetRunner(false);
 runner.running=true;runner.gameOver=false;app.playing=true;runner.last=performance.now();
 $('#gameOverlay').classList.add('hidden');$('#pauseGameBtn').disabled=false;$('#startGameBtn').blur();stage.focus({preventScroll:true});
 runner.raf=requestAnimationFrame(runnerLoop);
}
function pauseRunner(){
 if(!runner.running)return;
 runner.running=false;runner.paused=true;app.playing=false;
 if(runner.raf)cancelAnimationFrame(runner.raf);runner.raf=0;
 updateRunnerOverlay('pause');$('#pauseGameBtn').textContent='Reprendre';
}
function runnerLoop(now){
 if(!runner.running)return;
 const dt=Math.min(.05,Math.max(.001,(now-runner.last)/1000));runner.last=now;
 const frameDistance=runner.speed*dt;
 runner.distance+=frameDistance;
 if(!runner.whiteout){
  runner.elapsed+=dt;const sector=getSector();
  runner.speed=Math.min(MAX_SPEED,BASE_SPEED+runner.elapsed*4.0);
  runner.obstacleClock-=dt;runner.crystalClock-=dt;runner.shieldClock-=dt;runner.mountainClock-=dt;
  if(runner.obstacleClock<=0){
   let pairDelay=0;
   if(runner.mode==='solo'){
    pairDelay=spawnObstacleWave(1,true);
   }else{
    // One Duo track may receive a paired wave; the other keeps a readable single hazard.
    const activeLanes=runner.players.filter(p=>p.active).map(p=>p.id);
    const pairLane=activeLanes[Math.floor(Math.random()*activeLanes.length)]||1;
    pairDelay=Math.max(
     spawnObstacleWave(1,pairLane===1),
     spawnObstacleWave(2,pairLane===2)
    );
   }
   runner.obstacleCount++;
   const nextWaveGap=Math.max(.72,1.28-(sector-1)*.05)+Math.random()*.10;
   runner.obstacleClock=nextWaveGap+pairDelay;
  }
  if(runner.crystalClock<=0){
   if(runner.mode==='solo')spawnCrystalGroup(1);
   else{spawnCrystalGroup(1);spawnCrystalGroup(2)}
   runner.crystalClock=Math.max(1.05,1.9-(sector-1)*.055)+Math.random()*.22;
  }
  if(runner.shieldClock<=0){
   if(runner.mode==='solo')spawnShieldPickup(1);
   else{spawnShieldPickup(1);spawnShieldPickup(2)}
   runner.shieldClock=Math.max(20,35-sector*1.1)+Math.random()*6;
  }
  if(runner.mountainClock<=0){spawnBackgroundMountain();runner.mountainClock=1.65+Math.random()*1.25}
  if(runner.elapsed>=MAX_SURVIVAL_SECONDS)triggerWhiteout();
 }else{
  runner.whiteoutElapsed+=dt;if(runner.whiteoutElapsed>=2.8){finishRunner('whiteout');return}
 }
 runner.players.forEach(p=>{
  if(p.active){
   updatePlayerPhysics(p,dt);
   if(p.invulnerable>0){p.invulnerable=Math.max(0,p.invulnerable-dt);if(!p.invulnerable)p.el.classList.remove('invulnerable')}
   if(p.shieldTimer>0){p.shieldTimer=Math.max(0,p.shieldTimer-dt);if(!p.shieldTimer)positionPlayer(p)}
  }
 });
 if(!runner.whiteout){
  updateRunnerObjects(dt);updateRunnerScore(dt);
  scenery.style.backgroundPositionX=(-runner.distance*.18)+'px';
  mountainLayer.style.opacity=String(.76+Math.min(.22,runner.speed/MAX_SPEED*.22));
  stage.classList.toggle('fast',runner.speed>620);
 }
 if(now-runner.lastHud>110){updateRunnerHud();runner.lastHud=now}
 if(runner.running)runner.raf=requestAnimationFrame(runnerLoop);
}
function setRunnerInput(id,key,value){
 const p=runner.players[id-1];
 if(!runner.running||!p||!p.active)return;
 if(key==='jump'){
  if(value&&p.onGround)p.jumpInput=true;
 }else if(key==='slide'){
  p.slideInput=!!value;
 }
}
function runnerKeydown(e){
 if(!runner.running)return;
 const target=e.target;
 if(target instanceof Element&&target.closest('input,textarea,select,[contenteditable="true"]'))return;
 const code=e.code||'',key=(e.key||'').toLowerCase(),duo=runner.mode==='duo';
 let handled=false;

 // Shared game controls
 if(code==='Escape'||code==='KeyP'||key==='escape'||key==='p'){
  pauseRunner();handled=true;
 }else if(code==='KeyE'||key==='e'){
  activateShield(1);handled=true;
 }else if(duo&&(code==='ShiftLeft'||code==='ShiftRight'||key==='shift')){
  activateShield(2);handled=true;
 }else{
  // Player 1: W / Space to jump, S to slide.
  const p1Jump=code==='KeyW'||code==='Space'||key==='w'||key===' ';
  const p1Slide=code==='KeyS'||key==='s';

  // Player 2: arrows are primary; I / K are alternatives for compact keyboards.
  const p2Jump=duo&&(code==='ArrowUp'||code==='KeyI'||key==='arrowup'||key==='i');
  const p2Slide=duo&&(code==='ArrowDown'||code==='KeyK'||key==='arrowdown'||key==='k');

  // In Solo, arrows remain alternate controls for Player 1.
  const soloJump=!duo&&(code==='ArrowUp'||key==='arrowup');
  const soloSlide=!duo&&(code==='ArrowDown'||key==='arrowdown');

  if(p1Jump||soloJump){if(!e.repeat)setRunnerInput(1,'jump',true);handled=true}
  if(p1Slide||soloSlide){setRunnerInput(1,'slide',true);handled=true}
  if(p2Jump){if(!e.repeat)setRunnerInput(2,'jump',true);handled=true}
  if(p2Slide){setRunnerInput(2,'slide',true);handled=true}
 }
 if(handled)e.preventDefault();
}
function runnerKeyup(e){
 const code=e.code||'',key=(e.key||'').toLowerCase(),duo=runner.mode==='duo';
 if(code==='KeyS'||key==='s')setRunnerInput(1,'slide',false);
 if(code==='ArrowDown'||code==='KeyK'||key==='arrowdown'||key==='k'){
  if(duo)setRunnerInput(2,'slide',false);
  else setRunnerInput(1,'slide',false);
 }
}
document.addEventListener('keydown',runnerKeydown,{capture:true});
document.addEventListener('keyup',runnerKeyup,{capture:true});
addEventListener('blur',()=>runner.players.forEach(p=>{p.slideInput=false;p.jumpInput=false}));
addEventListener('pagehide',()=>runner.players.forEach(p=>saveBest(p,true)));
document.addEventListener('visibilitychange',()=>{if(document.hidden&&runner.running)pauseRunner()});
function bindRunnerButton(id,playerId,action){
 const b=$('#'+id);if(!b)return;
 const down=e=>{e.preventDefault();b.classList.add('pressed');setRunnerInput(playerId,action,true);try{b.setPointerCapture(e.pointerId)}catch{}};
 const up=()=>{b.classList.remove('pressed');if(action==='slide')setRunnerInput(playerId,'slide',false)};
 b.addEventListener('pointerdown',down);['pointerup','pointercancel','lostpointercapture'].forEach(ev=>b.addEventListener(ev,up));
 if(action==='jump')b.addEventListener('click',()=>setRunnerInput(playerId,'jump',true));
}
bindRunnerButton('p1Jump',1,'jump');bindRunnerButton('p1Slide',1,'slide');
bindRunnerButton('p2Jump',2,'jump');bindRunnerButton('p2Slide',2,'slide');
$('#runnerPowerForm').addEventListener('submit',e=>{e.preventDefault();activateShield(1)});
$('#p2ShieldBtn').addEventListener('click',()=>activateShield(2));
$('#startGameBtn').addEventListener('click',startRunner);
$('#pauseGameBtn').addEventListener('click',()=>{if(runner.paused)startRunner();else pauseRunner()});
$('#resetGameBtn').addEventListener('click',()=>resetRunner(true));
addEventListener('resize',()=>{
 if(!runner.running)runner.players.forEach(p=>{p.base=runner.mode==='duo'&&p.id===1?stage.clientHeight*.5+3:19;p.x=stage.clientWidth*.13;positionPlayer(p)});
});
resetRunner(true);renderSkinWheel();updateRunnerControlCopy();
