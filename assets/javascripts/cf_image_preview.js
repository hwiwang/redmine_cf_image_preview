(function () {
  'use strict';

  var scriptEl =
    document.currentScript ||
    document.querySelector('script[src*="cf_image_preview"]');
  var metaEl = document.querySelector('meta[name="redmine-cf-image-preview"]');

  function resolveFlag(attrName, defaultValue) {
    if (metaEl && metaEl.hasAttribute(attrName)) {
      return metaEl.getAttribute(attrName) !== '0';
    }
    if (scriptEl && scriptEl.hasAttribute(attrName)) {
      return scriptEl.getAttribute(attrName) !== '0';
    }
    if (metaEl && typeof metaEl.content === 'string') {
      var parts = metaEl.content.split(':');
      var idx = attrName === 'data-cf-lightbox' ? 0 : 1;
      if (parts[idx] === '0' || parts[idx] === '1') {
        return parts[idx] === '1';
      }
    }
    return defaultValue;
  }

  var cfLightboxEnabled = resolveFlag('data-cf-lightbox', true);
  var attachmentLightboxEnabled = resolveFlag('data-attachment-lightbox', true);

  var IMAGE_EXT_RE = /\.(jpe?g|jpe|jfif|png|gif|bmp|webp|avif|svg|ico|tiff?|heic|heif)$/i;
  var PDF_EXT_RE = /\.pdf$/i;

  var overlay = null;
  var imgEl = null;
  var pdfEl = null;
  var fallbackEl = null;
  var fallbackTitleEl = null;
  var fallbackDescEl = null;
  var fallbackOpenEl = null;
  var fallbackDownloadEl = null;
  var titleEl = null;
  var counterEl = null;
  var openTabEl = null;
  var downloadEl = null;
  var prevBtn = null;
  var nextBtn = null;
  var pdfLoadTimer = null;
  var pdfRequestToken = 0;

  var galleryItems = [];
  var currentIndex = -1;

  function resolveAttachmentFullSrc(link) {
    var href = link.getAttribute('href');
    if (!href) {
      return null;
    }

    try {
      var url = new URL(href, window.location.origin);
      if (/\/attachments\/download\/\d+/.test(url.pathname)) {
        return url.href;
      }

      var match = url.pathname.match(/^(.*\/attachments\/)(\d+)(\/.*)?$/);
      if (match) {
        url.pathname = match[1] + 'download/' + match[2] + (match[3] || '');
        return url.href;
      }
    } catch (_err) {
      return null;
    }

    return null;
  }

  function detectMediaType(filename, src) {
    var pathname = '';
    try {
      pathname = decodeURIComponent(new URL(src, window.location.origin).pathname);
    } catch (_err) {
      pathname = src || '';
    }

    if (PDF_EXT_RE.test(filename || '') || PDF_EXT_RE.test(pathname)) {
      return 'pdf';
    }
    if (IMAGE_EXT_RE.test(filename || '') || IMAGE_EXT_RE.test(pathname)) {
      return 'image';
    }
    return null;
  }

  function extractItem(link) {
    if (!link) {
      return null;
    }

    if (cfLightboxEnabled && link.matches('a.cf-image-preview-link[data-cf-lightbox="1"]')) {
      var fullSrc = link.getAttribute('data-full-src');
      if (!fullSrc) {
        return null;
      }
      return {
        link: link,
        type: 'image',
        src: fullSrc,
        filename: link.getAttribute('data-filename') || link.getAttribute('title') || ''
      };
    }

    if (attachmentLightboxEnabled && link.matches('.attachments .thumbnails a') && link.querySelector('img')) {
      var attachmentSrc = resolveAttachmentFullSrc(link);
      if (!attachmentSrc) {
        return null;
      }
      var thumbImg = link.querySelector('img');
      var name = link.getAttribute('title') || (thumbImg && thumbImg.getAttribute('alt')) || '';
      if (!name) {
        try {
          var parts = new URL(attachmentSrc, window.location.origin).pathname.split('/');
          name = decodeURIComponent(parts[parts.length - 1] || '');
        } catch (_err) {
          name = '';
        }
      }

      var mediaType = detectMediaType(name, attachmentSrc);
      if (!mediaType) {
        return null;
      }

      return {
        link: link,
        type: mediaType,
        src: attachmentSrc,
        filename: name
      };
    }

    return null;
  }

  function collectGalleryItems() {
    var selectors = [];
    if (cfLightboxEnabled) {
      selectors.push('a.cf-image-preview-link[data-cf-lightbox="1"]');
    }
    if (attachmentLightboxEnabled) {
      selectors.push('.attachments .thumbnails a');
    }
    if (selectors.length === 0) {
      return [];
    }

    var links = document.querySelectorAll(selectors.join(', '));
    var items = [];
    for (var i = 0; i < links.length; i += 1) {
      var item = extractItem(links[i]);
      if (item) {
        items.push(item);
      }
    }
    return items;
  }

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

    counterEl = document.createElement('span');
    counterEl.className = 'cf-lightbox-counter';

    openTabEl = document.createElement('a');
    openTabEl.className = 'cf-lightbox-btn';
    openTabEl.textContent = 'Open';
    openTabEl.target = '_blank';
    openTabEl.rel = 'noopener noreferrer';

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

    toolbar.appendChild(counterEl);
    toolbar.appendChild(openTabEl);
    toolbar.appendChild(downloadEl);
    toolbar.appendChild(closeBtn);

    prevBtn = document.createElement('button');
    prevBtn.type = 'button';
    prevBtn.className = 'cf-lightbox-nav cf-lightbox-prev';
    prevBtn.textContent = '‹';
    prevBtn.setAttribute('aria-label', 'Previous');
    prevBtn.addEventListener('click', function () {
      stepGallery(-1);
    });

    nextBtn = document.createElement('button');
    nextBtn.type = 'button';
    nextBtn.className = 'cf-lightbox-nav cf-lightbox-next';
    nextBtn.textContent = '›';
    nextBtn.setAttribute('aria-label', 'Next');
    nextBtn.addEventListener('click', function () {
      stepGallery(1);
    });

    imgEl = document.createElement('img');
    imgEl.className = 'cf-lightbox-img';
    imgEl.alt = '';
    imgEl.hidden = true;

    pdfEl = document.createElement('iframe');
    pdfEl.className = 'cf-lightbox-pdf';
    pdfEl.title = 'PDF Preview';
    pdfEl.hidden = true;
    pdfEl.addEventListener('load', function () {
      handlePdfFrameLoad();
    });
    pdfEl.addEventListener('error', function () {
      showPdfFallback('浏览器或安全策略阻止了内嵌 PDF 预览，请使用下方按钮打开或下载原文件。');
    });

    fallbackEl = document.createElement('div');
    fallbackEl.className = 'cf-lightbox-fallback';
    fallbackEl.hidden = true;

    fallbackTitleEl = document.createElement('div');
    fallbackTitleEl.className = 'cf-lightbox-fallback-title';
    fallbackTitleEl.textContent = '无法在弹窗内预览该 PDF';

    fallbackDescEl = document.createElement('p');
    fallbackDescEl.className = 'cf-lightbox-fallback-desc';

    var fallbackActions = document.createElement('div');
    fallbackActions.className = 'cf-lightbox-fallback-actions';

    fallbackOpenEl = document.createElement('a');
    fallbackOpenEl.className = 'cf-lightbox-btn cf-lightbox-btn-primary';
    fallbackOpenEl.textContent = '新标签页打开';
    fallbackOpenEl.target = '_blank';
    fallbackOpenEl.rel = 'noopener noreferrer';

    fallbackDownloadEl = document.createElement('a');
    fallbackDownloadEl.className = 'cf-lightbox-btn';
    fallbackDownloadEl.textContent = '下载 PDF';
    fallbackDownloadEl.setAttribute('download', '');

    fallbackActions.appendChild(fallbackOpenEl);
    fallbackActions.appendChild(fallbackDownloadEl);

    fallbackEl.appendChild(fallbackTitleEl);
    fallbackEl.appendChild(fallbackDescEl);
    fallbackEl.appendChild(fallbackActions);

    titleEl = document.createElement('div');
    titleEl.className = 'cf-lightbox-title';

    overlay.appendChild(toolbar);
    overlay.appendChild(prevBtn);
    overlay.appendChild(imgEl);
    overlay.appendChild(pdfEl);
    overlay.appendChild(fallbackEl);
    overlay.appendChild(nextBtn);
    overlay.appendChild(titleEl);

    overlay.addEventListener('click', function (event) {
      if (event.target === overlay) {
        closeLightbox();
      }
    });

    document.body.appendChild(overlay);
  }

  function clearPdfTimer() {
    if (pdfLoadTimer) {
      window.clearTimeout(pdfLoadTimer);
      pdfLoadTimer = null;
    }
  }

  function showPdfFallback(message) {
    clearPdfTimer();
    if (!fallbackEl) {
      return;
    }
    fallbackDescEl.textContent =
      message || '可能是 CSP / X-Frame-Options 限制或下载超时，请直接在新标签页打开或下载。';
    fallbackEl.hidden = false;
  }

  function handlePdfFrameLoad() {
    clearPdfTimer();
    if (!pdfEl || pdfEl.hidden || !pdfEl.getAttribute('src')) {
      return;
    }
    try {
      var doc = pdfEl.contentDocument;
      if (doc && doc.body && doc.body.childElementCount === 0 && !doc.body.textContent.trim()) {
        showPdfFallback('PDF 内嵌视图返回空内容，可能被安全策略拦截，请在新标签页打开或下载。');
      }
    } catch (_securityErr) {
      // 跨域或受限文档无法读取 contentDocument，交由浏览器原生查看器处理
    }
  }

  function renderCurrentItem() {
    var item = galleryItems[currentIndex];
    if (!item) {
      return;
    }

    clearPdfTimer();
    pdfRequestToken += 1;
    var activeToken = pdfRequestToken;

    if (fallbackEl) {
      fallbackEl.hidden = true;
    }

    if (item.type === 'pdf') {
      imgEl.hidden = true;
      imgEl.removeAttribute('src');
      pdfEl.hidden = false;
      pdfEl.src = item.src;
      pdfEl.title = item.filename || 'PDF Preview';
      pdfLoadTimer = window.setTimeout(function () {
        if (activeToken !== pdfRequestToken || !overlay || overlay.hidden || pdfEl.hidden) {
          return;
        }
        showPdfFallback('PDF 预览超时或被拦截，可点击下方按钮在新标签页打开或下载。');
      }, 6000);
    } else {
      pdfEl.hidden = true;
      pdfEl.removeAttribute('src');
      imgEl.hidden = false;
      imgEl.src = item.src;
      imgEl.alt = item.filename || '';
    }

    titleEl.textContent = item.filename || '';
    openTabEl.href = item.src;
    downloadEl.href = item.src;
    fallbackOpenEl.href = item.src;
    fallbackDownloadEl.href = item.src;
    if (item.filename) {
      downloadEl.setAttribute('download', item.filename);
      fallbackDownloadEl.setAttribute('download', item.filename);
    } else {
      downloadEl.setAttribute('download', '');
      fallbackDownloadEl.setAttribute('download', '');
    }

    var multi = galleryItems.length > 1;
    prevBtn.hidden = !multi;
    nextBtn.hidden = !multi;
    counterEl.hidden = !multi;
    if (multi) {
      counterEl.textContent = (currentIndex + 1) + ' / ' + galleryItems.length;
    }
  }

  function openLightboxForLink(link, fallbackItem) {
    ensureOverlay();
    galleryItems = collectGalleryItems();
    currentIndex = -1;

    for (var i = 0; i < galleryItems.length; i += 1) {
      if (galleryItems[i].link === link) {
        currentIndex = i;
        break;
      }
    }

    if (currentIndex === -1) {
      galleryItems = [fallbackItem];
      currentIndex = 0;
    }

    renderCurrentItem();
    overlay.hidden = false;
  }

  function stepGallery(delta) {
    if (!overlay || overlay.hidden || galleryItems.length <= 1) {
      return;
    }
    currentIndex = (currentIndex + delta + galleryItems.length) % galleryItems.length;
    renderCurrentItem();
  }

  function closeLightbox() {
    if (!overlay || overlay.hidden) {
      return;
    }
    clearPdfTimer();
    pdfRequestToken += 1;
    overlay.hidden = true;
    imgEl.hidden = true;
    imgEl.removeAttribute('src');
    pdfEl.hidden = true;
    pdfEl.removeAttribute('src');
    if (fallbackEl) {
      fallbackEl.hidden = true;
    }
    galleryItems = [];
    currentIndex = -1;
  }

  document.addEventListener('click', function (event) {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0) {
      return;
    }

    var target = event.target;
    if (!target || typeof target.closest !== 'function') {
      return;
    }

    var link =
      (cfLightboxEnabled && target.closest('a.cf-image-preview-link[data-cf-lightbox="1"]')) ||
      (attachmentLightboxEnabled && target.closest('.attachments .thumbnails a'));

    if (!link) {
      return;
    }

    var item = extractItem(link);
    if (!item) {
      return;
    }

    event.preventDefault();
    openLightboxForLink(link, item);
  });

  document.addEventListener('keydown', function (event) {
    if (!overlay || overlay.hidden) {
      return;
    }

    if (event.key === 'Escape') {
      closeLightbox();
    } else if (event.key === 'ArrowLeft') {
      event.preventDefault();
      stepGallery(-1);
    } else if (event.key === 'ArrowRight') {
      event.preventDefault();
      stepGallery(1);
    }
  });
})();
