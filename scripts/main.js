// Scroll animations
if (window.AOS) {
  AOS.init({ duration: 700, once: true, offset: 40, easing: 'ease-out-cubic' });
}

document.addEventListener('DOMContentLoaded', function () {
  var root = document.documentElement;
  var header = document.querySelector('.site-header');
  var navLinks = Array.prototype.slice.call(document.querySelectorAll('.site-nav .nav-link[href^="#"]'));
  var backToTop = document.getElementById('backToTop');
  var themeToggle = document.getElementById('themeToggle');
  var navToggle = document.getElementById('navToggle');
  var siteNav = document.getElementById('siteNav');

  /* ---------- Theme (dark by default, choice is remembered) ---------- */
  function updateThemeIcon(theme) {
    if (!themeToggle) return;
    var icon = themeToggle.querySelector('i');
    // show the icon of the theme you will switch TO
    icon.className = theme === 'dark' ? 'fas fa-sun' : 'fas fa-moon';
    themeToggle.setAttribute('aria-label', theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme');
    var meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', theme === 'dark' ? '#090d1a' : '#f3f5fb');
  }
  updateThemeIcon(root.getAttribute('data-theme') || 'dark');

  // While the visitor has not picked a theme themselves, follow the device setting live
  if (window.matchMedia) {
    var mq = window.matchMedia('(prefers-color-scheme: light)');
    var onSystemChange = function (e) {
      var saved = null;
      try { saved = localStorage.getItem('theme'); } catch (err) {}
      if (saved) return;
      var t = e.matches ? 'light' : 'dark';
      root.setAttribute('data-theme', t);
      updateThemeIcon(t);
    };
    if (mq.addEventListener) mq.addEventListener('change', onSystemChange);
    else if (mq.addListener) mq.addListener(onSystemChange);
  }

  /* ---------- Hero badge, stat chips and PDF link come from site_configuration.json ---------- */
  var heroBadge = document.getElementById('heroBadge');
  var heroStats = document.getElementById('heroStats');
  var pdfLink = document.getElementById('downloadPdf');
  var phTitle = document.getElementById('phTitle');
  if (heroBadge || heroStats || pdfLink || phTitle) {
    fetch('site_configuration.json')
      .then(function (r) { return r.json(); })
      .then(function (cfg) {
        var hero = cfg.hero || {};
        if (heroBadge && hero.badge) {
          if (hero.badge.show === false) heroBadge.style.display = 'none';
          else if (hero.badge.text) heroBadge.querySelector('.badge-text').textContent = hero.badge.text;
        }
        if (heroStats && Array.isArray(hero.stats)) {
          if (!hero.stats.length) { heroStats.style.display = 'none'; }
          else {
            heroStats.innerHTML = '';
            hero.stats.forEach(function (s) {
              var li = document.createElement('li');
              var b = document.createElement('b'); b.textContent = s.value;
              li.appendChild(b); li.appendChild(document.createTextNode(s.label));
              heroStats.appendChild(li);
            });
          }
        }
        if (pdfLink && cfg.resumePdf) pdfLink.setAttribute('href', cfg.resumePdf);
        var pr = cfg.print || {};                       // header of the printed / PDF resume
        if (phTitle && pr.title) phTitle.textContent = pr.title;
        var dobWrap = document.getElementById('phDobWrap');
        if (dobWrap) {
          if (pr.showDateOfBirth === false) dobWrap.style.display = 'none';
          else if (pr.dateOfBirth) document.getElementById('phDob').textContent = pr.dateOfBirth;
        }
      })
      .catch(function () { /* keep the built-in defaults from index.html */ });
  }

  if (themeToggle) {
    themeToggle.addEventListener('click', function () {
      var next = (root.getAttribute('data-theme') || 'dark') === 'dark' ? 'light' : 'dark';
      root.setAttribute('data-theme', next);
      try { localStorage.setItem('theme', next); } catch (e) {}
      updateThemeIcon(next);
    });
  }

  /* ---------- Mobile menu ---------- */
  function setMenu(open) {
    if (!siteNav || !navToggle) return;
    siteNav.classList.toggle('open', open);
    navToggle.setAttribute('aria-expanded', String(open));
    navToggle.querySelector('i').className = open ? 'fas fa-times' : 'fas fa-bars';
  }
  if (navToggle) {
    navToggle.addEventListener('click', function () { setMenu(!siteNav.classList.contains('open')); });
    siteNav.addEventListener('click', function (e) { if (e.target.closest('a')) setMenu(false); });
    document.addEventListener('click', function (e) {
      if (siteNav.classList.contains('open') && !e.target.closest('.header-inner')) setMenu(false);
    });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape') setMenu(false); });
    window.addEventListener('resize', function () { if (window.innerWidth >= 992) setMenu(false); });
  }

  /* ---------- Header shadow on scroll ---------- */
  if (header) {
    var toggleHeaderState = function () { header.classList.toggle('scrolled', window.scrollY > 10); };
    toggleHeaderState();
    window.addEventListener('scroll', toggleHeaderState, { passive: true });
  }

  /* ---------- Active nav link while scrolling ---------- */
  if (navLinks.length && 'IntersectionObserver' in window) {
    var sections = navLinks.map(function (link) {
      var s = document.querySelector(link.getAttribute('href'));
      return s && s.id ? s : null;
    }).filter(Boolean);

    var activateLink = function (id) {
      navLinks.forEach(function (link) {
        var on = link.getAttribute('href') === '#' + id;
        link.classList.toggle('active', on);
        if (on) link.setAttribute('aria-current', 'true'); else link.removeAttribute('aria-current');
      });
    };
    if (sections.length) {
      activateLink(sections[0].id);
      var observer = new IntersectionObserver(function (entries) {
        var visible = entries.filter(function (e) { return e.isIntersecting; })
          .sort(function (a, b) { return b.intersectionRatio - a.intersectionRatio; });
        if (visible.length) activateLink(visible[0].target.id);
      }, { rootMargin: '-45% 0px -50% 0px', threshold: [0.05, 0.2, 0.6] });
      sections.forEach(function (s) { observer.observe(s); });
    }
  }

  /* ---------- Back to top ---------- */
  if (backToTop) {
    var toggleBackToTop = function () { backToTop.classList.toggle('show', window.scrollY > 500); };
    toggleBackToTop();
    window.addEventListener('scroll', toggleBackToTop, { passive: true });
    backToTop.addEventListener('click', function (e) {
      e.preventDefault();
      window.scrollTo({ top: 0, behavior: 'smooth' });
    });
  }

  /* ---------- Contact form (Formspree, no page reload) ---------- */
  Array.prototype.forEach.call(document.querySelectorAll('form[action*="formspree"]'), function (form) {
    var status = document.createElement('div');
    status.className = 'form-status';
    status.setAttribute('role', 'status');
    form.appendChild(status);

    form.addEventListener('submit', function (event) {
      event.preventDefault();
      var trap = form.querySelector('[name="_gotcha"]');
      if (trap && trap.value) {            // a bot filled the hidden field: pretend success, send nothing
        status.textContent = 'Thanks! I will get back to you shortly.';
        status.className = 'form-status text-success';
        return;
      }
      status.textContent = 'Sending...';
      status.className = 'form-status';
      fetch(form.getAttribute('action'), {
        method: form.getAttribute('method') || 'POST',
        headers: { Accept: 'application/json' },
        body: new FormData(form)
      }).then(function (response) {
        if (response.ok) {
          status.textContent = 'Thanks! I will get back to you shortly.';
          status.className = 'form-status text-success';
          form.reset();
        } else {
          status.textContent = 'Oops, something went wrong. Please email me directly.';
          status.className = 'form-status text-danger';
        }
      }).catch(function () {
        status.textContent = 'Network error. Please try again later.';
        status.className = 'form-status text-danger';
      });
    });
  });
});
