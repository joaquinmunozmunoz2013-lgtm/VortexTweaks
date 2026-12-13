const cv=$('bg'),g=cv.getContext('2d');
const weak=navigator.hardwareConcurrency<=4||navigator.deviceMemory<=4;
const calm=matchMedia('(prefers-reduced-motion:reduce)').matches;
let on=!calm,dots=[],sparks=[],raf=0,prev=0;
try{const v=localStorage.getItem('anim');if(v)on=v==='1';}catch{}
function size(){cv.width=innerWidth;cv.height=innerHeight;dots=Array.from({length:weak?18:45},()=>({x:Math.random()*cv.width,y:Math.random()*cv.height,vx:Math.random()*.6-.3,vy:Math.random()*.6-.3}));}
function draw(t){
  raf=requestAnimationFrame(draw);
  if(t-prev<(weak?66:33))return; prev=t;
  g.clearRect(0,0,cv.width,cv.height);g.fillStyle='#8f7dff';g.strokeStyle='#5f7dff';
  for(const [i,d] of dots.entries()){
    d.x=(d.x+d.vx+cv.width)%cv.width;d.y=(d.y+d.vy+cv.height)%cv.height;
    g.globalAlpha=.6;g.fillRect(d.x,d.y,2,2);
    if(!weak)for(const e of dots.slice(i+1)){const k=Math.hypot(d.x-e.x,d.y-e.y);if(k<120){g.globalAlpha=.25*(1-k/120);g.beginPath();g.moveTo(d.x,d.y);g.lineTo(e.x,e.y);g.stroke();}}
  }
  g.globalAlpha=.18;
  for(const off of [0,2]){g.beginPath();for(let x=0;x<=cv.width;x+=24)g.lineTo(x,cv.height-50+Math.sin(x/140+t/1800+off)*18);g.stroke();}
  sparks=sparks.filter(s=>s.life>0);
  for(const s of sparks){s.x+=s.vx;s.y+=s.vy;s.life-=.03;g.globalAlpha=Math.max(s.life,0);g.fillRect(s.x,s.y,3,3);}
}
function run(){
  cancelAnimationFrame(raf);raf=0;sparks=[];g.clearRect(0,0,cv.width,cv.height);
  document.body.classList.toggle('still',!on);document.body.classList.toggle('weak',weak);
  if(on&&!document.hidden)raf=requestAnimationFrame(draw);
}
function burst(){if(on)for(let i=0;i<(weak?30:90);i++){const a=Math.random()*6.28,v=2+Math.random()*5;sparks.push({x:cv.width/2,y:cv.height/2,vx:Math.cos(a)*v,vy:Math.sin(a)*v,life:1});}}
function flash(ok){const c=ok?'good':'bad',b=$('out');b.classList.remove('good','bad');void b.offsetWidth;b.classList.add(c);}
addEventListener('click',e=>{
  if(!on||!e.target.closest('button'))return;
  const r=document.createElement('i');r.className='ripple';r.style.left=e.clientX+'px';r.style.top=e.clientY+'px';
  document.body.append(r);setTimeout(()=>r.remove(),500);
});
$('anim').checked=on;
$('anim').onchange=e=>{on=e.target.checked;try{localStorage.setItem('anim',on?'1':'0');}catch{}run();};
addEventListener('resize',size);document.addEventListener('visibilitychange',run);
size();run();
