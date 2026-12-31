'use strict';
(function(){
var S=window.NeonState,canvas=document.getElementById('game'),ctx=canvas.getContext('2d');
var $=function(id){return document.getElementById(id)};
/* CasiControl: shared wallet + admin control (guarded if absent). */
var CC = (typeof window !== 'undefined' && window.CasiControl) || null;
var CC_ID = 'neon-brick-breaker';
if (CC) CC.markIntegrated(CC_ID);
function ccInit(def) { return CC ? CC.initialBalance(def) : def; }
function ccSync(v) { if (CC) CC.syncBalance(v); }
function ccAdjust(amount, bet) { return CC ? CC.adjustPayout(amount, bet, CC_ID) : amount; }
function ccRecord(bet, paid) { if (CC) CC.recordRound(CC_ID, bet, paid); }
function ccForce() { return CC ? CC.shouldForceWin(CC_ID) : null; }
function ccBiasActive() { if (!CC) return false; var s = CC.settings(CC_ID);
  return !!(s.enabled && +s.targetRtp !== 97 && (s.winFrequency === null || s.winFrequency === undefined || s.winFrequency === '')); }
function ccDecision(p) { var f = ccForce(); if (f !== null) return f;
  if (ccBiasActive()) { var bp = CC.biasProbability(p, CC_ID); if (bp !== p) return Math.random() < bp; } return null; }
function ccRefill(current, defAmt) { var amt = defAmt;
  if (typeof prompt !== 'undefined') { var v = prompt('Load wallet \u2014 enter coins to add:', String(defAmt));
    if (v === null) return null; amt = parseFloat(v); if (!(amt > 0)) return null; }
  amt = Math.round(amt * 100) / 100;
  if (CC) { CC.syncBalance(current); return CC.addWallet(amt); } return current + amt; }
var balance=ccInit(+(localStorage.getItem('nbbBalance')||1000)),best=+(localStorage.getItem('nbbBest')||0);
var entry=0,level=1,score=0,lives=3,combo=1,state='ready',sound=true,last=0,shake=0;
var paddle={x:235,w:90},balls=[],bricks=[],particles=[],powerups=[],lasers=[];
var wideUntil=0,laserUntil=0,laserCooldown=0,breakSeed=0,paid=false,rewardPaid=false;
function fmt(n){return n.toLocaleString('en-US')}
function save(){localStorage.setItem('nbbBalance',balance);localStorage.setItem('nbbBest',best);ccSync(balance)}
function beep(f,d){if(!sound)return;try{var a=beep.ctx||(beep.ctx=new(window.AudioContext||window.webkitAudioContext)()),o=a.createOscillator(),g=a.createGain();o.frequency.value=f;o.type='triangle';g.gain.setValueAtTime(.06,a.currentTime);g.gain.exponentialRampToValueAtTime(.001,a.currentTime+(d||.07));o.connect(g).connect(a.destination);o.start();o.stop(a.currentTime+(d||.07));}catch(e){}}
function toast(t){var el=$('toast');el.textContent=t;el.classList.remove('hidden');clearTimeout(toast.t);toast.t=setTimeout(function(){el.classList.add('hidden')},1500)}
function banner(t,p,show){$('bannerTitle').textContent=t;$('bannerText').textContent=p;$('banner').classList.toggle('hidden',!show)}
function resetBall(){balls=[{x:paddle.x+paddle.w/2,y:S.PADDLE_Y-9,vx:170,vy:-320,trail:[]}]}
function setup(nextLevel){
  level=nextLevel||1;score=0;lives=3;combo=1;bricks=S.createLevel(level);particles=[];powerups=[];lasers=[];wideUntil=laserUntil=0;paddle.w=90;paddle.x=(S.W-paddle.w)/2;resetBall();state='ready';paid=false;rewardPaid=false;update();banner('READY?','Drag to move · Tap to launch',true);
}
function update(){
  $('balance').textContent=fmt(balance);$('score').textContent=fmt(score);$('level').textContent=level;$('best').textContent=fmt(best);
  $('lives').textContent='●'.repeat(Math.max(0,lives))+'○'.repeat(Math.max(0,3-lives));$('combo').textContent='×'+combo;
  var now=performance.now();$('wideState').textContent=wideUntil>now?Math.ceil((wideUntil-now)/1000)+'s':'—';
  $('laserState').textContent=laserUntil>now?Math.ceil((laserUntil-now)/1000)+'s':'—';$('multiState').textContent='×'+balls.length;
  $('startBtn').textContent=state==='playing'?'● PLAYING':state==='paused'?'▶ RESUME':'▶ START';
}
function burst(x,y,color,n){for(var i=0;i<(n||18);i++){var a=Math.random()*6.283,v=40+Math.random()*170;particles.push({x:x,y:y,vx:Math.cos(a)*v,vy:Math.sin(a)*v-35,life:.55+Math.random()*.45,color:color,r:2+Math.random()*3});}}
function start(){
  if(state==='paused'){state='playing';banner('','','');update();return}
  if(state==='playing')return;
  if(state==='over'||state==='clear')setup(state==='clear'?level+1:1);
  if(!paid){if(balance<entry){toast('Not enough coins — FREE mode!');entry=0;document.querySelectorAll('.entry').forEach(function(b){b.classList.toggle('selected',+b.dataset.entry===0)});}balance-=entry;paid=true;}
  state='playing';banner('','','');beep(660,.09);save();update();
}
function finish(cleared){
  if(rewardPaid)return;rewardPaid=true;state=cleared?'clear':'over';
  var reward=ccAdjust(S.coinReward(score,entry,cleared),entry);balance+=reward;ccRecord(entry,reward);best=Math.max(best,score);save();
  banner(cleared?'LEVEL CLEAR!':'GAME OVER',(cleared?'Prize ':'Score coins ')+reward+' coins · Tap START',true);
  burst(S.W/2,150,cleared?'#facc15':'#fb7185',70);beep(cleared?880:180,.25);update();
}
function loseBall(ball){
  balls=balls.filter(function(b){return b!==ball});combo=1;
  if(balls.length)return;
  lives--;shake=8;beep(140,.2);
  if(lives<=0){finish(false);return}
  paddle.w=wideUntil>performance.now()?132:90;resetBall();state='ready';banner(lives+' LIVES LEFT','Tap START to launch',true);update();
}
function applyPower(type,x,y){
  var now=performance.now();
  if(type==='wide'){wideUntil=now+12000;paddle.w=132;toast('WIDE PADDLE!')}
  if(type==='laser'){laserUntil=now+12000;toast('LASER ONLINE — tap LASER!')}
  if(type==='life'){lives=Math.min(5,lives+1);toast('+1 LIFE!')}
  if(type==='multi'){var src=balls.slice();src.forEach(function(b){if(balls.length<5)balls.push({x:b.x,y:b.y,vx:-b.vx||180,vy:b.vy,trail:[]})});toast('MULTIBALL ×'+balls.length+'!')}
  burst(x,y,'#fff',24);beep(990,.12);update();
}
function breakBrick(b){
  score+=S.scoreForBrick(b.maxHp)*combo;combo=Math.min(9,combo+1);burst(b.x+b.w/2,b.y+b.h/2,b.color,22);beep(520+b.maxHp*90,.06);
  breakSeed++;if(breakSeed%7===0)powerups.push({x:b.x+b.w/2,y:b.y+b.h,vy:105,type:S.powerupFor(breakSeed+level)});
  if(!bricks.length)finish(true);
}
function fireLaser(){
  var now=performance.now();if(state!=='playing'||laserUntil<=now||now<laserCooldown){if(state==='playing')toast('Catch L for laser!');return}
  laserCooldown=now+260;lasers.push({x:paddle.x+10,y:S.PADDLE_Y-4},{x:paddle.x+paddle.w-10,y:S.PADDLE_Y-4});beep(1200,.05);
}
function step(dt){
  if(state!=='playing')return;
  var now=performance.now();
  if(wideUntil&&wideUntil<=now){wideUntil=0;paddle.w=90;paddle.x=S.clamp(paddle.x,0,S.W-paddle.w)}
  balls.slice().forEach(function(ball){
    ball.trail.push({x:ball.x,y:ball.y});if(ball.trail.length>12)ball.trail.shift();
    var steps=4;for(var i=0;i<steps;i++){var ev=S.stepBall(ball,paddle,bricks,dt/steps);
      ev.forEach(function(e){if(e.type==='brickBreak')breakBrick(e.brick);if(e.type==='brickHit'){burst(ball.x,ball.y,e.brick.color,7);beep(300,.04)}if(e.type==='paddle')beep(440,.04);if(e.type==='lost')loseBall(ball);});
      if(state!=='playing')break;
    }
  });
  powerups=powerups.filter(function(p){p.y+=p.vy*dt;
    if(p.y>S.PADDLE_Y-8&&p.y<S.PADDLE_Y+22&&p.x>paddle.x-14&&p.x<paddle.x+paddle.w+14){applyPower(p.type,p.x,p.y);return false}
    return p.y<S.H+20;});
  lasers=lasers.filter(function(l){l.y-=520*dt;var hit=false;
    for(var i=0;i<bricks.length;i++){var b=bricks[i];if(l.x>b.x&&l.x<b.x+b.w&&l.y>b.y&&l.y<b.y+b.h){b.hp--;hit=true;if(b.hp<=0){bricks.splice(i,1);breakBrick(b)}else burst(l.x,l.y,b.color,8);break}}
    return !hit&&l.y>-20;});
  update();
}
function roundRect(x,y,w,h,r){ctx.beginPath();ctx.moveTo(x+r,y);ctx.arcTo(x+w,y,x+w,y+h,r);ctx.arcTo(x+w,y+h,x,y+h,r);ctx.arcTo(x,y+h,x,y,r);ctx.arcTo(x,y,x+w,y,r);ctx.closePath()}
function draw(){
  ctx.save();if(shake>0){ctx.translate((Math.random()-.5)*shake,(Math.random()-.5)*shake);shake*=.86;if(shake<.3)shake=0}
  var g=ctx.createLinearGradient(0,0,0,S.H);g.addColorStop(0,'rgba(18,4,46,.88)');g.addColorStop(.65,'rgba(8,10,48,.82)');g.addColorStop(1,'rgba(40,4,54,.9)');ctx.fillStyle=g;ctx.fillRect(0,0,S.W,S.H);
  ctx.strokeStyle='rgba(103,232,249,.14)';ctx.lineWidth=1;for(var x=0;x<=S.W;x+=40){ctx.beginPath();ctx.moveTo(x,0);ctx.lineTo(x,S.H);ctx.stroke()}for(var y=0;y<=S.H;y+=40){ctx.beginPath();ctx.moveTo(0,y);ctx.lineTo(S.W,y);ctx.stroke()}
  bricks.forEach(function(b){ctx.save();ctx.shadowColor=b.color;ctx.shadowBlur=13;var bg=ctx.createLinearGradient(b.x,b.y,b.x,b.y+b.h);bg.addColorStop(0,'#ffffff');bg.addColorStop(.28,b.color);bg.addColorStop(1,'#1e1b4b');ctx.fillStyle=bg;roundRect(b.x,b.y,b.w,b.h,7);ctx.fill();ctx.shadowBlur=0;ctx.strokeStyle='rgba(255,255,255,.85)';ctx.lineWidth=1.4;ctx.stroke();ctx.fillStyle='rgba(255,255,255,.42)';roundRect(b.x+5,b.y+3,b.w-10,5,3);ctx.fill();
    if(b.hp<b.maxHp){ctx.strokeStyle='rgba(20,10,40,.75)';ctx.beginPath();ctx.moveTo(b.x+10,b.y+3);ctx.lineTo(b.x+b.w/2,b.y+b.h-3);ctx.lineTo(b.x+b.w-12,b.y+5);ctx.stroke()}
    ctx.restore();});
  powerups.forEach(function(p){var c={wide:'#22d3ee',multi:'#ec4899',laser:'#facc15',life:'#4ade80'}[p.type],t={wide:'W',multi:'M',laser:'L',life:'+'}[p.type];ctx.save();ctx.shadowColor=c;ctx.shadowBlur=16;ctx.fillStyle=c;roundRect(p.x-17,p.y-11,34,22,11);ctx.fill();ctx.fillStyle='#111827';ctx.font='15px Bungee';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(t,p.x,p.y+1);ctx.restore();});
  lasers.forEach(function(l){ctx.save();ctx.shadowColor='#facc15';ctx.shadowBlur=13;ctx.fillStyle='#fef08a';roundRect(l.x-3,l.y-16,6,20,3);ctx.fill();ctx.restore();});
  particles=particles.filter(function(p){p.x+=p.vx/60;p.y+=p.vy/60;p.vy+=180/60;p.life-=1/60;ctx.globalAlpha=Math.max(0,p.life);ctx.fillStyle=p.color;ctx.beginPath();ctx.arc(p.x,p.y,p.r,0,6.283);ctx.fill();ctx.globalAlpha=1;return p.life>0});
  ctx.save();ctx.shadowColor='#d946ef';ctx.shadowBlur=20;var pg=ctx.createLinearGradient(paddle.x,0,paddle.x+paddle.w,0);pg.addColorStop(0,'#22d3ee');pg.addColorStop(.5,'#f8fafc');pg.addColorStop(1,'#ec4899');ctx.fillStyle=pg;roundRect(paddle.x,S.PADDLE_Y,paddle.w,S.PADDLE_H,8);ctx.fill();ctx.strokeStyle='#fff';ctx.stroke();ctx.restore();
  if(laserUntil>performance.now()){ctx.fillStyle='#facc15';[paddle.x+10,paddle.x+paddle.w-10].forEach(function(x){ctx.beginPath();ctx.arc(x,S.PADDLE_Y-3,5,0,6.283);ctx.fill()});}
  balls.forEach(function(ball){ball.trail.forEach(function(t,i){ctx.globalAlpha=i/ball.trail.length*.35;ctx.fillStyle='#67e8f9';ctx.beginPath();ctx.arc(t.x,t.y,3+i*.3,0,6.283);ctx.fill()});ctx.globalAlpha=1;ctx.save();ctx.shadowColor='#22d3ee';ctx.shadowBlur=20;var bg2=ctx.createRadialGradient(ball.x-3,ball.y-3,1,ball.x,ball.y,9);bg2.addColorStop(0,'#fff');bg2.addColorStop(.45,'#a5f3fc');bg2.addColorStop(1,'#2563eb');ctx.fillStyle=bg2;ctx.beginPath();ctx.arc(ball.x,ball.y,S.BALL_R,0,6.283);ctx.fill();ctx.restore();});
  ctx.restore();
}
function loop(ts){var dt=Math.min(.033,(ts-last)/1000||0);last=ts;step(dt);draw();requestAnimationFrame(loop)}
function moveTo(clientX){var r=canvas.getBoundingClientRect(),x=(clientX-r.left)/r.width*S.W;paddle.x=S.clamp(x-paddle.w/2,0,S.W-paddle.w);if(state==='ready'&&balls[0])balls[0].x=paddle.x+paddle.w/2;}
canvas.addEventListener('pointermove',function(e){moveTo(e.clientX)});
canvas.addEventListener('pointerdown',function(e){moveTo(e.clientX);if(state==='ready'||state==='over'||state==='clear')start();else if(laserUntil>performance.now())fireLaser();});
document.addEventListener('keydown',function(e){if(e.key==='ArrowLeft')paddle.x=S.clamp(paddle.x-28,0,S.W-paddle.w);if(e.key==='ArrowRight')paddle.x=S.clamp(paddle.x+28,0,S.W-paddle.w);if(e.key===' '){e.preventDefault();state==='playing'?fireLaser():start()}});
document.querySelectorAll('.entry').forEach(function(b){b.onclick=function(){if(state==='playing')return;entry=+b.dataset.entry;document.querySelectorAll('.entry').forEach(function(x){x.classList.toggle('selected',x===b)});beep(700,.05)}});
$('startBtn').onclick=start;
$('pauseBtn').onclick=function(){if(state==='playing'){state='paused';banner('PAUSED','Tap RESUME',true)}else if(state==='paused')start();update()};
$('laserBtn').onclick=fireLaser;
$('restartBtn').onclick=function(){if(paid&&!rewardPaid)ccRecord(entry,0);setup(1);toast('Fresh game!')};
(function(){var bp=document.querySelector('.plaque.balance');if(!bp)return;bp.style.cursor='pointer';
bp.title='Tap to load wallet';bp.onclick=function(){if(state==='playing')return;
var nb=ccRefill(balance,1000);if(nb===null)return;var added=nb-balance;balance=nb;save();update();
toast('+'+fmt(added)+' coins');beep(990,.15)};})();
$('infoBtn').onclick=function(){$('help').classList.remove('hidden')};
$('closeHelp').onclick=function(){$('help').classList.add('hidden')};
$('soundBtn').onclick=function(){sound=!sound;$('soundBtn').textContent=sound?'♪':'×';toast(sound?'Sound ON':'Sound OFF')};
window.__neon={start:start,setup:setup,state:function(){return{state:state,score:score,lives:lives,bricks:bricks.length,balls:balls.length,balance:balance}},applyPower:applyPower};
setup(1);requestAnimationFrame(loop);
})();
