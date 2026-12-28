const bouquets=[
  ['Blush','Romance','Pink garden roses and ruffled peonies, gathered in layers of blush paper and satin.','Garden roses, peonies, baby’s breath and eucalyptus.','Keep peonies cool to help the petals last longer. Give each bloom room to open.', '#fff4f2','#f5bdca','#501d2d','#a03353'],
  ['Golden','Hour','Golden sunflowers and butter-yellow roses with a scattering of white daisies.','Sunflowers, yellow roses, daisies and seasonal greenery.','Use a tall vase to support the sunflower heads and check the water level daily.','#fff9e8','#ffdc85','#532b16','#975013'],
  ['Lilac','Dream','Lavender roses and violet lisianthus tucked between airy spires of delphinium.','Lilac roses, lisianthus, delphinium, stock and daisies.','Remove fading florets from the tall stems as the upper buds begin to open.','#faf5ff','#d6b7f1','#3b234a','#79428c'],
  ['Velvet','Kiss','Deep red garden roses wrapped in burgundy paper and tied with a ruby satin bow.','Red roses, burgundy waxflower and dark foliage.','Remove any leaves below the waterline and recut the rose stems at an angle.','#fff2f0','#ed97a6','#490f24','#9d1838'],
  ['Ivory','Grace','White lilies rise above cream roses and silvery eucalyptus in a soft sage wrap.','White oriental lilies, cream roses and eucalyptus.','Use a tall vase with space for the lilies to open. Keep this arrangement out of homes with cats.','#f8fbef','#ccdab4','#263b2c','#506838'],
  ['Peach','Kiss','Coral and apricot tulips with delicate white blossoms, tied in peach satin.','Coral tulips, apricot double tulips and white waxflower.','Tulips continue to grow in water. Turn the vase each day so the stems lean evenly.','#fff5ef','#ffc2a0','#532a22','#aa4428']
];
const $=s=>document.querySelector(s), n=bouquets.length, nameOf=i=>bouquets[i].slice(0,2).join(' ');
const priceTag=$('.actions .price').outerHTML;
const motion=matchMedia('(prefers-reduced-motion: reduce)'), portrait=matchMedia('(max-aspect-ratio: 9/10)');
const dialog=$('dialog'), section=$('section'), set=(el,k,v)=>el.style.setProperty(k,v);
const clamp=(v,min,max)=>Math.max(min,Math.min(max,v));
let saved=new Set(), index=-1, step=1, raf=0, x=0,y=0,dx=0,dy=0, last=-1;
try{saved=new Set(JSON.parse(localStorage.getItem('sai-hearts')||'[]').filter(i=>bouquets[i]))}catch{}
const flowers=bouquets.map((b,i)=>{
  $('#stops').append(document.createElement('div'));
  const group=document.createElement('div');
  group.className='bunch';
  group.innerHTML='<img src="'+i+'.webp" alt="'+nameOf(i)+' — '+b[3]+'" draggable="false" fetchpriority="'+(i?'auto':'high')+'">';
  $('#flowers').append(group);
  const thumb=document.createElement('button');
  thumb.dataset.go=i;thumb.setAttribute('aria-label',nameOf(i));thumb.title=nameOf(i)+' · '+$('.price').textContent;
  thumb.innerHTML='<img alt="" src="thumb'+i+'.webp">';set(thumb,'--bg',b[6]);$('#thumbs').append(thumb);
  return group;
});
const thumbs=[...$('#thumbs').children];
const petalData=[[2,30,4.3,-32,1,3],[31,18,2.4,26,-1,1],[46,57,3.2,-20,1,1],[38,79,4,50,1,2],[91,26,3.8,-35,1,1],[84,73,4.7,20,1,2],[97,59,6.2,60,1,5],[58,11,1.9,10,-1,1],[5,78,6.5,75,1,5],[50,34,2.5,45,-1,0],[77,88,2,-44,-1,1]];
const petals=petalData.map(([left,top,w,a,depth,blur],i)=>{
  const e=document.createElement('div');e.className='petal';e.innerHTML='<i></i>';$('#petals').append(e);
  set(e,'--size','clamp(20px,'+w+'vw,100px)');set(e,'--lag',(-i*1.41)+'s');e.firstChild.style.filter='blur('+blur+'px)';
  e.style.opacity=blur>2?.6:.85;
  return e;
});
function heartState(){
  const yes=saved.has(index);
  $('.save').setAttribute('aria-pressed',yes);
  $('.save').setAttribute('aria-label',yes?'Remove from favourites':'Add to favourites');
  $('.favs').classList.toggle('has',saved.size>0);
  $('#count').hidden=!saved.size;$('#count').textContent=saved.size;
  if($('#toggle'))$('#toggle').textContent=yes?'Remove from favourites':'Add to favourites';
}
function toggle(){
  if(saved.has(index))saved.delete(index);else saved.add(index);
  try{localStorage.setItem('sai-hearts',JSON.stringify([...saved]))}catch{}
  heartState();
}
function select(i){
  index=i;
  const b=bouquets[i];
  $('h1').innerHTML=b[0]+' <em>'+b[1]+'</em>';$('#desc').textContent=b[2];
  $('#number').textContent='0'+(i+1);
  $('.track i').style.width=(100*(i+1)/n)+'%';
  $('#hint').textContent=i===n-1?'Back to start':'Scroll to explore';
  thumbs.forEach((t,k)=>t.setAttribute('aria-current',k===i));
  flowers.forEach((f,k)=>f.setAttribute('aria-hidden',k!==i));
  petals.forEach((el,k)=>{el.firstChild.style.backgroundPosition=(k%4*100/3)+'% '+(i*20)+'%'});
  heartState();
}
function rgb(hex){return [1,3,5].map(k=>parseInt(hex.slice(k,k+2),16))}
const colors=bouquets.map(b=>b.slice(5).map(rgb));
function palette(pos){
  const a=Math.floor(pos), b=Math.ceil(pos), t=pos-a;
  ['--light','--tint','--ink','--accent'].forEach((v,i)=>{
    const channels=colors[a][i].map((c,k)=>Math.round(c*(1-t)+colors[b][i][k]*t));
    set(document.body,v,'rgb('+channels.join(',')+')');
  });
}
const visualLayer=$('#flowers');
let previousTime=0;
function update(now=performance.now()){
  raf=0;
  const raw=clamp(scrollY/step,0,n-1);
  const dt=clamp(now-previousTime,8,48);
  previousTime=now;
  // Keep direct touch tracking, smoothing only the largest wheel jumps.
  let pos=raw;
  if(motion.matches)pos=Math.round(raw);
  else if(last>=0 && Math.abs(raw-last)<=1.01){
    pos=last+clamp(raw-last,-dt/290,dt/290);
  }
  const selected=Math.round(pos);
  const drifting=!motion.matches&&bloom.draw(pos,last,now);
  if(selected!==index)select(selected);
  if(last!==pos){
    palette(pos);last=pos;
    set(visualLayer,'--soft',Math.min(1,Math.abs(selected-pos)*9)*15+'%');
    const off=selected-pos;
    $('.copy').style.opacity=clamp(1.32-Math.abs(off)*2.7,0,1);
    $('.copy').style.transform='translateY('+(off*72)+'px)';
    $('.shadow').style.opacity=1-Math.abs(off)*1.85;
  }
  x+=(dx-x)*.11;y+=(dy-y)*.11;
  flowers.forEach((f,i)=>{
    const delta=i-pos, distance=Math.abs(delta);
    if(distance>=1){f.style.visibility='hidden';return}
    f.style.visibility='visible';
    const t=distance, sign=Math.sign(delta);
    const angle=sign*t*36+x*5;
    f.style.opacity=clamp(1.4-t*1.74,0,1);
    f.style.transform='translate3d('+(sign*t*7+x*1.5)+'%,'+(sign*t*96+y*1.2)+'%,'+(-t*320)+'px) rotateY('+angle+'deg) rotateX('+(-sign*t*24-y*4)+'deg) rotateZ('+(sign*t*14+x*1.7)+'deg)';
  });
  petalData.forEach(([u,v,w,a,z],i)=>{
    const e=petals[i], small=portrait.matches, value=motion.matches?0:pos;
    const ty=((v+115-value*(22+i*4))%115+115)%115;
    const left=small&&u>22&&u<78?(i%2?86:5):u;
    e.style.left=left+'%';e.style.top=(small?ty*.64:ty)+'%';
    e.style.transform='translate3d('+(Math.sin(value*2+i)*25+x*z*21)+'px,'+(y*z*18)+'px,'+z*(w*11)+'px) rotateZ('+(a+value*86)+'deg) rotateX('+(42+Math.sin(value+i)*28)+'deg) rotateY('+(15+x*20)+'deg)';
  });
  if(drifting||(!motion.matches&&pos!==raw)||Math.abs(x-dx)+Math.abs(y-dy)>.003)schedule();
}
function schedule(){if(!raf)raf=requestAnimationFrame(update)}
function resize(){step=$('#stops div').getBoundingClientRect().height||innerHeight;bloom.resize();schedule()}
function go(i){
  const to=(i+n)%n;
  if(dialog.open)dialog.close();
  scrollTo({top:step*to,behavior:motion.matches||Math.abs(to-index)>1?'instant':'smooth'});
}
addEventListener('resize',resize);addEventListener('scroll',schedule,{passive:true});
motion.addEventListener('change',()=>{dx=dy=x=y=0;bloom.reset();resize()});
addEventListener('pointermove',e=>{
  if(motion.matches||dialog.open||e.pointerType!=='mouse')return;
  dx=2*e.clientX/innerWidth-1;dy=2*e.clientY/innerHeight-1;schedule();
});
document.documentElement.addEventListener('pointerleave',()=>{dx=dy=0;schedule()});
function grid(ids){
  return '<div class="tiles">'+ids.map(i=>'<button class="item" data-go="'+i+'"><span class="frame" style="--bg:'+bouquets[i][5]+'"><img src="'+i+'.webp" alt=""></span>'+nameOf(i)+priceTag+'</button>').join('')+'</div>';
}
function openPanel(which){
  const b=bouquets[index],h=t=>'<h2 id="dtitle">'+t+'</h2>';
  switch(which){
    case 'detail':
      section.innerHTML='<div class="detail"><div class="frame" style="--bg:'+b[5]+'"><img src="'+index+'.webp" alt="'+nameOf(index)+'"></div><div>'+h(nameOf(index))+priceTag+'<h3>In this bouquet</h3><p>'+b[3]+'</p><h3>Care tip</h3><p>'+b[4]+'</p><button id="toggle" class="primary"></button></div></div>';break;
    case 'collection':section.innerHTML=h('The collection')+grid(bouquets.map((_,i)=>i));break;
    case 'favourites':section.innerHTML=h('Your favourites')+(saved.size?grid([...saved]):'<p>Tap the heart beside a bouquet to keep it here on this device.</p><button data-open="collection" class="primary">Explore collection</button>');break;
    case 'care':section.innerHTML=h('Flower care')+'<h3>Prepare the stems</h3><p>Unwrap the bouquet, trim the stems at an angle and remove any leaves that would sit in water.</p><h3>Refresh the water</h3><p>Start with a clean vase. Replace the water every day or two and remove any spent flowers.</p><h3>Choose a cool spot</h3><p>Keep flowers away from direct sun, heat and ripening fruit.</p><h3>For '+nameOf(index)+'</h3><p>'+b[4]+'</p>';break;
    case 'menu':section.innerHTML=h('Sai Bouquet')+'<button class="link" data-go="0">Home</button><button class="link" data-open="collection">Collection</button><button class="link" data-open="care">Flower care</button><button class="link" data-open="favourites">Favourites</button>';break;
  }
  heartState();if(!dialog.open)dialog.showModal();
  dialog.scrollTop=0;$('.close').focus({preventScroll:true});
}
document.addEventListener('click',e=>{
  const t=e.target.closest('button');
  if(!t)return;
  if(t.dataset.go!==undefined)go(Number(t.dataset.go));
  else if(t.dataset.open)openPanel(t.dataset.open);
  else if(t.matches('.save,#toggle'))toggle();
  else if(t.matches('.prev'))go(index-1);
  else if(t.matches('.next,.scroll'))go(index+1);
  else if(t.matches('.close'))dialog.close();
});
dialog.addEventListener('click',e=>{
  const r=dialog.getBoundingClientRect();
  if(e.target===dialog&&(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom))dialog.close();
});
addEventListener('keydown',e=>{
  if(dialog.open||e.altKey||e.metaKey||e.ctrlKey)return;
  const target={ArrowRight:index+1,ArrowDown:index+1,ArrowLeft:index-1,ArrowUp:index-1,Home:0,End:n-1}[e.key];
  if(target!==undefined){e.preventDefault();go(target)}
});
resize();
