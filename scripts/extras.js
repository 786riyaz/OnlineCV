/* Capsule collapsing, featured projects, project search and visitor statistics */
(function() {
  var MAX_TAGS = 6;
  var grid = document.getElementById('projectsGrid');
  var config = fetch('site_configuration.json').then(function(r) {
    return r.json();
  }).catch(function() {
    return {};
  });

  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text) n.textContent = text;
    return n;
  }

  function collapseTags() {
    Array.prototype.forEach.call(grid.querySelectorAll('.project-tags'), function(box) {
      var tags = box.querySelectorAll('.project-tag');
      if (tags.length <= MAX_TAGS + 1) return;
      Array.prototype.slice.call(tags, MAX_TAGS).forEach(function(t) {
        t.classList.add('tag-extra');
      });
      var label = '+' + (tags.length - MAX_TAGS) + ' more';
      var btn = el('button', 'tag-more', label);
      btn.type = 'button';
      btn.setAttribute('aria-expanded', 'false');
      btn.addEventListener('click', function() {
        var open = box.classList.toggle('open');
        btn.textContent = open ? 'Show less' : label;
        btn.setAttribute('aria-expanded', String(open));
      });
      box.appendChild(btn);
    });
  }

  function feature(list) {
    list.slice().reverse().forEach(function(f) {
      var card = document.getElementById(f.id);
      if (!card) return;
      var box = el('div', 'featured-box');
      box.appendChild(el('span', 'featured-label', '★ Featured'));
      [
        ['Problem', f.problem],
        ['My role', f.role],
        ['Result', f.result]
      ].forEach(function(row) {
        if (!row[1]) return;
        var p = el('p');
        p.appendChild(el('strong', '', row[0] + ': '));
        p.appendChild(document.createTextNode(row[1]));
        box.appendChild(p);
      });
      var summary = card.querySelector('.card-text');
      summary.parentNode.insertBefore(box, summary.nextSibling);
      // an "order" list in project_configuration.json takes priority over moving featured cards up
      if (!grid.hasAttribute('data-custom-order')) grid.insertBefore(card.closest('.project-col'), grid.firstChild);
    });
  }

  function addSearch() {
    var input = el('input', 'project-search d-print-none');
    input.type = 'search';
    input.placeholder = 'Search projects by name or technology, e.g. React, chatbot';
    input.setAttribute('aria-label', 'Search projects');
    var empty = el('p', 'search-empty d-print-none', 'No projects match your search.');
    empty.hidden = true;
    grid.parentNode.insertBefore(input, grid);
    grid.parentNode.insertBefore(empty, grid);

    function run() {
      var words = input.value.toLowerCase().split(/\s+/).filter(Boolean);
      var shown = 0;
      Array.prototype.forEach.call(grid.children, function(col) {
        var text = col.textContent.toLowerCase();
        var ok = words.every(function(w) {
          return text.indexOf(w) > -1;
        });
        col.classList.toggle('search-hidden', !ok);
        if (ok && !col.hidden) shown++;
      });
      empty.hidden = shown > 0 || !words.length;
    }
    input.addEventListener('input', run);
    var bar = document.getElementById('projectFilters');
    if (bar) bar.addEventListener('click', function() {
      setTimeout(run, 400);
    });
  }
  if (grid) {
    // the cards are drawn after project_configuration.json loads
    var ready = function() {
      if (!grid.querySelector('.project-col')) return false;
      collapseTags();
      addSearch();
      config.then(function(c) {
        feature(c.featured || []);
      });
      return true;
    };
    if (!ready()) {
      var watch = new MutationObserver(function() {
        if (ready()) watch.disconnect();
      });
      watch.observe(grid, {
        childList: true
      });
    }
  }
  /* Statistics: off until "goatcounter" is filled in site_configuration.json; never counts local or build visits */
  config.then(function(c) {
    if (!c.goatcounter || navigator.webdriver || location.hostname !== '786riyaz.github.io') return;
    var s = el('script');
    s.async = true;
    s.src = 'https://gc.zgo.at/count.js';
    s.setAttribute('data-goatcounter', 'https://' + c.goatcounter + '.goatcounter.com/count');
    document.head.appendChild(s);
    document.addEventListener('click', function(e) {
      var t = e.target.closest('[data-details], a[href$=".pdf"], .card-actions a');
      if (!t || !window.goatcounter || !window.goatcounter.count) return;
      var name = t.getAttribute('data-details') ? 'details-' + t.getAttribute('data-details') :
        /\.pdf$/.test(t.getAttribute('href')) ? 'download-' + t.getAttribute('href') :
        'open-' + t.href;
      window.goatcounter.count({
        path: name,
        event: true
      });
    }, true);
  });
})();
