const $=s=>document.querySelector(s)
const motion=window.gsap && !matchMedia('(prefers-reduced-motion: reduce)').matches
function menu(open){
 $('nav').classList.toggle('open',open)
 $('.menu').setAttribute('aria-expanded',open)
 $('.menu').textContent=open?'×':'☰'
}
$('.menu').onclick=()=>menu(!$('nav').classList.contains('open'))
$('nav').onclick=()=>menu(false)
document.addEventListener('keydown',e=>{if(e.key==='Escape')menu(false)})

if(motion && window.ScrollTrigger){
 gsap.registerPlugin(ScrollTrigger)
 gsap.timeline({defaults:{ease:'power3.out'}})
  .from('header>a:first-child,header nav a,header>.outline,header .menu',{y:-10,opacity:0,duration:.45,stagger:.045},0)
  .from('#inicio h1 .reveal-line > *',{yPercent:98,opacity:0,duration:.67,stagger:.15})
  .from('.intro p,.intro a',{y:20,opacity:0,stagger:.09,duration:.57},.34)
 gsap.from('.art',{scale:1.09,duration:1.65,ease:'power2.out'})
 if(matchMedia('(pointer:fine)').matches)$('#inicio').onpointermove=e=>{
  if(e.buttons||e.target.closest?.('.scene-art canvas'))return
 gsap.to('.art',{x:(e.clientX/innerWidth-.5)*24,y:(e.clientY/innerHeight-.5)*18,duration:1,overwrite:'auto'})
 }
 const challenge=$('#desafio')
 const challengeTitle=challenge.querySelector('h2')
 const challengeLines=[...challengeTitle.querySelectorAll('.reveal-line > *')]
 challengeTitle.setAttribute('aria-label',challengeLines.map(line=>line.textContent).join(' '))
 const letters=challengeLines.map(line=>{
  const words=line.textContent.trim().split(/\s+/)
  line.setAttribute('aria-hidden','true')
  line.replaceChildren()
  const characters=[]
  words.forEach((word,index)=>{
   if(index)line.append(' ')
   const group=document.createElement('span')
   group.className='reveal-word'
   for(const letter of word){
    const span=document.createElement('span')
    span.textContent=letter
    group.append(span)
    characters.push(span)
   }
   line.append(group)
  })
  return characters
 })
 gsap.timeline({
  scrollTrigger:{trigger:challenge,start:'top bottom',end:'top 30%',scrub:1.05},
 })
  .fromTo('#inicio .stone-ambience',{'--ambient-pan-x':'0%','--ambient-pan-y':'0%',opacity:1},
   {'--ambient-pan-x':'-8%','--ambient-pan-y':'-4%',opacity:.61,duration:1,ease:'power2.inOut'},0)
  .fromTo('#desafio .stone-ambience',{'--ambient-pan-x':'9%','--ambient-pan-y':'5%',opacity:.20},
   {'--ambient-pan-x':'0%','--ambient-pan-y':'0%',opacity:1,duration:.93,ease:'power2.out'},.07)
  .fromTo(challenge,{'--stone-zoom':0},{'--stone-zoom':1,duration:.44,ease:'sine.inOut'},0)
  .to(challenge,{'--stone-zoom':0,duration:.56,ease:'sine.inOut'},.44)
 gsap.fromTo(challenge,{'--section-spin':0},{
  '--section-spin':1,ease:'none',
  scrollTrigger:{trigger:challenge,start:'top 58%',end:'bottom top',scrub:.65},
 })
 const challengeEntry=gsap.timeline({paused:true})
 let titleReady=false
 function revealWhenClear(){
  if(!titleReady) return
  if(challenge.hasAttribute('data-crossing')){
   requestAnimationFrame(revealWhenClear)
   return
  }
  challengeEntry.play()
 }
 ScrollTrigger.create({
  trigger:challengeTitle,start:'top 76%',
  onEnter(){titleReady=true;requestAnimationFrame(revealWhenClear)},
  onLeaveBack(){titleReady=false;challengeEntry.reverse()},
 })
 challengeEntry
  .from(letters[0],{x:18,yPercent:74,rotateX:-28,opacity:0,duration:.56,stagger:{amount:.3},ease:'power3.out'},0)
  .from(letters[1],{x:22,yPercent:82,rotateX:-32,opacity:0,duration:.54,stagger:{amount:.28},ease:'power3.out'},.16)
  .from('#desafio p',{x:24,y:12,opacity:0,duration:.45,ease:'power2.out'},.46)
  .set(letters.flat(),{display:'inline'})
 function revealGroup(targets,trigger,settings={}){
  const elements=gsap.utils.toArray(targets)
  if(!elements.length)return
  gsap.fromTo(elements,
   {autoAlpha:0,y:settings.y??26},
   {autoAlpha:1,y:0,duration:settings.duration??.72,stagger:settings.stagger??.1,ease:settings.ease??'power3.out',overwrite:'auto',
    scrollTrigger:{trigger:trigger||elements[0],start:settings.start||'clamp(top 86%)',once:true}}
  )
 }
 revealGroup('#solucoes .solutions-copy > *','#solucoes',{stagger:.14,y:24})
 revealGroup('#solucoes .service-view, #solucoes .services details','.service-grid',{stagger:.13,y:32,duration:.8})
 revealGroup('#processo .process-heading > *','#processo',{stagger:.16,y:24,duration:.8})
 revealGroup('#processo .process-steps > li','.process-steps',{stagger:.12,y:30,duration:.78})
 gsap.fromTo('#processo .process-fiber',{scale:1.08,opacity:.3},{scale:1,opacity:.96,duration:1.55,ease:'power2.out',
  scrollTrigger:{trigger:'#processo',start:'clamp(top 82%)',once:true}})
 const fiberGlints=gsap.utils.toArray('#processo .fiber-glint')
 let fiberGlintsActive=false
 const fiberGlintJobs=new Map()
 function blinkFiberGlint(element){
  if(!fiberGlintsActive)return
  const pulse=gsap.timeline({onComplete:()=>{
   if(!fiberGlintsActive)return
   fiberGlintJobs.set(element,gsap.delayedCall(gsap.utils.random(.08,.7),()=>blinkFiberGlint(element)))
  }})
   .to(element,{opacity:gsap.utils.random(.72,1),scale:gsap.utils.random(1.25,1.9),duration:gsap.utils.random(.06,.14),ease:'sine.out'})
   .to(element,{opacity:gsap.utils.random(.07,.2),scale:gsap.utils.random(.5,.82),duration:gsap.utils.random(.08,.18),ease:'sine.in'})
  fiberGlintJobs.set(element,pulse)
 }
 function startFiberGlints(){
  if(fiberGlintsActive)return
  fiberGlintsActive=true
  fiberGlints.forEach(element=>fiberGlintJobs.set(element,
   gsap.delayedCall(gsap.utils.random(.02,1.15),()=>blinkFiberGlint(element))))
 }
 function stopFiberGlints(){
  fiberGlintsActive=false
  fiberGlintJobs.forEach(job=>job.kill())
  fiberGlintJobs.clear()
  gsap.set(fiberGlints,{opacity:.08,scale:.55})
 }
 const processTrigger=ScrollTrigger.create({trigger:'#processo',start:'top bottom',end:'bottom top',
  onToggle:({isActive})=>{
   $('#processo').classList.toggle('is-active',isActive)
   if(isActive)startFiberGlints();else stopFiberGlints()
  }})
 if(processTrigger.isActive)startFiberGlints()
 revealGroup('#segmentos > h2','#segmentos',{y:24})
 revealGroup('#segmentos .sectors > article','.sectors',{stagger:.14,y:34,duration:.8})
 revealGroup('#vantagens > img','#vantagens',{y:18,duration:1})
 revealGroup('#vantagens > div > *','#vantagens',{stagger:.08,y:22})
 revealGroup('#contato > div > *','#contato',{stagger:.1,y:22})
 revealGroup('#contato form > *','#contato form',{stagger:.08,y:16,duration:.62})
 revealGroup('#assinatura h2','#assinatura',{y:30,duration:.9})
 revealGroup('footer > *','footer',{stagger:.08,y:18,duration:.62})
}
const photo=$('.service-view img')
document.querySelectorAll('.services details').forEach(panel=>{
 panel.addEventListener('toggle',()=>{
  if(!panel.open)return
  photo.src='assets/'+panel.dataset.photo+'.webp'
  if(motion)gsap.fromTo(photo,{scale:1.04,opacity:.35},{scale:1,opacity:1,duration:.45,overwrite:true})
 })
})
const form=$('#contato form')
form.hidden=false
if(motion&&window.ScrollTrigger)ScrollTrigger.refresh()
const phone=form.elements.telefone
phone.oninput=()=>phone.setCustomValidity('')
form.addEventListener('submit',event=>{
 event.preventDefault()
 const digits=phone.value.replace(/\D/g,'')
 if(!/^(55)?[1-9]\d{9,10}$/.test(digits)){
  phone.setCustomValidity('Informe o telefone com DDD.')
  phone.reportValidity()
  return
 }
 const data=Object.fromEntries(new FormData(form))
 const message='Olá, ZEN Empresas! Gostaria de solicitar um diagnóstico.\nNome: '+data.nome+'\nEmpresa: '+data.empresa+'\nTelefone: '+data.telefone+'\nNecessidade: '+data.necessidade
 window.location.href='https://wa.me/554840423042?text='+encodeURIComponent(message)
})

