'use strict';
/* Neon Brick Breaker pure logic: levels, physics helpers, scoring, prizes.
   Skill arcade. Optional entry challenge is stated in help: clear the level
   before lives run out to win 2x entry; score also pays 1 coin per 100 pts.
   Free mode (entry 0) pays score coins only. No random prize/RTP claim. */
var W=560,H=350,PADDLE_Y=322,PADDLE_H=14,BALL_R=7;
var LEVELS=[
 ['1111111111','2222222222','3333333333','2222222222','1111111111'],
 ['1.22..22.1','.23333232.','1234444321','.23333232.','1.22..22.1','..111111..'],
 ['3333333333','3........3','3.222222.3','3.2....2.3','3.222222.3','3333333333'],
 ['.1.1.1.1.1','2222222222','.33333333.','4444444444','.33333333.','2222222222'],
 ['4444444444','4333333334','4322222234','4321111234','4322222234','4333333334']
];
var COLORS={1:'#22d3ee',2:'#a3e635',3:'#facc15',4:'#f472b6',5:'#c084fc'};
function createLevel(level){
  var pat=LEVELS[(level-1)%LEVELS.length],bricks=[],cols=10,bw=50,bh=20,gap=4,x0=(W-(cols*bw+(cols-1)*gap))/2;
  pat.forEach(function(row,r){row.split('').forEach(function(ch,c){if(ch!=='.'){var hp=+ch;bricks.push({x:x0+c*(bw+gap),y:34+r*(bh+gap),w:bw,h:bh,hp:hp,maxHp:hp,color:COLORS[hp]});}});});
  return bricks;
}
function scoreForBrick(maxHp){return maxHp*10;}
function coinReward(score,entry,cleared){return Math.floor(score/100)+(cleared?entry*2:0);}
function clamp(v,a,b){return Math.max(a,Math.min(b,v));}
function paddleBounce(ball,paddle){
  var rel=clamp((ball.x-(paddle.x+paddle.w/2))/(paddle.w/2),-1,1);
  var speed=Math.hypot(ball.vx,ball.vy)||360,ang=rel*1.05;
  ball.vx=Math.sin(ang)*speed;ball.vy=-Math.abs(Math.cos(ang)*speed);ball.y=PADDLE_Y-BALL_R-0.5;
  return ball;
}
function hitBrick(ball,brick){
  var nx=clamp(ball.x,brick.x,brick.x+brick.w),ny=clamp(ball.y,brick.y,brick.y+brick.h);
  var dx=ball.x-nx,dy=ball.y-ny;
  if(dx*dx+dy*dy>BALL_R*BALL_R)return null;
  var overlapX=Math.min(ball.x+BALL_R-brick.x,brick.x+brick.w-(ball.x-BALL_R));
  var overlapY=Math.min(ball.y+BALL_R-brick.y,brick.y+brick.h-(ball.y-BALL_R));
  return overlapX<overlapY?'x':'y';
}
function stepBall(ball,paddle,bricks,dt){
  var events=[];ball.x+=ball.vx*dt;ball.y+=ball.vy*dt;
  if(ball.x<BALL_R){ball.x=BALL_R;ball.vx=Math.abs(ball.vx);events.push({type:'wall'});}
  if(ball.x>W-BALL_R){ball.x=W-BALL_R;ball.vx=-Math.abs(ball.vx);events.push({type:'wall'});}
  if(ball.y<BALL_R){ball.y=BALL_R;ball.vy=Math.abs(ball.vy);events.push({type:'wall'});}
  if(ball.vy>0&&ball.y+BALL_R>=PADDLE_Y&&ball.y-BALL_R<=PADDLE_Y+PADDLE_H&&ball.x>=paddle.x-BALL_R&&ball.x<=paddle.x+paddle.w+BALL_R){
    paddleBounce(ball,paddle);events.push({type:'paddle'});
  }
  for(var i=0;i<bricks.length;i++){var b=bricks[i],axis=hitBrick(ball,b);if(axis){
    if(axis==='x')ball.vx=ball.x<b.x+b.w/2?-Math.abs(ball.vx):Math.abs(ball.vx);
    else ball.vy=ball.y<b.y+b.h/2?-Math.abs(ball.vy):Math.abs(ball.vy);
    b.hp--;events.push({type:b.hp<=0?'brickBreak':'brickHit',brick:b,index:i});
    if(b.hp<=0)bricks.splice(i,1);
    break;
  }}
  if(ball.y-BALL_R>H)events.push({type:'lost'});
  return events;
}
function powerupFor(seed){var types=['wide','multi','laser','life'];return types[Math.abs(seed)%types.length];}
var api={W:W,H:H,PADDLE_Y:PADDLE_Y,PADDLE_H:PADDLE_H,BALL_R:BALL_R,LEVELS:LEVELS,createLevel:createLevel,scoreForBrick:scoreForBrick,coinReward:coinReward,paddleBounce:paddleBounce,hitBrick:hitBrick,stepBall:stepBall,powerupFor:powerupFor,clamp:clamp};
if(typeof module!=='undefined'&&module.exports)module.exports=api;
if(typeof window!=='undefined')window.NeonState=api;
