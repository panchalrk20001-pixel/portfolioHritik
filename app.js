(() => {
  'use strict';
  const config = window.SITE_CONFIG || {};
  const projects = window.PORTFOLIO_PROJECTS || [];
  const $ = selector => document.querySelector(selector);
  const name = config.brandName || 'Hritik Panchal';
  document.querySelectorAll('[data-brand]').forEach(el => { el.textContent = name; });
  document.title = `${name} — Video Editor & Motion Designer`;
  $('#year').textContent = new Date().getFullYear();
  if (config.email && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(config.email)) {
    $('.contact-email').textContent = config.email;
    $('.contact-email').href = `mailto:${config.email}`;
  }
  if (config.phone) {
    $('.contact-phone').textContent = config.phoneDisplay || config.phone;
    $('.contact-phone').href = `tel:${config.phone.replace(/[^+\d]/g, '')}`;
  }
  for (const social of config.socialLinks || []) {
    try {
      const url = new URL(social.url);
      if (url.protocol !== 'https:') continue;
      const link = document.createElement('a');
      link.textContent = social.label; link.href = url.href;
      link.target = '_blank'; link.rel = 'noopener noreferrer';
      $('#social-links').append(link);
    } catch { /* Incomplete profile URLs are optional. */ }
  }

  const nav = $('#main-nav'), menu = $('.menu-toggle');
  function closeMenu() { nav.classList.remove('open'); menu.setAttribute('aria-expanded', 'false'); }
  menu.addEventListener('click', () => { const open = nav.classList.toggle('open'); menu.setAttribute('aria-expanded', String(open)); });
  nav.querySelectorAll('a').forEach(link => link.addEventListener('click', closeMenu));
  document.addEventListener('click', e => { if (!e.target.closest('.site-header')) closeMenu(); });
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && nav.classList.contains('open')) { closeMenu(); menu.focus(); } });
  window.matchMedia('(min-width: 521px)').addEventListener('change', closeMenu);

  const dialog = $('#video-dialog'), video = $('#portfolio-video');
  const motionPreference = window.matchMedia('(prefers-reduced-motion: reduce)');
  const motionButton = $('#motion-toggle');
  let savedMotion = null;
  try { savedMotion = localStorage.getItem('portfolio-motion'); } catch {}
  let motionOff = motionPreference.matches || savedMotion === 'off';
  let syncEffects = () => {};
  function updateMotion() {
    document.documentElement.classList.toggle('reduce-motion', motionOff);
    motionButton.textContent = `Motion: ${motionOff ? 'off' : 'on'}`;
    motionButton.setAttribute('aria-pressed', String(motionOff));
    motionButton.setAttribute('aria-label', motionPreference.matches ? 'Motion is off to respect your device setting' : `Turn decorative motion ${motionOff ? 'on' : 'off'}`);
    motionButton.disabled = motionPreference.matches;
    if (motionOff) document.querySelectorAll('.reveal').forEach(el => el.classList.add('visible'));
    syncEffects();
  }
  updateMotion();
  motionButton.addEventListener('click', () => {
    motionOff = !motionOff; savedMotion = motionOff ? 'off' : 'on';
    try { localStorage.setItem('portfolio-motion', savedMotion); } catch {}
    updateMotion();
  });
  motionPreference.addEventListener('change', () => { motionOff = motionPreference.matches || savedMotion === 'off'; updateMotion(); });

  const formatLabel = format => ({portrait:'Vertical', landscape:'Landscape', square:'Square'}[format] || 'Video');
  const formatTime = seconds => { const n = Math.round(seconds); return `${Math.floor(n / 60)}:${String(n % 60).padStart(2, '0')}`; };
  let opener = null;
  function openProject(project, button) {
    opener = button;
    $('#video-title').textContent = project.title;
    $('#video-format').textContent = `${project.brand} · ${formatLabel(project.format)} film · ${formatTime(project.duration)}`;
    $('#video-error').hidden = true;
    video.poster = project.poster; video.src = project.src;
    dialog.showModal(); document.body.classList.add('modal-open'); syncEffects();
    video.play().catch(() => { /* Native controls remain available. */ });
  }
  $('#close-video').addEventListener('click', () => dialog.close());
  dialog.addEventListener('click', e => {
    if (e.target !== dialog) return;
    const r = dialog.getBoundingClientRect();
    if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) dialog.close();
  });
  dialog.addEventListener('close', () => {
    video.pause(); video.removeAttribute('src'); video.load();
    document.body.classList.remove('modal-open'); syncEffects();
    if (opener?.isConnected) opener.focus({preventScroll:true});
  });
  video.addEventListener('error', () => { if (dialog.open && video.hasAttribute('src')) $('#video-error').hidden = false; });

  const brandPriority = ['Nippon Paint','Meghalaya 2027','Apsara','Bobakat','CORE','nasscom','SEBI','AMFI','NCDEX','Jyothy Labs','Bada Finance','KDM','Dhuleva','FatakPay','Saraswat Bank','Jayant','Love Today','WE Herbal','HDM'];
  const getBrands = project => project.brands || [project.brand];
  const rank = brand => { const i = brandPriority.indexOf(brand); return i < 0 ? 100 : i; };
  const brandNames = [...new Set(projects.flatMap(getBrands))].sort((a,b) => rank(a) - rank(b) || a.localeCompare(b));
  const brandSelect = $('#brand-filter'), grid = $('#project-grid'), more = $('#load-more');
  const featuredId = projects.find(p => p.id === 'film-nippon-vtech-game-on')?.id || projects[0]?.id;
  const pageSize = 12;
  let selectedBrand = 'all', selectedFormat = 'all', visibleLimit = pageSize;
  for (const brand of brandNames) {
    const option = document.createElement('option'); option.value = brand;
    option.textContent = `${brand} (${projects.filter(p => getBrands(p).includes(brand)).length})`;
    brandSelect.append(option);
  }
  function createProject(project, index) {
    const article = document.createElement('article');
    const featured = project.id === featuredId;
    article.className = `project-card ${project.format}${featured ? ' featured' : ''}`;
    article.dataset.project = project.id; article.dataset.brand = project.brand;
    article.style.setProperty('--card-delay', `${Math.min(index % pageSize, 5) * 35}ms`);
    const button = document.createElement('button'); button.type = 'button';
    button.setAttribute('aria-label', `Play ${project.brand}: ${project.title}, ${formatTime(project.duration)}`);
    const imageWrap = document.createElement('div'); imageWrap.className = 'project-image';
    const img = document.createElement('img'); img.src = project.poster; img.alt = '';
    img.loading = 'lazy'; img.decoding = 'async'; img.width = project.width; img.height = project.height;
    const play = document.createElement('span'); play.className = 'project-play'; play.setAttribute('aria-hidden','true');
    const duration = document.createElement('span'); duration.className = 'duration'; duration.textContent = formatTime(project.duration);
    imageWrap.append(img,play,duration);
    if (featured) { const tag = document.createElement('span'); tag.className = 'featured-tag'; tag.textContent = 'Featured film'; imageWrap.append(tag); }
    const meta = document.createElement('div'); meta.className = 'project-meta';
    const caption = document.createElement('div'); caption.className = 'project-caption';
    const client = document.createElement('span'); client.className = 'project-client'; client.textContent = project.brand;
    const title = document.createElement(selectedBrand === 'all' ? 'h3' : 'h4'); title.textContent = project.title;
    const format = document.createElement('span'); format.textContent = `${formatLabel(project.format).toUpperCase()} FILM`;
    caption.append(client,title); meta.append(caption,format); button.append(imageWrap,meta); article.append(button);
    button.addEventListener('click', () => openProject(project,button));
    return article;
  }
  function renderProjects() {
    const brandProjects = projects.filter(p => selectedBrand === 'all' || getBrands(p).includes(selectedBrand));
    $('#project-count').textContent = brandProjects.length;
    const filtered = brandProjects.filter(p => selectedFormat === 'all' || p.format === selectedFormat);
    filtered.sort((a,b) => {
      if (a.id === featuredId) return -1; if (b.id === featuredId) return 1;
      const ar = Math.min(...getBrands(a).map(rank)), br = Math.min(...getBrands(b).map(rank));
      return ar - br;
    });
    const visible = filtered.slice(0,visibleLimit);
    const fragment = document.createDocumentFragment();
    if (selectedBrand !== 'all' && visible.length) {
      const heading = document.createElement('div'); heading.className = 'project-brand-heading';
      const title = document.createElement('h3'); title.textContent = selectedBrand;
      const count = document.createElement('span'); count.textContent = `${filtered.length} ${filtered.length === 1 ? 'film' : 'films'}`;
      heading.append(title,count); fragment.append(heading);
    }
    visible.forEach((project,index) => fragment.append(createProject(project,index)));
    grid.replaceChildren(fragment);
    more.hidden = visible.length >= filtered.length;
    const scope = selectedBrand === 'all' ? 'the collection' : selectedBrand;
    $('#work-status').textContent = filtered.length ? `Showing ${visible.length} of ${filtered.length} films in ${scope}${selectedFormat === 'all' ? '.' : ` · ${formatLabel(selectedFormat).toLowerCase()} format.`}` : 'No films in this format for this brand. Choose All work or another brand.';
  }
  document.querySelectorAll('[data-filter]').forEach(button => button.addEventListener('click', () => {
    selectedFormat = button.dataset.filter; visibleLimit = pageSize;
    document.querySelectorAll('[data-filter]').forEach(item => { const active = item === button; item.classList.toggle('active',active); item.setAttribute('aria-pressed',String(active)); });
    renderProjects();
  }));
  brandSelect.addEventListener('change', () => { selectedBrand = brandSelect.value; visibleLimit = pageSize; renderProjects(); });
  more.addEventListener('click', () => { visibleLimit += pageSize; renderProjects(); });
  renderProjects();
  for (const [element,id,fallback] of [['#hero-image-front','new-nippon1v3',0],['#hero-image-back','kesar-pista',1]]) {
    const project = projects.find(p => p.id === id) || projects[fallback] || projects[0];
    if (project) $(element).src = project.poster;
  }

  if ('IntersectionObserver' in window) {
    const revealObserver = new IntersectionObserver(entries => { entries.forEach(entry => { if (entry.isIntersecting) { entry.target.classList.add('visible'); revealObserver.unobserve(entry.target); } }); }, {threshold:.08,rootMargin:'0px 0px 30px 0px'});
    document.querySelectorAll('.reveal').forEach(el => revealObserver.observe(el));
    if (!motionOff) document.documentElement.classList.add('effects-ready');
  }
  let progressPending = false;
  function updateProgress() {
    const range = document.documentElement.scrollHeight - innerHeight;
    $('.reading-progress').style.transform = `scaleX(${range > 0 ? Math.min(1,scrollY / range) : 0})`;
    progressPending = false;
  }
  addEventListener('scroll', () => { if (!progressPending) { progressPending = true; requestAnimationFrame(updateProgress); } }, {passive:true});
  addEventListener('resize', updateProgress, {passive:true}); updateProgress();

  // A small, hero-only particle field. Pauses off-screen, in dialogs, or in background tabs.
  const hero = $('.hero'), art = $('.hero-art'), canvas = $('#magic-particles');
  const ctx = canvas.getContext('2d',{alpha:true});
  if (!ctx) return;
  const finePointer = matchMedia('(hover:hover) and (pointer:fine)');
  const lowData = Boolean(navigator.connection?.saveData);
  let width = 1, height = 1, heroVisible = true, raf = 0, lastFrame = 0, particles = [], sparks = [];
  function resizeCanvas() {
    width = hero.clientWidth; height = hero.clientHeight;
    const dpr = Math.min(devicePixelRatio || 1, 1.5);
    canvas.width = Math.round(width * dpr); canvas.height = Math.round(height * dpr);
    ctx.setTransform(dpr,0,0,dpr,0,0);
    particles = Array.from({length:width < 600 ? 18 : 36},() => ({x:Math.random()*width,y:Math.random()*height,r:.5+Math.random()*1.4,speed:3+Math.random()*9,phase:Math.random()*6.28}));
  }
  function allowed() { return !motionOff && !lowData && heroVisible && !document.hidden && !dialog.open; }
  function draw(now) {
    raf = 0; if (!allowed()) return;
    if (now - lastFrame >= 33) {
      const dt = Math.min((now - lastFrame) / 1000,.07); lastFrame = now;
      ctx.clearRect(0,0,width,height);
      for (const p of particles) {
        p.y -= p.speed * dt; if (p.y < -5) p.y = height + 5;
        const alpha = .22 + .32 * (.5 + .5 * Math.sin(now / 1400 + p.phase));
        ctx.fillStyle = `rgba(255,220,108,${alpha})`;ctx.beginPath();ctx.arc(p.x + Math.sin(now / 3500 + p.phase)*7,p.y,p.r,0,Math.PI*2);ctx.fill();
      }
      sparks = sparks.filter(s => now - s.born < 650);
      for (const s of sparks) {
        const age = (now - s.born) / 650, size = 3*(1-age);
        ctx.strokeStyle = `rgba(255,231,147,${1-age})`;ctx.lineWidth=1;
        ctx.beginPath();ctx.moveTo(s.x-size,s.y+age*17);ctx.lineTo(s.x+size,s.y+age*17);ctx.moveTo(s.x,s.y-size+age*17);ctx.lineTo(s.x,s.y+size+age*17);ctx.stroke();
      }
    }
    raf = requestAnimationFrame(draw);
  }
  syncEffects = () => {
    const on = allowed(); hero.classList.toggle('effects-paused',!on);
    canvas.dataset.running = String(on);
    if (on && !raf) { lastFrame = performance.now(); raf = requestAnimationFrame(draw); }
    if (!on) { cancelAnimationFrame(raf);raf=0;sparks=[];ctx.clearRect(0,0,width,height);art.style.removeProperty('--tilt-x');art.style.removeProperty('--tilt-y'); }
  };
  resizeCanvas(); syncEffects();
  if ('IntersectionObserver' in window) new IntersectionObserver(entries => { heroVisible = entries[0].isIntersecting;syncEffects(); },{threshold:0}).observe(hero);
  let lastPointer = 0;
  hero.addEventListener('pointermove', e => {
    if (!allowed() || !finePointer.matches || performance.now()-lastPointer < 45) return;
    lastPointer=performance.now();const box=hero.getBoundingClientRect();
    const x=e.clientX-box.left,y=e.clientY-box.top;
    art.style.setProperty('--tilt-x',`${(x/width-.5)*12}px`);art.style.setProperty('--tilt-y',`${(y/height-.5)*9}px`);
    if(sparks.length<24)sparks.push({x,y,born:lastPointer});
  },{passive:true});
  hero.addEventListener('pointerleave',()=>{art.style.removeProperty('--tilt-x');art.style.removeProperty('--tilt-y');},{passive:true});
  document.addEventListener('visibilitychange',syncEffects);
  let resizeTimer;
  addEventListener('resize',()=>{clearTimeout(resizeTimer);resizeTimer=setTimeout(()=>{resizeCanvas();syncEffects();},180);},{passive:true});
})();
