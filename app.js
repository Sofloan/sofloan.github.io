const companyFilters = document.querySelector('#companyFilters');
const projectCount = document.querySelector('#projectCount');
const projectIndex = document.querySelector('#projectIndex');
const projectPanel = document.querySelector('#projectPanel');
const panelContent = document.querySelector('#panelContent');
const panelClose = document.querySelector('#panelClose');
const lightbox = document.querySelector('#lightbox');
const lightboxImage = document.querySelector('#lightboxImage');
const lightboxCount = document.querySelector('#lightboxCount');

let returnFocus = null;
let activeCompany = 'all';
let lightboxImages = [];
let lightboxIndex = 0;
let lightboxReturnFocus = null;
let disposeGallery = () => {};
let selectCarouselImage = null;
const pageRegions = [...document.querySelectorAll('.header-band, main, .footer-band, .skip-link')];

function escapeHTML(value = '') {
  return String(value).replace(/[&<>'"]/g, character => ({'&':'&amp;','<':'&lt;','>':'&gt;',"'":'&#39;','"':'&quot;'}[character]));
}

function companyDefinitions() {
  const known = new Set(portfolioCompanies.map(company => company.id));
  const additions = [...new Set(projects.map(project => project.company))]
    .filter(company => company && !known.has(company))
    .map(company => ({ id: company, label: company, note: 'Additional project context.' }));
  return [...portfolioCompanies, ...additions];
}

function setupFilters() {
  const definitions = [{ id: 'all', label: 'All projects' }, ...companyDefinitions()];
  companyFilters.innerHTML = definitions.map((company, index) => `<button type="button" class="filter-button${index === 0 ? ' is-active' : ''}" data-company="${escapeHTML(company.id)}" aria-pressed="${index === 0}">${escapeHTML(company.label)}</button>`).join('');
  companyFilters.querySelectorAll('button').forEach(button => {
    button.addEventListener('click', () => {
      activeCompany = button.dataset.company;
      companyFilters.querySelectorAll('button').forEach(item => {
        const active = item === button;
        item.classList.toggle('is-active', active);
        item.setAttribute('aria-pressed', String(active));
      });
      applyFilters();
    });
  });
}

function projectCard(project, number) {
  const year = project.year ? ` · ${escapeHTML(project.year)}` : '';
  const sizeClass = project.cardLayout === 'icon' ? ' is-icon' : project.cardLayout === 'wide' ? ' is-landscape' : '';
  return `<article class="project-card${sizeClass}" data-project="${project.id}" data-company="${escapeHTML(project.company)}">
    <button type="button" data-project-id="${project.id}"${project.slug ? ` data-project-slug="${escapeHTML(project.slug)}"` : ''} aria-label="Open ${escapeHTML(project.title)} project">
      <img src="${escapeHTML(project.thumbnail)}" alt="" loading="lazy">
      <span class="card-wash" aria-hidden="true"></span>
      <span class="card-number">${String(number).padStart(2, '0')}</span>
      <span class="card-copy">
        <span class="card-context">${escapeHTML(project.company)}${year}</span>
        <strong>${escapeHTML(project.title)}</strong>
        <span class="card-role">${escapeHTML(project.role)}</span>
      </span>
      <span class="card-action" aria-hidden="true">View project</span>
    </button>
  </article>`;
}

function renderIndex() {
  projectIndex.innerHTML = projects.map((project, index) => projectCard(project, index + 1)).join('');
  document.querySelectorAll('.project-card button').forEach(button => {
    const project = projects.find(item => item.id === Number(button.dataset.projectId));
    button.addEventListener('click', () => openProject(project, button));
  });
}

function applyFilters() {
  let visibleTotal = 0;
  document.querySelectorAll('.project-card').forEach(card => {
    const visible = activeCompany === 'all' || card.dataset.company === activeCompany;
    card.hidden = !visible;
    if (visible) visibleTotal += 1;
  });
  projectCount.textContent = `${visibleTotal} project${visibleTotal === 1 ? '' : 's'}`;
  layoutProjectCards();
}

// Only the global number one is featured, including when filters are active.
function projectTilePlan(count, featured, columns = 3) {
  const plan = [];
  if (featured && count) {
    plan.push({w:2,h:2});
    if (columns === 3) {
      for (let i=0;i<Math.min(2,count-1);i++) plan.push({w:1,h:1});
    }
  }
  let remaining = count - plan.length;
  if (columns === 2) {
    while (remaining--) plan.push({w:2,h:1});
  } else {
    if (remaining % 2) {
      const singles = Math.min(3, remaining);
      for(let i=0;i<singles;i++) plan.push({w:1,h:1});
      remaining -= singles;
    }
    while (remaining > 0) {
      const reverse = plan.length % 4 === 0;
      plan.push({w:reverse?1:2,h:1},{w:reverse?2:1,h:1});
      remaining -= 2;
    }
  }
  return plan;
}

function layoutProjectCards() {
  const cards = [...projectIndex.querySelectorAll('.project-card')].filter(card => !card.hidden);
  const columns = window.matchMedia('(max-width:640px)').matches ? 2 : 3;
  const featured = cards[0]?.dataset.project === String(projects[0].id);
  const plan = projectTilePlan(cards.length, featured, columns);
  if (cards.length === 1 && cards[0].classList.contains('is-landscape')) plan[0].w = 2;
  const gap = parseFloat(getComputedStyle(projectIndex).columnGap) || 0;
  projectIndex.style.setProperty('--tile-unit', `${(projectIndex.clientWidth-gap*(columns-1))/columns}px`);
  cards.forEach((card,i) => {
    card.style.setProperty('--tile-width',plan[i].w);
    card.style.setProperty('--tile-height',plan[i].h);
    card.classList.toggle('is-wide',plan[i].w===2);
    card.classList.toggle('is-featured',plan[i].h===2);
  });
}
new ResizeObserver(layoutProjectCards).observe(projectIndex);

function isImage(media) {
  return !!media?.src && !media.src.includes('/preview') && !['video', 'youtube', 'placeholder'].includes(media.type);
}

function buildMedia(project, items) {
  return items.map(media => {
    const className = 'case-media';
    if (media.type === 'placeholder') return `<figure class="${className} is-placeholder" data-ratio="${Number(media.ratio) || 16 / 9}"><div class="media-placeholder"><strong>${escapeHTML(media.label)}</strong><span>Image to follow</span></div></figure>`;
    if (media.type === 'youtube') return `<figure class="${className}"><iframe src="https://www.youtube.com/embed/${escapeHTML(media.src)}" title="${escapeHTML(project.title)} video" loading="lazy" allowfullscreen></iframe></figure>`;
    if (media.type === 'video') return `<figure class="${className}"><video src="${escapeHTML(media.src)}" controls preload="metadata"></video></figure>`;
    if (media.src.includes('/preview')) return `<figure class="${className}"><iframe src="${escapeHTML(media.src)}" title="${escapeHTML(project.title)} gameplay video" loading="lazy" allow="fullscreen" allowfullscreen></iframe>${media.link ? `<a class="media-source pill-button" href="${escapeHTML(media.link)}" target="_blank" rel="noopener">Open video</a>` : ''}</figure>`;
    const currentImageIndex = lightboxImages.findIndex(image => image.src === media.src);
    return `<figure class="${className}"><button type="button" data-lightbox-index="${currentImageIndex}" aria-label="Enlarge image ${currentImageIndex + 1}"><img src="${escapeHTML(media.src)}" alt="${escapeHTML(media.caption || `${project.title} project image ${currentImageIndex + 1}`)}" loading="lazy"></button></figure>`;
  }).join('');
}

function buildCarousel(label, images) {
  const arrow = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12h16m-7-7 7 7-7 7"/></svg>';
  return `<div class="case-carousel" role="region" aria-label="${escapeHTML(label)}" aria-roledescription="carousel">
    <button class="carousel-view" type="button" aria-live="polite" data-lightbox-index="0">
      ${images.map((image, i) => `<img src="${escapeHTML(image.src)}" alt="${escapeHTML(image.alt)}" draggable="false"${i ? ' hidden fetchpriority="low"' : ''}>`).join('')}
    </button>
    <div class="carousel-controls">
      <button type="button" aria-label="Previous image">${arrow}</button>
      <div class="carousel-dots" role="group" aria-label="Select a photo">
        ${images.map((image, i) => `<button type="button" aria-label="${i+1} / ${images.length} · ${escapeHTML(image.alt)}"></button>`).join('')}
      </div>
      <button type="button" aria-label="Next image">${arrow}</button>
    </div>
  </div>`;
}

function buildPrototype(project) {
  const references = (project.references || []).map(ref => {
    const pictures = (ref.images || []).map(image => `<img loading="lazy" src="${escapeHTML(image.src)}" alt="${escapeHTML(image.alt)}">`).join('');
    const sample = `<span class="reference-sample" aria-hidden="true">${escapeHTML(ref.sample)}</span>`;
    return `<a href="${escapeHTML(ref.url)}" target="_blank" rel="noopener noreferrer">
      ${ref.images?.length > 1 ? `<span class="reference-pair">${pictures}</span>` : pictures || sample}
      <span>${escapeHTML(ref.label)}</span>
    </a>`;
  }).join('');
  return `<section aria-labelledby="prototypeTitle">
    <h3 class="prototype-label" id="prototypeTitle">Interactive prototype</h3>
    <iframe class="case-prototype" loading="lazy" title="${escapeHTML(project.title)} interactive prototype" src="${escapeHTML(project.prototype)}"></iframe>
  </section>
  ${references ? `<section class="case-references" aria-labelledby="referencesTitle">
    <h3 class="prototype-label" id="referencesTitle">References</h3>
    <div class="reference-list">${references}</div>
  </section>` : ''}`;
}

function openProject(project, trigger) {
  if (!project) return;
  disposeGallery();
  returnFocus = trigger || document.activeElement;
  const storyMedia = project.storyMedia || (project.media || []).find(media => isImage(media) && media.src !== (project.cover || project.thumbnail));
  const galleryMedia = (project.media || []).filter(media => media !== storyMedia && (!storyMedia?.src || media.src !== storyMedia.src));
  lightboxImages = [storyMedia, ...galleryMedia]
    .filter(isImage)
    .map((media, index) => ({ src: media.src, alt: media.caption || `${project.title} project image ${index + 1}` }));
  const links = (project.links || []).map((link, index) => `<a class="pill-button${index === 0 ? ' pill-primary' : ''}" href="${escapeHTML(link.url)}" target="_blank" rel="noopener">${escapeHTML(link.label)}</a>`).join('');
  const narrative = project.narrative?.length ? project.narrative : (project.summary || project.description || '').split(/\n\s*\n/);

  const storyArt = project.carousel ? buildCarousel(project.carousel, lightboxImages) : storyMedia ? `<div class="case-story-art">${buildMedia(project, [storyMedia])}</div>` : '';
  panelContent.innerHTML = `<article${project.prototype ? ' class="has-prototype"' : ''}>
    <header class="case-hero">
      <div class="case-heading">
        <h2 id="panelTitle">${escapeHTML(project.headingTitle || project.title)}${project.subtitle ? ` <span class="case-subtitle">${escapeHTML(project.subtitle)}</span>` : ''}</h2>
      </div>
      <div class="case-art${project.coverFormat === 'square' ? ' is-square' : ''}" data-wave-fill="night" data-wave-edges="top bottom">
        <img class="case-cover" src="${escapeHTML(project.cover || project.thumbnail)}" alt="${escapeHTML(project.coverAlt || project.title)}">
      </div>
    </header>
    <div class="case-meta case-container${links ? ' has-links' : ''}">
      <dl class="case-recap">
        <div><dt>Role</dt><dd>${escapeHTML(project.role)}</dd></div>
        <div><dt>Context</dt><dd>${escapeHTML(project.context || project.tag)}</dd></div>
      </dl>
      ${links ? `<div class="case-links" aria-label="Project links">${links}</div>` : ''}
    </div>
    <section class="case-narrative" aria-label="My contribution" data-wave-fill="night" data-wave-edges="top bottom">
      <div class="case-story case-container${storyMedia ? '' : ' is-text-only'}">
        <div class="case-copy">${narrative.map(paragraph => `<p class="case-description">${escapeHTML(paragraph)}</p>`).join('')}${project.credit ? `<p class="case-credit">${escapeHTML(project.credit)}</p>` : ''}</div>
        ${storyArt}
      </div>
    </section>
    <div class="case-body case-container">
      ${project.prototype ? buildPrototype(project) : ''}
      ${!project.carousel && galleryMedia.length ? `<section class="case-gallery-section" aria-label="Project gallery"><div class="case-gallery">${buildMedia(project, galleryMedia)}</div></section>` : ''}
    </div>
  </article>`;

  disposeGallery = window.PortfolioGallery?.mount(panelContent.querySelector('.case-gallery')) || (() => {});
  selectCarouselImage = project.carousel ? window.PortfolioGallery.mountCarousel(panelContent.querySelector('.case-carousel')) : null;
  panelContent.querySelector('.case-prototype')?.addEventListener('portfolio:close-project', closeProject);

  projectPanel.classList.add('is-open');
  projectPanel.inert = false;
  pageRegions.forEach(region => { region.inert = true; });
  projectPanel.setAttribute('aria-hidden', 'false');
  document.body.classList.add('panel-open');
  projectPanel.scrollTop = 0;
  panelClose.focus();
}

function closeProject() {
  if (lightbox.classList.contains('is-open')) closeLightbox();
  disposeGallery();
  selectCarouselImage = null;
  panelContent.replaceChildren();
  projectPanel.classList.remove('is-open');
  projectPanel.setAttribute('aria-hidden', 'true');
  document.body.classList.remove('panel-open');
  projectPanel.inert = true;
  pageRegions.forEach(region => { region.inert = false; });
  if (returnFocus?.dataset.projectSlug && location.hash === '#' + returnFocus.dataset.projectSlug) {
    history.replaceState(history.state, '', '#projects');
  }
  if (returnFocus) returnFocus.focus({ preventScroll: true });
}

function openLightbox(index) {
  if (!lightboxImages.length) return;
  lightboxReturnFocus = document.activeElement;
  lightboxIndex = index;
  updateLightbox();
  lightbox.classList.add('is-open');
  lightbox.setAttribute('aria-hidden', 'false');
  projectPanel.inert = true;
  document.querySelector('#lightboxClose').focus();
}

function updateLightbox() {
  lightboxImage.src = lightboxImages[lightboxIndex].src;
  lightboxImage.alt = lightboxImages[lightboxIndex].alt;
  lightboxCount.textContent = `${lightboxIndex + 1} / ${lightboxImages.length}`;
  document.querySelector('#lightboxPrev').hidden = lightboxImages.length < 2;
  document.querySelector('#lightboxNext').hidden = lightboxImages.length < 2;
}

function moveLightbox(direction) {
  lightboxIndex = (lightboxIndex + direction + lightboxImages.length) % lightboxImages.length;
  updateLightbox();
}

function closeLightbox() {
  lightbox.classList.remove('is-open');
  lightbox.setAttribute('aria-hidden', 'true');
  projectPanel.inert = false;
  selectCarouselImage?.(lightboxIndex);
  if (lightboxReturnFocus) lightboxReturnFocus.focus({ preventScroll: true });
  lightboxReturnFocus = null;
}

window.addEventListener('portfolio:open-project', event => {
  const project = projects.find(item => item.id === event.detail.projectId);
  if (project) openProject(project, event.detail.trigger);
});

panelClose.addEventListener('click', closeProject);
document.querySelector('#lightboxClose').addEventListener('click', closeLightbox);
document.querySelector('#lightboxPrev').addEventListener('click', () => moveLightbox(-1));
document.querySelector('#lightboxNext').addEventListener('click', () => moveLightbox(1));
lightbox.addEventListener('click', event => { if (event.target === lightbox) closeLightbox(); });
panelContent.addEventListener('click', event => {
  const imageButton = event.target.closest('[data-lightbox-index]');
  if (imageButton) openLightbox(Number(imageButton.dataset.lightboxIndex));
});

document.addEventListener('keydown', event => {
  const modal = lightbox.classList.contains('is-open') ? lightbox : projectPanel.classList.contains('is-open') ? projectPanel : null;
  if (modal && event.key === 'Tab') {
    const focusable = [...modal.querySelectorAll('button, a[href], iframe, video[controls], [tabindex="0"]')].filter(item => !item.disabled && item.getClientRects().length);
    const first = focusable[0], last = focusable[focusable.length - 1];
    if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
    else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
  }
  if (lightbox.classList.contains('is-open')) {
    if (event.key === 'Escape') closeLightbox();
    if (event.key === 'ArrowLeft') moveLightbox(-1);
    if (event.key === 'ArrowRight') moveLightbox(1);
    return;
  }
  if (event.key === 'Escape' && projectPanel.classList.contains('is-open')) closeProject();
});

setupFilters();
renderIndex();
applyFilters();

function openLinkedProject() {
  const project = projects.find(item => item.slug && location.hash === '#' + item.slug);
  if (!project || projectPanel.classList.contains('is-open')) return;
  const trigger = projectIndex.querySelector(`[data-project-id="${project.id}"]`);
  if (trigger.closest('[hidden]')) companyFilters.querySelector('[data-company="all"]').click();
  trigger.scrollIntoView({ block: 'center', behavior: 'instant' });
  openProject(project, trigger);
}
window.addEventListener('hashchange', openLinkedProject);
openLinkedProject();
