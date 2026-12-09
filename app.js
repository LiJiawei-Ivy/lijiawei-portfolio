(() => {
  const data = window.PORTFOLIO;
  if (!data) return;
  const el = (tag, className, text) => { const node = document.createElement(tag); if(className) node.className = className; if(text !== undefined) node.textContent = text; return node; };
  // Only allow ordinary web, local file and email destinations.
  const safe = value => typeof value === 'string' && value.trim() && !/^(?:[a-z][a-z\d+.-]*:|\/\/)/i.test(value.trim()) ? value.trim() : /^https?:\/\//i.test(value || '') ? value : '';
  const root = document.querySelector('#collections');
  if (!root) return;
  const dialog = document.querySelector('#project-dialog');
  const content = document.querySelector('#dialog-content');
  let opener;
  const close = () => dialog.close();
  dialog.querySelector('.close-dialog').addEventListener('click', close);
  dialog.addEventListener('click', event => { if (event.target === dialog) { const r = dialog.getBoundingClientRect(); if(event.clientX < r.left || event.clientX > r.right || event.clientY < r.top || event.clientY > r.bottom) close(); } });
  dialog.addEventListener('close', () => { dialog.querySelector('audio')?.pause(); document.body.style.overflow = ''; opener?.focus(); });
  function renderReader(project, pages) {
    const heading = el('div', 'reader-heading');
    const title = el('h2', '', project.title);
    title.id = 'dialog-title';
    const tools = el('div', 'reader-tools');
    const count = el('span', 'reader-count', pages.length + ' pages');
    const minus = el('button', '', '−');
    const plus = el('button', '', '+');
    minus.type = plus.type = 'button';
    minus.setAttribute('aria-label', 'Zoom out');
    plus.setAttribute('aria-label', 'Zoom in');
    const zoomLabel = el('span', 'reader-zoom', '100%');
    zoomLabel.setAttribute('aria-live', 'polite');
    tools.append(count, minus, zoomLabel, plus);
    heading.append(title, tools);
    const viewport = el('div', 'reader-pages');
    viewport.tabIndex = 0;
    viewport.setAttribute('role', 'region');
    viewport.setAttribute('aria-label', 'Photo Story pages');
    const figures = pages.map((page, index) => {
      const figure = el('figure', 'reader-page');
      const image = el('img');
      image.src = safe(page.src);
      image.alt = 'Photo Story, page ' + (index + 1) + ' of ' + pages.length;
      image.width = page.width;
      image.height = page.height;
      image.loading = index === 0 ? 'eager' : 'lazy';
      figure.append(image);
      if (page.text) figure.append(el('p', 'visually-hidden', page.text));
      viewport.append(figure);
      return figure;
    });
    let zoom = 100;
    const updateZoom = () => {
      figures.forEach(figure => { figure.style.width = zoom + '%'; });
      zoomLabel.textContent = zoom + '%';
      minus.disabled = zoom <= 100;
      plus.disabled = zoom >= 200;
    };
    minus.addEventListener('click', () => { zoom = Math.max(100, zoom - 25); updateZoom(); });
    plus.addEventListener('click', () => { zoom = Math.min(200, zoom + 25); updateZoom(); });
    updateZoom();
    content.append(heading, viewport);
  }
  function preview(project, category, source) {
    opener = source;
    content.querySelector('audio')?.pause();
    content.replaceChildren();
    const pages = Array.isArray(project.pages) ? project.pages.filter(page => safe(page.src)) : [];
    dialog.className = pages.length ? 'reader-dialog' : '';
    if (pages.length) {
      renderReader(project, pages);
      document.body.style.overflow = 'hidden';
      dialog.showModal();
      return;
    }
    const cover = safe(project.cover);
    if(cover) { const image = el('img','dialog-image'); image.src=cover; image.alt=''; content.append(image); }
    const title = el('h2', '', project.title); title.id='dialog-title';
    content.append(el('p','eyebrow',category.title),title,el('p','',project.description));
    if(project.body) content.append(el('p','',project.body));
    const audioUrl = safe(project.audio);
    if (audioUrl) {
      const player = el('audio', 'audio-player');
      player.controls = true;
      player.preload = 'metadata';
      player.setAttribute('aria-label', 'Listen to ' + project.title);
      const audioSource = el('source');
      audioSource.src = audioUrl;
      audioSource.type = 'audio/mpeg';
      player.append(audioSource);
      const error = el('p', 'audio-error', 'Audio could not load. Please close this window and try again.');
      error.hidden = true;
      player.addEventListener('error', () => { error.hidden = false; });
      audioSource.addEventListener('error', () => { error.hidden = false; });
      content.append(player, error);
    } else {
      content.append(el('span','dialog-status','Work coming soon · 作品待上传'));
    }
    document.body.style.overflow='hidden'; dialog.showModal();
  }
  const rails=[];
  const alignRails=()=>{
    const tallest=Math.ceil(Math.max(0,...rails.flatMap(rail=>Array.from(rail.querySelectorAll('.card'),card=>card.getBoundingClientRect().height))));
    rails.forEach(rail=>{
      const style=getComputedStyle(rail);
      rail.style.minHeight=(tallest+parseFloat(style.paddingTop)+parseFloat(style.paddingBottom)+12)+'px';
    });
  };
  let railLayoutFrame;
  window.addEventListener('resize',()=>{
    cancelAnimationFrame(railLayoutFrame);
    railLayoutFrame=requestAnimationFrame(alignRails);
  });
  data.categories.forEach((category, categoryIndex) => {
    const section=el('section','collection '+category.id); section.id=category.id;
    const heading=el('div','section-heading'), text=el('div'), titleRow=el('div','section-title');
    const title=el('h2','',category.title); title.id=category.id+'-title';
    section.setAttribute('aria-labelledby',title.id);
    titleRow.append(title); text.append(titleRow);
    const controls=el('div','controls'), prev=el('button','','←'),next=el('button','','→');
    prev.type=next.type='button'; prev.setAttribute('aria-label','Previous '+category.title+' projects'); next.setAttribute('aria-label','Next '+category.title+' projects');
    controls.append(prev,next); heading.append(text,controls);
    const rail=el('div','rail'); rail.id=category.id+'-projects';rail.tabIndex=0;rail.setAttribute('role','region');rail.setAttribute('aria-label',category.title+' projects');
    prev.setAttribute('aria-controls',rail.id);next.setAttribute('aria-controls',rail.id);
    category.projects.forEach((project,index) => {
      const hasReader = Array.isArray(project.pages) && project.pages.some(page => safe(page.src));
      const destination=hasReader?'':safe(project.url), card=el(destination?'a':'button','card');
      if(destination) {card.href=destination;} else {card.type='button';card.setAttribute('aria-haspopup','dialog');card.addEventListener('click',()=>preview(project,category,card));}
      card.setAttribute('aria-label',project.title+(safe(project.audio)?' — listen to podcast':hasReader?' — read photo story':destination?' — view project':' — preview, work coming soon'));
      const cover=el('div','cover'),src=safe(project.cover);
      if(src) {const image=el('img');image.src=src;image.alt='';image.loading='lazy';if(project.coverPosition) image.style.objectPosition=project.coverPosition;if(project.coverFit==='contain'){image.style.objectFit='contain';cover.style.background='#171717';}image.addEventListener('error',()=>image.remove());cover.append(image);}
      else cover.append(el('span','placeholder-symbol',String(index+1).padStart(2,'0')));
      if(safe(project.audio)){const play=el('span','cover-arrow','▶\uFE0E');play.setAttribute('aria-hidden','true');cover.append(play);}
      const projectTitle=el('h3','',project.title);
      card.append(cover,projectTitle);
      if(project.description) card.append(el('p','',project.description));
      rail.append(card);
    });
    const update=()=>{prev.disabled=rail.scrollLeft<2;next.disabled=rail.scrollLeft+rail.clientWidth>=rail.scrollWidth-2;};
    const move=direction=>{const card=rail.querySelector('.card');const gap=parseFloat(getComputedStyle(rail).gap)||0;rail.scrollBy({left:direction*((card?.getBoundingClientRect().width||300)+gap),behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'});};
    prev.addEventListener('click',()=>move(-1));next.addEventListener('click',()=>move(1));
    rail.addEventListener('keydown',event=>{if(event.target===rail && ['ArrowLeft','ArrowRight'].includes(event.key)){event.preventDefault();move(event.key==='ArrowLeft'?-1:1);}});
    rail.addEventListener('scroll',update,{passive:true});window.addEventListener('resize',update);
    section.append(heading,rail);root.append(section);rails.push(rail);requestAnimationFrame(update);
  });
  requestAnimationFrame(alignRails);
})();
