(() => {
 const section = document.querySelector('#diferenciais')
 const panels = [...section.querySelectorAll('.zen-story')]
 const menu = document.createElement('div')
 menu.className = 'topic-menu'
 menu.setAttribute('role','tablist')
 menu.setAttribute('aria-labelledby','diferenciais-titulo')
 menu.setAttribute('aria-orientation','vertical')
 const tabs = panels.map((panel,i)=>{
  const tab = document.createElement('button')
  tab.id = 'topic-'+i
  tab.setAttribute('role','tab')
  tab.setAttribute('aria-controls',panel.id)
  tab.textContent = panel.querySelector('h3').textContent
  panel.setAttribute('role','tabpanel')
  panel.setAttribute('aria-labelledby',tab.id)
  panel.tabIndex = 0
  tab.onclick = () => activate(i)
  tab.onkeydown = event => {
   const next = {ArrowUp:i-1,ArrowDown:i+1,Home:0,End:panels.length-1}[event.key]
   if(next === undefined) return
   event.preventDefault()
   const index = (next+tabs.length)%tabs.length
   tabs[index].focus()
   activate(index)
  }
  menu.append(tab)
  return tab
 })
 function activate(index,animate=true){
  if(tabs[index].getAttribute('aria-selected')==='true') return
  tabs.forEach((tab,i)=>{
   tab.setAttribute('aria-selected',i===index)
   tab.tabIndex = i===index ? 0 : -1
   panels[i].hidden = i!==index
  })
  if(animate && window.gsap && !matchMedia('(prefers-reduced-motion: reduce)').matches){
   gsap.fromTo(panels[index].children,{opacity:0,y:10},{opacity:1,y:0,duration:.36,stagger:.045,ease:'power2.out',overwrite:true})
  }
 }
 section.append(menu)
 section.classList.add('has-topics')
 activate(0,false)
})()
