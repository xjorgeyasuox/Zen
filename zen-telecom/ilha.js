(() => {
 const section = document.querySelector('#cobertura')
 const chart = section.querySelector('.chart')
 const label = chart.querySelector('.locator')
 const link = section.querySelector('.cta')
 // Approximate localities in the 500 × 680 Web Mercator artwork.
 const positions = {
  'Campeche':[239,408], 'Rio Tavares':[253,369], 'Morro das Pedras':[224,446],
  'Ribeirão da Ilha':[160,443], 'Armação':[219,496], 'Matadeiro':[228,501],
  'Costa de Dentro':[179,531], 'Costa de Cima':[193,533], 'Açores':[202,541],
  'Pântano do Sul':[219,536], 'Lagoa da Conceição':[268,304], 'Canto da Lagoa':[261,330],
  'Barra da Lagoa':[314,267], 'Joaquina':[291,336], 'Praia Mole':[305,305], 'Carianos':[184,384]
 }
 const districts = section.querySelector('.districts')
 const groups = [...districts.children]
 const tabs = document.createElement('div')
 tabs.className = 'regions'
 const entries = []
 const choices = document.createElement('div')
 choices.className = 'map-choices'
 choices.hidden = true
 chart.append(choices)
 const buttons = groups.map((group,index) => {
  const tab = document.createElement('button')
  tab.textContent = group.querySelector('h3').textContent
  tab.setAttribute('aria-pressed', 'false')
  tab.setAttribute('aria-controls', group.id = 'coverage-region-' + index)
  tabs.append(tab)
  group.querySelectorAll('li').forEach(li => {
   const name = li.textContent
   const [x,y] = positions[name]
   const item = document.createElement('button')
   item.textContent = name
   li.replaceChildren(item)
   const pin = document.createElement('button')
   pin.className = 'pin'
   pin.setAttribute('aria-label', name)
   pin.tabIndex = -1
   pin.style.left = x/5+'%'
   pin.style.top = y/6.8+'%'
   chart.append(pin)
   const entry = {item,pin,index,name,x,y}
   entries.push(entry)
   item.onclick = pin.onclick = () => select(entry)
  })
  tab.onclick = () => select(entries.find(e => e.index === index))
  return tab
 })
 const form = section.querySelector('.cep-search')
 const input = form.querySelector('input')
 const result = form.querySelector('[role=status]')
 const contact = form.querySelector('a')
 let request
 function resetSearch() {
  choices.hidden = true
  request?.abort()
  request = null
  contact.hidden = true
  result.textContent = ''
  input.removeAttribute('aria-invalid')
  link.hidden = false
  label.hidden = !entries.some(entry => entry.pin.getAttribute("aria-pressed") === "true")
  chart.classList.remove('searching')
 }
 function select(active, fromCep = false) {
  districts.hidden = false
  if (!fromCep) {
   resetSearch()
   input.value = ''
  }
  groups.forEach((group,i) => {
   group.hidden = i !== active.index
   buttons[i].setAttribute('aria-pressed', !group.hidden)
  })
  entries.forEach(e => {
   e.item.setAttribute('aria-pressed',e === active)
   e.pin.setAttribute('aria-pressed',e === active)
   e.pin.classList.toggle('near',e.index === active.index)
  })
  label.hidden = false
  label.textContent = active.name
  label.style.left = active.x/5+'%'
  label.style.top = active.y/6.8+'%'
  label.classList.toggle('west',active.x < 200)
  link.href = 'https://wa.me/554840423042?text='+encodeURIComponent('Olá! Gostaria de consultar a cobertura de fibra em Florianópolis. Localidade: '+active.name+'. Meu endereço é ')
 }
 districts.before(tabs)
 districts.hidden = true
 groups.forEach(group => { group.hidden = true })
 label.hidden = true
 section.querySelector('.island').hidden = false

 form.hidden = false
 const normalize = name => name.normalize('NFD').replace(/[\u0300-\u036f]/g,'').trim().toLowerCase()
 input.oninput = () => {
  resetSearch()
  const digits = input.value.replace(/\D/g,'')
  input.value = digits.replace(/^(\d{5})(\d+)/,'$1-$2')
 }
 form.onsubmit = async event => {
  event.preventDefault()
  resetSearch()
  const digits = input.value.replace(/-/g,'')
  if (!/^\d{8}$/.test(digits)) {
   result.textContent = 'Digite os 8 números do CEP.'
   input.setAttribute('aria-invalid','true')
   input.focus()
   return
  }
  const controller = request = new AbortController()
  const timer = setTimeout(()=>controller.abort(),8000)
  result.textContent = 'Consultando seu bairro…'
  link.hidden = true
  label.hidden = true
  chart.classList.add('searching')
  let address = ''
  try {
   const response = await fetch('https://viacep.com.br/ws/'+digits+'/json/',{signal:controller.signal})
   if (!response.ok) throw Error()
   const data = await response.json()
   if (request !== controller) return
   const district = (data.bairro || '').trim()
   const name = normalize(district)
   const match = String(data.ibge) === '4205407' && entries.find(e =>
    normalize(e.name) === (name === 'armacao do pantano do sul' ? 'armacao' : name))
   address = [district,data.localidade,data.uf].filter(Boolean).join(', ')
   if (match) {
    select(match,true)
    label.hidden = false
    chart.classList.remove('searching')
    result.textContent = 'A ZEN atende '+match.name+'! Confirme a disponibilidade na sua rua.'
   } else if (data.erro || !district) {
    result.textContent = 'Não identificamos o bairro desse CEP. Confira o número ou fale com um consultor.'
   } else {
    result.textContent = address+' não aparece na lista de cobertura. Consulte a equipe para verificar seu endereço.'
   }
  } catch {
   if (request !== controller) return
   result.textContent = 'Não foi possível consultar o CEP agora. Tente novamente ou fale com um consultor.'
  } finally {
   clearTimeout(timer)
  }
  contact.href = 'https://wa.me/554840423042?text='+encodeURIComponent('Olá! Podem confirmar a cobertura de fibra no CEP '+input.value+(address?' ('+address+')':'')+'?')
  contact.hidden = false
 }
 const reduced = matchMedia('(prefers-reduced-motion: reduce)')
 if (window.gsap && window.ScrollTrigger && !reduced.matches) {
  gsap.timeline({scrollTrigger:{trigger:chart,start:'top 85%',once:true}})
   .from(chart.querySelector('img'),{opacity:0,scale:.94,duration:.75,ease:'power2.out'})
   .from(entries.map(e=>e.pin),{opacity:0,stagger:.035,duration:.28},.25)
   .from(label,{opacity:0,duration:.3},.45)
 }
 // Use the same hit test for hover and clicks where button areas overlap.
 function nearby(event) {
  const rect = chart.getBoundingClientRect()
  return entries.map(entry => ({
   entry,
   distance: Math.hypot(event.clientX-rect.left-entry.x*rect.width/500,
                        event.clientY-rect.top-entry.y*rect.height/680)
  })).filter(hit => hit.distance <= 26).sort((a,b)=>a.distance-b.distance)
 }
 let pointed
 function highlight(pin) {
  if (pointed === pin) return
  pointed?.classList.remove('pointed')
  pointed = pin
  pointed?.classList.add('pointed')
 }
 chart.addEventListener('pointermove',event=>{
  if(event.pointerType === 'mouse') highlight(nearby(event)[0]?.entry.pin)
 })
 chart.addEventListener('pointerleave',()=>highlight())
 document.addEventListener('pointerdown',event=>{
  if(!choices.hidden && !choices.contains(event.target)) choices.hidden = true
 })
 document.addEventListener('keydown',event=>{
  if(event.key === 'Escape') choices.hidden = true
 })
 chart.addEventListener('click',event=>{
  if(event.detail === 0 || choices.contains(event.target)) return
  const hits = nearby(event)
  if(!hits.length) return
  event.stopPropagation()
  const first = hits[0].entry
  if(event.pointerType !== 'touch' || hits.length === 1) {
   select(first)
   return
  }
  // Let a finger resolve adjacent beaches without having to tap a tiny gap.
  choices.replaceChildren(...hits.map(({entry})=>{
   const button = document.createElement('button')
   button.textContent = entry.name
   button.onclick = () => select(entry)
   return button
  }))
  choices.style.top = 'calc(' + first.y/6.8 + '% - 20px)'
  choices.hidden = false
 },true)
})()
