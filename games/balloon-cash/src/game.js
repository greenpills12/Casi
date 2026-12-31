// Presentation helpers: balloon scale grows with pumps, shake near danger.
window.BalloonView={
  scaleFor:function(pumps){return Math.min(1.38,0.80+pumps*0.07);},
  fmt:function(n){return Math.round(n).toLocaleString('en-US');}
};
