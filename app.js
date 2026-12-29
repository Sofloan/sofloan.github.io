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

activeCompany='selected';
const categories = [['selected','Selected'],['all','All projects'],['roblox','Roblox'],['xr','XR'],['lead','Lead design'],['craft','Art & prototypes']];
function setupFilters(){
  companyFilters.innerHTML=categories.map(([id,text],i)=>`<button class="filter-button${i===0?' is-active':''}" data-company="${id}" aria-pressed="${i===0}">${text}</button>`).join('');
  for(const btn of companyFilters.children)btn.onclick=()=>{activeCompany=btn.dataset.company;applyFilters()};
}
function projectCard(p,i) {
 return `<article class="project-card" data-project="${p.id}">
  <a class="open-case" data-project-id="${p.id}" data-project-slug="${p.slug}" href="#${p.slug}">
   <div class="tile-visual"><img src="${escapeHTML(p.tile)}" alt="" loading="${i<3?'eager':'lazy'}"><span class="tile-index">${String(i+1).padStart(2,'0')}</span><span class="go-icon" aria-hidden="true">↗</span></div>
   <div class="tile-copy"><small>${escapeHTML(p.kicker)}</small><strong>${escapeHTML(p.short)}</strong><span>${escapeHTML(p.hook)}</span></div>
  </a></article>`;
}
function renderIndex(){projectIndex.innerHTML=projects.map(projectCard).join('')}
function applyFilters(){
  let count=0;
  [...projectIndex.children].forEach((el,i)=>{
   el.hidden=activeCompany!=='all'&&!projects[i].filters.includes(activeCompany);
   if(!el.hidden) count++;
  });
  for (const btn of companyFilters.children){
   const on=activeCompany===btn.dataset.company;
   btn.classList.toggle('is-active',on);btn.setAttribute('aria-pressed',String(on));
  }
  projectIndex.classList.toggle('shortlist',activeCompany==='selected');
  projectCount.textContent=count+' of '+projects.length;
  layoutProjectCards();
}
function layoutProjectCards(){
 const cards=[...projectIndex.children].filter(c=>!c.hidden);
 const phone=matchMedia('(max-width:640px)').matches;
 const unit=(projectIndex.clientWidth-2*parseFloat(getComputedStyle(projectIndex).columnGap))/3;
 projectIndex.style.setProperty('--tile-unit',unit+'px');
 let rest=cards.slice();
 const plan=[];
 if(!phone&&activeCompany!=='selected'){
  if(rest[0]?.dataset.project==='18'&&rest.length>=3&&!rest.slice(1,3).some(c=>c.dataset.project==='19')){
    plan.push([2,2],[1,1],[1,1]);rest.splice(0,3);
  }
  while(rest.length){
   if(rest.length===1){plan.push(rest[0].dataset.project==='19'?[2,1]:[1,1]);break}
   if(rest.length===3&&rest.every(c=>c.dataset.project!=='19')){plan.push([1,1],[1,1],[1,1]);break}
   let leftWide=rest[0].dataset.project==='19'||(rest[1].dataset.project!=='19'&&plan.length%4!==3);
   plan.push(leftWide?[2,1]:[1,1],leftWide?[1,1]:[2,1]);rest.splice(0,2);
  }
 }
 cards.forEach((card,i)=>{
  const [w,h]=plan[i]||[1,1];card.style.setProperty('--tile-width',w);card.style.setProperty('--tile-height',h);
  card.classList.toggle('is-wide',w===2);card.classList.toggle('is-featured',h===2);
 });
}
new ResizeObserver(layoutProjectCards).observe(projectIndex);

function isImage(media) {
  return !!media?.src && media.type === 'image' && !media.src.includes('/preview');
}

