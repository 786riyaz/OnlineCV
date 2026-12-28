/* Portfolio page
- renders project cards from project_configuration.json
- filter buttons (by "group", falls back to "category")
- "Details" popup (description, highlights, screenshots, videos, logins, links)
- lazy-loaded image carousels + full-screen lightbox
- deep links:  portfolio.html#<project id>   e.g. portfolio.html#sazz-world
- keyboard / screen-reader friendly dialogs (focus trap, Esc, focus restore) */
(function () {
  "use strict";
  var GRADIENTS = [
    ["#4f46e5", "#0891b2"],
    ["#059669", "#14b8a6"],
    ["#d97706", "#f59e0b"],
    ["#7c3aed", "#db2777"],
    ["#0891b2", "#2563eb"],
    ["#dc2626", "#ea580c"],
  ];
  var reduceMotion = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var projects = [];
  var byId = {};
  var activeFilter = "All";
  /* ---------------- helpers ---------------- */
  function escapeHtml(str) {
    return String(str == null ? "" : str).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  function groupOf(p) {
    return p.group || p.category || "Other";
  }
  function videoLabel(path) {
    var name = String(path)
      .split("/")
      .pop()
      .replace(/\.[^.]+$/, "");
    return (
      name
        .replace(/^\d+[_-]?/, "")
        .replace(/[_-]+/g, " ")
        .trim() || "Demo video"
    );
  }
  function copyText(text, btn, okIcon, idleIcon) {
    var done = function () {
      var icon = btn.querySelector("i");
      if (icon) icon.className = okIcon || "fas fa-check";
      btn.classList.add("copied");
      setTimeout(function () {
        if (icon) icon.className = idleIcon || "far fa-copy";
        btn.classList.remove("copied");
      }, 1400);
    };
    if (navigator.clipboard && window.isSecureContext) {
      navigator.clipboard.writeText(text).then(done, function () {});
    } else {
      var ta = document.createElement("textarea");
      ta.value = text;
      ta.style.position = "fixed";
      ta.style.opacity = "0";
      document.body.appendChild(ta);
      ta.select();
      try {
        document.execCommand("copy");
        done();
      } catch (err) {}
      document.body.removeChild(ta);
    }
  }
  function projectUrl(id) {
    return location.origin + location.pathname + "#" + id;
  }
  /* ---------------- overlay manager (focus trap, Esc, restore focus) ---------------- */
  var overlayStack = [];
  var pageRegions = function () {
    return document.querySelectorAll(".site-header, main, footer, #backToTop");
  };
  var FOCUSABLE = 'a[href], button:not([disabled]), input, textarea, select, video[controls], [tabindex]:not([tabindex="-1"])';
  function openOverlay(el, closeFn, focusSelector) {
    var opener = document.activeElement;
    // dim/disable what's underneath (the previous overlay, or the page)
    if (overlayStack.length) overlayStack[overlayStack.length - 1].el.setAttribute("aria-hidden", "true");
    else
      Array.prototype.forEach.call(pageRegions(), function (r) {
        r.setAttribute("inert", "");
      });
    overlayStack.push({ el: el, close: closeFn, opener: opener });
    el.classList.add("show");
    el.removeAttribute("aria-hidden");
    document.body.classList.add("lightbox-open");
    var target = el.querySelector(focusSelector || FOCUSABLE);
    if (target) target.focus();
  }
  function closeOverlay(el) {
    var idx = -1;
    overlayStack.forEach(function (o, i) {
      if (o.el === el) idx = i;
    });
    if (idx < 0) return;
    var entry = overlayStack.splice(idx, 1)[0];
    el.classList.remove("show");
    if (overlayStack.length) {
      overlayStack[overlayStack.length - 1].el.removeAttribute("aria-hidden");
    } else {
      Array.prototype.forEach.call(pageRegions(), function (r) {
        r.removeAttribute("inert");
      });
      document.body.classList.remove("lightbox-open");
    }
    if (entry.opener && document.contains(entry.opener) && entry.opener.focus) entry.opener.focus();
  }
  document.addEventListener("keydown", function (e) {
    var top = overlayStack[overlayStack.length - 1];
    if (!top) return;
    if (e.key === "Escape") {
      e.preventDefault();
      top.close();
      return;
    }
    if (e.key === "Tab") {
      // keep focus inside the open dialog
      var items = Array.prototype.filter.call(top.el.querySelectorAll(FOCUSABLE), function (n) {
        return n.offsetParent !== null;
      });
      if (!items.length) return;
      var first = items[0],
        last = items[items.length - 1];
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      } else if (!top.el.contains(document.activeElement)) {
        e.preventDefault();
        first.focus();
      }
    }
  });
  /* ---------------- credentials / hints ---------------- */
  function getCredentials(project) {
    if (Array.isArray(project.credentials)) return project.credentials;
    var m = typeof project.creds === "string" && project.creds.match(/user\s*name\s*::\s*(.+?)\s*\|+\s*password\s*::\s*(.+)$/i);
    return m ? [{ role: "Demo login", username: m[1].trim(), password: m[2].trim() }] : [];
  }
  function copyBtn(value, label) {
    return '<button type="button" class="cred-copy" data-copy="' + escapeHtml(value) + '" aria-label="Copy ' + label + '" title="Copy ' + label + '"><i class="far fa-copy"></i></button>';
  }
  function buildCredentials(project) {
    var creds = getCredentials(project);
    var html = "";
    if (creds.length) {
      html +=
        '<div class="cred-block"><div class="cred-title"><i class="fas fa-key"></i> ' +
        (creds.length > 1 ? "Demo logins" : "Demo login") +
        "</div>" +
        creds
          .map(function (c) {
            return (
              '<div class="cred-row">' +
              (c.role ? '<span class="cred-role">' + escapeHtml(c.role) + "</span>" : "") +
              '<div class="cred-field"><small>Username</small><code>' +
              escapeHtml(c.username) +
              "</code>" +
              copyBtn(c.username, "username") +
              "</div>" +
              '<div class="cred-field"><small>Password</small><code>' +
              escapeHtml(c.password) +
              "</code>" +
              copyBtn(c.password, "password") +
              "</div>" +
              "</div>"
            );
          })
          .join("") +
        "</div>";
    }
    if (Array.isArray(project.hints) && project.hints.length) {
      html +=
        '<div class="cred-block"><div class="cred-title"><i class="fas fa-lightbulb"></i> ' +
        escapeHtml(project.hintsTitle || "Hints") +
        '</div><div class="chips">' +
        project.hints
          .map(function (h) {
            return '<span class="chip">' + escapeHtml(h) + "</span>";
          })
          .join("") +
        "</div></div>";
    }
    return html;
  }
  /* ---------------- cards ---------------- */
  function buildCard(project) {
    var gi = projects.indexOf(project) % GRADIENTS.length;
    var gradCss = "linear-gradient(135deg, " + GRADIENTS[gi][0] + ", " + GRADIENTS[gi][1] + ")";
    var images = Array.isArray(project.images) ? project.images : [];
    var hasImages = images.length > 0;
    var name = escapeHtml(project.name);
    // Only the first image gets a real src; the rest load on demand (saves lots of bandwidth)
    var imagesHtml = images
      .map(function (src, i) {
        return (
          '<img class="project-carousel-img' +
          (i === 0 ? " is-active" : "") +
          '" data-idx="' +
          i +
          '" ' +
          (i === 0 ? 'src="' + escapeHtml(src) + '" loading="lazy"' : 'data-src="' + escapeHtml(src) + '"') +
          ' alt="' +
          (i === 0 ? name + " screenshot" : "") +
          '" decoding="async" ' +
          "onerror=\"this.onerror=null; this.style.display='none';\">"
        );
      })
      .join("");
    var dotsHtml =
      images.length > 8
        ? '<div class="project-carousel-count" aria-hidden="true"><span class="cur">1</span> / ' + images.length + "</div>"
        : images.length > 1
          ? '<div class="project-carousel-dots" aria-hidden="true">' +
            images
              .map(function (_, i) {
                return '<span class="project-carousel-dot' + (i === 0 ? " active" : "") + '" data-idx="' + i + '"></span>';
              })
              .join("") +
            "</div>"
          : "";
    var arrowsHtml =
      images.length > 1
        ? '<button type="button" class="project-carousel-arrow prev" aria-label="Previous image"><i class="fas fa-chevron-left"></i></button>' +
          '<button type="button" class="project-carousel-arrow next" aria-label="Next image"><i class="fas fa-chevron-right"></i></button>'
        : "";
    var expandHintHtml = hasImages ? '<span class="project-expand-hint" aria-hidden="true"><i class="fas fa-expand"></i></span>' : "";
    var fallbackHtml = hasImages ? "" : '<div class="project-thumb-fallback" style="background:' + gradCss + ';">' + escapeHtml(project.imageFallback || project.name) + "</div>";
    var tagsHtml = (project.technologies || [])
      .map(function (t) {
        return '<span class="project-tag">' + escapeHtml(t) + "</span>";
      })
      .join("");
    var links = project.links || [];
    var linksHtml = links
      .map(function (link) {
        return '<a class="btn btn-sm btn-outline-info" href="' + escapeHtml(link.url) + '" target="_blank" rel="noopener noreferrer">' + escapeHtml(link.label) + "</a>";
      })
      .join("");

    // Two or more links would wrap onto several rows, so they sit behind one button
    if (links.length > 1) {
      var menuId = "links-" + escapeHtml(project.id);
      linksHtml =
        '<button type="button" class="btn btn-sm btn-outline-info links-toggle" aria-expanded="false" aria-controls="' + menuId + '">Links (' + links.length + ')<i class="fas fa-chevron-down" aria-hidden="true"></i></button>' +
        '<div class="links-menu" id="' + menuId + '" hidden>' + linksHtml + "</div>";
    }

    var awardHtml = project.award ? '<span class="award-ribbon"><i class="fas fa-trophy"></i>' + escapeHtml(project.award) + "</span>" : "";
    var wrapAttrs = hasImages ? ' role="button" tabindex="0" aria-label="View screenshots of ' + name + '"' : ' style="cursor:default"';
    return (
      '<div class="col-lg-6 project-col" data-id="' +
      escapeHtml(project.id) +
      '">' +
      '<article class="card" id="' +
      escapeHtml(project.id) +
      '" aria-label="' +
      name +
      '">' +
      '<div class="project-carousel-wrap" data-project-id="' +
      escapeHtml(project.id) +
      '"' +
      wrapAttrs +
      ">" +
      imagesHtml +
      fallbackHtml +
      dotsHtml +
      arrowsHtml +
      expandHintHtml +
      awardHtml +
      "</div>" +
      '<div class="card-body">' +
      '<div class="d-flex justify-content-between align-items-start gap-2 mb-2">' +
      '<h3 class="card-title mb-0">' +
      name +
      "</h3>" +
      '<span class="badge bg-info">' +
      escapeHtml(project.category) +
      "</span></div>" +
      '<p class="card-text mb-3">' +
      escapeHtml(project.summary) +
      "</p>" +
      buildCredentials(project) +
      '<div class="project-tags mb-0">' +
      tagsHtml +
      "</div>" +
      '<div class="card-actions">' +
      '<button type="button" class="btn btn-sm btn-info" data-details="' +
      escapeHtml(project.id) +
      '"><i class="fas fa-info-circle"></i>Details</button>' +
      linksHtml +
      '<button type="button" class="btn btn-sm btn-outline-info btn-icon" data-copylink="' +
      escapeHtml(project.id) +
      '" aria-label="Copy link to ' +
      name +
      '" title="Copy link to this project"><i class="fas fa-link"></i></button>' +
      "</div></div></article></div>"
    );
  }
  /* ---------------- carousels (lazy) ---------------- */
  function loadImg(img) {
    if (img && img.getAttribute("data-src")) {
      img.src = img.getAttribute("data-src");
      img.removeAttribute("data-src");
    }
  }
  function setupCardCarousels() {
    document.querySelectorAll(".project-carousel-wrap").forEach(function (wrap) {
      var imgs = wrap.querySelectorAll(".project-carousel-img");
      var projectId = wrap.getAttribute("data-project-id");
      var current = 0;
      if (imgs.length) {
        wrap.addEventListener("click", function (e) {
          if (e.target.closest(".project-carousel-arrow, .project-carousel-dot")) return;
          openLightbox(projectId, current);
        });
        wrap.addEventListener("keydown", function (e) {
          if (e.target !== wrap) return;
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            openLightbox(projectId, current);
          }
        });
      }
      if (imgs.length <= 1) return;
      var dots = wrap.querySelectorAll(".project-carousel-dot");
      var counter = wrap.querySelector(".project-carousel-count .cur");
      var timer = null;
      function goTo(idx) {
        current = (idx + imgs.length) % imgs.length;
        loadImg(imgs[current]);
        loadImg(imgs[(current + 1) % imgs.length]); // preload the next one
        imgs.forEach(function (img, i) {
          img.classList.toggle("is-active", i === current);
        });
        dots.forEach(function (dot, i) {
          dot.classList.toggle("active", i === current);
        });
        if (counter) counter.textContent = current + 1;
      }
      function stop() {
        if (timer) {
          clearInterval(timer);
          timer = null;
        }
      }
      function start() {
        stop();
        if (reduceMotion) return; // respect "reduce motion"
        timer = setInterval(function () {
          goTo(current + 1);
        }, 3500);
      }
      dots.forEach(function (dot) {
        dot.addEventListener("click", function (e) {
          e.stopPropagation();
          goTo(parseInt(dot.getAttribute("data-idx"), 10));
          start();
        });
      });
      wrap.querySelector(".project-carousel-arrow.prev").addEventListener("click", function (e) {
        e.stopPropagation();
        goTo(current - 1);
        start();
      });
      wrap.querySelector(".project-carousel-arrow.next").addEventListener("click", function (e) {
        e.stopPropagation();
        goTo(current + 1);
        start();
      });
      wrap.addEventListener("mouseenter", stop);
      wrap.addEventListener("mouseleave", start);
      wrap.addEventListener("focusin", stop);
      wrap.addEventListener("focusout", start);
      if ("IntersectionObserver" in window) {
        new IntersectionObserver(
          function (entries) {
            if (entries[0].isIntersecting) {
              loadImg(imgs[1]);
              start();
            } else {
              stop();
            }
          },
          { threshold: 0.2 },
        ).observe(wrap);
      } else {
        start();
      }
    });
  }
  /* ---------------- lightbox ---------------- */
  var lightboxState = { projectId: null, index: 0 };
  var lightboxEl = null;
  function ensureLightbox() {
    if (lightboxEl) return lightboxEl;
    var el = document.createElement("div");
    el.className = "lightbox-overlay";
    el.setAttribute("role", "dialog");
    el.setAttribute("aria-modal", "true");
    el.setAttribute("aria-label", "Screenshot viewer");
    el.innerHTML =
      '<div class="lightbox-content">' +
      '<div class="lightbox-stage">' +
      '<button type="button" class="lightbox-arrow prev" aria-label="Previous image"><i class="fas fa-chevron-left"></i></button>' +
      '<img class="lightbox-img" src="" alt="">' +
      '<button type="button" class="lightbox-arrow next" aria-label="Next image"><i class="fas fa-chevron-right"></i></button>' +
      '<button type="button" class="lightbox-close" aria-label="Close viewer"><i class="fas fa-times"></i></button>' +
      "</div>" +
      '<div class="lightbox-caption"><div class="lightbox-title"></div><div class="lightbox-counter" aria-live="polite"></div></div>' +
      '<div class="lightbox-dots"></div>' +
      "</div>";
    document.body.appendChild(el);
    lightboxEl = el;
    el.querySelector(".lightbox-img").addEventListener("click", function (e) {
      e.stopPropagation();
      el.querySelector(".lightbox-stage").classList.toggle("zoomed");
    });
    el.querySelector(".lightbox-close").addEventListener("click", closeLightbox);
    el.querySelector(".lightbox-arrow.prev").addEventListener("click", function (e) {
      e.stopPropagation();
      lightboxStep(-1);
    });
    el.querySelector(".lightbox-arrow.next").addEventListener("click", function (e) {
      e.stopPropagation();
      lightboxStep(1);
    });
    el.addEventListener("click", function (e) {
      if (e.target === el || e.target.classList.contains("lightbox-content")) closeLightbox();
    });
    document.addEventListener("keydown", function (e) {
      var top = overlayStack[overlayStack.length - 1];
      if (!top || top.el !== el) return;
      if (e.key === "ArrowLeft") lightboxStep(-1);
      if (e.key === "ArrowRight") lightboxStep(1);
    });
    var startX = null;
    el.addEventListener(
      "touchstart",
      function (e) {
        startX = e.touches[0].clientX;
      },
      { passive: true },
    );
    el.addEventListener(
      "touchend",
      function (e) {
        if (startX === null) return;
        var dx = e.changedTouches[0].clientX - startX;
        if (Math.abs(dx) > 50) lightboxStep(dx < 0 ? 1 : -1);
        startX = null;
      },
      { passive: true },
    );
    return el;
  }
  function renderLightboxFrame() {
    var data = byId[lightboxState.projectId];
    if (!data) return;
    var el = ensureLightbox();
    var n = data.images.length,
      multi = n > 1;
    var img = el.querySelector(".lightbox-img");
    el.querySelector(".lightbox-stage").classList.remove("zoomed");
    img.src = data.images[lightboxState.index];
    img.alt = data.name + " — screenshot " + (lightboxState.index + 1) + " of " + n;
    el.querySelector(".lightbox-title").textContent = data.name;
    el.querySelector(".lightbox-counter").textContent = lightboxState.index + 1 + " / " + n;
    el.querySelector(".lightbox-arrow.prev").style.display = multi ? "flex" : "none";
    el.querySelector(".lightbox-arrow.next").style.display = multi ? "flex" : "none";
    // preload neighbours so next/prev feels instant
    [1, -1].forEach(function (d) {
      if (multi) new Image().src = data.images[(lightboxState.index + d + n) % n];
    });
    var dotsWrap = el.querySelector(".lightbox-dots");
    if (multi && n <= 12) {
      dotsWrap.innerHTML = data.images
        .map(function (_, i) {
          return '<span class="lightbox-dot' + (i === lightboxState.index ? " active" : "") + '" data-idx="' + i + '"></span>';
        })
        .join("");
      Array.prototype.forEach.call(dotsWrap.querySelectorAll(".lightbox-dot"), function (dot) {
        dot.addEventListener("click", function (e) {
          e.stopPropagation();
          lightboxState.index = parseInt(dot.getAttribute("data-idx"), 10);
          renderLightboxFrame();
        });
      });
    } else {
      dotsWrap.innerHTML = "";
    }
  }
  function openLightbox(projectId, startIndex) {
    var data = byId[projectId];
    if (!data || !data.images || !data.images.length) return;
    lightboxState.projectId = projectId;
    lightboxState.index = ((startIndex || 0) + data.images.length) % data.images.length;
    var el = ensureLightbox();
    renderLightboxFrame();
    openOverlay(el, closeLightbox, ".lightbox-close");
  }
  function closeLightbox() {
    if (lightboxEl) closeOverlay(lightboxEl);
  }
  function lightboxStep(delta) {
    var data = byId[lightboxState.projectId];
    if (!data || data.images.length <= 1) return;
    lightboxState.index = (lightboxState.index + delta + data.images.length) % data.images.length;
    renderLightboxFrame();
  }
  /* ---------------- details popup ---------------- */
  var detailEl = null;
  function ensureDetail() {
    if (detailEl) return detailEl;
    var el = document.createElement("div");
    el.className = "detail-overlay";
    el.setAttribute("role", "dialog");
    el.setAttribute("aria-modal", "true");
    el.setAttribute("aria-labelledby", "detailTitle");
    el.innerHTML =
      '<div class="detail-panel">' +
      '<div class="detail-head">' +
      '<div class="detail-head-text"><span class="badge bg-info" id="detailCat"></span><span class="award-chip" id="detailAward" hidden></span><h3 id="detailTitle"></h3></div>' +
      '<button type="button" class="detail-close" aria-label="Close details"><i class="fas fa-times"></i></button>' +
      "</div>" +
      '<div class="detail-body" id="detailBody"></div>' +
      "</div>";
    document.body.appendChild(el);
    detailEl = el;
    el.querySelector(".detail-close").addEventListener("click", closeDetail);
    el.addEventListener("click", function (e) {
      if (e.target === el) closeDetail();
    });
    el.querySelector("#detailBody").addEventListener("click", function (e) {
      var shot = e.target.closest("[data-shot]");
      if (shot) {
        openLightbox(shot.getAttribute("data-pid"), parseInt(shot.getAttribute("data-shot"), 10));
        return;
      }
      var cl = e.target.closest("[data-copylink]");
      if (cl) copyText(projectUrl(cl.getAttribute("data-copylink")), cl, "fas fa-check", "fas fa-link");
    });
    return el;
  }
  /* Description -> paragraphs. In project_configuration.json separate paragraphs with a blank line
   ("\n\n"); a JSON array of strings works too. The first paragraph is styled as the lead. */
  function buildDescription(desc) {
    var paras = (Array.isArray(desc) ? desc : String(desc).split(/\n\s*\n/))
      .map(function (t) {
        return String(t).trim();
      })
      .filter(Boolean);
    if (!paras.length) return "";
    return (
      '<h4 class="detail-sub detail-sub-first">About this project</h4>' +
      '<div class="detail-about">' +
      paras
        .map(function (t, i) {
          return '<p class="detail-desc' + (i === 0 ? " detail-lead" : "") + '">' + escapeHtml(t) + "</p>";
        })
        .join("") +
      "</div>"
    );
  }
  function openDetail(id) {
    var p = byId[id];
    if (!p) return;
    var el = ensureDetail();
    el.querySelector("#detailCat").textContent = p.category || "";
    el.querySelector("#detailTitle").textContent = p.name;
    var aw = el.querySelector("#detailAward");
    aw.hidden = !p.award;
    aw.innerHTML = p.award ? '<i class="fas fa-trophy"></i>' + escapeHtml(p.award) : "";
    var images = p.images || [];
    var html = "";
    if (p.description) html += buildDescription(p.description);
    if (images.length) {
      html +=
        '<h4 class="detail-sub">Screenshots</h4><div class="detail-shots">' +
        images
          .slice(0, 4)
          .map(function (src, i) {
            return (
              '<button type="button" class="detail-shot" data-pid="' +
              escapeHtml(p.id) +
              '" data-shot="' +
              i +
              '" aria-label="Open screenshot ' +
              (i + 1) +
              " of " +
              images.length +
              '"><img src="' +
              escapeHtml(src) +
              '" alt="" loading="lazy" decoding="async" onerror="this.parentNode.style.display=\'none\'"></button>'
            );
          })
          .join("") +
        (images.length > 4
          ? '<button type="button" class="detail-shot detail-shot-more" data-pid="' +
            escapeHtml(p.id) +
            '" data-shot="0">' +
            '<i class="fas fa-images"></i><span>View all ' +
            images.length +
            "</span></button>"
          : "") +
        "</div>";
    }
    if (p.highlights && p.highlights.length) {
      html +=
        '<h4 class="detail-sub">Key features <span class="count">' +
        p.highlights.length +
        "</span></h4>" +
        '<ul class="highlight-list">' +
        p.highlights
          .map(function (h) {
            return '<li><i class="fas fa-check"></i><span>' + escapeHtml(h) + "</span></li>";
          })
          .join("") +
        "</ul>";
    }
    if (p.videos && p.videos.length) {
      html +=
        '<h4 class="detail-sub">Demo videos</h4><div class="detail-videos">' +
        p.videos
          .map(function (v) {
            return '<figure><video controls preload="none" playsinline src="' + escapeHtml(v) + '"></video>' + "<figcaption>" + escapeHtml(videoLabel(v)) + "</figcaption></figure>";
          })
          .join("") +
        "</div>";
    }
    var cred = buildCredentials(p);
    if (cred) html += '<h4 class="detail-sub">Try it yourself</h4>' + cred;
    if (p.technologies && p.technologies.length) {
      html +=
        '<h4 class="detail-sub">Built with</h4><div class="project-tags">' +
        p.technologies
          .map(function (t) {
            return '<span class="project-tag">' + escapeHtml(t) + "</span>";
          })
          .join("") +
        "</div>";
    }
    html +=
      '<div class="detail-actions">' +
      (p.links || [])
        .map(function (l, i) {
          return (
            '<a class="btn ' +
            (i === 0 ? "btn-info" : "btn-outline-info") +
            '" href="' +
            escapeHtml(l.url) +
            '" target="_blank" rel="noopener noreferrer"><i class="fas fa-external-link-alt"></i>' +
            escapeHtml(l.label) +
            "</a>"
          );
        })
        .join("") +
      '<button type="button" class="btn btn-outline-info" data-copylink="' +
      escapeHtml(p.id) +
      '"><i class="fas fa-link"></i>Copy link</button>' +
      "</div>";
    var body = el.querySelector("#detailBody");
    body.innerHTML = html;
    body.scrollTop = 0;
    openOverlay(el, closeDetail, ".detail-close");
  }
  function closeDetail() {
    if (!detailEl) return;
    Array.prototype.forEach.call(detailEl.querySelectorAll("video"), function (v) {
      v.pause();
    });
    closeOverlay(detailEl);
  }
  /* ---------------- filters ---------------- */
  function buildFilters() {
    var bar = document.getElementById("projectFilters");
    if (!bar) return;
    var groups = [];
    projects.forEach(function (p) {
      if (groups.indexOf(groupOf(p)) < 0) groups.push(groupOf(p));
    });
    if (groups.length < 2) {
      bar.style.display = "none";
      return;
    }
    var all = ["All"].concat(groups);
    bar.innerHTML = all
      .map(function (g) {
        var n =
          g === "All"
            ? projects.length
            : projects.filter(function (p) {
                return groupOf(p) === g;
              }).length;
        return (
          '<button type="button" class="filter-btn' +
          (g === activeFilter ? " active" : "") +
          '" data-filter="' +
          escapeHtml(g) +
          '" aria-pressed="' +
          (g === activeFilter) +
          '">' +
          escapeHtml(g) +
          ' <span class="count">' +
          n +
          "</span></button>"
        );
      })
      .join("");
    bar.onclick = function (e) {
      var b = e.target.closest(".filter-btn");
      if (b) applyFilter(b.getAttribute("data-filter"));
    };
  }
  function applyFilter(group) {
    activeFilter = group;
    var shown = 0;
    document.querySelectorAll(".project-col").forEach(function (col) {
      var p = byId[col.getAttribute("data-id")];
      var show = group === "All" || groupOf(p) === group;
      col.hidden = !show;
      if (show) {
        shown++;
        col.classList.remove("pop");
        void col.offsetWidth;
        if (!reduceMotion) col.classList.add("pop");
      }
    });
    document.querySelectorAll(".filter-btn").forEach(function (b) {
      var on = b.getAttribute("data-filter") === group;
      b.classList.toggle("active", on);
      b.setAttribute("aria-pressed", String(on));
    });
    var status = document.getElementById("filterStatus");
    if (status) status.textContent = "Showing " + shown + " " + (group === "All" ? "" : group + " ") + "project" + (shown === 1 ? "" : "s");
  }
  /* ---------------- deep links (#project-id) ---------------- */
  function goToHash(openCard) {
    var id = decodeURIComponent((location.hash || "").slice(1));
    if (!id || !byId[id]) return;
    if (activeFilter !== "All" && groupOf(byId[id]) !== activeFilter) applyFilter("All");
    var card = document.getElementById(id);
    if (!card) return;
    card.scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth", block: "center" });
    card.classList.remove("is-targeted");
    void card.offsetWidth;
    card.classList.add("is-targeted");
    setTimeout(function () {
      card.classList.remove("is-targeted");
    }, 2600);
  }
  /* ---------------- events (delegated) ---------------- */
  document.addEventListener("click", function (e) {
    var cred = e.target.closest(".cred-copy");
    if (cred) {
      copyText(cred.getAttribute("data-copy"), cred);
      return;
    }
    var det = e.target.closest("[data-details]");
    if (det) {
      openDetail(det.getAttribute("data-details"));
      return;
    }
    var cl = e.target.closest(".card [data-copylink]");
    if (cl) copyText(projectUrl(cl.getAttribute("data-copylink")), cl, "fas fa-check", "fas fa-link");
  });
  window.addEventListener("hashchange", function () {
    goToHash();
  });
  /* ---------------- boot ---------------- */
  /* "order" in project_configuration.json lists project names (or ids) in display order.
     Projects that are not listed keep their file order and appear after the listed ones. */
  function applyOrder(list, order) {
    var remaining = list.slice();
    var sorted = [];
    (order || []).forEach(function (key) {
      var wanted = String(key).trim().toLowerCase();
      for (var i = 0; i < remaining.length; i++) {
        var p = remaining[i];
        if (String(p.id).toLowerCase() === wanted || String(p.name).trim().toLowerCase() === wanted) {
          sorted.push(remaining.splice(i, 1)[0]);
          return;
        }
      }
      console.warn('No project matches "' + key + '" in the order list');
    });
    return sorted.concat(remaining);
  }

  function renderProjects(list) {
    projects = list;
    projects.forEach(function (p) {
      byId[p.id] = p;
    });
    var grid = document.getElementById("projectsGrid");
    grid.innerHTML = projects.map(buildCard).join("");
    grid.addEventListener("click", function (e) {
      var toggle = e.target.closest(".links-toggle");
      if (!toggle) return;
      var open = toggle.getAttribute("aria-expanded") !== "true";
      toggle.setAttribute("aria-expanded", String(open));
      toggle.nextElementSibling.hidden = !open;
    });
    buildFilters();
    setupCardCarousels();
    if (location.hash) setTimeout(goToHash, 150);
  }
  fetch("project_configuration.json")
    .then(function (res) {
      return res.json();
    })
    .then(function (data) {
      if (data.order && data.order.length) document.getElementById("projectsGrid").setAttribute("data-custom-order", "");
      renderProjects(applyOrder(data.projects || [], data.order));
    })
    .catch(function (err) {
      document.getElementById("projectsGrid").innerHTML = '<p class="text-muted">Unable to load projects right now.</p>';
      console.error("Failed to load project_configuration.json:", err);
    });
})();
