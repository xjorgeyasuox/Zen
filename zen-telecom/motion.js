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
 const signal=$('.hero-signal')
 gsap.timeline({defaults:{ease:'power3.out'}})
  .from('#inicio h1 .reveal-line > *',{yPercent:98,opacity:0,duration:.67,stagger:.15})
  .from('.intro p,.intro a',{y:20,opacity:0,stagger:.09,duration:.57},.34)
 const signalPulse=gsap.timeline({paused:true,repeat:-1,repeatDelay:.12})
  .to(signal,{opacity:.20,duration:.035,ease:'none'})
  .to(signal,{opacity:1,scale:1.14,textShadow:'0 0 12px #a237a7',duration:.045,ease:'power2.out'})
  .to(signal,{scale:1,textShadow:'0 0 0px #a237a7',duration:.09,ease:'power2.out'})
 ScrollTrigger.create({
  trigger:'#inicio h1',start:'top bottom',end:'bottom top',
  onToggle:({isActive})=>isActive ? signalPulse.play() : signalPulse.pause(),
 })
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
 gsap.timeline({scrollTrigger:{trigger:challengeTitle,start:'top 80%',once:true}})
  .from(letters[0],{x:18,yPercent:74,rotateX:-28,opacity:0,duration:.56,stagger:{amount:.3},ease:'power3.out'},0)
  .from(letters[1],{x:22,yPercent:82,rotateX:-32,opacity:0,duration:.54,stagger:{amount:.28},ease:'power3.out'},.16)
  .from('#desafio p',{x:24,y:12,opacity:0,duration:.45,ease:'power2.out'},.46)
  .from('.challenge-visual',{x:34,y:18,scale:.96,opacity:0,duration:.72,ease:'power3.out'},.18)
  .from('.challenge-tabs button',{y:12,opacity:0,stagger:.06,duration:.35,ease:'power2.out'},.55)
  .set(letters.flat(),{display:'inline'})
 const solutionsOpening=$('.solutions-opening')
 const bloom=solutionsOpening.querySelector('.solutions-fiber-bloom')
 const fiberFrame = bloom.parentElement
 const tips = [
  [1358,40], [1225,70], [1268,92], [1476,52], [1575,77],
  [1620,152], [1590,213], [1642,257], [1575,242], [1636,293],
  [1512,289], [1379,268], [1450,322], [1504,367], [1588,365],
  [1640,408], [1555,434], [1528,478], [1645,478], [1602,527],
  [1586,579], [1626,645], [1517,674], [1608,704], [1524,762],
  [1479,734], [1375,747], [1284,744], [1296,656], [1364,641]
 ].map(([x, y]) => {
  const tip = document.createElement('span')
  tip.className = 'fiber-spark'
  tip.style.setProperty('--tip-duration', gsap.utils.random(.95, 2.8) + 's')
  tip.style.setProperty('--tip-delay', gsap.utils.random(-3, 0) + 's')
  fiberFrame.append(tip)
  return {tip, x, y}
 })
 new ResizeObserver(() => {
  const {clientWidth: width, clientHeight: height} = fiberFrame
  const scale = Math.max(width / 1672, height / 941)
  const left = (width - 1672 * scale) * .78
  const top = (height - 941 * scale) * .5
  for (const {tip, x, y} of tips) {
   tip.style.left = left + x * scale + 'px'
   tip.style.top = top + y * scale + 'px'
   tip.style.width = Math.max(8, 18 * scale) + 'px'
  }
 }).observe(fiberFrame)
 new IntersectionObserver(([entry]) => {
  fiberFrame.classList.toggle('tips-active', entry.isIntersecting)
 }).observe(solutionsOpening)

 gsap.timeline({
  scrollTrigger:{trigger:solutionsOpening,start:'top 94%',end:'top 43%',scrub:.28},
 })
  .fromTo('.solutions-fibers',{scale:1.06,opacity:.8},
   {scale:1,opacity:1,duration:1,ease:'power3.out'},0)
  .fromTo('.solutions-glow',{xPercent:-10,opacity:0},
   {xPercent:0,opacity:.42,duration:.84,ease:'power2.inOut'},.16)
  .fromTo(solutionsOpening,{'--fiber-arrival':0},{'--fiber-arrival':1,duration:1,ease:'power2.inOut'},0)

 gsap.timeline({
  repeat:-1,
  scrollTrigger:{trigger:solutionsOpening,start:'top 92%',end:'bottom top',toggleActions:'play pause resume pause'},
 })
  .fromTo(bloom,{'--light-sweep':'32%',opacity:0},
   {'--light-sweep':'69%',opacity:.82,duration:.21,ease:'power1.in'},0)
  .to(bloom,{'--light-sweep':'111%',opacity:0,duration:.28,ease:'power1.out'},.21)
  .to(bloom,{opacity:0,duration:.12},.68)

 gsap.timeline({
  defaults:{ease:'power3.out'},
  scrollTrigger:{trigger:'#solucoes-titulo',start:'top 79%',toggleActions:'play none none reverse'},
 })
  .from('#solucoes-titulo .reveal-line > *',{x:15,yPercent:105,opacity:0,duration:.46,stagger:.09},0)
  .from('.solutions-rule',{scaleX:0,duration:.32},.20)
  .from('.solutions-copy p',{y:16,opacity:0,duration:.42},.27)

 gsap.utils.toArray('main section:not(#inicio):not(#desafio):not(#solucoes) h2').forEach(title=>{
  const section=title.closest('section')
  const copy=title.parentElement.querySelector(':scope > p')
  const editorialMedia=title.closest('.editorial-lead')?.querySelector('.editorial-media')
  const cables=section.querySelector('[data-scene="bundle"],[data-scene="waves"]')
  const entry=gsap.timeline({
   defaults:{ease:'power3.out'},
   scrollTrigger:{trigger:title,start:'clamp(top 83%)',toggleActions:'play none none reverse'},
  })
  entry.fromTo(title,{y:48,opacity:0,clipPath:'inset(-16% -12% 94% -12%)'},
   {y:0,opacity:1,clipPath:'inset(-16% -12% -16% -12%)',duration:.9},0)
  if(copy)entry.from(copy,{y:24,opacity:0,duration:.7},.32)
  if(editorialMedia)entry.from(editorialMedia,{y:20,scale:.97,opacity:.25,duration:.96},.1)
  if(cables)entry.from(cables,{xPercent:10,scale:.89,opacity:0,duration:1.1},.12)

  if(section.id !== 'assinatura')gsap.to(title,{
   yPercent:-11,ease:'none',
   scrollTrigger:{trigger:title,start:'top 24%',end:'bottom top',scrub:.65},
  })
 })
 const items='article,.contact-addresses > div,#contato .cta,#assinatura .logo'
 gsap.utils.toArray(items).forEach(el=>{
  const siblings=[...el.parentElement.children].filter(item=>item.matches(items))
  const offset=matchMedia('(min-width: 741px)').matches ? Math.min(siblings.indexOf(el),3)*.07 : 0
  gsap.timeline({scrollTrigger:{trigger:el,start:'clamp(top 98%)',end:'clamp(top 72%)',scrub:.65}})
   .from(el,{y:24,opacity:.38,duration:.75,ease:'power2.out'},offset)
 })
}

