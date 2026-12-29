(()=>{
 const $=s=>document.querySelector(s)
 const identity=$('.identity'),glyphs=$('.glyphs'),canvas=glyphs.querySelector('canvas')
 const letters=$('.fallback').textContent
 const controls=[...document.querySelectorAll('.word,.pick')]
 const words=[...document.querySelectorAll('.word')]
 const stories=[...document.querySelectorAll('.story')]
 const reduced=window.matchMedia?.('(prefers-reduced-motion: reduce)')
 let active=-1,hover=-1,redraw=()=>{},pulse=-1,pulseStart=-2000
 function show(index){
  active=index===active?-1:index
  if(active===-1)delete identity.dataset.active
  else identity.dataset.active=active
  pulse=index; pulseStart=performance.now()
  controls.forEach(b=>b.setAttribute('aria-pressed',+b.dataset.index===active))
  stories.forEach((el,i)=>el.hidden=i!==active)
  $('.tip').hidden=active!==-1
  redraw()
 }
 function highlight(i){
  hover=i
  words.forEach((word,k)=>word.classList.toggle('highlight',i===k))
  redraw()
 }
 let opener
 for(const b of controls){
  const i=Number(b.dataset.index)
  b.onclick=()=>{opener=b;show(i)}
  b.onpointerenter=e=>{if(e.pointerType==='mouse')highlight(i)}
  b.onpointerleave=()=>highlight(-1)
  b.onfocus=()=>{if(b.matches(':focus-visible'))highlight(i)}
  b.onblur=()=>highlight(-1)
 }
 document.addEventListener('keydown',e=>{
  if(e.key==='Escape'&&active!==-1){
   if(e.target.closest?.('.story'))opener?.focus({preventScroll:true})
   show(active)
  }
 })
 const ctx=canvas.getContext('2d')
 if(!ctx)return
 const W=1200,H=620
 let seed=87
 function rand(){seed=seed*16807%2147483647;return seed/2147483647}
 async function setup(){
  if(document.fonts)try{await document.fonts.load('860 400px Onest',letters)}catch{}
  const atlas=document.createElement('canvas')
  atlas.width=100;atlas.height=180
  const pen=atlas.getContext('2d')
  const palette=['#f4fffd','#b3fff1','#6ef3db','#3dd8c1','#36acbc','#176e85','#fffbe5','#fff2c3','#ffdc9b','#ffc379','#eaa761','#c77640','#53bdba']
  pen.font='bold 12px monospace'
  pen.textBaseline='top'
  palette.forEach((color,i)=>{
   pen.fillStyle=color
   for(let j=0;j<10;j++)pen.fillText(j,10*j,i*12)
  })
  const particles=[]
  ctx.fillStyle='#fff'
  ctx.textBaseline='alphabetic'
  ctx.font='860 460px Onest'
  for(let i=0;i<3;i++){
   const dimensions=ctx.measureText(letters[i])
   const scale=334/(dimensions.actualBoundingBoxAscent||335)
   const sx=Math.min(350/Math.max(1,dimensions.width),scale*1.12)
   ctx.save()
   ctx.translate(228+i*372,446)
   ctx.scale(sx,scale)
   ctx.fillText(letters[i],-dimensions.width/2,0)
   ctx.restore()
  }
  const mask=ctx.getImageData(0,0,W,H).data
  const inside=(x,y)=>mask[(y*W+x)*4+3]>90
  for(let y=35;y<590;y+=10)for(let x=18;x<1184;x+=7){
   const face=inside(x,y),side=!face&&inside(x-14,y-20)
   if(!face&&!side&&rand()>.015)continue
   const id=Math.min(2,Math.max(0,Math.floor((x-42)/372)))
   const tone=face?Math.max(0,Math.min(4,Math.floor((y-110)/115+rand()*2-.5+Math.sin(x/68)*.8))):side?5:12
   particles.push({x,y,id,tone,ox:0,oy:0,d:Math.floor(rand()*10),offset:rand()*2-1,alpha:face?1:side?.88:rand()*.54})
  }
  const pointer={x:-500,y:-500}
  const start=performance.now()
  let frame=0
  const schedule=()=>{if(!frame)frame=requestAnimationFrame(paint)}
  redraw=schedule
  function resetPointer(){
   pointer.x=pointer.y=-500
   identity.style.removeProperty('--dx')
   identity.style.removeProperty('--dy')
   redraw()
  }
  reduced?.addEventListener?.('change',resetPointer)
  function paint(now){
   frame=0
   let moving=false
   const phase=reduced?.matches?2:(now-pulseStart)/720
   ctx.clearRect(0,0,W,H)
   const intro=reduced?.matches?0:Math.min(1,Math.max(0,1-(now-start)/1520))**3
   for(const p of particles){
    const dx=p.x-pointer.x,dy=p.y-pointer.y
    const f=reduced?.matches?0:Math.max(0,1-Math.hypot(dx,dy)/148)**2
    const a=active===p.id&&p.tone<6
    const color=a?p.tone+6:hover===p.id&&p.tone<5?Math.max(0,p.tone-1):p.tone
    const wave=p.id===pulse&&phase<1?Math.sin(Math.PI*Math.max(0,Math.min(1,phase*1.45-p.y/1250))):0
    const tx=f*(dx*2+p.offset*42),ty=f*(dy*2+p.offset*30)
    p.ox=reduced?.matches?0:p.ox+(tx-p.ox)*.24
    p.oy=reduced?.matches?0:p.oy+(ty-p.oy)*.24
    if(Math.abs(p.ox-tx)+Math.abs(p.oy-ty)>.4)moving=true
    const x=p.x+p.offset*245*intro+p.ox+wave*8*p.offset
    const y=p.y+(p.x-600)*intro*.33+p.oy-wave*(14+p.offset*10)
    ctx.globalAlpha=p.alpha*(active>=0&&!a?.74:1)
    ctx.drawImage(atlas,p.d*10,color*12,10,12,Math.round(x),Math.round(y),10,12)
   }
   ctx.globalAlpha=1
   glyphs.classList.add('painted')
   if(intro>0||moving||phase<1)schedule()
  }
  glyphs.addEventListener('pointermove',e=>{
   if(e.pointerType==='touch'||reduced?.matches)return
   const r=canvas.getBoundingClientRect()
   pointer.x=W*(e.clientX-r.left)/r.width
   pointer.y=H*(e.clientY-r.top)/r.height
   identity.style.setProperty('--dx',(pointer.x/W-.5)*16+'px')
   identity.style.setProperty('--dy',(pointer.y/H-.5)*12+'px')
   redraw()
  })
  glyphs.addEventListener('pointerleave',resetPointer)
  glyphs.addEventListener('pointercancel',resetPointer)
  schedule()
 }
 setup().catch(()=>glyphs.classList.remove('painted'))
})()
