/* Print / PDF: every link in the PDF must point to the live GitHub Pages site,
   even when printing from a local server. Screen links are restored afterwards. */
(function () {
  var SITE = 'https://786riyaz.github.io/OnlineCV/';
  var saved = [];

  function toLive() {
    var page = location.pathname.split('/').pop() || 'index.html';
    Array.prototype.forEach.call(document.querySelectorAll('a[href]'), function (a) {
      var href = a.getAttribute('href');
      var url = new URL(href, SITE + page);
      if (/^(localhost|127\.0\.0\.1)$/.test(url.hostname)) {
        url = new URL(url.pathname.split('/').pop() + url.search + url.hash, SITE);
      }
      if (url.href !== href) { saved.push([a, href]); a.setAttribute('href', url.href); }
    });
  }

  function restore() {
    saved.forEach(function (s) { s[0].setAttribute('href', s[1]); });
    saved = [];
  }

  window.addEventListener('beforeprint', toLive);
  window.addEventListener('afterprint', restore);
  // The automated PDF build (tools/build_resume_pdf.py) does not fire "beforeprint"
  if (navigator.webdriver) window.addEventListener('load', function () {
    toLive();
    // the build script adds its own page number, so drop the CSS one to avoid showing two
    var css = document.createElement('style');
    css.textContent = '@page { @bottom-right { content: ""; } }';
    document.head.appendChild(css);
  });

  // the browser uses the page title as the suggested PDF file name
  var title = document.title;
  window.addEventListener('beforeprint', function () {
    document.title = /portfolio/i.test(location.pathname) ? 'RiyazKhan_Pathan_Portfolio' : 'RiyazKhan_Pathan_Resume';
  });
  window.addEventListener('afterprint', function () { document.title = title; });
})();
