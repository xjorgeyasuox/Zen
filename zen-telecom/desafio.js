(() => {
 const section = document.querySelector('#desafio')
 if (!section) return
 const tabs = [...section.querySelectorAll('[role="tab"]')]
 const image = section.querySelector('#challenge-image')
 const panel = section.querySelector('#challenge-panel')
 const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches
 let active = tabs.find(tab => tab.getAttribute('aria-selected') === 'true') || tabs[0]
 tabs.forEach(tab => { const preload = new Image(); preload.src = tab.dataset.image })
 function show(tab, animate = true) {
  if (!tab || tab === active) return
  active = tab
  tabs.forEach(item => {
   const selected = item === tab
   item.setAttribute('aria-selected', String(selected))
   item.tabIndex = selected ? 0 : -1
  })
  panel.setAttribute('aria-labelledby', tab.id)
  const update = () => {
   image.src = tab.dataset.image
   image.alt = tab.dataset.alt
   panel.textContent = tab.dataset.copy
   if (window.gsap && animate && !reduceMotion) {
    gsap.fromTo([image, panel], {opacity: 0, y: 8}, {opacity: 1, y: 0, duration: .32, stagger: .04, ease: 'power2.out', overwrite: true})
   } else {
    image.style.opacity = '1'
    panel.style.opacity = '1'
    panel.style.transform = 'none'
   }
  }
  if (window.gsap && animate && !reduceMotion) {
   gsap.to([image, panel], {opacity: 0, y: -5, duration: .16, stagger: .02, ease: 'power1.in', overwrite: true, onComplete: update})
  } else update()
 }
 tabs.forEach((tab, index) => {
  tab.addEventListener('click', () => show(tab))
  tab.addEventListener('keydown', event => {
   const next = {ArrowRight: index + 1, ArrowDown: index + 1, ArrowLeft: index - 1, ArrowUp: index - 1, Home: 0, End: tabs.length - 1}[event.key]
   if (next === undefined) return
   event.preventDefault()
   const target = tabs[(next + tabs.length) % tabs.length]
   target.focus()
   show(target)
  })
 })
 section.classList.add('challenge-enhanced')
})()