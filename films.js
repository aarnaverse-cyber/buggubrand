/* Story-time film player. Markup is written into the page; this wires it up.
   Films stream as short encrypted HLS chunks (no single MP4 to save). Safari plays HLS natively;
   other browsers load hls.js on the first press of play.
   No autoplay into the next film: at the end it shows an after-you-watch prompt and lets a grown-up choose. */
(function () {
  var NATIVE = document.createElement('video').canPlayType('application/vnd.apple.mpegurl') !== '';
  var hlsLib = null;
  function getHls() {
    if (window.Hls) return Promise.resolve(window.Hls);
    if (!hlsLib) hlsLib = new Promise(function (ok, bad) {
      var s = document.createElement('script');
      s.src = 'hls.min.js?v=1.7.5';
      s.onload = function () { ok(window.Hls); };
      s.onerror = bad;
      document.head.appendChild(s);
    });
    return hlsLib;
  }

  document.querySelectorAll('.fp').forEach(function (fp) {
    var video = fp.querySelector('video');
    var big = fp.querySelector('.fp-big');
    var end = fp.querySelector('.fp-end');
    var items = Array.prototype.slice.call(fp.querySelectorAll('.fp-item'));
    var cur = 0, want = '', loaded = '', hls = null;

    fp.addEventListener('contextmenu', function (e) { if (e.target.closest('.fp-screen')) e.preventDefault(); });
    video.addEventListener('dragstart', function (e) { e.preventDefault(); });

    function set(sel, val, attr) {
      fp.querySelectorAll(sel).forEach(function (el) {
        if (attr) el.setAttribute(attr, val); else el.textContent = val;
      });
    }

    function attach() {
      if (loaded === want) return Promise.resolve();
      loaded = want;
      if (NATIVE) { video.src = want; return Promise.resolve(); }
      return getHls().then(function (Hls) {
        if (!Hls.isSupported()) { video.src = want; return; }
        if (hls) hls.destroy();
        hls = new Hls({ maxBufferLength: 20 });
        hls.attachMedia(video);
        return new Promise(function (ok) {
          hls.on(Hls.Events.MANIFEST_PARSED, function () { ok(); });
          hls.loadSource(want);
        });
      });
    }

    function load(i, play) {
      cur = (i + items.length) % items.length;
      var d = items[cur].dataset;
      items.forEach(function (b, j) { b.setAttribute('aria-current', j === cur ? 'true' : 'false'); });
      if (!video.paused) video.pause();
      want = d.src;
      video.poster = d.poster;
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
      set('[data-f="next"]', 'Next: ' + items[(cur + 1) % items.length].dataset.title);
      if (play) {
        var r = fp.getBoundingClientRect();
        if (r.top < 0 || r.top > window.innerHeight * 0.5) fp.scrollIntoView({ behavior: 'smooth', block: 'start' });
        go();
      }
    }

    function go() {
      big.hidden = true;
      end.hidden = true;
      attach().then(function () {
        var p = video.play();
        if (p && p.catch) p.catch(function () { big.hidden = false; });
      }, function () { big.hidden = false; });
    }

    items.forEach(function (b, i) { b.addEventListener('click', function () { load(i, true); }); });
    big.addEventListener('click', go);
    video.addEventListener('play', function () { big.hidden = true; end.hidden = true; if (loaded !== want) { video.pause(); go(); } });
    video.addEventListener('ended', function () { end.hidden = false; });
    fp.querySelector('[data-act="again"]').addEventListener('click', function () { video.currentTime = 0; go(); });
    fp.querySelector('[data-act="next"]').addEventListener('click', function () { load(cur + 1, true); });

    var m = location.hash.match(/^#film-(\d+)$/);
    var start = m ? items.findIndex(function (b) { return +b.dataset.n === +m[1]; }) : -1;
    load(start >= 0 ? start : 0, false);
    if (start >= 0) setTimeout(function () { fp.scrollIntoView({ block: 'start' }); }, 50);
  });
})();
