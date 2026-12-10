/* Portfolio page: renders project cards from project_configuration.json,
   with an auto-advancing image carousel and a full-screen lightbox. */
(function () {
  var GRADIENTS = [
    ['#4f46e5', '#0891b2'], ['#059669', '#14b8a6'], ['#d97706', '#f59e0b'],
    ['#7c3aed', '#db2777'], ['#0891b2', '#2563eb'], ['#dc2626', '#ea580c']
  ];
  var gradientMap = {};
  var gradientCursor = 0;
  var projectImagesMap = {}; // id -> { name, images[] }

  function gradientFor(id) {
    if (!gradientMap[id]) { gradientMap[id] = GRADIENTS[gradientCursor++ % GRADIENTS.length]; }
    return gradientMap[id];
  }

  function escapeHtml(str) {
    return String(str == null ? '' : str).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }


  /* Credentials: use "credentials": [{ "role", "username", "password" }, ...].
     The older single "creds": "UserName :: x |||| Password :: y" string still works. */
  function getCredentials(project) {
    if (Array.isArray(project.credentials)) return project.credentials;
    var m = typeof project.creds === 'string' &&
      project.creds.match(/user\s*name\s*::\s*(.+?)\s*\|+\s*password\s*::\s*(.+)$/i);
    return m ? [{ role: 'Demo login', username: m[1].trim(), password: m[2].trim() }] : [];
  }

  function copyBtn(value, label) {
    return '<button type="button" class="cred-copy" data-copy="' + escapeHtml(value) +
      '" aria-label="Copy ' + label + '" title="Copy ' + label + '"><i class="far fa-copy"></i></button>';
  }

  function buildCredentials(project) {
    var creds = getCredentials(project);
    var html = '';
    if (creds.length) {
      html += '<div class="cred-block"><div class="cred-title"><i class="fas fa-key"></i> ' +
        (creds.length > 1 ? 'Demo logins' : 'Demo login') + '</div>' +
        creds.map(function (c) {
          return '<div class="cred-row">' +
            (c.role ? '<span class="cred-role">' + escapeHtml(c.role) + '</span>' : '') +
            '<div class="cred-field"><small>Username</small><code>' + escapeHtml(c.username) + '</code>' + copyBtn(c.username, 'username') + '</div>' +
            '<div class="cred-field"><small>Password</small><code>' + escapeHtml(c.password) + '</code>' + copyBtn(c.password, 'password') + '</div>' +
            '</div>';
        }).join('') + '</div>';
    }
    if (Array.isArray(project.hints) && project.hints.length) {
      html += '<div class="cred-block"><div class="cred-title"><i class="fas fa-lightbulb"></i> ' +
        escapeHtml(project.hintsTitle || 'Hints') + '</div><div class="chips">' +
        project.hints.map(function (h) { return '<span class="chip">' + escapeHtml(h) + '</span>'; }).join('') +
        '</div></div>';
    }
    return html;
  }

  document.addEventListener('click', function (e) {
    var btn = e.target.closest('.cred-copy');
    if (!btn) return;
    var text = btn.getAttribute('data-copy');
    var done = function () {
      var icon = btn.querySelector('i');
      icon.className = 'fas fa-check';
      btn.classList.add('copied');
      setTimeout(function () { icon.className = 'far fa-copy'; btn.classList.remove('copied'); }, 1400);
    };
    if (navigator.clipboard && window.isSecureContext) {
      navigator.clipboard.writeText(text).then(done);
    } else {
      var ta = document.createElement('textarea');
      ta.value = text; ta.style.position = 'fixed'; ta.style.opacity = '0';
      document.body.appendChild(ta); ta.select();
      try { document.execCommand('copy'); done(); } catch (err) {}
      document.body.removeChild(ta);
    }
  });

  function buildCard(project) {
    var grad = gradientFor(project.id);
    var gradCss = 'linear-gradient(135deg, ' + grad[0] + ', ' + grad[1] + ')';
    var images = Array.isArray(project.images) ? project.images : [];
    var hasImages = images.length > 0;
    var name = escapeHtml(project.name);

    if (hasImages) { projectImagesMap[project.id] = { name: project.name, images: images }; }

    var imagesHtml = images.map(function (src, i) {
      return '<img class="project-carousel-img' + (i === 0 ? ' is-active' : '') + '" data-idx="' + i + '" src="' +
        escapeHtml(src) + '" alt="' + name + '" loading="lazy" ' +
        'onerror="this.onerror=null; this.style.display=\'none\';">';
    }).join('');

    var dotsHtml = images.length > 8
      ? '<div class="project-carousel-count"><span class="cur">1</span> / ' + images.length + '</div>'
      : images.length > 1
      ? '<div class="project-carousel-dots">' + images.map(function (_, i) {
          return '<span class="project-carousel-dot' + (i === 0 ? ' active' : '') + '" data-idx="' + i + '"></span>';
        }).join('') + '</div>'
      : '';

    var arrowsHtml = images.length > 1
      ? '<button type="button" class="project-carousel-arrow prev" aria-label="Previous image"><i class="fas fa-chevron-left"></i></button>' +
        '<button type="button" class="project-carousel-arrow next" aria-label="Next image"><i class="fas fa-chevron-right"></i></button>'
      : '';

    var expandHintHtml = hasImages ? '<span class="project-expand-hint"><i class="fas fa-expand"></i></span>' : '';

    var fallbackHtml = hasImages ? '' :
      '<div class="project-thumb-fallback" style="background:' + gradCss + ';">' +
      escapeHtml(project.imageFallback || project.name) + '</div>';

    var tagsHtml = (project.technologies || []).map(function (t) {
      return '<span class="project-tag">' + escapeHtml(t) + '</span>';
    }).join('');

    var linksArr = project.links || [];
    var linksBlock = linksArr.length
      ? '<div class="mt-3 d-flex flex-wrap gap-2">' + linksArr.map(function (link) {
          return '<a class="btn btn-sm btn-outline-info" href="' + escapeHtml(link.url) +
            '" target="_blank" rel="noopener noreferrer">' + escapeHtml(link.label) + '</a>';
        }).join('') + '</div>'
      : '';

    return '<div class="col-lg-6" data-aos="fade-up">' +
      '<div class="card">' +
      '<div class="project-carousel-wrap" data-project-id="' + escapeHtml(project.id) + '"' +
      (hasImages ? '' : ' style="cursor:default"') + '>' +
      imagesHtml + fallbackHtml + dotsHtml + arrowsHtml + expandHintHtml +
      '</div>' +
      '<div class="card-body">' +
      '<div class="d-flex justify-content-between align-items-start gap-2 mb-2">' +
      '<h3 class="card-title mb-0">' + name + '</h3>' +
      '<span class="badge bg-info">' + escapeHtml(project.category) + '</span>' +
      '</div>' +
      '<p class="card-text mb-3">' + escapeHtml(project.summary) + '</p>' +
      buildCredentials(project) +
      '<div class="project-tags mb-0">' + tagsHtml + '</div>' +
      linksBlock +
      '</div></div></div>';
  }

  function setupCardCarousels() {
    document.querySelectorAll('.project-carousel-wrap').forEach(function (wrap) {
      var imgs = wrap.querySelectorAll('.project-carousel-img');
      var projectId = wrap.getAttribute('data-project-id');
      var current = 0;

      if (imgs.length) {
        wrap.addEventListener('click', function (event) {
          if (event.target.closest('.project-carousel-arrow, .project-carousel-dot')) return;
          openLightbox(projectId, current);
        });
      }
      if (imgs.length <= 1) return;

      var dots = wrap.querySelectorAll('.project-carousel-dot');
      var counter = wrap.querySelector('.project-carousel-count .cur');
      var timer = null;

      function goTo(idx) {
        current = (idx + imgs.length) % imgs.length;
        imgs.forEach(function (img, i) { img.classList.toggle('is-active', i === current); });
        dots.forEach(function (dot, i) { dot.classList.toggle('active', i === current); });
        if (counter) counter.textContent = current + 1;
      }
      function stop() { if (timer) { clearInterval(timer); timer = null; } }
      function start() { stop(); timer = setInterval(function () { goTo(current + 1); }, 3500); }

      dots.forEach(function (dot) {
        dot.addEventListener('click', function (e) {
          e.stopPropagation(); goTo(parseInt(dot.getAttribute('data-idx'), 10)); start();
        });
      });
      wrap.querySelector('.project-carousel-arrow.prev').addEventListener('click', function (e) { e.stopPropagation(); goTo(current - 1); start(); });
      wrap.querySelector('.project-carousel-arrow.next').addEventListener('click', function (e) { e.stopPropagation(); goTo(current + 1); start(); });
      wrap.addEventListener('mouseenter', stop);
      wrap.addEventListener('mouseleave', start);

      // Only animate while on screen (saves battery on mobile)
      if ('IntersectionObserver' in window) {
        new IntersectionObserver(function (entries) {
          entries[0].isIntersecting ? start() : stop();
        }, { threshold: 0.2 }).observe(wrap);
      } else { start(); }
    });
  }

  /* ===== Lightbox ===== */
  var lightboxState = { projectId: null, index: 0 };
  var lightboxEl = null;

  function ensureLightbox() {
    if (lightboxEl) return lightboxEl;
    var el = document.createElement('div');
    el.className = 'lightbox-overlay';
    el.setAttribute('role', 'dialog');
    el.setAttribute('aria-modal', 'true');
    el.innerHTML =
      '<div class="lightbox-content">' +
      '<div class="lightbox-stage">' +
      '<button type="button" class="lightbox-arrow prev" aria-label="Previous image"><i class="fas fa-chevron-left"></i></button>' +
      '<img class="lightbox-img" src="" alt="">' +
      '<button type="button" class="lightbox-arrow next" aria-label="Next image"><i class="fas fa-chevron-right"></i></button>' +
      '<button type="button" class="lightbox-close" aria-label="Close"><i class="fas fa-times"></i></button>' +
      '</div>' +
      '<div class="lightbox-caption"><div class="lightbox-title"></div><div class="lightbox-counter"></div></div>' +
      '<div class="lightbox-dots"></div>' +
      '</div>';
    document.body.appendChild(el);
    lightboxEl = el;

    el.querySelector('.lightbox-close').addEventListener('click', closeLightbox);
    el.querySelector('.lightbox-arrow.prev').addEventListener('click', function (e) { e.stopPropagation(); lightboxStep(-1); });
    el.querySelector('.lightbox-arrow.next').addEventListener('click', function (e) { e.stopPropagation(); lightboxStep(1); });
    el.addEventListener('click', function (e) { if (e.target === el || e.target.classList.contains('lightbox-content')) closeLightbox(); });

    document.addEventListener('keydown', function (e) {
      if (!el.classList.contains('show')) return;
      if (e.key === 'Escape') closeLightbox();
      if (e.key === 'ArrowLeft') lightboxStep(-1);
      if (e.key === 'ArrowRight') lightboxStep(1);
    });

    // swipe on touch devices
    var startX = null;
    el.addEventListener('touchstart', function (e) { startX = e.touches[0].clientX; }, { passive: true });
    el.addEventListener('touchend', function (e) {
      if (startX === null) return;
      var dx = e.changedTouches[0].clientX - startX;
      if (Math.abs(dx) > 50) lightboxStep(dx < 0 ? 1 : -1);
      startX = null;
    }, { passive: true });

    return el;
  }

  function renderLightboxFrame() {
    var data = projectImagesMap[lightboxState.projectId];
    if (!data) return;
    var el = ensureLightbox();
    var multi = data.images.length > 1;
    var img = el.querySelector('.lightbox-img');
    img.src = data.images[lightboxState.index];
    img.alt = data.name;
    el.querySelector('.lightbox-title').textContent = data.name;
    el.querySelector('.lightbox-counter').textContent = (lightboxState.index + 1) + ' / ' + data.images.length;
    el.querySelector('.lightbox-arrow.prev').style.display = multi ? 'flex' : 'none';
    el.querySelector('.lightbox-arrow.next').style.display = multi ? 'flex' : 'none';

    var dotsWrap = el.querySelector('.lightbox-dots');
    dotsWrap.innerHTML = multi ? data.images.map(function (_, i) {
      return '<span class="lightbox-dot' + (i === lightboxState.index ? ' active' : '') + '" data-idx="' + i + '"></span>';
    }).join('') : '';
    Array.prototype.forEach.call(dotsWrap.querySelectorAll('.lightbox-dot'), function (dot) {
      dot.addEventListener('click', function (e) {
        e.stopPropagation();
        lightboxState.index = parseInt(dot.getAttribute('data-idx'), 10);
        renderLightboxFrame();
      });
    });
  }

  function openLightbox(projectId, startIndex) {
    var data = projectImagesMap[projectId];
    if (!data || !data.images.length) return;
    lightboxState.projectId = projectId;
    lightboxState.index = ((startIndex || 0) + data.images.length) % data.images.length;
    var el = ensureLightbox();
    renderLightboxFrame();
    el.classList.add('show');
    document.body.classList.add('lightbox-open');
  }
  function closeLightbox() {
    if (!lightboxEl) return;
    lightboxEl.classList.remove('show');
    document.body.classList.remove('lightbox-open');
  }
  function lightboxStep(delta) {
    var data = projectImagesMap[lightboxState.projectId];
    if (!data || data.images.length <= 1) return;
    lightboxState.index = (lightboxState.index + delta + data.images.length) % data.images.length;
    renderLightboxFrame();
  }

  function renderProjects(projects) {
    var grid = document.getElementById('projectsGrid');
    grid.innerHTML = projects.map(buildCard).join('');
    setupCardCarousels();
    if (window.AOS && AOS.refresh) AOS.refresh();
  }

  fetch('project_configuration.json')
    .then(function (res) { return res.json(); })
    .then(function (data) { renderProjects(data.projects || []); })
    .catch(function (err) {
      document.getElementById('projectsGrid').innerHTML = '<p class="text-muted">Unable to load projects right now.</p>';
      console.error('Failed to load project_configuration.json:', err);
    });
})();
