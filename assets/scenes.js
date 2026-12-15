import * as T from './three.module.min.js'
const mobile=innerWidth<720, reduce=matchMedia('(prefers-reduced-motion: reduce)')
let renderer,scene,camera,env,root,activeName,light,objects=[],anchorOrbs=[],last=0,isSoftGl=false
function setup(){
 renderer=new T.WebGLRenderer({alpha:true,antialias:true})
 const gl=renderer.getContext()
 const dbg=gl?.getExtension?.('WEBGL_debug_renderer_info')
 const rName=dbg?String(gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL)||''):''
 isSoftGl=/swiftshader|llvmpipe|software|angle.*swiftshader/i.test(rName)
 renderer.setPixelRatio(1)
 renderer.setSize(isSoftGl?480:(mobile?560:900),isSoftGl?300:(mobile?350:562),false)
 renderer.toneMapping=T.ACESFilmicToneMapping
 scene=new T.Scene()
 camera=new T.PerspectiveCamera(34,1.6,.1,40);camera.position.z=7
 if(!isSoftGl){
  const sky=document.createElement('canvas');sky.width=1024;sky.height=512
  const c=sky.getContext('2d')
  c.fillStyle='#151038';c.fillRect(0,0,1024,512)
  for(const [x,y,w,h,color] of [[0,60,640,68,'white'],[0,190,82,270,'#42dbff'],[200,330,370,55,'#e566ff'],[690,100,45,380,'white'],[805,170,210,125,'#728aff'],[0,430,1024,18,'white']]){
  c.fillStyle=color;c.fillRect(x,y,w,h)}
  env=new T.CanvasTexture(sky);env.mapping=T.EquirectangularReflectionMapping;env.colorSpace=T.SRGBColorSpace;scene.environment=env;scene.environmentIntensity=2.4
 }
 light=new T.PointLight(0x52eaff,65);light.position.set(3,2,3);scene.add(light)
 const rim=new T.PointLight(0xff71de,90);rim.position.set(-3,2,1);scene.add(rim)
 scene.add(new T.HemisphereLight(0xffffff,0x6855ff,isSoftGl?2.1:1.3))
}
function build(name){
 if(root){scene.remove(root);root.traverse(o=>{o.geometry?.dispose();o.material?.dispose()})}
 root=new T.Group();scene.add(root);objects=[];anchorOrbs=[]
 const style=getComputedStyle(document.body),a=style.getPropertyValue('--beam').trim()||'#7559ff',b=style.getPropertyValue('--shine').trim()||'#45e3ff'
 light.color.set(b)
 function mesh(g,color,props={},x=0,y=0,z=0){
  const mat=isSoftGl
   ?new T.MeshStandardMaterial({color,roughness:.28,metalness:.55,...props})
   :new T.MeshPhysicalMaterial({color,roughness:.18,metalness:.77,clearcoat:1,...props})
  const m=new T.Mesh(g,mat)
  m.position.set(x,y,z);root.add(m);return m
 }
 const segs=isSoftGl?40:112
 const ring=(r,t,col,z=0)=>mesh(new T.TorusGeometry(r,t,12,segs),col,{},0,0,z)
 const orb=(r,col,x,y,z,p)=>mesh(new T.SphereGeometry(r,isSoftGl?14:28,isSoftGl?10:20),col,p,x,y,z)
 if(name==='infinity'||name==='bridge'){
  for(let i=0;i<5;i++){
   const pts=Array.from({length:isSoftGl?96:200},(_,j)=>{const t=j*Math.PI/(isSoftGl?48:100),h=i*Math.PI/2+t*3,r=i?.205:0;return new T.Vector3(2.42*Math.sin(t),1.17*Math.sin(2*t)+r*Math.cos(h),.55*Math.cos(t)+r*Math.sin(h))})
   mesh(new T.TubeGeometry(new T.CatmullRomCurve3(pts,true),isSoftGl?110:240,i?.039:.328,isSoftGl?12:24,true),[a,b,'#f795ff','#ecf6ff',a][i],i?{emissive:[a,b,'#f795ff',b,a][i],emissiveIntensity:.35}:{metalness:.36,roughness:.12})
  }
  if(name==='bridge')for(const i of [-1,1])orb(.48,b,i*2.37,0,.3)
 }else if(name==='cluster'){
  for(let i=0;i<(isSoftGl?48:106);i++){
   const t=i*2.39996,r=1.15+.4*Math.sin(i*7.52),y=Math.cos(i*7.52)*.46
   const m=orb(.135+.19*(.5+.5*Math.cos(i*13.8)),i%9===0?b:i%3?a:'#35237e',r*Math.cos(t),r*Math.sin(t),y,{metalness:.3,roughness:.25})
   objects.push([m,m.position.clone()])
  }
  orb(.53,b,0,0,0,{emissive:b,emissiveIntensity:1.3})
 }else if(name==='token'){
  mesh(new T.CylinderGeometry(1.42,1.42,.27,isSoftGl?44:96),'#efad46').rotation.x=Math.PI/2
  for(const r of [1.2,1.39])ring(r,.04,'#fffac3',.15)
  for(const i of [-.42,.42])ring(.42,.095,'#ffefa1',.18).position.x=i
 }else{
  const core=name==='core',portal=name==='portal'
  orb(core?.63:.42,b,0,0,0,{emissive:b,emissiveIntensity:1.2})
  for(let i=0;i<5;i++){
   const m=ring(.8+.2*i,i%2?.043:.115,i%2?b:a)
   m.rotation.set(core||portal?.18*i:.71*i,core?.1*i:i*.85,i)
   objects.push([m])
  }
  if(core){
   for(let i=0;i<(isSoftGl?24:48);i++){
    const t=i*2*Math.PI/(isSoftGl?24:48),x=1.48*Math.cos(t),y=1.48*Math.sin(t)
    mesh(new T.BoxGeometry(.15,.39,.4),i%4?'#344360':b,{},x,y,.2).rotation.z=t+1.57
   }
  }else{
   // 8 outer-ring anchor orbs spaced evenly every 45 deg for the 8 Knowledge Universe categories
   const anchorRing=new T.Group()
   root.add(anchorRing)
   for(let i=0;i<8;i++){
    const ang=i*(Math.PI/4)+Math.PI/8
    const radius=1.68
    const m=orb(.145,i%2?b:a,radius*Math.cos(ang),radius*Math.sin(ang),Math.sin(ang*2)*0.45,{emissive:i%2?b:a,emissiveIntensity:.5})
    anchorRing.add(m)
    anchorOrbs.push(m)
   }
   objects.push([anchorRing,true])
  }
 }
}

