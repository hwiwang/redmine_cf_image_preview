(function () {
  'use strict';

  var overlay = null;
  var imgEl = null;
  var titleEl = null;
  var downloadEl = null;

  function ensureOverlay() {
    if (overlay) {
      return;
    }

    overlay = document.createElement('div');
    overlay.className = 'cf-lightbox-overlay';
    overlay.hidden = true;
    overlay.setAttribute('role', 'dialog');
    overlay.setAttribute('aria-modal', 'true');

    var toolbar = document.createElement('div');
    toolbar.className = 'cf-lightbox-toolbar';

    downloadEl = document.createElement('a');
    downloadEl.className = 'cf-lightbox-btn';
    downloadEl.textContent = 'Download';
    downloadEl.setAttribute('download', '');

    var closeBtn = document.createElement('button');
    closeBtn.type = 'button';
    closeBtn.className = 'cf-lightbox-btn';
    closeBtn.textContent = '×';
    closeBtn.setAttribute('aria-label', 'Close');
    closeBtn.addEventListener('click', closeLightbox);

    toolbar.appendChild(downloadEl);
    toolbar.appendChild(closeBtn);

    imgEl = document.createElement('img');
    imgEl.className = 'cf-lightbox-img';
    imgEl.alt = '';

    titleEl = document.createElement('div');
    titleEl.className = 'cf-lightbox-title';

    overlay.appendChild(toolbar);
    overlay.appendChild(imgEl);
    overlay.appendChild(titleEl);

    overlay.addEventListener('click', function (event) {
      if (event.target === overlay) {
        closeLightbox();
      }
    });

    document.body.appendChild(overlay);
  }

  function openLightbox(src, filename) {
    ensureOverlay();
    imgEl.src = src;
    imgEl.alt = filename || '';
    titleEl.textContent = filename || '';
    downloadEl.href = src;
    if (filename) {
      downloadEl.setAttribute('download', filename);
    }
    overlay.hidden = false;
  }

  function closeLightbox() {
    if (!overlay || overlay.hidden) {
      return;
    }
    overlay.hidden = true;
    imgEl.removeAttribute('src');
  }

  document.addEventListener('click', function (event) {
    var link = event.target.closest('a.cf-image-preview-link[data-cf-lightbox="1"]');
    if (!link) {
      return;
    }
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0) {
      return;
    }

    var fullSrc = link.getAttribute('data-full-src');
    if (!fullSrc) {
      return;
    }

    event.preventDefault();
    openLightbox(fullSrc, link.getAttribute('data-filename') || link.getAttribute('title') || '');
  });

  document.addEventListener('keydown', function (event) {
    if (event.key === 'Escape') {
      closeLightbox();
    }
  });
})();
