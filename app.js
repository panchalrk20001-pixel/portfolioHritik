(() => {
  'use strict';
  const config = window.SITE_CONFIG || {};
  const projects = window.PORTFOLIO_PROJECTS || [];
  const brand = config.brandName || 'BRAND NAME';
  document.querySelectorAll('[data-brand]').forEach(el => { el.textContent = brand; });
  document.title = `${brand} — Video Editor & Motion Designer`;
  document.getElementById('year').textContent = new Date().getFullYear();

  if (config.email && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(config.email)) {
    const email = document.createElement('a');
    email.className = 'contact-email';
    email.href = `mailto:${config.email}`;
    email.textContent = config.email;
    document.getElementById('contact-details').replaceChildren(email);
  }
  for (const social of config.socialLinks || []) {
    try {
      const url = new URL(social.url);
      if (url.protocol !== 'https:') continue;
      const link = document.createElement('a');
      link.textContent = social.label;
      link.href = url.href;
      link.target = '_blank';
      link.rel = 'noopener noreferrer';
      document.getElementById('social-links').append(link);
    } catch { /* Ignore incomplete profile URLs. */ }
  }

  const nav = document.getElementById('main-nav');
  const menu = document.querySelector('.menu-toggle');
  function closeMenu() { nav.classList.remove('open'); menu.setAttribute('aria-expanded', 'false'); }
  menu.addEventListener('click', () => { const open = nav.classList.toggle('open'); menu.setAttribute('aria-expanded', String(open)); });
  nav.querySelectorAll('a').forEach(link => link.addEventListener('click', closeMenu));
  document.addEventListener('keydown', event => { if (event.key === 'Escape' && nav.classList.contains('open')) { closeMenu(); menu.focus(); } });
  document.addEventListener('click', event => { if (!event.target.closest('.site-header')) closeMenu(); });
  window.matchMedia('(min-width: 521px)').addEventListener('change', closeMenu);

  const motionButton = document.getElementById('motion-toggle');
  const motionPreference = window.matchMedia('(prefers-reduced-motion: reduce)');
  let savedMotion = null;
  try { savedMotion = localStorage.getItem('portfolio-motion'); } catch { /* Storage is optional. */ }
  let motionOff = motionPreference.matches || savedMotion === 'off';
  function updateMotion() {
    document.documentElement.classList.toggle('reduce-motion', motionOff);
    motionButton.textContent = `Motion: ${motionOff ? 'off' : 'on'}`;
    motionButton.setAttribute('aria-pressed', String(motionOff));
    motionButton.setAttribute('aria-label', motionPreference.matches ? 'Motion is off to respect your device preference' : `Turn decorative motion ${motionOff ? 'on' : 'off'}`);
    motionButton.disabled = motionPreference.matches;
  }
  updateMotion();
  motionButton.addEventListener('click', () => { motionOff = !motionOff; savedMotion = motionOff ? 'off' : 'on'; updateMotion(); try { localStorage.setItem('portfolio-motion', savedMotion); } catch {} });
  motionPreference.addEventListener('change', () => { motionOff = motionPreference.matches || savedMotion === 'off'; updateMotion(); });

  const dialog = document.getElementById('video-dialog');
  const video = document.getElementById('portfolio-video');
  let opener = null;
  function openProject(project, button) {
    opener = button;
    document.getElementById('video-title').textContent = project.title;
    document.getElementById('video-format').textContent = `${project.brand || 'Apsara'} · ${formatLabel(project.format)} film · ${formatTime(project.duration)}`;
    document.getElementById('video-error').hidden = true;
    video.poster = project.poster;
    video.src = project.src;
    dialog.showModal();
    document.body.classList.add('modal-open');
    video.play().catch(() => { /* Native controls remain available when autoplay is restricted. */ });
  }
  function closeVideo() { dialog.close(); }
  document.getElementById('close-video').addEventListener('click', closeVideo);
  dialog.addEventListener('click', event => { if (event.target === dialog) { const r = dialog.getBoundingClientRect(); if (event.clientX < r.left || event.clientX > r.right || event.clientY < r.top || event.clientY > r.bottom) closeVideo(); } });
  dialog.addEventListener('close', () => {
    video.pause();
    video.removeAttribute('src');
    video.load();
    document.body.classList.remove('modal-open');
    if (opener?.isConnected) opener.focus({preventScroll:true});
  });
  video.addEventListener('error', () => { if (dialog.open && video.getAttribute('src')) document.getElementById('video-error').hidden = false; });
  function formatTime(seconds) { const n = Math.round(seconds); return `${Math.floor(n / 60)}:${String(n % 60).padStart(2, '0')}`; }
  function formatLabel(format) { return {portrait: 'Vertical', landscape: 'Landscape', square: 'Square'}[format] || 'Video'; }

  const grid = document.getElementById('project-grid');
  const brandSelect = document.getElementById('brand-filter');
  const brandPriority = ['Apsara', 'nasscom', 'SEBI', 'AMFI', 'Dhuleva', 'FatakPay', 'Nippon Paint', 'Saraswat Bank', 'Jayant', 'Love Today', 'HDM'];
  const getBrands = project => project.brands || [project.brand || 'Apsara'];
  const brandNames = [...new Set(projects.flatMap(getBrands))].sort((a, b) => {
    const ai = brandPriority.indexOf(a), bi = brandPriority.indexOf(b);
    return (ai < 0 ? 100 : ai) - (bi < 0 ? 100 : bi) || a.localeCompare(b);
  });
  for (const name of brandNames) {
    const option = document.createElement('option'); option.value = name;
    option.textContent = `${name} (${projects.filter(p => getBrands(p).includes(name)).length})`;
    brandSelect.append(option);
  }
  let selectedFormat = 'all', selectedBrand = 'all';
  function renderProjects() {
    const brandProjects = projects.filter(project => selectedBrand === 'all' || getBrands(project).includes(selectedBrand));
    document.getElementById('project-count').textContent = brandProjects.length;
    const selected = brandProjects.filter(project => selectedFormat === 'all' || project.format === selectedFormat);
    grid.replaceChildren();
    grid.classList.toggle('filtered', selectedFormat !== 'all');
    const groups = new Map();
    for (const project of selected) {
      const name = project.brand || 'Apsara';
      if (!groups.has(name)) groups.set(name, []);
      groups.get(name).push(project);
    }
    const sortedGroups = [...groups.entries()].sort(([a], [b]) => {
      const rank = name => Math.min(...name.split(' / ').map(n => { const i = brandPriority.indexOf(n); return i < 0 ? 100 : i; }));
      return rank(a) - rank(b) || a.localeCompare(b);
    });
    let index = 0;
    for (const [client, films] of sortedGroups) {
      const heading = document.createElement('div'); heading.className = 'project-brand-heading';
      const headingTitle = document.createElement('h3'); headingTitle.textContent = client;
      const count = document.createElement('span'); count.textContent = `${films.length} ${films.length === 1 ? 'film' : 'films'}`;
      heading.append(headingTitle, count);
      if (selectedBrand !== 'all') grid.append(heading);
      films.forEach(project => {
      const featured = project.id === projects[0]?.id;
      const article = document.createElement('article');
      article.className = `project-card ${project.format}${featured ? ' featured' : ''}`;
      article.dataset.project = project.id;
      article.dataset.brand = client;
      const button = document.createElement('button');
      button.type = 'button';
      button.setAttribute('aria-label', `Play ${client}: ${project.title}, ${formatTime(project.duration)}`);
      const imageWrap = document.createElement('div'); imageWrap.className = 'project-image';
      const img = document.createElement('img'); img.src = project.poster; img.alt = ''; img.loading = index < 2 ? 'eager' : 'lazy'; img.decoding = 'async'; img.width = project.width; img.height = project.height;
      const play = document.createElement('span'); play.className = 'project-play'; play.setAttribute('aria-hidden', 'true');
      const duration = document.createElement('span'); duration.className = 'duration'; duration.textContent = formatTime(project.duration);
      imageWrap.append(img, play, duration);
      if (featured) { const tag = document.createElement('span'); tag.className = 'featured-tag'; tag.textContent = 'Featured film'; imageWrap.append(tag); }
      const meta = document.createElement('div'); meta.className = 'project-meta';
      const caption = document.createElement('div'); caption.className = 'project-caption';
      const brandLabel = document.createElement('span'); brandLabel.className = 'project-client'; brandLabel.textContent = client;
      const title = document.createElement(selectedBrand === 'all' ? 'h3' : 'h4'); title.textContent = project.title;
      caption.append(brandLabel, title);
      const format = document.createElement('span'); format.textContent = `${formatLabel(project.format).toUpperCase()} FILM`;
      meta.append(caption, format); button.append(imageWrap, meta); article.append(button);
      button.addEventListener('click', () => openProject(project, button)); grid.append(article);
      index++;
      });
    }
    document.getElementById('work-status').textContent = selected.length ? `${selected.length} ${selected.length === 1 ? 'film' : 'films'}${selectedBrand === 'all' ? ' in the collection' : ` for ${selectedBrand}`}${selectedFormat === 'all' ? '' : ` · ${formatLabel(selectedFormat).toLowerCase()} format`}.` : 'No films in this format for this brand. Choose All work or another brand.';
  }
  document.querySelectorAll('[data-filter]').forEach(button => {
    button.addEventListener('click', () => { document.querySelectorAll('[data-filter]').forEach(item => { const active = item === button; item.classList.toggle('active', active); item.setAttribute('aria-pressed', String(active)); }); selectedFormat = button.dataset.filter; renderProjects(); });
  });
  brandSelect.addEventListener('change', () => { selectedBrand = brandSelect.value; renderProjects(); });
  renderProjects();
  for (const [elementId, projectId, fallbackIndex] of [['hero-image-back', 'kesar-pista', 1], ['hero-image-front', 'jodhpur-opening', 2]]) {
    const project = projects.find(p => p.id === projectId) || projects[fallbackIndex] || projects[0];
    if (project) document.getElementById(elementId).src = project.poster;
  }
})();