// Project the 8 3D anchor orbs onto screen space and bind category pills + SVG leader lines
const projVec=new T.Vector3()
function syncOrbitAnchors(canvasEl){
 const zone=canvasEl.closest('.orbitZone')
 if(!zone||!anchorOrbs.length)return
 const chips=[...zone.querySelectorAll('.orbitNode')]
 const linesSvg=zone.querySelector('.orbitLines')
 if(!chips.length)return
 const zRect=zone.getBoundingClientRect()
 const cRect=canvasEl.getBoundingClientRect()
 if(zRect.width<820){
  // Mobile/compact: clear absolute coordinates so responsive grid takes over
  chips.forEach(b=>{b.style.left='';b.style.top='';b.style.transform='';b.style.opacity=''})
  if(linesSvg)linesSvg.innerHTML=''
  return
 }
 const ox=cRect.left-zRect.left, oy=cRect.top-zRect.top, cw=cRect.width, ch=cRect.height
 const cx=ox+cw/2, cy=oy+ch/2
 const placed=[]
 let svgMarkup=''
 anchorOrbs.forEach((orbMesh,idx)=>{
  const chip=chips[idx]
  if(!chip)return
  orbMesh.getWorldPosition(projVec)
  projVec.project(camera)
  const sx=ox+(projVec.x*0.5+0.5)*cw
  const sy=oy+(-projVec.y*0.5+0.5)*ch
  const dx=sx-cx, dy=sy-cy
  const len=Math.hypot(dx,dy)||1
  const outDist=Math.min(zRect.width*0.44,Math.max(cw*0.54,256))
  let lx=cx+(dx/len)*outDist
  let ly=cy+(dy/len)*Math.min(zRect.height*0.46,Math.max(ch*0.50,196))
  // Clamp safely inside the orbitZone bounds
  const padX=96, padY=26
  lx=Math.max(padX,Math.min(zRect.width-padX,lx))
  ly=Math.max(padY,Math.min(zRect.height-padY,ly))
  // Two-pass collision nudging so no two labels ever kiss or overlap
  for(let pass=0;pass<2;pass++){
   for(const prev of placed){
    if(Math.abs(lx-prev.x)<168&&Math.abs(ly-prev.y)<46){
     const dir=ly>=prev.y?1:-1
     ly=Math.max(padY,Math.min(zRect.height-padY,prev.y+dir*48))
     if(Math.abs(ly-prev.y)<44)lx=Math.max(padX,Math.min(zRect.width-padX,lx+(lx>=cx?52:-52)))
    }
   }
  }
  placed.push({x:lx,y:ly})
  chip.style.left=lx.toFixed(1)+'px'
  chip.style.top=ly.toFixed(1)+'px'
  chip.style.transform='translate(-50%,-50%)'
  const depthAlpha=0.72+Math.max(-0.2,Math.min(0.28,projVec.z*-0.25))
  chip.style.opacity=depthAlpha.toFixed(2)
  svgMarkup+=`<line x1="${sx.toFixed(1)}" y1="${sy.toFixed(1)}" x2="${lx.toFixed(1)}" y2="${ly.toFixed(1)}" /><circle cx="${sx.toFixed(1)}" cy="${sy.toFixed(1)}" r="3.2" />`
 })
 if(linesSvg){
  linesSvg.setAttribute('viewBox',`0 0 ${Math.round(zRect.width)} ${Math.round(zRect.height)}`)
  linesSvg.innerHTML=svgMarkup
 }
}

