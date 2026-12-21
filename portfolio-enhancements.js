(() => {
  const script = document.querySelector('script[src$="portfolio-enhancements.js"]');
  const root = new URL('.', script.src);
  const home = document.querySelector('#home');
  const lab = document.createElement('section');
  lab.id = 'robotics-lab';
  lab.className = 'portfolio-lab';
  lab.innerHTML = `<div class="portfolio-lab-inner">
    <div class="portfolio-lab-heading"><div><span class="portfolio-kicker">INTERACTIVE ENGINEERING / 01</span>
    <h2>Robotics lab<span>.</span></h2></div>
    <p>Explore a conceptual robotic arm in 3D. Rotate the view, adjust its joints and run an automated motion sequence.</p></div>
    <iframe title="Interactive robotics simulator" loading="lazy"></iframe>
    <p class="lab-caption">3D engineering visualization · Models illustrate the project concepts.</p>
  </div>`;
  const frame = lab.querySelector('iframe');
  const setModel = model => { frame.src = new URL('lab/scene.html?model=' + model, root).href; };
  setModel('arm');
  home.after(lab);
  const launch = document.createElement('a');
  launch.className = 'portfolio-lab-link';
  launch.href = '#robotics-lab';
  launch.textContent = 'Explore 3D lab ↗';
  home.querySelector('.hero-left').append(launch);
  function openLab(model) {
    const homeLink = document.querySelector('[data-page="home"]');
    if (homeLink && !document.querySelector('#page-home').classList.contains('is-active')) homeLink.click();
    setModel(model);
    requestAnimationFrame(() => lab.scrollIntoView({ behavior: 'smooth', block: 'start' }));
  }
  launch.addEventListener('click', event => { event.preventDefault(); openLab('arm'); });
  let scrollQueued = false;
  function sendCameraProgress() {
    scrollQueued = false;
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const bounds = lab.getBoundingClientRect();
    if (bounds.bottom < 0 || bounds.top > innerHeight) return;
    const progress = Math.max(0, Math.min(1, (innerHeight * .65 - bounds.top) / (bounds.height + innerHeight * .35)));
    frame.contentWindow?.postMessage({ type: 'portfolio-scroll', progress }, location.origin);
  }
  addEventListener('scroll', () => {
    if (!scrollQueued) { scrollQueued = true; requestAnimationFrame(sendCameraProgress); }
  }, { passive: true });
  frame.addEventListener('load', sendCameraProgress);
  const galleryItems = [];
  const gallery = document.createElement('dialog');
  gallery.className = 'project-gallery';
  gallery.innerHTML = `<div class="gallery-toolbar"><span>PROJECT GALLERY</span><button class="gallery-close" aria-label="Close gallery">✕</button></div>
    <div class="gallery-image"></div><div class="gallery-info"><div><h2></h2><p></p></div>
    <div class="gallery-nav"><button class="gallery-prev" aria-label="Previous project">←</button>
    <button class="gallery-next" aria-label="Next project">→</button></div></div>`;
  document.body.append(gallery);
  let galleryIndex = 0;
  function showGallery(index) {
    galleryIndex = (index + galleryItems.length) % galleryItems.length;
    const item = galleryItems[galleryIndex];
    gallery.querySelector('.gallery-image').replaceChildren(item.visual.cloneNode(true));
    gallery.querySelector('h2').textContent = item.title;
    gallery.querySelector('.gallery-info p').textContent = item.description || 'Engineering concept illustration';
    if (!gallery.open) gallery.showModal();
  }
  gallery.querySelector('.gallery-close').onclick = () => gallery.close();
  gallery.querySelector('.gallery-prev').onclick = () => showGallery(galleryIndex - 1);
  gallery.querySelector('.gallery-next').onclick = () => showGallery(galleryIndex + 1);
  gallery.addEventListener('click', event => { if (event.target === gallery) gallery.close(); });
  gallery.addEventListener('keydown', event => {
    if (event.key === 'ArrowLeft') showGallery(galleryIndex - 1);
    if (event.key === 'ArrowRight') showGallery(galleryIndex + 1);
  });
  const galleryTitles = new Map();
  function schematic(title) {
    const hash = [...title].reduce((sum, char) => sum + char.charCodeAt(0), 0);
    const count = 3 + hash % 4;
    const blocks = Array.from({ length: count }, (_, index) => {
      const x = 100 + index * (200 / count), y = 112 + (index % 2) * 13, h = 22 + (hash + index * 13) % 32;
      return `<g><path d="M${x} ${y}l22 -12 23 12-22 12z" fill="#4c7395"/>
      <path d="M${x} ${y}v${h}l23 12v-${h}z" fill="#183c60"/>
      <path d="M${x + 23} ${y + 12}l22-12v${h}l-22 12z" fill="#287eb6"/>
      <path d="M${x + 5} ${y - 1}l17-9 17 9-17 9z" fill="none" stroke="#ff7547"/></g>`;
    }).join('');
    return `<svg viewBox="0 0 440 230" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
    <defs><pattern id="g${hash}" width="24" height="24" patternUnits="userSpaceOnUse"><path d="M24 0H0V24" fill="none" stroke="#1b3550"/></pattern></defs>
    <rect width="440" height="230" fill="#0b1625"/><rect width="440" height="230" fill="url(#g${hash})"/>
    <path d="M55 151l166-85 165 84-166 84z" fill="#102d48" stroke="#258cce" stroke-width="2"/>
    <path d="M55 151v9l165 84v-10m0 0 166-84v9l-166 85" fill="#183b58" stroke="#258cce"/>
    ${blocks}<g fill="#ff4d1c"><circle cx="77" cy="150" r="3"/><circle cx="220" cy="220" r="3"/><circle cx="361" cy="150" r="3"/></g>
    <path d="M20 32h47m-47 0v23M420 32h-47m47 0v23" stroke="#00c4ff" fill="none"/></svg>`;
  }
  document.querySelectorAll('.project-card').forEach(card => {
    const header = card.querySelector('.card-header'), title = card.querySelector('.card-title')?.textContent.trim();
    if (!header || !title) return;
    const model = /Unified Multi-Robot|Obstacle Avoidance|Line Following|Robo Race|Mobile Robot|RC Car/i.test(title) ? 'rover' :
      /17-DOF Humanoid/i.test(title) ? 'humanoid' :
      /Disaster-Response|Radar-Based|Vision-Based Patrolling/i.test(title) ? 'cloud' :
      /Quadruped|Hexabot/i.test(title) ? 'quadruped' :
      /Object Picking|Servo|Mechanical/i.test(title) ? 'mechanism' :
      /Chatbot|Website|Dashboard/i.test(title) ? 'display' :
      /Bluetooth|Sensor|Embedded|Microcontroller/i.test(title) ? 'electronics' : null;
    header.querySelector('.card-icon')?.remove();
    header.classList.add('illustrated-header');
    const visual = document.createElement('div');
    visual.className = 'project-visual';
    if (model) {
      const image = document.createElement('img');
      image.src = new URL('lab/thumbs/' + model + '.png', root).href;
      image.alt = '3D concept illustration for ' + title;
      image.loading = 'lazy';
      visual.append(image);
    } else visual.innerHTML = schematic(title);
    header.prepend(visual);
    if (!galleryTitles.has(title)) {
      galleryTitles.set(title, galleryItems.length);
      galleryItems.push({ title, visual, description: card.querySelector('.card-desc')?.textContent.trim() });
    }
    visual.classList.add('gallery-trigger');
    visual.setAttribute('role', 'button');
    visual.tabIndex = 0;
    visual.setAttribute('aria-label', 'View illustration for ' + title);
    const openImage = event => { event.stopPropagation(); showGallery(galleryTitles.get(title)); };
    visual.addEventListener('click', openImage);
    visual.addEventListener('keydown', event => {
      if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); openImage(event); }
    });
    if (model) {
      const button = document.createElement('button');
      button.className = 'project-lab-button';
      button.type = 'button';
      button.textContent = 'Explore 3D ↗';
      button.addEventListener('click', event => { event.stopPropagation(); openLab(model); });
      card.querySelector('.card-body').append(button);
    }
  });
})();
