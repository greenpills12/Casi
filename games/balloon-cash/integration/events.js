window.BalloonEvents={emit:function(n,d){window.dispatchEvent(new CustomEvent('balloon:'+n,{detail:d||{}}));}};
