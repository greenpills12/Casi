'use strict';
(function(){
  var S=window.ThanosSnapState;
  var $=function(id){return document.getElementById(id);};
  var saved=[]; try{saved=JSON.parse(localStorage.getItem('thanos-snap-gems')||'[]');}catch(e){}
  /* CasiControl: shared wallet + admin control (guarded if absent). */
  var CC = (typeof window !== 'undefined' && window.CasiControl) || null;
  var CC_ID = 'thanos-snap';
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
  var game=S.createGame(ccInit(5000),saved);
  var spinning=false,autoLeft=0,turbo=false,sound=true,audio=null;
  var cells=[];
  var reels=$('reels');
  for(var r=0;r<3;r++)for(var c=0;c<5;c++){
    var d=document.createElement('div');d.className='cell';d.dataset.reel=c;d.dataset.row=r;
    d.innerHTML='<span class="sym"></span>';reels.appendChild(d);cells.push(d);
  }
  function cellAt(reel,row){return cells[row*5+reel];}
  function setSym(reel,row,sym){cellAt(reel,row).firstChild.className='sym sym-'+sym;}
  function fmt(n){return n.toLocaleString('en-US');}
  function beep(f,t,dur){if(!sound)return;try{
    audio=audio||new (window.AudioContext||window.webkitAudioContext)();
    var o=audio.createOscillator(),g=audio.createGain();o.frequency.value=f;o.type='triangle';
    g.gain.setValueAtTime(.12,audio.currentTime+t);g.gain.exponentialRampToValueAtTime(.001,audio.currentTime+t+dur);
    o.connect(g).connect(audio.destination);o.start(audio.currentTime+t);o.stop(audio.currentTime+t+dur);
  }catch(e){}}
  function renderCollection(justLit){
    document.querySelectorAll('.socket').forEach(function(el){
      var lit=game.collected.indexOf(el.dataset.gem)>=0||(justLit&&justLit.indexOf(el.dataset.gem)>=0);
      el.classList.toggle('lit',lit);
      el.style.backgroundImage=lit?'var(--'+el.dataset.gem+')':'none';
    });
    $('gemCount').textContent=(justLit?Math.min(6,game.collected.length+justLit.length):game.collected.length)+'/6';
  }
  function render(win){
    ccSync(game.balance);
    $('balanceVal').textContent=fmt(game.balance);
    $('betVal').textContent=fmt(S.BETS[game.betIndex]);
    if(win!=null)$('winVal').textContent=fmt(win);
    $('fsBadge').hidden=game.freeSpins<=0;
    $('fsVal').textContent=game.freeSpins;
    $('spinLabel').textContent=game.freeSpins>0?'FREE':'SPIN';
    renderCollection();
  }
  function banner(t){$('bannerText').textContent=t;}
  function showGrid(grid){for(var c=0;c<5;c++)for(var r=0;r<3;r++)setSym(c,r,grid[c][r]);}
  /* --- live rolling reels: symbols stream downward, blur, stagger, bounce --- */
  var ROLL_REDUCED=window.matchMedia&&window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  function rollStrip(left,top,width,height,pitch,finalSyms,duration,delayMs){
    return new Promise(function(resolve){
      var col=document.createElement('div');col.className='rollCol';
      col.style.left=left+'px';col.style.top=top+'px';
      col.style.width=width+'px';col.style.height=height+'px';
      var strip=document.createElement('div');strip.className='rollStrip';
      var seq=[S.SYMBOLS[Math.floor(Math.random()*S.SYMBOLS.length)]].concat(finalSyms);
      var extra=14+Math.floor(Math.random()*5);
      for(var i=0;i<extra;i++)seq.push(S.SYMBOLS[Math.floor(Math.random()*S.SYMBOLS.length)]);
      seq.forEach(function(symbol){
        var item=document.createElement('div');item.className='rollItem';
        item.style.height=pitch+'px';
        var d=document.createElement('div');d.className='sym sym-'+symbol;
        item.appendChild(d);strip.appendChild(item);
      });
      col.appendChild(strip);reels.appendChild(col);
      var rowsVisible=Math.max(1,Math.round(height/pitch));
      var finalY=-pitch,startY=-(seq.length-rowsVisible)*pitch,finished=false;
      function done(){if(finished)return;finished=true;col.remove();resolve();}
      if(ROLL_REDUCED||!strip.animate){done();return;}
      var anim=strip.animate([
        {transform:'translateY('+startY+'px)',filter:'blur(2.6px) saturate(1.25)',offset:0},
        {transform:'translateY('+(finalY+(startY-finalY)*0.12)+'px)',filter:'blur(2px) saturate(1.2)',offset:0.62},
        {transform:'translateY('+(finalY+9)+'px)',filter:'blur(.4px)',offset:0.86},
        {transform:'translateY('+(finalY-4)+'px)',filter:'blur(0)',offset:0.94},
        {transform:'translateY('+finalY+'px)',filter:'blur(0)',offset:1}
      ],{duration:duration,delay:delayMs,easing:'cubic-bezier(.15,.72,.22,1)',fill:'backwards'});
      anim.onfinish=done;setTimeout(done,duration+delayMs+400);
    });
  }
  function rollGrid(grid,isTurbo,onLand){
    var jobs=[];
    for(var c=0;c<5;c++)(function(reel){
      var top=cellAt(reel,0),bottom=cellAt(reel,2);
      var pitch=cellAt(reel,1).offsetTop-top.offsetTop;
      for(var r=0;r<3;r++)cellAt(reel,r).firstChild.style.visibility='hidden';
      var finals=[grid[reel][0],grid[reel][1],grid[reel][2]];
      var dur=(780+reel*180)*(isTurbo?0.45:1);
      jobs.push(rollStrip(top.offsetLeft,top.offsetTop,top.offsetWidth,
        bottom.offsetTop+bottom.offsetHeight-top.offsetTop,pitch,finals,dur,reel*45)
        .then(function(){
          for(var r2=0;r2<3;r2++){
            var el=cellAt(reel,r2);
            el.firstChild.style.visibility='';
            el.classList.remove('landed');void el.offsetWidth;el.classList.add('landed');
            (function(e){setTimeout(function(){e.classList.remove('landed');},320);})(el);
          }
          if(onLand)onLand(reel);
        }));
    })(c);
    return Promise.all(jobs);
  }

  var startGrid=[['gem-purple','planet','star'],['crown','gem-blue','gauntlet'],['star','wild','gem-red'],
    ['gem-green','planet','crown'],['scatter','gem-yellow','star']];
  showGrid(startGrid);render(0);

  // paytable
  var names={'gem-purple':'Power Purple','gem-blue':'Space Blue','gem-red':'Reality Red','gem-orange':'Soul Orange',
    'gem-green':'Time Green','gem-yellow':'Mind Yellow',gauntlet:'Gauntlet',crown:'Cosmic Crown',planet:'Planet',star:'Star'};
  var order=['gauntlet','crown','planet','star'].concat(S.GEMS);
  $('paytable').innerHTML=order.map(function(s){
    return '<div class="payRow"><i class="sym-'+s+'"></i><b>'+names[s]+'</b><span>3·'+S.PAY[s][0]+'&nbsp; 4·'+S.PAY[s][1]+'&nbsp; 5·'+S.PAY[s][2]+'</span></div>';
  }).join('');

  function flyCoins(){
    var layer=$('flyLayer');
    for(var i=0;i<16;i++){
      var coin=document.createElement('span');coin.className='flyCoin';
      coin.style.left=(330+Math.random()*240)+'px';coin.style.top=(190+Math.random()*90)+'px';
      layer.appendChild(coin);
      (function(el){requestAnimationFrame(function(){
        el.style.transform='translate('+(Math.random()*260-380)+'px,'+(130+Math.random()*70)+'px) scale(.55)';
        el.style.opacity='0';setTimeout(function(){el.remove();},900);
      });})(coin);
    }
  }
  function celebrateGem(gem,done){
    var toast=$('gemToast');
    $('gemToastIcon').style.backgroundImage='var(--'+gem+')';
    $('gemToastText').textContent=S.GEM_NAMES[gem].toUpperCase()+' FOUND!';
    toast.hidden=false;beep(880,0,.25);beep(1320,.12,.35);
    renderCollection([gem]);
    setTimeout(function(){toast.hidden=true;renderCollection();done&&done();},turbo?650:1250);
  }
  function celebrateSnap(snap,done){
    var ov=$('snapOverlay'),dust=$('snapDust');dust.innerHTML='';
    for(var i=0;i<130;i++){
      var p=document.createElement('i'),size=3+Math.random()*9;
      p.style.width=p.style.height=size+'px';
      p.style.left=(38+Math.random()*24)+'%';p.style.top=(30+Math.random()*30)+'%';
      p.style.setProperty('--dx',(Math.random()*760-380)+'px');
      p.style.setProperty('--dy',(Math.random()*420-260)+'px');
      p.style.animationDelay=(Math.random()*.5)+'s';
      dust.appendChild(p);
    }
    $('snapAmount').textContent=fmt(snap.prize);
    ov.hidden=false;beep(196,0,.7);beep(392,.15,.7);beep(784,.3,.9);beep(1568,.5,1);
    flyCoins();
    var closed=false;
    function close(){if(closed)return;closed=true;ov.hidden=true;renderCollection();done&&done();}
    $('snapClose').onclick=close;
    setTimeout(close,turbo?1800:4200);
  }
  function showWin(result,done){
    if(result.totalWin<=0){done&&done();return;}
    var chips=[];
    var grouped={};
    result.wins.forEach(function(w){var k=w.symbol+'x'+w.count;grouped[k]=(grouped[k]||0)+w.amount;});
    Object.keys(grouped).forEach(function(k){
      var parts=k.split('x');chips.push({sym:parts[0],label:'×'+parts[1]+' · '+fmt(Math.round(grouped[k]))});
    });
    if(result.scatterWin>0)chips.push({sym:'scatter',label:result.scatterCount+' · '+fmt(result.scatterWin)});
    if(result.duplicateWin>0)chips.push({sym:'gem-purple',label:'duplicate gems · '+fmt(result.duplicateWin)});
    $('winTitle').textContent=result.snap?'SNAP WIN':(result.totalWin>=S.BETS[game.betIndex]*8?'BIG WIN':'WIN');
    $('winAmount').textContent=fmt(result.totalWin);
    $('winChips').innerHTML=chips.map(function(ch){
      return '<span class="chip"><i class="sym-'+ch.sym+'"></i>'+ch.label+'</span>';}).join('');
    $('winOverlay').hidden=false;flyCoins();beep(659,0,.25);beep(988,.12,.4);
    setTimeout(function(){$('winOverlay').hidden=true;done&&done();},turbo?700:1500);
  }
  function settle(result){
    showGrid(result.grid);
    var winCells={};
    result.wins.forEach(function(w){w.cells.forEach(function(c){winCells[c[0]+','+c[1]]=1;});});
    result.scatterCells.forEach(function(c){if(result.scatterCount>=3)winCells[c[0]+','+c[1]]=1;});
    cells.forEach(function(el){
      var k=el.dataset.reel+','+el.dataset.row;
      el.classList.toggle('win',!!winCells[k]);
      el.classList.toggle('dim',Object.keys(winCells).length>0&&!winCells[k]);
    });
    try{localStorage.setItem('thanos-snap-gems',JSON.stringify(game.collected));}catch(e){}
    render(result.totalWin);
    if(result.freeSpinsAwarded)banner(result.freeSpinsAwarded+' FREE SPINS!');
    else if(result.snap)banner('SNAP! TOP PRIZE '+fmt(result.snap.prize)+'!');
    else if(result.newGems.length)banner(S.GEM_NAMES[result.newGems[0]].toUpperCase()+' COLLECTED!');
    else if(result.totalWin>0)banner('WIN '+fmt(result.totalWin)+'!');
    else banner(game.freeSpins>0?'FREE SPIN — GOOD LUCK!':'COLLECT ALL 6 GEMS — SNAP!');
    var chain=function(){
      showWin(result,function(){
        spinning=false;$('spinBtn').disabled=false;render(result.totalWin);
        if(autoLeft>0){autoLeft--;updateAuto();if(autoLeft>0)setTimeout(spin,turbo?120:420);else banner('AUTOPLAY DONE');}
        else if(game.freeSpins>0)setTimeout(spin,turbo?150:550);
      });
    };
    if(result.snap){
      // show full gauntlet first, then snap, collection already reset in state
      var all=S.GEMS.slice();
      document.querySelectorAll('.socket').forEach(function(el){el.classList.add('lit');el.style.backgroundImage='var(--'+el.dataset.gem+')';});
      $('gemCount').textContent='6/6';
      setTimeout(function(){celebrateSnap(result.snap,chain);},turbo?350:900);
    }else if(result.newGems.length){
      var queue=result.newGems.slice();
      (function next(){var g=queue.shift();if(!g){chain();return;}celebrateGem(g,next);})();
    }else chain();
  }
  function spin(){
    if(spinning)return;
    if(game.freeSpins<=0&&game.balance<S.BETS[game.betIndex]){
      banner('TAP BALANCE TO REFILL!');autoLeft=0;updateAuto();return;
    }
    spinning=true;$('spinBtn').disabled=true;
    cells.forEach(function(el){el.classList.remove('win','dim');});
    banner(game.freeSpins>0?'FREE SPIN…':'THE GAUNTLET TURNS…');beep(440,0,.15);
    var ccBet=S.BETS[game.betIndex],ccWasFree=game.freeSpins>0,ccF=ccForce();
    var ccSnap={balance:game.balance,freeSpins:game.freeSpins,spins:game.spins,
      collected:game.collected.slice(),snaps:game.snaps};
    var result=S.playSpin(game,Math.random);
    for(var ccTry=0;ccF!==null&&ccTry<60&&((ccF&&result.totalWin<=0)||(!ccF&&result.totalWin>0));ccTry++){
      game.balance=ccSnap.balance;game.freeSpins=ccSnap.freeSpins;game.spins=ccSnap.spins;
      game.collected=ccSnap.collected.slice();game.snaps=ccSnap.snaps;
      result=S.playSpin(game,Math.random);
    }
    if(result.totalWin>0){var ccAdj=ccAdjust(result.totalWin,ccBet);
      game.balance+=ccAdj-result.totalWin;result.totalWin=ccAdj;result.balance=game.balance;}
    ccRecord(ccWasFree?0:ccBet,result.totalWin);ccSync(game.balance);
    rollGrid(result.grid,turbo,function(reel){
      for(var r=0;r<3;r++)setSym(reel,r,result.grid[reel][r]);
      beep(300+reel*60,0,.08);
    }).then(function(){settle(result);});
  }
  function updateAuto(){
    $('autoLabel').textContent=autoLeft>0?'STOP '+autoLeft:'AUTOPLAY';
    $('autoBtn').classList.toggle('on',autoLeft>0);
  }
  $('spinBtn').onclick=function(){autoLeft=0;updateAuto();spin();};
  $('autoBtn').onclick=function(){
    if(autoLeft>0){autoLeft=0;updateAuto();banner('AUTOPLAY STOPPED');return;}
    autoLeft=25;updateAuto();spin();
  };
  function setTurbo(v){turbo=v;$('turboBtn').classList.toggle('on',v);$('turboBtn').setAttribute('aria-pressed',v);
    $('turboToggle').classList.toggle('on',v);$('turboToggle').querySelector('.toggleText').textContent=v?'ON':'OFF';}
  $('turboBtn').onclick=function(){setTurbo(!turbo);};
  $('betMinus').onclick=function(){if(!spinning&&game.freeSpins<=0&&game.betIndex>0){game.betIndex--;render();}};
  $('betPlus').onclick=function(){if(!spinning&&game.freeSpins<=0&&game.betIndex<S.BETS.length-1){game.betIndex++;render();}};
  $('balancePlaque').onclick=function(){if(!spinning){var nb=ccRefill(game.balance,5000);
    if(nb===null)return;var added=nb-game.balance;game.balance=nb;render();
    banner('REFILLED +'+fmt(added));beep(988,0,.25);}};
  $('infoBtn').onclick=function(){$('helpOverlay').hidden=false;};
  $('helpClose').onclick=function(){$('helpOverlay').hidden=true;};
  $('settingsBtn').onclick=function(){$('settingsOverlay').hidden=false;};
  $('settingsClose').onclick=function(){$('settingsOverlay').hidden=true;};
  function setSound(v){sound=v;$('soundToggle').classList.toggle('on',v);
    $('soundToggle').querySelector('.toggleText').textContent=v?'ON':'OFF';
    $('soundBtn').style.opacity=v?'1':'.45';}
  $('soundToggle').onclick=function(){setSound(!sound);};
  $('soundBtn').onclick=function(){setSound(!sound);};
  $('turboToggle').onclick=function(){setTurbo(!turbo);};
  // test hooks for screenshots (forced states, same markup as real play)
  window.__thanosTest={
    game:game,
    collect:function(gems){game.collected=gems.slice();renderCollection();},
    snap:function(prize){celebrateSnap({prize:prize||1000},function(){});},
    gemToast:function(gem){celebrateGem(gem||'gem-purple',function(){});},
    win:function(){showWin({totalWin:850,wins:[{symbol:'gauntlet',count:3,amount:625},{symbol:'gem-red',count:4,amount:225}],
      scatterWin:0,scatterCount:0,duplicateWin:0,snap:null},function(){});}
  };
})();
