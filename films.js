/* Story-time film player. Markup is written into the page; this wires it up.
   No autoplay into the next film: at the end it asks a talk-about-it question and lets a grown-up choose. */
(function () {
  document.querySelectorAll('.fp').forEach(function (fp) {
    var video = fp.querySelector('video');
    var big = fp.querySelector('.fp-big');
    var end = fp.querySelector('.fp-end');
    var items = Array.prototype.slice.call(fp.querySelectorAll('.fp-item'));
    var cur = 0;

    function set(sel, val, attr) {
      fp.querySelectorAll(sel).forEach(function (el) {
        if (attr) el.setAttribute(attr, val); else el.textContent = val;
      });
    }

    function load(i, play) {
      cur = (i + items.length) % items.length;
      var d = items[cur].dataset;
      items.forEach(function (b, j) { b.setAttribute('aria-current', j === cur ? 'true' : 'false'); });
      video.poster = d.poster;
      video.src = d.src;
      end.hidden = true;
      big.hidden = false;
      set('[data-f="no"]', 'Film ' + d.n + ' of ' + items.length);
      set('[data-f="lesson"]', d.lesson);
      set('[data-f="title"]', d.title);
      set('[data-f="line"]', '\u201C' + d.line + '\u201D');
      set('[data-f="before"]', d.before);
      set('[data-f="after"]', d.after);
      set('[data-f="home"]', d.home);
      set('[data-f="ask"]', d.after);
      set('[data-f="guide"]', d.guide, 'href');
      var nx = items[(cur + 1) % items.length].dataset;
      set('[data-f="next"]', 'Next: ' + nx.title);
      if (play) {
        var r = fp.getBoundingClientRect();
        if (r.top < 0 || r.top > window.innerHeight * 0.5) fp.scrollIntoView({ behavior: 'smooth', block: 'start' });
        go();
      }
    }

    function go() {
      big.hidden = true;
      end.hidden = true;
      var p = video.play();
      if (p && p.catch) p.catch(function () { big.hidden = false; });
    }

    items.forEach(function (b, i) { b.addEventListener('click', function () { load(i, true); }); });
    big.addEventListener('click', go);
    video.addEventListener('play', function () { big.hidden = true; end.hidden = true; });
    video.addEventListener('ended', function () { end.hidden = false; });
    fp.querySelector('[data-act="again"]').addEventListener('click', function () { video.currentTime = 0; go(); });
    fp.querySelector('[data-act="next"]').addEventListener('click', function () { load(cur + 1, true); });

    var m = location.hash.match(/^#film-(\d+)$/);
    var start = m ? items.findIndex(function (b) { return +b.dataset.n === +m[1]; }) : -1;
    load(start >= 0 ? start : 0, false);
    if (start >= 0) setTimeout(function () { fp.scrollIntoView({ block: 'start' }); }, 50);
  });
})();
