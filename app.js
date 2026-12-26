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
  button.onclick = () => {
    showMenu(false)
    const demo = modal.querySelector('[data-src]')
    if (demo) demo.src = demo.dataset.src
    modal.showModal()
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
    for (const item of scenes.children) item.setAttribute('aria-pressed', item === button)
  }
  scenes.append(button)
}
