// Each row of the atlas contains four photographed petal shapes.
// New petals are released by distance travelled, never by a slide-change timer.
const bloom=(()=>{
  const canvas=document.getElementById('burst'),ctx=canvas.getContext('2d');
  const atlas=new Image();
  atlas.src='petals.webp';
  const clamp01=t=>Math.max(0,Math.min(t,1));
  const rand=(a,b)=>a+(b-a)*Math.random();
  const visual=document.querySelector('.visual');
  // Locations on the flower heads in each individual arrangement.
  const stems=[
    [[.2,.27],[.32,.38],[.43,.22],[.55,.18],[.7,.35],[.73,.23],[.53,.42]],
    [[.19,.28],[.31,.23],[.48,.14],[.59,.31],[.73,.23],[.8,.37],[.43,.39]],
    [[.16,.3],[.35,.27],[.38,.41],[.56,.31],[.68,.17],[.78,.27],[.69,.4]],
    [[.22,.29],[.31,.17],[.38,.37],[.53,.25],[.66,.17],[.77,.29],[.59,.39]],
    [[.23,.3],[.42,.21],[.44,.38],[.56,.25],[.68,.17],[.8,.28],[.64,.4]],
    [[.16,.21],[.23,.34],[.35,.16],[.53,.26],[.67,.12],[.75,.31],[.55,.39]]
  ];
  let particles=[],rect,ratio,carry=0,lastMove=-1000;
  function reset(){
    canvas.hidden=true;particles=[];carry=0;lastMove=-1000;
  }
  function resize(){
    if(canvas.width!==Math.ceil(innerWidth*ratio))reset();
    rect=visual.getBoundingClientRect();
    ratio=Math.min(devicePixelRatio||1,1.6);
    canvas.width=Math.ceil(innerWidth*ratio);canvas.height=Math.ceil(innerHeight*ratio);
  }
  function release(row,delta,speed,now){
    const points=stems[row];
    const [u,v]=points[Math.floor(rand(0,points.length))];
    const t=Math.abs(delta),sign=Math.sign(delta),perspective=1150/(1150+t*320);
    const width=Math.min(rect.width,rect.height*.80)*perspective;
    const cx=rect.left+rect.width*(.5+delta*.07*perspective);
    const cy=rect.top+rect.height*(.5+delta*.96*perspective);
    const px=cx+(u-.5+rand(-.045,.045))*width;
    const py=cy+(v-.5+rand(-.04,.04))*width*1.25+(u-.5)*width*sign*t*.25;
    if(py<rect.top-.05*rect.height||py>rect.bottom-.025*rect.height)return;
    const side=u<.5?-1:1;
    const depth=rand(.6,1.32);
    const wind=Math.sin(now*.0016)*.23;
    const force=.84+Math.min(.44,Math.abs(speed)*.07);
    particles.push({
      row,col:Math.floor(rand(0,4)),px,py,at:now,life:rand(.80,1.58),
      width,depth,size:width*rand(.046,.103)*depth,
      vx:(side*rand(.32,1.24)+wind)*force,
      vy:rand(-.45,.33)-Math.max(-.34,Math.min(.34,speed*.034)),
      phase:rand(0,6.28),spin:rand(-3.4,3.4),flip:rand(3,7),drift:rand(.026,.095)
    });
  }
  function draw(pos,previous,now){
    if(!ctx||!atlas.naturalWidth||!rect)return false;
    if(previous>=0&&previous!==pos){
      const travel=pos-previous,elapsed=now-lastMove;
      const speed=travel*1000/Math.max(16,Math.min(elapsed,48));
      carry+=Math.min(1,Math.abs(travel))*58;
      if(elapsed>130)carry+=3;
      lastMove=now;
      const count=Math.min(14,Math.floor(carry));
      carry-=Math.floor(carry);
      // Trace both moving bouquets, sampling between frames on fast swipes.
      for(let i=0;i<count;i++){
        const p=Math.abs(travel)>1?pos:previous+travel*(i+Math.random())/count;
        const low=Math.floor(p),high=Math.ceil(p),mix=p-low;
        const row=Math.random()<mix?high:low;
        release(row,row-p,speed,now);
      }
      if(particles.length>68)particles.splice(0,particles.length-68);
    }
    if(!particles.length){canvas.hidden=true;return false}
    canvas.hidden=false;
    ctx.setTransform(ratio,0,0,ratio,0,0);
    ctx.clearRect(0,0,innerWidth,innerHeight);
    particles=particles.filter(p=>{
      const age=(now-p.at)/1000, progress=age/p.life;
      if(progress>=1)return false;
      // Air drag slows the initial lift. Gravity and a shared breeze take over.
      const drift=(1-Math.exp(-2.65*age))/2.65;
      const flutter=Math.sin(p.phase+age*5)-Math.sin(p.phase);
      const x=p.px+p.width*(p.vx*drift+flutter*p.drift+age*.065*Math.sin(now*.002));
      const y=p.py+p.width*(p.vy*drift+.39*age*age+.026*flutter);
      const edge=clamp01((rect.bottom-y)/(.17*rect.height))*clamp01((y-rect.top+rect.height*.10)/(.16*rect.height));
      const light=clamp01((x-rect.left+rect.width*.12)/(.2*rect.width));
      const fade=clamp01((1-progress)/.45)*clamp01(.35+age*12)*edge*light;
      const turn=Math.sin(p.phase+age*p.flip);
      const size=p.size*(1+age*(p.depth-.66)*.43);
      ctx.save();
      ctx.translate(x,y);ctx.rotate(p.phase+p.spin*age+.36*flutter);
      ctx.transform(.24+.76*Math.abs(turn),.13*turn,.1*flutter,1-.13*turn,0,0);
      ctx.globalAlpha=fade*(.82+.16*Math.abs(turn));
      ctx.drawImage(atlas,p.col*192+2,p.row*192+2,188,188,-size*.5,-size*.5,size,size);
      ctx.restore();
      return true;
    });
    if(!particles.length)canvas.hidden=true;
    return particles.length>0;
  }
  return {draw,reset,resize};
})();