let drag=0,aim=0,prev
document.addEventListener('pointerdown',e=>{if(e.target.matches('.model')){prev=e.clientX;e.target.setPointerCapture(e.pointerId)}})
document.addEventListener('pointermove',e=>{if(prev!=null){aim+=(e.clientX-prev)*.012;prev=e.clientX}})
for(const k of ['pointerup','pointercancel'])document.addEventListener(k,()=>prev=null)
let pending=false,softTimer=0,orbitHover=false
document.addEventListener('pointerover',e=>{if(e.target.closest?.('.orbitNode'))orbitHover=true})
document.addEventListener('pointerout',e=>{if(e.target.closest?.('.orbitNode'))orbitHover=false})
document.addEventListener('focusin',e=>{if(e.target.closest?.('.orbitNode'))orbitHover=true})
document.addEventListener('focusout',e=>{if(e.target.closest?.('.orbitNode'))orbitHover=false})

const visible=new Set()
function schedule(){
 if(pending||!visible.size||document.hidden)return
 pending=true
 if(isSoftGl){
  softTimer=setTimeout(()=>{softTimer=0;draw(performance.now())},140)
 }else{
  requestAnimationFrame(draw)
 }
}
function draw(ms){
 pending=false
 const paused=reduce.matches||document.body.dataset.motion==='off'
 if(document.hidden||(!paused&&!isSoftGl&&ms-last<(mobile?40:25))){
  if(!paused)schedule()
  return
 }
 last=ms
 const still=reduce.matches||document.body.dataset.motion==='off'
 const targets=[...visible].filter(el=>el.isConnected)
 let best=Infinity,primary
 for(const el of targets){
  const r=el.getBoundingClientRect(),distance=Math.abs(r.top+r.height/2-innerHeight/2)
  if(r.width&&distance<best){best=distance;primary=el}
 }
 for(const el of targets){
  if(!paused&&el!==primary)continue
  const rect=el.getBoundingClientRect()
  if(rect.bottom<0||rect.top>innerHeight||!rect.width)continue
  const name=el.dataset.scene,id=name+document.body.dataset.theme
  if(still&&el.dataset.drawn===id){
   if(name==='rings')syncOrbitAnchors(el)
   continue
  }
  if(!renderer)setup()
  if(activeName!==id){build(name);activeName=id}
  const rate=name==='rings'&&orbitHover?0.12:1
  const t=still?0:ms*.001*rate,scroll=still?0:(rect.top+rect.height/2)/innerHeight-.5
  drag+=(aim-drag)*.09
  root.rotation.set(.16*Math.sin(t)+scroll*.25,(still?0:drag)+.32*Math.sin(t*.72)+scroll*.42,.06*Math.sin(t*.65))
  root.position.y=.055*Math.sin(t*1.5)
  if(name==='cluster'){
   root.rotation.z=t*.34
   for(const [m,p] of objects)m.position.copy(p).multiplyScalar(1+.105*Math.sin(3*t+p.x*2+p.y))
  }else{
   objects.forEach(([m,isAnchor],i)=>{
    if(isAnchor){m.rotation.z=t*.16;m.rotation.y=t*.12}
    else{m.rotation.z=t*(i%2?1:-1)*.45;if(name==='rings')m.rotation.y=t*.42+i*.85}
   })
  }
  if(name==='core')root.rotation.z=t*(document.querySelector('#tutorTyping:not([hidden])')?2:.28)
  root.updateMatrixWorld(true)
  renderer.render(scene,camera)
  if(!el.width||el.width!==renderer.domElement.width){el.width=renderer.domElement.width;el.height=renderer.domElement.height}
  const ctx=el.getContext('2d');ctx.clearRect(0,0,el.width,el.height);ctx.drawImage(renderer.domElement,0,0)
  el.dataset.drawn=id
  if(name==='rings')syncOrbitAnchors(el)
 }
 if(!paused)schedule()
}
if(document.createElement('canvas').getContext('webgl2')){
 const observer=new IntersectionObserver(entries=>{
  for(const e of entries)if(e.isIntersecting&&e.target.isConnected)visible.add(e.target);else visible.delete(e.target)
  schedule()
 })
 function mount(){
  observer.disconnect();visible.clear()
  if(softTimer){clearTimeout(softTimer);softTimer=0;pending=false}
  document.querySelectorAll('.model').forEach(el=>observer.observe(el))
 }
 mount()
 document.addEventListener('scenechange',mount)
 new MutationObserver(mount).observe(document.querySelector('main'),{childList:true})
 new MutationObserver(schedule).observe(document.body,{attributes:true,attributeFilter:['data-theme','data-motion']})
 document.addEventListener('visibilitychange',schedule)
 reduce.addEventListener('change',schedule)
 window.addEventListener('resize',()=>{const r=document.querySelector('.orbitZone .model');if(r&&activeName?.startsWith('rings'))syncOrbitAnchors(r)},{passive:true})
}