function buildMedia(project, items) {
  return items.map(media => {
    const index = lightboxImages.findIndex(image => image.src === media.src);
    const alt = lightboxImages[index].alt;
    const ratio = Number(media.ratio) || 16/9;
    return `<figure class="case-media" data-ratio="${ratio}">
      <button type="button" data-lightbox-index="${index}" aria-label="Enlarge image ${index+1} · ${escapeHTML(alt)}">
        <img src="${escapeHTML(media.src)}" alt="${escapeHTML(alt)}" style="aspect-ratio:auto ${ratio}" loading="${index ? 'lazy' : 'eager'}">
      </button>
    </figure>`;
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
  const h = escapeHTML;
  const images = project.media.filter(isImage);
  const feature = project.carousel ? null : images.find(m => m.src === project.tile) || images[0];
  const gallery = images.filter(m => m !== feature);
  lightboxImages = (feature ? [feature, ...gallery] : gallery).map((m, i) => ({
    src: m.src, alt: m.alt || m.caption || `${project.short} · image ${i+1}`
  }));

  const actions = [...(project.links || []), ...(project.videoLinks || [])];
  const links = actions.map((link, i) =>
    `<a class="pill-button${!i && !project.prototype ? ' pill-primary' : ''}" href="${h(link.url)}" target="_blank" rel="noopener noreferrer">${h(link.label)}</a>`
  ).join('');
  const tryButton = project.prototype ? '<button class="pill-button pill-primary" id="tryCamera" type="button">Try the prototype ↓</button>' : '';

  const featuredArt = project.carousel
    ? buildCarousel(project.carousel, lightboxImages)
    : buildMedia(project, [feature]);
  const secondSection = project.prototype ? buildPrototype(project) :
    `<h3 id="galleryTitle">Gallery</h3><div class="case-gallery">${buildMedia(project, gallery)}</div>`;

  panelContent.innerHTML = `<article class="edition-case${project.prototype ? ' has-prototype' : ''}">
    <header class="case-top case-container">
      <div class="case-copy">
        <p class="discipline">${h(project.context || project.company)}</p>
        <h2 id="panelTitle">${h(project.headingTitle || project.title)}${project.subtitle ? '<span class="case-subtitle">'+h(project.subtitle)+'</span>' : ''}</h2>
        <p class="byline">${h(project.role)}</p>
        ${project.narrative.map(t=>'<p class="case-description">'+h(t)+'</p>').join('')}
        ${tryButton || links ? '<div class="case-links">'+tryButton+links+'</div>' : ''}
      </div>
      <div class="case-feature">${featuredArt}</div>
    </header>
    <section class="project-gallery" aria-labelledby="${project.prototype ? 'prototypeTitle' : 'galleryTitle'}" data-wave-fill="night" data-wave-edges="top">
      <div class="case-body case-container">${secondSection}</div>
    </section>
  </article>`;

  const tryIt = panelContent.querySelector('#tryCamera');
  if (tryIt) tryIt.onclick = () => panelContent.querySelector('#prototypeTitle').scrollIntoView({block:'start'});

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

function closeProject(skipHistory = false) {
  if(!projectPanel.classList.contains("is-open"))return;
  if (lightbox.classList.contains('is-open')) closeLightbox();
  disposeGallery();
  selectCarouselImage = null;
  panelContent.replaceChildren();
  projectPanel.classList.remove('is-open');
  projectPanel.setAttribute('aria-hidden', 'true');
  document.body.classList.remove('panel-open');
  projectPanel.inert = true;
  pageRegions.forEach(region => { region.inert = false; });
  if (skipHistory!==true) {
    if(history.state?.caseLink===location.hash)history.back();
    else {history.replaceState(null,'','#projects');document.title='Florian Legros · Game & Level Designer';}
  }
  if(returnFocus?.isConnected) returnFocus.focus({preventScroll:true});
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

function getCase(hash){return projects.find(item=>'#'+item.slug===hash)}
function navigateCase(project,trigger){
  if(projectPanel.classList.contains('is-open'))closeProject(true);
  openProject(project,trigger);
  projectPanel.dataset.current=project.slug;
  document.title=project.short+' · Florian Legros';
}
document.addEventListener('click',ev=>{
 const a=ev.target.closest('a[href^="#"]');
 if(!a||ev.defaultPrevented||ev.ctrlKey||ev.altKey||ev.metaKey||ev.shiftKey||ev.button!==0)return;
 const hash=a.getAttribute('href'),project=getCase(hash);if(!project)return;
 ev.preventDefault();
 if(projectPanel.classList.contains('is-open')){
   const origin=returnFocus;
   history.replaceState(history.state?.caseLink?{caseLink:hash}:null,'',hash);
   navigateCase(project,origin);
 }else{
   history.pushState({caseLink:hash},'',hash);navigateCase(project,a);
 }
});
function openLinkedProject(){
 const p=getCase(location.hash);
 if(!p){
  if(projectPanel.classList.contains('is-open'))closeProject(true);
  document.title='Florian Legros · Game & Level Designer';
  return;
 }
 if(projectPanel.classList.contains('is-open')&&projectPanel.dataset.current===p.slug)return;
 const a=projectIndex.querySelector('[data-project-id="'+p.id+'"]');
 if(a.closest('[hidden]')){activeCompany='all';applyFilters()}
 a.scrollIntoView({block:'center',behavior:'instant'});
 navigateCase(p,a);
}
window.addEventListener('hashchange',openLinkedProject);
openLinkedProject();
