const menu = document.querySelector('#menu')
const nav = document.querySelector('nav')
function showMenu(open) {
  nav.classList.toggle('open', open)
  menu.setAttribute('aria-expanded', open)
}
menu.onclick = () => showMenu(!nav.classList.contains('open'))

for (const button of document.querySelectorAll('[data-id]')) {
  const modal = document.getElementById(button.dataset.id)
  const close = document.createElement('button')
  close.textContent = '×'
  close.setAttribute('aria-label', '關閉')
  close.onclick = () => modal.close()
  modal.append(close)
  const video = modal.querySelector('video')
  if (video) modal.onclose = () => {
    video.pause()
    video.currentTime = 0
    syncMotion()
    if (!document.querySelector('dialog[open]')) button.focus()
  }
  button.onclick = () => {
    showMenu(false)
    modal.showModal()
    if (video) {
      syncMotion()
      video.play().catch(() => { /* Native controls remain available. */ })
    }
  }
}

const scenes = document.querySelector('#scenes')
const sky = document.querySelector('#sky')
const collection = {moon:'月光城堡', aurora:'極光', lantern:'燈火', cloudsea:'雲海', bamboo:'竹林'}
for (const [key, name] of Object.entries(collection)) {
  const button = document.createElement('button')
  button.title = name
  button.setAttribute('aria-label', name)
  button.setAttribute('aria-pressed', key === 'moon')
  button.style.backgroundImage = 'url(' + key + '.webp)'
  button.onclick = () => {
    sky.style.backgroundImage = button.style.backgroundImage
    moonActive = key === "moon"
    syncMotion()
    for (const item of scenes.children) item.setAttribute('aria-pressed', item === button)
  }
  scenes.append(button)
}

// Match the moon artwork's cover crop so glints stay below the shoreline.
const canvas = document.createElement('canvas')
sky.append(canvas)
const ctx = canvas.getContext('2d')
const motion = document.querySelector('#motion')
const reduced = matchMedia('(prefers-reduced-motion: reduce)')
let paused = reduced.matches
let moonActive = true
let frame, last, time = 0
let width, height, scale, left, topEdge
const random = Math.random
const tau = Math.PI * 2
const points = n => Array.from({length:n}, () => ({
  x:random(), y:random(), phase:random()*tau, size:random(), speed:1+random()
}))
const stars = points(155)
const petals = points(47)
const ripples = points(490)
const petal = new Path2D('M-9 0 Q-3 -8 6 -5 Q10 -4 6 0 Q11 3 5 5 Q-4 7 -9 0')
const sparkle = new Path2D('M0 -8 Q.6 -.6 6 0 Q.6 .6 0 8 Q-.6 .6 -6 0 Q-.6 -.6 0 -8')
const pink = ctx.createLinearGradient(-9,0,9,2)
pink.addColorStop(0,'#ef77ae')
pink.addColorStop(.65,'#ffc6e3')
pink.addColorStop(1,'#fff5fb')

function draw(t) {
  ctx.clearRect(0,0,width,height)
  ctx.save()
  ctx.translate(left,topEdge)
  ctx.scale(scale,scale)
  ctx.fillStyle = '#fff9df'
  ctx.shadowColor = '#ffdeff'
  ctx.shadowBlur = 7
  for (const s of stars) {
    const x = 90+s.x*1220
    const y = s.y*(x>1090 ? 155 : 265)
    const light = (.5+.5*Math.sin(t*s.speed+s.phase))**3
    ctx.globalAlpha = .12+.88*light
    ctx.save()
    ctx.translate(x,y)
    const r = .12+s.size**4*(.4+light)
    ctx.scale(r,r)
    ctx.fill(sparkle)
    ctx.restore()
  }
  ctx.shadowBlur = 0
  ctx.globalCompositeOperation = 'lighter'
  for (const wave of ripples) {
    const y = 586+wave.y*294
    const center = wave.phase<2 ? 807 : wave.phase<4 ? 1258 : 1010
    const spread = center===1010 ? 590 : 135
    const x = center+(wave.x-.5)*spread+8*Math.sin(t+wave.phase)
    const pulse = (.5+.5*Math.cos(t*wave.speed*1.6+y*.22+x*.03))**4
    ctx.globalAlpha = pulse*(.3+.52*wave.size)
    ctx.fillStyle = center===1258 ? '#ffc574' : '#ffc0de'
    ctx.beginPath()
    ctx.ellipse(x,y+1.7*Math.sin(t+wave.phase),3+wave.y*21*wave.size,.75+wave.y*.9,0,0,tau)
    ctx.fill()
  }
  ctx.restore()
  ctx.fillStyle = pink
  for (const p of petals.slice(0,width<700 ? 21 : 47)) {
    const fall = (p.y+t*(.025+.04*p.size))%1
    const sway = t*p.speed+p.phase
    const x = ((p.x+1-fall*.45)%1)*(width+120)-60+38*Math.sin(sway*.65)
    const y = fall*(height+60)-30+9*Math.cos(sway)
    const size = .35+p.size**2*(width<700 ? .65 : 1)
    ctx.save()
    ctx.translate(x,y)
    ctx.rotate(sway*.75+Math.sin(sway))
    ctx.scale(size,size*(.68+.52*Math.cos(sway*1.45)))
    ctx.globalAlpha = .48+.48*p.size
    ctx.fill(petal)
    ctx.restore()
  }
}

function animate(now) {
  if (now-last >= 32) {
    time += Math.min(now-last,80)/1000
    last = now
    draw(time)
  }
  frame = requestAnimationFrame(animate)
}

function syncMotion() {
  cancelAnimationFrame(frame)
  motion.hidden = !moonActive
  motion.textContent = paused ? '▶' : 'Ⅱ'
  motion.title = paused ? '播放背景動畫' : '暫停背景動畫'
  motion.setAttribute('aria-label',motion.title)
  canvas.style.visibility = moonActive && !paused ? 'visible' : 'hidden'
  if (!moonActive || paused || document.hidden || document.querySelector('#preview').open) return
  last = performance.now()
  frame = requestAnimationFrame(animate)
}
new ResizeObserver(() => {
  width = sky.clientWidth
  height = sky.clientHeight
  const ratio = Math.min(devicePixelRatio,1.5)
  canvas.width = width*ratio
  canvas.height = height*ratio
  ctx.setTransform(ratio,0,0,ratio,0,0)
  scale = Math.max(width/1672,height/941)
  const narrow = matchMedia('(max-width:850px)').matches
  left = (width-1672*scale)*(narrow ? .68 : .5)
  topEdge = narrow ? (height-941*scale)/2 : 0
  syncMotion()
}).observe(sky)
motion.onclick = () => { paused = !paused; syncMotion() }
reduced.onchange = () => { paused = reduced.matches; syncMotion() }
document.addEventListener('visibilitychange',syncMotion)

document.querySelector('#showApp').onclick = () => {
  document.querySelector('#preview').close()
  document.querySelector('[data-id="features"]').click()
}