// Filamentos da assinatura. Cada cor segue o ponteiro com um atraso próprio.
{
 const section = $('#assinatura')
 const canvas = section.querySelector('canvas')
 const ctx = canvas.getContext('2d')
 const colors = ['#28ff92','#26adff','#e44bff']
 const strands = colors.map((color,i)=>{
  const point = {x:.5,y:.5}
  const follow = axis => motion && gsap.quickTo(point,axis,{duration:.38+i*.16,ease:'power3.out'})
  return {color,point,x:follow('x'),y:follow('y')}
 })
 const light = {power:0}
 let width,height,visible=false
 function resize(){
  width=section.clientWidth
  height=section.clientHeight
  const ratio=Math.min(devicePixelRatio,1.5)
  canvas.width=Math.round(width*ratio)
  canvas.height=Math.round(height*ratio)
  ctx.setTransform(ratio,0,0,ratio,0,0)
  draw(0)
 }
 function draw(time){
  ctx.clearRect(0,0,width,height)
  ctx.globalCompositeOperation='lighter'
  const power=light.power
  const radius=Math.min(width*.55,height*.58)*(1-.52*power)
  strands.forEach(({color,point},i)=>{
   const phase=time*.52+i*2.1
   const cx=width*(.18+.32*i+.08*Math.sin(phase))*(1-power)+point.x*width*power
   const cy=height*((i===1 ? .81 : .19)+.046*Math.sin(phase))*(1-power)+point.y*height*power
   const glow=ctx.createRadialGradient(cx,cy,0,cx,cy,radius)
   glow.addColorStop(0,color+'88')
   glow.addColorStop(.32,color+'40')
   glow.addColorStop(1,color+'00')
   ctx.fillStyle=glow
   ctx.globalAlpha=.42+.52*power
   ctx.fillRect(cx-radius,cy-radius,2*radius,2*radius)
   const gradient=ctx.createLinearGradient(0,0,width,0)
   gradient.addColorStop(0,color+'44')
   gradient.addColorStop(cx/width,color)
   gradient.addColorStop(1,color+'44')
   ctx.strokeStyle=gradient
   for(let j=0;j<11;j++){
    const side=i===1?1:-1
    const wave=phase+j*.34
    const start=height*(.5+side*.21+.16*Math.sin(wave))
    const end=height*(.5+side*.21+.17*Math.cos(wave+.65))
    const slope=height*(.12*Math.cos(wave)+.08*(i-1))
    const mid=cy+(j-5)*height*(.009-.006*power)+height*.021*Math.sin(wave)
    ctx.beginPath()
    ctx.moveTo(0,start)
    ctx.bezierCurveTo(cx*.5,start-slope,cx*.68,mid-slope*cx/width,cx,mid)
    ctx.bezierCurveTo(cx+(width-cx)*.32,mid+slope*(1-cx/width),cx+(width-cx)*.5,end+slope,width,end)
    ctx.globalAlpha=(j===5 ? .76 : .21)*(.62+.38*power)
    ctx.lineWidth=j===5?1.6:.8
    ctx.stroke()
    if(j===5){
     ctx.lineWidth=7
     ctx.globalAlpha=.07+.08*power
     ctx.stroke()
     ctx.fillStyle='#fff'
     ctx.globalAlpha=.55+.45*power
     ctx.beginPath()
     ctx.arc(cx,mid,1.6+power,0,Math.PI*2)
     ctx.fill()
    }
   }
  })
 }
 new ResizeObserver(resize).observe(section)
 if(motion){
  const brighten=gsap.quickTo(light,'power',{duration:.48,ease:'power2.out'})
  function move(e){
   const box=section.getBoundingClientRect()
   const x=gsap.utils.clamp(.01,.99,(e.clientX-box.left)/width)
   const y=gsap.utils.clamp(.04,.96,(e.clientY-box.top)/height)
   strands.forEach((s,i)=>{
    s.x(gsap.utils.clamp(.01,.99,x+(i-1)*.042))
    s.y(y+(i-1)*.076)
   })
   brighten(1)
  }
  function reset(){brighten(0)}
  section.addEventListener('pointermove',move)
  section.addEventListener('pointerdown',move)
  section.addEventListener('pointerleave',reset)
  section.addEventListener('pointercancel',reset)
  section.addEventListener('pointerup',e=>{if(e.pointerType==='touch')reset()})
  new IntersectionObserver(([entry])=>{
   if(visible===entry.isIntersecting)return
   visible=entry.isIntersecting
   if(visible)gsap.ticker.add(draw)
   else gsap.ticker.remove(draw)
  }).observe(section)
 }
}

