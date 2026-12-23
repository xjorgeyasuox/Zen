(() => {
 const THREE = window.THREE;
 if (!THREE) return;

 const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
 const colors = [0x45ff19, 0x078cff, 0xf02bff];
 const crystalColors = [0x24ff39, 0x00b7ff, 0xf126ff];
 const crownTilt = [.24,.31,.27];
 const stoneThickness = [.29,.34,.40];
 const stoneLevels = [1.49,.26,-1.03];
 const glassVertex = `
  varying vec3 surface;
  varying vec3 normalView;
  varying vec3 positionView;
  varying mat3 viewToStone;
  void main() {
   surface = position;
   normalView = normalize(normalMatrix * normal);
   vec4 view = modelViewMatrix * vec4(position, 1.);
   positionView = view.xyz;
   vec3 axisX = modelViewMatrix[0].xyz;
   vec3 axisY = modelViewMatrix[1].xyz;
   vec3 axisZ = modelViewMatrix[2].xyz;
   viewToStone = mat3(axisX/dot(axisX,axisX),axisY/dot(axisY,axisY),axisZ/dot(axisZ,axisZ));
   gl_Position = projectionMatrix * view;
  }`;

 // Long studio lights reflect across the beveled faces and catch the edges.
 const glassFragment = `
  uniform vec3 tint;
  uniform float energyTime;
  uniform float energyGain;
  varying vec3 surface;
  varying vec3 normalView;
  varying vec3 positionView;
  varying mat3 viewToStone;

  float gaussian(float distance) {
   return exp(-distance * distance);
  }

  float bar(vec3 direction, vec3 light, float width) {
   vec3 ray = normalize(light);
   vec3 axis = normalize(cross(ray, vec3(1., .21, .04)));
   float distanceFromBar = dot(direction - ray, axis);
   float alongBar = pow(max(0., dot(direction, ray)), 7.);
   return exp(-distanceFromBar * distanceFromBar * width) * alongBar;
  }

  float filamentDistance(vec2 point, float phase) {
   float bend = .14*sin(3.2*point.x + phase) + .062*cos(6.2*point.x - phase);
   return point.y - bend;
  }

  float filament(vec2 point, float phase) {
   return gaussian(filamentDistance(point,phase)*68.) * smoothstep(0.,.24,1. - abs(point.x));
  }

  void main() {
   vec3 eye = vec3(0.,0.,1.);
   vec3 smoothNormal = normalize(normalView);
   vec3 facet = normalize(cross(dFdx(positionView), dFdy(positionView)));
   float edge = 1. - max(0.,dot(smoothNormal,eye));
   vec3 n = normalize(mix(smoothNormal,facet,mix(.47,.96,edge)));
   float facing = max(0., dot(n, eye));
   float fresnel = .045 + .955 * pow(1. - facing, 4.);
   vec3 reflected = reflect(-eye, n);
   vec3 transmitted = refract(-eye, n, 1. / 1.49);
   // Intersect the ray in object space with an ellipsoid approximating the cut volume.
   vec3 ray = normalize(transmitted * viewToStone);
   vec3 entry = surface*.994;
   float distanceAlongRay = dot(entry,ray);
   float chord = max(0.,-distanceAlongRay + sqrt(max(0.,distanceAlongRay*distanceAlongRay + 1. - dot(entry,entry))));
   vec3 absorption = exp(-(.28 + 1.27*(1. - tint))*chord);

   float topLight = bar(reflected, vec3(-.4, .80, .72), 250.);
   float fillLight = bar(reflected, vec3(.62, -.61, .57), 460.);
   float pinLight = pow(max(0., dot(reflected, normalize(vec3(.66,.32,1.)))), 125.);

   // The refracted light behind the front face gives the glass depth.
   float fold = 8.*surface.x - 11.*transmitted.y + 2.3*sin(5.*surface.z);
   float caustic = pow(.5 + .5*sin(fold), 15.);
   float split = 20.*surface.z + 9.*transmitted.x + 2.3*sin(9.*surface.x + 6.*surface.z);
   float glints = pow(.5 + .5*sin(split), 17.)
                * pow(.5 + .5*cos(fold + 3.*surface.z), 7.);
   float innerEdge = gaussian((facing - .29 - .08*sin(6.*surface.x + 3.*surface.z))*11.);
   float flecks = pow(.5 + .5*sin(35.*surface.x + 17.*surface.z), 18.)
                * pow(.5 + .5*cos(22.*surface.z - 4.*surface.y), 12.);
   float polish = .34 + .66 * pow(.5 + .5*sin(8.*surface.x + 5.*surface.z),4.);
   float bevel = gaussian((facing - .16 - .036*sin(11.*surface.z))*13.);
   float accent = bar(reflected, vec3(-.73,.13,.49), 670.);
   float reflectedRim = bevel * polish * (.32 + .68*max(0.,n.y));
   float bentBand = gaussian((transmitted.y + .13*sin(surface.x*5.) - .27)*14.);
   float internalLight = caustic * (.23 + .34 * innerEdge) + .49 * innerEdge
                       + .59 * glints + .43 * bentBand * polish;
   float whiteLight = 1.48*topLight + .33*fillLight + 1.52*pinLight
                    + .92*accent + 1.75*reflectedRim + .49*glints;
   float key = smoothstep(-.36,.86,dot(n,normalize(vec3(-.44,.83,.34))));
   float backlight = bar(reflected, vec3(.84,.35,.19), 310.);
   vec3 spectralRay = vec3(
    bar(refract(-eye,n,1./1.47),vec3(.36,-.48,-.78),250.),
    bar(transmitted,vec3(.36,-.48,-.78),250.),
    bar(refract(-eye,n,1./1.53),vec3(.36,-.48,-.78),250.)
   );
   vec3 dispersion = .5 + .5*cos(vec3(0.,2.094,4.189) +
                        30.*dot(facet,normalize(vec3(.47,-.26,.69))) + 10.*edge);
   float cut = smoothstep(.24,.85,edge) * (.12 + 1.25*whiteLight + .82*backlight);
   vec3 middle = entry + ray*chord*.40;
   vec2 interior = vec2(middle.x,.46*middle.y + .10*middle.z);
   float strands = 0.;
   float current = 0.;
   float sparks = 0.;
   float tips = 0.;
   float halo = 0.;
   for (int i = 0; i < 12; i++) {
    float layer = float(i) - 5.5;
    float depth = .21 + .12*mod(float(i),4.);
    vec3 samplePoint = entry + ray*chord*depth;
    vec2 fiberUV = vec2(
     mix(surface.x,samplePoint.x,.71),
     mix(.42*surface.y + .10*surface.z,.55*samplePoint.y + .16*samplePoint.z,.63)
    );
    float envelope = smoothstep(0.,.21,1. - abs(fiberUV.x)) * smoothstep(.035,.26,chord);
    float crossSection = filamentDistance(fiberUV - vec2(0.,.021*layer),layer*.53);
    float line = gaussian(crossSection*68.) * envelope;
    strands += line * (.30 + .70*pow(.5 + .5*cos(fiberUV.x*8. + layer*1.7),3.));
    float wave = fract(.51*fiberUV.x - energyTime*.53 + layer*.026) - .5;
    float echo = fract(.51*fiberUV.x - energyTime*.53 + layer*.026 - .18) - .5;
    current += line * (gaussian(wave*13.) + .40*gaussian(echo*19.));
    sparks += line * gaussian(wave*54.);
    float pulseSize = .67 + .33*cos(layer*2.7 + energyTime);
    tips += envelope * pulseSize * gaussian(wave*75.) * gaussian(crossSection*46.);
    halo += envelope * pulseSize * gaussian(wave*23.) * gaussian(crossSection*15.);
   }
   float spark = gaussian((interior.x + .28)*41.) * filament(interior,0.)
               + gaussian((interior.x - .46)*46.) * filament(interior - vec2(0.,.066),1.42);
   float rimSpark = pow(max(0.,dot(reflected,normalize(vec3(-.67,.51,.54)))),135.)
                  + pow(max(0.,dot(reflected,normalize(vec3(.78,.15,.56)))),155.);
   float glassEdge = gaussian((facing - .095)*22.);
   float facetLight = .44 + .56*max(0.,dot(facet,normalize(vec3(-.58,.66,.49))));
   float surge = pow(.5 + .5*cos(energyTime*3.15),6.);
   vec3 glass = tint * (.009 + .31*fresnel + mix(.21,.51,key)*internalLight + .45*flecks
              + (.42 + .90*energyGain*surge)*strands
              + energyGain*(2.85*current + 4.4*sparks + 1.15*halo) + 2.2*spark);
   vec3 studioLight = mix(tint,vec3(.87,.94,1.),.77);
   vec3 hotCore = mix(tint,vec3(.93,.98,1.),.77);
   vec3 color = glass * mix(vec3(.57),absorption, .44) + studioLight * (.94*whiteLight)
              + vec3(.92,.97,1.) * (1.38*rimSpark + .52*spark)
              + hotCore * energyGain * (2.1*tips + .53*sparks)
              + dispersion * cut + spectralRay * edge*.42 + 1.16*tint * backlight
              + mix(tint,vec3(.80,.90,1.),.58) * glassEdge * facetLight * .69;
   color = pow(1. - exp(-color * 1.58), vec3(1.58));
   float opacity = clamp(.47 + .48*fresnel + .48*whiteLight + .35*strands + .45*backlight + .35*tips, .43, .99);
   gl_FragColor = vec4(color, opacity);
   #include <colorspace_fragment>
  }`;
 const stoneMesh = new THREE.SphereGeometry(1, 36, 12);
 const vertices = stoneMesh.attributes.position;
 for (let i = 0; i < vertices.count; i++) {
  const x = vertices.getX(i), y = vertices.getY(i), z = vertices.getZ(i);
  const ring = Math.floor(i / 37);
  const angle = ring % 2 ? Math.PI / 36 : 0;
  const cutHeight = Math.sign(y)*Math.min(.87,Math.abs(y)*1.08);
  vertices.setXYZ(i, x*Math.cos(angle) - z*Math.sin(angle),cutHeight,x*Math.sin(angle) + z*Math.cos(angle));
 }
 stoneMesh.computeVertexNormals();

 function stones() {
  const group = new THREE.Group();
  crystalColors.forEach((color, i) => {
   const material = new THREE.ShaderMaterial({
    uniforms: {
     tint: { value: new THREE.Color(color) },
     energyTime: { value: i * 1.17 },
     energyGain: { value: [1.46,1.08,1.16][i] },
    },
    vertexShader: glassVertex, fragmentShader: glassFragment,
    transparent: true, depthWrite: false,
   });
   const stone = new THREE.Mesh(stoneMesh, material);
   stone.scale.set(1.28 + .24*i, stoneThickness[i], .82 + .17*i);
   stone.position.set([.16, -.02, .04][i], stoneLevels[i], 0);
   stone.rotation.set(crownTilt[i], [-.23,.22,-.12][i], [-.035,.23,.025][i]);
   group.add(stone);
  });
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(2,2), new THREE.ShaderMaterial({
   uniforms: {
    reflection: { value: null },
    horizon: { value: .17 },
    strength: { value: 1 },
   },
   vertexShader: `varying vec2 floorUV;
    void main(){floorUV=uv;gl_Position=vec4(position.xy,0.,1.);}`,
   fragmentShader: `varying vec2 floorUV;
    uniform sampler2D reflection;
    uniform float horizon;
    uniform float strength;
    void main(){
     float distanceToSurface=horizon-floorUV.y;
     if(distanceToSurface<=0. || distanceToSurface>.27) discard;
     vec2 sampleUV=vec2(floorUV.x,horizon+distanceToSurface*2.12);
     vec2 roughness=vec2(.006,.020)+vec2(.10,.25)*distanceToSurface;
     vec4 reflected=texture2D(reflection,sampleUV)*.26;
     reflected+=texture2D(reflection,sampleUV+vec2(roughness.x,0.))*.13;
     reflected+=texture2D(reflection,sampleUV-vec2(roughness.x,0.))*.13;
     reflected+=texture2D(reflection,sampleUV+vec2(0.,roughness.y))*.14;
     reflected+=texture2D(reflection,sampleUV-vec2(0.,roughness.y))*.14;
     reflected+=texture2D(reflection,sampleUV+roughness)*.10;
     reflected+=texture2D(reflection,sampleUV-roughness)*.10;
     float edge=smoothstep(0.,.035,distanceToSurface)
               *(1.-smoothstep(.045,.16,distanceToSurface))
               *smoothstep(.008,.07,floorUV.y)
               *smoothstep(.008,.08,min(floorUV.x,1.-floorUV.x));
     gl_FragColor=vec4(reflected.rgb/max(reflected.a,.003),reflected.a*edge*strength);
     #include <colorspace_fragment>
    }`,
   transparent:true, depthWrite:false, depthTest:false,
  }));
  floor.frustumCulled = false;
  floor.renderOrder = -1;
  group.add(floor);
  return group;
 }

 function fibers(fanned) {
  const group = new THREE.Group();
  for (let band = 0; band < colors.length; band++) {
   const positions = [];
   const strandColors = [];
   const tips = [];
   const tint = new THREE.Color(colors[band]);
   const lit = tint.clone().lerp(new THREE.Color(0xffffff), .32);
   const pointColor = new THREE.Color();
   for (let strand = 0; strand < 27; strand++) {
    const spread = (strand - 13) / 13;
    const phase = strand * 2.39996;
    const points = [];
    for (let i = 0; i <= 52; i++) {
     const t = i / 52;
     const wave = .46*Math.sin(t*5.8 + band*.51) + .15*Math.sin(t*10 + strand*.39);
     const x = -3.9 + t*(fanned ? 6.25 + .42*Math.cos(phase) : 7.85);
     const y = wave + (1-band)*.48 + spread*(fanned ? .06 + t*.37 : .28);
     const z = Math.sin(phase)*(.25 + t*.55) + Math.sin(t*6 + band)*.34;
     points.push(new THREE.Vector3(x,y,z));
    }
    for (let i = 1; i < points.length; i++) positions.push(...points[i-1], ...points[i]);
    if (fanned) tips.push(...points.at(-1));
   }
   const strands = new THREE.BufferGeometry();
   strands.setAttribute('position', new THREE.Float32BufferAttribute(positions,3));
   for (let i = 2; i < positions.length; i += 3) {
    const depth = THREE.MathUtils.smoothstep(positions[i], -.9, .95);
    pointColor.copy(tint).lerp(lit, depth).multiplyScalar(.35 + .65*depth);
    strandColors.push(pointColor.r, pointColor.g, pointColor.b);
   }
   strands.setAttribute('color', new THREE.Float32BufferAttribute(strandColors,3));
   group.add(new THREE.LineSegments(strands, new THREE.LineBasicMaterial({
    vertexColors:true, transparent:true, opacity:fanned ? .58 : .44, blending:THREE.AdditiveBlending, depthWrite:false,
   })));
   if (fanned) {
    const ends = new THREE.BufferGeometry();
    ends.setAttribute('position',new THREE.Float32BufferAttribute(tips,3));
    group.add(new THREE.Points(ends,new THREE.ShaderMaterial({
     uniforms:{ tint:{value:new THREE.Color(colors[band])} },
     vertexShader:`void main(){gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);gl_PointSize=13.;}`,
     fragmentShader:`uniform vec3 tint;
      void main(){float r=length(gl_PointCoord-.5);float intensity=exp(-18.*r)+.8*exp(-95.*r*r);gl_FragColor=vec4(tint,intensity);#include <colorspace_fragment>
      }`.replace(';#include',';\n#include'),
     transparent:true, blending:THREE.AdditiveBlending, depthWrite:false,
    })));
   }
  }
  return group;
 }

 const active = new Map();
 const heroStones = document.querySelector('#inicio [data-scene="stones"]');
 const challenge = document.querySelector('#desafio');
 const hero = document.querySelector('#inicio');
 const heroContent = [...hero.querySelectorAll('h1 .reveal-line, .intro p, .intro .cta')].map(el => {
  const range = document.createRange();
  const walker = document.createTreeWalker(el,NodeFilter.SHOW_TEXT);
  const first = walker.nextNode();
  let last = first;
  while (walker.nextNode()) last = walker.currentNode;
  range.setStart(first,0);
  range.setEnd(last,last.length);
  return el.matches('.cta') ? el : range;
 });
 const challengeArt = challenge.querySelector('.challenge-art');
 const challengeCopy = challenge.querySelector('.challenge-copy');
 const solutions = document.querySelector('#solucoes');
 const solutionsOpening = solutions.querySelector('.solutions-opening');
 const solutionsCopy = solutions.querySelector('.solutions-copy');
 const solutionsContent = [solutionsCopy,document.querySelector('.service-grid')];
 const orbit = { progress: 0 };
 const narrowScreen = matchMedia('(max-width: 740px)');
 const paths = [
  { phase: .35, turns: 2.15, radius: .68, tilt: .24, drift: 3.1, spin: [2, 3, -1] },
  { phase: 2.45, turns: -1.72, radius: .94, tilt: .32, drift: 4.3, spin: [-1, -2, 2] },
  { phase: 4.55, turns: 1.34, radius: 1.14, tilt: .19, drift: 2.6, spin: [1, 2, -1] },
 ];
 let frame = 0;
 const stoneInView = new THREE.Matrix4();

 function frameCamera(view, width, height, zoom = 1) {
  const aspect = width / height;
  if (view.aspect === aspect && view.camera.zoom === zoom) return;
  const vertical = view.isStones ? Math.max(4.2, 4.85/aspect) : Math.max(3.5, 7.8/aspect);
  view.aspect = aspect;
  Object.assign(view.camera,{left:-vertical*aspect/2,right:vertical*aspect/2,top:vertical/2,bottom:-vertical/2,zoom});
  view.camera.updateProjectionMatrix();
 }

 function keepStonesInFrame(view) {
  view.model.updateMatrixWorld();
  const { camera } = view;
  let safeZoom = camera.zoom;
  let lowestY = Infinity, highestY = -Infinity, minX = Infinity, maxX = -Infinity;
  for (const stone of view.model.children.slice(0,3)) {
   const m = stoneInView.multiplyMatrices(camera.matrixWorldInverse,stone.matrixWorld).elements;
   const halfWidth = 1.025*Math.hypot(m[0],m[4],m[8]);
   const horizontal = Math.abs(m[12]) + halfWidth;
   const halfHeight = 1.025*Math.hypot(m[1],m[5],m[9]);
   const vertical = Math.abs(m[13]) + halfHeight;
   minX = Math.min(minX,m[12] - halfWidth);
   maxX = Math.max(maxX,m[12]+halfWidth);
   highestY = Math.max(highestY,m[13]+halfHeight);
   lowestY = Math.min(lowestY,m[13] - halfHeight);
   safeZoom = Math.min(safeZoom,.95*camera.right/horizontal,.95*camera.top/vertical);
  }
  if (safeZoom < camera.zoom) {
   camera.zoom = safeZoom;
   camera.updateProjectionMatrix();
  }
  if (view.flightFrame) {
   // Use projected glass bounds, excluding transparent canvas padding.
   const frame = view.flightFrame;
   const inset = frame.width*(.5+minX*safeZoom/(2*camera.right));
   const head = frame.height*(.5-highestY*safeZoom/(2*camera.top));
   let x = frame.left, y = frame.top;
   if (view.crossing < 1 && !view.mobile) for (const node of heroContent) {
    const rect = node.getBoundingClientRect();
    const drop = rect.bottom + 14 - y - head;
    const shift = rect.right + 14 - x - inset;
    if (drop <= 0 || shift <= 0) continue;
    if (view.mobile || shift > drop) y += drop;
    else x += shift;
   }
   view.renderer.domElement.style.left = x+'px';
   view.renderer.domElement.style.top = y+'px';
   const right = x + frame.width*(.5+maxX*safeZoom/(2*camera.right));
   const bottom = y + frame.height*(.5-lowestY*safeZoom/(2*camera.top));
   const gap = view.mobile ? Infinity : view.copy.left-right;
   challengeCopy.style.opacity = String(THREE.MathUtils.smoothstep(gap,0,20));
   challenge.toggleAttribute('data-crossing',gap < 8);
  }
  return .5 + lowestY*safeZoom/(2*camera.top);
 }

 function positionOrbit(element, view, delta) {
  const canvas = view.renderer.domElement;
  const progress = orbit.progress;
  const canTransfer = !element.hidden && element.classList.contains('webgl-ready') &&
                      !reducedMotion.matches;
  const mobile = narrowScreen.matches;
  const flying = canTransfer && progress > 0 && progress < 1;
  // Only one set of stones is visible before, during and after the mobile handoff.
  document.body.classList.toggle('stones-in-flight', flying);
  document.body.classList.toggle('stones-awaiting-dock', mobile && canTransfer && progress < 1);
  document.body.classList.toggle('stones-docked', mobile && canTransfer && progress >= 1);
  // Leave room for the widest stone at the outer edge of its orbit.
  const orbitRoom = THREE.MathUtils.smootherstep(progress,0,.11)
                  * (1 - THREE.MathUtils.smootherstep(progress,.88,1));
  const zoomIn = Number(challenge.style.getPropertyValue('--stone-zoom')) || 0;
  const peakZoom = mobile ? .94 : 1.04;
  const orbitZoom = THREE.MathUtils.lerp(.76, peakZoom, zoomIn);
  view.passage = 0;
  view.exitDepth = 0;
  if (!flying) {
   challenge.removeAttribute('data-crossing');
   challengeCopy.style.opacity = '';
   view.turnProgress = progress;
   view.flightFrame = null;
   if (canvas.parentNode !== element) {
    element.append(canvas);
    canvas.style.cssText = '';
    canvas.tabIndex = 0;
   }
   if (element.clientWidth && element.clientHeight) frameCamera(view,element.clientWidth,element.clientHeight);
   return false;
  }

  if (canvas.parentNode !== document.body) {
   if (document.activeElement === canvas) canvas.blur();
   view.interaction.hover = null;
   view.interaction.lastHoverPointer = null;
   canvas.tabIndex = -1;
   document.body.append(canvas);
  }
  const start = element.getBoundingClientRect();
  const dock = THREE.MathUtils.smootherstep(progress,0,.12)
             * (1 - THREE.MathUtils.smootherstep(progress,.85,1));
  const edge = start;
  const gutter = mobile ? 12 : 24;
  const viewportWidth = document.documentElement.clientWidth;
  const viewportHeight = document.documentElement.clientHeight;
  const heroBox = hero.getBoundingClientRect();
  const crossing = THREE.MathUtils.clamp(-heroBox.top / heroBox.height,0,1);
  view.crossing = crossing;
  view.turnProgress = THREE.MathUtils.damp(view.turnProgress || 0,crossing,8,delta);
  const arc = Math.sin(Math.PI * crossing) ** 2;
  const slot = challengeArt.getBoundingClientRect();
  const arrival = THREE.MathUtils.smoothstep(crossing, .13, .96);
  // Keep the scene attached to its column until the display area has left the viewport.
  const departure = THREE.MathUtils.smootherstep(
   slot.bottom, -slot.height * .22, 0,
  );
  const passage = Math.min(arrival, departure);
  const exit = arrival * (1 - departure);
  const nextTop = solutions.getBoundingClientRect().top;
  const bridge = exit * THREE.MathUtils.smootherstep(nextTop, -viewportHeight * .35, viewportHeight * .16);
  view.passage = passage;
  view.exitDepth = Math.sin(Math.PI * exit);
  const scale = Math.min(
   1, (viewportWidth - 2 * gutter) / start.width,
   (viewportHeight - 2 * gutter) / start.height,
   THREE.MathUtils.lerp(1, mobile ? .58 : .86, dock) * (1 - .14 * arrival * (1 - zoomIn)),
  );
  const travelScale = 1 - .24*bridge;
  let width = THREE.MathUtils.lerp(start.width * scale * travelScale, slot.width, passage);
  let height = THREE.MathUtils.lerp(start.height * scale * travelScale, Math.min(slot.height,viewportHeight - 2*gutter), passage);
  let zoom = THREE.MathUtils.lerp(THREE.MathUtils.lerp(1, orbitZoom, orbitRoom),1.12,passage);
  const laneLeft = viewportWidth - width - gutter;
  const laneTop = viewportHeight * (mobile ? .57 : .24);
  const nextHeading = solutionsContent[0].getBoundingClientRect();
  const corridorTop = THREE.MathUtils.clamp(nextHeading.top - height - gutter,gutter,viewportHeight - height - gutter);
  const regularTop = THREE.MathUtils.lerp(laneTop,corridorTop,bridge);
  const travelLeft = THREE.MathUtils.clamp(
   THREE.MathUtils.lerp(edge.left + (edge.width - width) / 2, laneLeft, dock),
   gutter, viewportWidth - width - gutter,
  );
  let left = THREE.MathUtils.lerp(travelLeft, slot.left + (slot.width - width) / 2, passage);
  const travelTop = THREE.MathUtils.clamp(
   THREE.MathUtils.lerp(edge.top + (edge.height - height) / 2, regularTop, dock),
   gutter, viewportHeight - height - gutter,
  );
  const slotTop = slot.top + (slot.height - height) / 2;
  let top = THREE.MathUtils.lerp(travelTop,slotTop,passage);
  const copy = challengeCopy.getBoundingClientRect();
  if (crossing < 1) {
   // Start with a downward tangent and sweep under the hero before settling on the left.
   const blend = THREE.MathUtils.smoothstep(crossing,0,1);
   const descent = mobile ? THREE.MathUtils.smoothstep(crossing,.12,.68) : THREE.MathUtils.smoothstep(crossing,.39,1);
   const startY = start.top - heroBox.top + start.height/2;
   const endY = slot.top + slot.height/2;
   const middle = Math.min(start.height, viewportHeight * (mobile ? .32 : .48));
   const finalHeight = Math.min(slot.height,viewportHeight - 2*gutter);
   width = THREE.MathUtils.lerp(start.width,slot.width,blend) * (1 - .17*arc);
   height = THREE.MathUtils.lerp(start.height,finalHeight,blend);
   height = THREE.MathUtils.lerp(height,Math.min(height,middle),arc);
   zoom = 1 + .12*blend - .06*arc;
   const centerX = THREE.MathUtils.lerp(start.left + start.width/2,slot.left + slot.width/2,arrival);
   left = centerX - width/2 + Math.sin(2*Math.PI*crossing)*arc*viewportWidth*(mobile ? .09 : .022);
   top = THREE.MathUtils.lerp(startY,endY,descent) - height/2 + arc*viewportHeight*(mobile ? .015 : .08);
  }
  if (mobile) {
   // Keep the path in page coordinates so the dock follows the second section on touch scroll.
   const transfer = THREE.MathUtils.smootherstep(progress,0,1);
   const arcLift = Math.sin(Math.PI * transfer);
   width = THREE.MathUtils.lerp(start.width,slot.width,transfer) * (1 - .14*arcLift);
   height = THREE.MathUtils.lerp(start.height,slot.height,transfer) * (1 - .18*arcLift);
   left = THREE.MathUtils.lerp(start.left+start.width/2,slot.left+slot.width/2,transfer) - width/2;
   top = THREE.MathUtils.lerp(start.top+start.height/2,slot.top+slot.height/2,transfer) - height/2;
   zoom = 1 - .12*arcLift;
   view.passage = transfer;
   view.exitDepth = 0;
  }
  const target = { left,top,width,height,zoom };
  if (!view.flightFrame) view.flightFrame = {
   left:start.left,top:start.top,width:start.width,height:start.height,zoom:1,
  };
  // Damp the complete camera frame in viewport space to bridge discrete wheel steps.
  const current = view.flightFrame;
  for (const key of ['left','top','width','height','zoom']) {
   current[key] = mobile ? target[key] : THREE.MathUtils.damp(current[key],target[key],crossing < 1 ? 8 : 12,delta);
  }
  ({left,top,width,height} = current);
  view.mobile = mobile;
  view.copy = copy;
  frameCamera(view,width,height,current.zoom);
  let opacity = mobile ? THREE.MathUtils.lerp(1 - .45 * dock, 1, passage) : 1;
  const fiberArrival = Number(solutionsOpening.style.getPropertyValue('--fiber-arrival')) || 0;
  opacity *= 1 - .86 * fiberArrival * bridge;
  const exitBeforeFibers = THREE.MathUtils.smootherstep(nextTop,viewportHeight * .50,viewportHeight * .76);
  opacity *= exitBeforeFibers;
  const protectContent = THREE.MathUtils.smoothstep(exit,.24,.74)
                       * THREE.MathUtils.smoothstep(nextTop,-viewportHeight * 1.2,-viewportHeight * .75);
  if (protectContent > 0) {
   for (const content of [challengeCopy,...solutionsContent]) {
    const bounds = content.getBoundingClientRect();
    if (bounds.bottom <= 0 || bounds.top >= viewportHeight) continue;
    const separation = Math.max(
     bounds.left - left - width, left - bounds.right,
     bounds.top - top - height, top - bounds.bottom,
    );
    opacity *= THREE.MathUtils.lerp(1,THREE.MathUtils.smoothstep(separation,0,2*gutter),protectContent);
   }
  }
  // Once the column is offscreen, only the regular section visibility can bring the orbit back.
  opacity = THREE.MathUtils.lerp(opacity,Number(slot.bottom > 0),passage);
  Object.assign(canvas.style, {
   position: 'fixed', left: left + 'px', top: top + 'px',
   width: width + 'px', height: height + 'px',
   opacity: String(opacity),
   zIndex: '2', pointerEvents: 'auto',
  });
  if (mobile) canvas.style.opacity = '1';
  view.paintOrbit = mobile || opacity > .001;
  return true;
 }

 let lastFrame = 0;
 function render(now) {
  frame = 0;
  const delta = Math.min(.05,Math.max(.001,(now-lastFrame)/1000));
  lastFrame = now;
  for (const [element, view] of active) {
   const flying = element === heroStones && positionOrbit(element, view, delta);
   if (flying && !view.paintOrbit) continue;
   if ((!view.visible && !flying) || !element.clientWidth) continue;
   const time = reducedMotion.matches ? 0 : now / 1000;
   if (element.dataset.scene === 'stones') {
    const progress = flying ? orbit.progress : 0;
    const passage = flying ? view.passage : 0;
    const amplitude = THREE.MathUtils.smootherstep(progress,0,.11)
                    * (1 - THREE.MathUtils.smootherstep(progress,.88,1)) * (1 - .78*passage);
    const zoomIn = flying ? Number(challenge.style.getPropertyValue('--stone-zoom')) || 0 : 0;
    const crossing = flying ? (view.mobile ? progress : view.turnProgress) : 0;
    const sectionSpin = flying && !view.mobile ? Number(challenge.style.getPropertyValue('--section-spin')) || 0 : 0;
    const exitDepth = flying ? view.exitDepth : 0;
    const spinProgress = progress * progress * (3 - 2 * progress) * Math.PI * 2;
    view.model.children.slice(0,3).forEach((stone,i) => {
     stone.material.uniforms.energyTime.value = time * [1.93,1.56,1.38][i] + i*1.17 + progress*1.4;
     const { phase, turns, radius, tilt, drift, spin } = paths[i];
     const flip = THREE.MathUtils.smootherstep(crossing, .025 + i*.055, .86 + i*.065);
     const sectionTurn = THREE.MathUtils.smootherstep(sectionSpin,.07*i,.86 + .07*i);
     const sectionTilt = Math.sin(Math.PI * sectionTurn);
     const roll = Math.sin(Math.PI * flip);
     const direction = i === 1 ? -1 : 1;
     const gesture=view.interaction?.stones[i];
     const hover = view.interaction?.hover;
     const hovering = hover?.index === i && !flying && !view.interaction.pointer &&
                      !reducedMotion.matches;
     if (gesture) {
      gesture.hoverX = THREE.MathUtils.damp(gesture.hoverX,hovering ? hover.x : 0,8,delta);
      gesture.hoverY = THREE.MathUtils.damp(gesture.hoverY,hovering ? hover.y : 0,8,delta);
     }
     if(gesture){
      if(!reducedMotion.matches){
       gesture.offset.x+=gesture.velocity.x*delta;
       gesture.offset.y+=gesture.velocity.y*delta;
       gesture.offset.z+=gesture.velocity.z*delta;
       const damping=Math.exp(-3.5*delta);
       gesture.velocity.x*=damping;gesture.velocity.y*=damping;gesture.velocity.z*=damping;
       if(Math.abs(gesture.velocity.x)<.012)gesture.velocity.x=0;
       if(Math.abs(gesture.velocity.y)<.012)gesture.velocity.y=0;
       if(Math.abs(gesture.velocity.z)<.012)gesture.velocity.z=0;
      }
     }
     const sway = progress * Math.PI * 2 * drift + phase;
     const angle = progress * Math.PI * 2 * turns + phase
                 + .48*Math.sin(sway) + .19*Math.sin(sway*1.7);
     const reach = radius * (.79 + .21*Math.cos(sway*.61)) * (1 - .62 * zoomIn);
     stone.position.x = [.16,-.02,.04][i] + Math.cos(angle) * reach * amplitude;
     stone.position.y = stoneLevels[i] + .07*Math.sin(time*1.18+i*.85)
                      + (Math.sin(angle) * .29 + .16*Math.cos(sway) - progress * .36) * amplitude;
     const depth = exitDepth*Math.sin(angle + phase);
     stone.position.z = Math.sin(angle) * reach * amplitude + .55*depth;
     const perspective = 1 + .17*depth - .11*exitDepth;
     stone.scale.set((1.28 + .24*i)*perspective,stoneThickness[i]*perspective,(.82 + .17*i)*perspective);
     const turn = spinProgress + .28*Math.sin(sway)*amplitude;
     stone.rotation.x = crownTilt[i] + spin[0]*turn + tilt*Math.sin(sway)*amplitude
                      + .30*roll + .26*sectionTilt + (gesture?.offset.x || 0) + (gesture?.hoverX || 0);
     stone.rotation.y = [-.23,.22,-.12][i] + spin[1]*turn + .1*Math.sin(time*.65+phase)
                      + Math.sin(angle)*amplitude + direction*Math.PI*2*(flip + sectionTurn)
                      + (gesture?.offset.y || 0) + (gesture?.hoverY || 0);
     stone.rotation.z = [-.035,.23,.025][i] + spin[2]*turn + tilt*Math.cos(angle)*amplitude
                      + direction*(.12*roll + .18*sectionTilt) + (gesture?.offset.z || 0);
    });
    const lowest = keepStonesInFrame(view);
    const floor = view.model.children[3];
    const { horizon, strength } = floor.material.uniforms;
    const lift = THREE.MathUtils.smoothstep(progress,0,.065);
    const settle = THREE.MathUtils.smootherstep(passage,0,1);
    const landing = THREE.MathUtils.smoothstep(progress,.94,1);
    horizon.value = lowest - .018;
    strength.value = flying ? Math.max(1 - lift,settle,landing)*.49 : .49;
    floor.visible = false;
    if (strength.value > .001 && horizon.value > .03) {
     view.renderer.setRenderTarget(view.reflectionTarget);
     view.renderer.render(view.scene,view.camera);
     view.renderer.setRenderTarget(null);
     floor.visible = true;
    }
   } else {
    view.model.rotation.y = -.18 + .13*Math.sin(time*.42);
    view.model.rotation.x = .13*Math.sin(time*.51);
   }
   view.renderer.render(view.scene,view.camera);
  }
  if (!reducedMotion.matches && (document.body.classList.contains('stones-in-flight') ||
      [...active.values()].some(view => view.visible))) requestFrame();
 }
 function requestFrame() {
  if (!frame) frame = requestAnimationFrame(render);
 }

 function bindStoneControls(element,view) {
  const canvas=view.renderer.domElement;
  const pointer=new THREE.Vector2();
  const screenCenter=new THREE.Vector3();
  const raycaster = new THREE.Raycaster();
  const stoneMeshes = view.model.children.slice(0,3);
  const interaction={
   selected:1,
   pointer:null,
   hover:null,
   lastHoverPointer:null,
   stones:[0,1,2].map(()=>({offset:{x:0,y:0,z:0},velocity:{x:0,y:0,z:0},clickDirection:1,hoverX:0,hoverY:0})),
  };
  view.interaction=interaction;
  canvas.classList.add('stone-control');
  canvas.tabIndex=0;
  canvas.setAttribute('role','button');
  canvas.setAttribute('aria-label','Girar pedras ZEN. Arraste uma pedra ou pressione as setas para girá-la.');

  function stoneAt(event) {
   const bounds=canvas.getBoundingClientRect();
   if(!bounds.width||!bounds.height)return -1;
   pointer.set((event.clientX-bounds.left)/bounds.width*2-1,-(event.clientY-bounds.top)/bounds.height*2+1);
   view.model.updateMatrixWorld(true);
   view.camera.updateMatrixWorld(true);
   const candidates=stoneMeshes.map((stone,index)=>{
    stone.getWorldPosition(screenCenter).project(view.camera);
    const dx=(pointer.x-screenCenter.x)/.22;
    const dy=(pointer.y-screenCenter.y)/.30;
    return {index,distance:dx*dx+dy*dy};
   }).sort((a,b)=>a.distance-b.distance);
   // The canvas only contains the stone artwork, so always choose the nearest stone.
   // A hard hit-radius check was dropping gestures on the narrower middle stone.
   return candidates[0]?.index??-1;
  }

  function followPointer(event) {
   const bounds = canvas.getBoundingClientRect();
   if (!bounds.width || !bounds.height) return;
   pointer.set((event.clientX-bounds.left)/bounds.width*2-1,1-(event.clientY-bounds.top)/bounds.height*2);
   view.model.updateMatrixWorld(true);
   raycaster.setFromCamera(pointer,view.camera);
   const hit = raycaster.intersectObjects(stoneMeshes,false)[0];
   const previous = interaction.lastHoverPointer;
   interaction.lastHoverPointer = {x:event.clientX,y:event.clientY,time:event.timeStamp};
   interaction.hover = null;
   if (!hit) return;
   hit.object.getWorldPosition(screenCenter).project(view.camera);
   const index = stoneMeshes.indexOf(hit.object);
   interaction.hover = {
    index,
    x: THREE.MathUtils.clamp(.12+(pointer.y-screenCenter.y)*1.05,-.28,.35),
    y: THREE.MathUtils.clamp((pointer.x-screenCenter.x)*.95,-.40,.40),
   };
   if (previous && event.timeStamp - previous.time < 85) {
    const elapsed = Math.max(.008,(event.timeStamp-previous.time)/1000);
    const vx = (event.clientX-previous.x)/elapsed;
    const vy = (event.clientY-previous.y)/elapsed;
    const speed = Math.hypot(vx,vy);
    const impulse = 24*THREE.MathUtils.smoothstep(speed,650,2300);
    if (impulse > 0) {
     const spin = interaction.stones[index];
     spin.velocity.x = THREE.MathUtils.lerp(spin.velocity.x,-vy/speed*impulse,.72);
     spin.velocity.y = THREE.MathUtils.lerp(spin.velocity.y,vx/speed*impulse,.72);
    }
   }
   requestFrame();
  }

  canvas.addEventListener('pointerleave',()=>{
   interaction.hover = null;
   interaction.lastHoverPointer = null;
  });
  canvas.addEventListener('pointerdown',event=>{
   if(event.button!==0)return;
   interaction.lastHoverPointer = null;
   const index=stoneAt(event);
   if(index<0)return;
   event.preventDefault();
   interaction.selected=index;
   interaction.pointer={id:event.pointerId,index,x:event.clientX,y:event.clientY,time:event.timeStamp,moved:0};
   if (event.pointerType !== 'touch') canvas.focus({preventScroll:true});
   canvas.setPointerCapture(event.pointerId);
   canvas.style.cursor='grabbing';
  });

  canvas.addEventListener('pointermove',event=>{
   const drag=interaction.pointer;
   if (!drag) {
    if (event.pointerType === 'mouse' && !reducedMotion.matches) followPointer(event);
    return;
   }
   if (drag.id !== event.pointerId) return;
   event.preventDefault();
   const dx=event.clientX-drag.x,dy=event.clientY-drag.y;
   const elapsed=Math.max(.008,(event.timeStamp-drag.time)/1000);
   const spin=interaction.stones[drag.index];
   drag.moved+=Math.hypot(dx,dy);
   spin.offset.y+=dx*.014;
   spin.offset.x-=dy*.014;
   spin.offset.z+=(dx-dy)*.0018;
   if(!reducedMotion.matches){
    spin.velocity.y=THREE.MathUtils.clamp(dx/elapsed*.00125,-7,7);
    spin.velocity.x=THREE.MathUtils.clamp(-dy/elapsed*.00125,-7,7);
    spin.velocity.z=THREE.MathUtils.clamp((dx-dy)/elapsed*.00028,-1.6,1.6);
   }
   drag.x=event.clientX;drag.y=event.clientY;drag.time=event.timeStamp;
   requestFrame();
  },{passive:false});

  function releasePointer(event,cancelled=false) {
   const drag=interaction.pointer;
   if(!drag||drag.id!==event.pointerId)return;
   const spin=interaction.stones[drag.index];
   interaction.pointer=null;
   canvas.style.cursor='grab';
   if(!cancelled&&drag.moved<7){
    spin.offset.y+=spin.clickDirection*.58;
    spin.offset.x-=.18;
    if(!reducedMotion.matches){spin.velocity.y+=spin.clickDirection*2.8;spin.velocity.x-=.75}
    spin.clickDirection*=-1;
   }
   if(!cancelled)requestFrame();
   if(canvas.hasPointerCapture(event.pointerId))canvas.releasePointerCapture(event.pointerId);
  }
  canvas.addEventListener('pointerup',event=>releasePointer(event));
  canvas.addEventListener('pointercancel',event=>releasePointer(event,true));
  canvas.addEventListener('keydown',event=>{
   const spin=interaction.stones[interaction.selected];
   const amount=.42;
   if(event.key==='ArrowLeft'||event.key==='ArrowRight'){
    event.preventDefault();
    const direction=event.key==='ArrowRight'?1:-1;
    spin.offset.y+=direction*amount;
    if(!reducedMotion.matches)spin.velocity.y+=direction*1.4;
   }else if(event.key==='ArrowUp'||event.key==='ArrowDown'){
    event.preventDefault();
    const direction=event.key==='ArrowDown'?1:-1;
    spin.offset.x+=direction*amount;
    if(!reducedMotion.matches)spin.velocity.x+=direction*1.4;
   }else if(event.key==='Enter'||event.key===' '){
    event.preventDefault();
    spin.offset.y+=spin.clickDirection*.58;
    if(!reducedMotion.matches)spin.velocity.y+=spin.clickDirection*2.8;
    spin.clickDirection*=-1;
   }else return;
   requestFrame();
  });
 }

 const visible = new IntersectionObserver(entries => {
  for (const entry of entries) {
   const view = active.get(entry.target);
   if (view) view.visible = entry.isIntersecting;
  }
  requestFrame();
 });

 const resize = new ResizeObserver(entries => {
  for (const {target,contentRect} of entries) {
   if (!contentRect.width || !contentRect.height) continue;
   const view = active.get(target);
   frameCamera(view,contentRect.width,contentRect.height);
   view.renderer.setSize(contentRect.width,contentRect.height,false);
  }
  requestFrame();
 });

 for (const element of document.querySelectorAll('[data-scene]')) {
  let renderer;
  try {
   renderer = new THREE.WebGLRenderer({alpha:true,antialias:true});
  } catch {
   break;
  }
  renderer.setPixelRatio(Math.min(devicePixelRatio,1.6));
  renderer.setClearColor(0,0);
  const model = element.dataset.scene === 'stones' ? stones() : fibers(element.dataset.scene === 'bundle');
  const scene = new THREE.Scene();
  scene.add(model);
  const camera = new THREE.OrthographicCamera(-3,3,2,-2,.1,30);
  camera.position.set(0,.32,8);
  camera.lookAt(0,0,0);
  camera.updateMatrixWorld();
  const isStones = element.dataset.scene === 'stones';
  const reflectionTarget = isStones ? new THREE.WebGLRenderTarget(512,512) : null;
  if (reflectionTarget) model.children[3].material.uniforms.reflection.value = reflectionTarget.texture;
  active.set(element,{ renderer, scene, camera, model, isStones, reflectionTarget, visible:false });
  element.append(renderer.domElement);
  element.classList.add('webgl-ready');
  if(isStones)bindStoneControls(element,active.get(element));
  renderer.domElement.addEventListener('webglcontextlost',event => {
   event.preventDefault();
   element.classList.remove('webgl-ready');
   requestFrame();
  });
  renderer.domElement.addEventListener('webglcontextrestored',() => {
   element.classList.add('webgl-ready');
   requestFrame();
  });
  resize.observe(element);
  visible.observe(element);
 }
 if (active.has(heroStones) && window.gsap && window.ScrollTrigger) {
  gsap.registerPlugin(ScrollTrigger);
  gsap.to(orbit,{
   progress:1,ease:'none',onUpdate:requestFrame,
   scrollTrigger:{trigger:'#inicio',start:'top top',
    endTrigger:challenge,end:()=>narrowScreen.matches
     ? ('+=' + (challengeArt.getBoundingClientRect().top - hero.getBoundingClientRect().top
                + challengeArt.offsetHeight/2 - document.documentElement.clientHeight*.58))
     : 'bottom top',
    scrub:.65},
  });
 }
 narrowScreen.addEventListener('change',requestFrame);
 reducedMotion.addEventListener('change',requestFrame);
})();





