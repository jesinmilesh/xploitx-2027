// The grid is the single source of photos, captions and edition counts.
(() => {
  'use strict';
  const byId = id => document.getElementById(id);
  const grid = byId('gallery-dynamic-grid');
  const photos = Array.from(grid.querySelectorAll('.archive-photo'));
  const filters = Array.from(document.querySelectorAll('.archive-filters button'));
  const viewer = byId('swiss-lightbox');
  const stage = viewer.querySelector('.viewer-stage');
  const picture = byId('lightbox-img');
  const play = byId('viewer-play');
  const fullscreen = byId('viewer-fullscreen');
  let selection = photos;
  let position = 0;
  let timer;
  let touch;
  let viewerFullscreen = false;

  function album(name) {
    return name === 'all' ? photos : photos.filter(photo => photo.dataset.album === name);
  }
  byId('archive-total').textContent = photos.length;
  for (const filter of filters) {
    const edition = filter.dataset.edition;
    filter.querySelector('span').textContent = album(edition).length;
    filter.addEventListener('click', () => {
      selection = album(edition);
      grid.dataset.edition = edition;
      for (const photo of photos) photo.hidden = !selection.includes(photo);
      for (const button of filters) button.setAttribute('aria-pressed', String(button === filter));
      byId('archive-status').textContent = selection.length + ' photos shown';
    });
  }

  function display(index) {
    position = (index + selection.length) % selection.length;
    const photo = selection[position];
    const img = photo.querySelector('img');
    picture.alt = img.alt;
    picture.src = img.src;
    byId('viewer-edition').textContent = photo.querySelector('.photo-edition').textContent;
    byId('lightbox-counter').textContent = (position + 1) + ' / ' + selection.length;
    byId('lightbox-title').textContent = photo.querySelector('.photo-title').textContent;
    byId('lightbox-sub').textContent = photo.dataset.sub;
    viewer.style.setProperty('--seen', (position + 1) / selection.length);
  }

  function playback(enabled) {
    clearInterval(timer);
    timer = enabled ? setInterval(() => display(position + 1), 5000) : null;
    play.setAttribute('aria-pressed', String(enabled));
    play.setAttribute('aria-label', enabled ? 'Pause slideshow' : 'Play slideshow');
    play.firstElementChild.className = enabled ? 'fas fa-pause' : 'fas fa-play';
    viewer.querySelector('.viewer-caption').setAttribute('aria-live', enabled ? 'off' : 'polite');
  }
  function move(index) {
    playback(false);
    display(index);
  }
  window.openGalleryPhoto = (photo, autoplay = false) => {
    if (!selection.includes(photo)) return;
    display(selection.indexOf(photo));
    viewer.showModal();
    viewer.classList.add('active');
    playback(autoplay);
  };
  byId('archive-play').addEventListener('click', () => window.openGalleryPhoto(selection[0], true));
  byId('viewer-prev').addEventListener('click', () => move(position - 1));
  byId('viewer-next').addEventListener('click', () => move(position + 1));
  byId('lightbox-close').addEventListener('click', () => viewer.close());
  play.addEventListener('click', () => playback(!timer));
  viewer.addEventListener('close', () => {
    playback(false);
    viewer.classList.remove('active');
    picture.removeAttribute('src');
    if (viewerFullscreen && document.fullscreenElement === document.documentElement) {
      document.exitFullscreen().catch(() => {});
    }
    viewerFullscreen = false;
  });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && viewer.open) playback(false);
  });

  // Native modal focus management and Escape are provided by the dialog element.
  viewer.addEventListener('keydown', event => {
    if (event.altKey || event.ctrlKey || event.metaKey) return;
    switch (event.key) {
      case 'ArrowLeft': move(position - 1); break;
      case 'ArrowRight': move(position + 1); break;
      case 'Home': move(0); break;
      case 'End': move(selection.length - 1); break;
      default: return;
    }
    event.preventDefault();
  });
  stage.addEventListener('click', event => {
    if (event.target === stage) viewer.close();
  });
  stage.addEventListener('touchstart', event => {
    touch = event.touches.length === 1 ? event.touches[0] : null;
  }, {passive: true});
  stage.addEventListener('touchend', event => {
    if (!touch || event.touches.length) return;
    const dx = event.changedTouches[0].clientX - touch.clientX;
    const dy = event.changedTouches[0].clientY - touch.clientY;
    touch = null;
    if (Math.abs(dx) > 48 && Math.abs(dx) > 1.5 * Math.abs(dy)) move(position + (dx < 0 ? 1 : -1));
  }, {passive: true});

  // Browsers disallow requesting fullscreen on a dialog itself.
  fullscreen.hidden = !document.fullscreenEnabled;
  fullscreen.addEventListener('click', async () => {
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      else {
        await document.documentElement.requestFullscreen();
        viewerFullscreen = true;
      }
    } catch {
      // Some embedded previews only support the full-window dialog.
      fullscreen.hidden = true;
    }
  });
  document.addEventListener('fullscreenchange', () => {
    const expanded = Boolean(document.fullscreenElement);
    if (!expanded) viewerFullscreen = false;
    fullscreen.setAttribute('aria-label', expanded ? 'Exit fullscreen' : 'Enter fullscreen');
    fullscreen.firstElementChild.className = expanded ? 'fas fa-compress' : 'fas fa-expand';
  });
})();