const localFilm = $('.island-film video')
const filmButton = $('.film-controls button')
let visible=true
const prefersReducedMotion=matchMedia('(prefers-reduced-motion: reduce)')
let paused=prefersReducedMotion.matches
function updateFilm(){
 const shouldPlay=visible&&!paused
 filmButton.textContent=paused?'▶':'Ⅱ'
 filmButton.setAttribute('aria-label',paused?'Reproduzir vídeo':'Pausar vídeo')
 if(shouldPlay)localFilm.play().catch(()=>{})
 else localFilm.pause()
}
filmButton.onclick=()=>{paused=!paused;updateFilm()}
new IntersectionObserver(([entry])=>{
 visible=entry.isIntersecting
 updateFilm()
}).observe($('#inicio'))
prefersReducedMotion.addEventListener('change',event=>{
 if(event.matches)paused=true
 updateFilm()
})
updateFilm()
const socialFilms = document.querySelectorAll('.social-films video')
socialFilms.forEach(video => video.addEventListener('play', () => {
 for (const other of socialFilms) if (other !== video) other.pause()
}))
if ('IntersectionObserver' in window) {
 const filmVisibility = new IntersectionObserver(entries => {
  for (const entry of entries) if (!entry.isIntersecting && !entry.target.matches(':fullscreen')) entry.target.pause()
 })
 socialFilms.forEach(video => filmVisibility.observe(video))
}


