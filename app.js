(() => {
  const $ = selector => document.querySelector(selector)
  const all = selector => [...document.querySelectorAll(selector)]
  const ky = document.documentElement.lang === 'ky'
  const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)')
  const toggle = $('#toggle')
  const menu = $('#navigation')
  const drops = all('.drop button')

  function dropdown(button) {
    drops.forEach(b => {
      const expanded = b === button
      b.nextElementSibling.hidden = !expanded
      b.setAttribute('aria-expanded', expanded)
    })
  }
  function mobileMenu(open) {
    menu.classList.toggle('visible', open)
    toggle.setAttribute('aria-expanded', open)
    if (!open) dropdown(null)
  }
  document.addEventListener('click', event => {
    const b = event.target.closest('.drop button')
    if (b) dropdown(b.nextElementSibling.hidden ? b : null)
    else if (event.target.closest('#toggle')) {
      const open = !menu.classList.contains('visible')
      mobileMenu(open)
      if (open && event.detail === 0) drops[0]?.focus()
    }
    else mobileMenu(false)
  })
  document.addEventListener('focusin', event => {
    const el = event.target
    if (!menu.contains(el) && el !== toggle) mobileMenu(false)
    else if (!el.closest('.drop')?.querySelector('[aria-expanded=true]')) dropdown(null)
  })
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape') {
      const trigger = drops.find(b => b.getAttribute('aria-expanded') === 'true')
      if (trigger) {
        dropdown(null)
        trigger.focus()
      } else if (menu.classList.contains('visible')) {
        mobileMenu(false)
        toggle.focus()
      }
    }
    if (event.key === 'Tab' && event.shiftKey && event.target === drops[0] && menu.classList.contains('visible')) {
      event.preventDefault()
      mobileMenu(false)
      toggle.focus()
    }
    if (event.key === 'ArrowDown' && drops.includes(event.target)) {
      event.preventDefault()
      dropdown(event.target)
      event.target.nextElementSibling.querySelector('a')?.focus()
    }
  })
  window.matchMedia?.('(max-width:1120px)')?.addEventListener?.('change', () => mobileMenu(false))

  const theme = $('#theme')
  function paint(dark) {
    document.documentElement.classList.toggle('dark', dark)
    theme.setAttribute('aria-pressed', dark)
    theme.title = ky ? (dark ? 'Жарык тема' : 'Караңгы тема') : (dark ? 'Светлая тема' : 'Тёмная тема')
  }
  try { paint(localStorage.theme !== 'light') } catch { paint(true) }
  theme.onclick = () => {
    const dark = !document.documentElement.classList.contains('dark')
    paint(dark)
    try { localStorage.theme = dark ? 'dark' : 'light' } catch {}
  }
  window.addEventListener('storage', event => {
    if (event.key === 'theme') paint(event.newValue !== 'light')
  })

  const running = new Map()
  function enter(el, delay = 0, distance = 16, duration = 510) {
    if (reduce?.matches || !el.animate || el.contains(document.activeElement)) return
    running.get(el)?.cancel()
    const animation = el.animate([
      { opacity: .02, transform: 'translateY(' + distance + 'px)' },
      { opacity: 1, transform: 'translateY(0)' }
    ], { duration, delay, easing:'cubic-bezier(.19,.71,.24,1)', fill:'backwards' })
    running.set(el, animation)
    animation.onfinish = animation.oncancel = () => {
      if (running.get(el) === animation) running.delete(el)
    }
  }

  const filters = all('#filters button')
  const rows = all('details[data-mode]')
  function filter(selected) {
    filters.forEach((b,i) => b.setAttribute('aria-pressed', i === selected))
    let count = 0
    rows.forEach(el => {
      el.hidden = Number(el.dataset.mode) < selected
      el.open = selected !== 0 && !el.hidden
      if (!el.hidden) enter(el, count++ * 45, 8, 320)
    })
  }
  filters.forEach((b,i) => b.onclick = () => filter(i))
  function openProgram() {
    const target = document.getElementById(location.hash.slice(1))
    if (!target?.matches('details[data-mode]')) return
    if (target.hidden) filter(0)
    target.open = true
    target.scrollIntoView?.({ block:'center', behavior:'instant' })
  }
  window.addEventListener('hashchange', openProgram)
  openProgram()
  // Keep an open specialisation or student club anchor on language changes.
  function mirrorLocation() {
    all('.language a').forEach(link => {
      link.hash = location.hash
      link.search = location.search
    })
  }
  mirrorLocation()
  window.addEventListener('hashchange', mirrorLocation)

  const search = $('input[type=search]')
  if (search) {
    const clean = s => s.toLowerCase().replaceAll('ё','е').replace(/[\s–—-]+/g,' ').trim()
    const entries = all('#results a').map(a => [a, clean(a.textContent + ' ' + a.dataset.text)])
    search.oninput = () => {
      const words = clean(search.value).split(' ')
      let n = 0
      entries.forEach(([a, text]) => {
        a.hidden = !words.every(word => text.includes(word))
        if (!a.hidden) n++
      })
      $('#empty').hidden = n > 0
    }
    search.oninput()
  }

  // One-time reveals do not hide content if scripting or motion is disabled.
  if ('IntersectionObserver' in window && Element.prototype.animate && !reduce?.matches) {
    const reveal = new IntersectionObserver(entries => {
      let order = 0
      for (const entry of entries) {
        if (!entry.isIntersecting) continue
        const item = entry.target
        reveal.unobserve(item)
        if (item.matches(':target') || running.has(item)) continue
        const delay = Math.min(4,order++) * 55
        enter(item, delay)
        item.querySelectorAll('.faces img,.stats strong').forEach((node,i) => enter(node, delay + 95 + i*50, 10))
      }
    }, { threshold:.06 })
    all('.stats a,.card,.staff a,.links:not(#results) a,aside,.cta h3,.programme-intro,.programme .rows,main section>h2,.unfilled h2,.foot>div,.item,.article,.inner>.out').forEach(el => reveal.observe(el))
    reduce?.addEventListener?.('change', event => {
      if (!event.matches) return
      reveal.disconnect()
      running.forEach(anim => anim.cancel())
    })
  }
})()
