/*
 * The looping clips. Without JavaScript each video shows its poster and the browser's own controls.
 * With it: controls go, a round Pause / Play button sits on each stage, and a clip plays only while
 * it is on screen. When the reader asks for less motion, nothing plays until they press Play.
 */
(function () {
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
  var pauseIcon = '<svg class="icon-pause" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><rect x="6" y="5" width="4" height="14" rx="1" fill="currentColor"/><rect x="14" y="5" width="4" height="14" rx="1" fill="currentColor"/></svg>';
  var playIcon = '<svg class="icon-play" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M8 5.5v13a1 1 0 0 0 1.5.86l10.5-6.5a1 1 0 0 0 0-1.72L9.5 4.64A1 1 0 0 0 8 5.5z" fill="currentColor"/></svg>';
  var clips = [];

  /** What the button names: the section's heading, the caption when a section has two clips, or the family page in the hero. */
  function clipName(video) {
    var section = video.closest('section');
    var caption = video.closest('figure').querySelector('figcaption');
    if (section.querySelectorAll('figure').length > 1 && caption) return caption.textContent.replace(/\.$/, '');
    var h2 = section.querySelector('h2');
    return h2 ? h2.textContent : 'the family page';
  }

  function show(c) {
    var paused = c.userPaused || (reduce.matches && !c.userPlayed);
    c.button.toggleAttribute('data-paused', paused);
    c.button.setAttribute('aria-label', (paused ? 'Play the clip: ' : 'Pause the clip: ') + c.name);
    if (!paused && c.visible) {
      c.video.preload = 'auto';
      var p = c.video.play();
      if (p && p.catch) p.catch(function () {});
    } else {
      c.video.pause();
    }
  }

  document.querySelectorAll('video[data-clip]').forEach(function (video) {
    video.removeAttribute('controls');
    var button = document.createElement('button');
    button.type = 'button';
    button.className = 'playpause';
    button.innerHTML = pauseIcon + playIcon;
    video.closest('.stage').appendChild(button);
    var c = { video: video, button: button, name: clipName(video), visible: false, userPaused: false, userPlayed: false };
    button.addEventListener('click', function () {
      var paused = button.hasAttribute('data-paused');
      c.userPaused = !paused;
      c.userPlayed = paused;
      show(c);
    });
    clips.push(c);
    show(c);
  });

  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        clips.forEach(function (c) {
          if (c.video === e.target) {
            c.visible = e.isIntersecting;
            show(c);
          }
        });
      });
    }, { threshold: 0.35 });
    clips.forEach(function (c) { io.observe(c.video); });
  } else {
    clips.forEach(function (c) { c.visible = true; show(c); });
  }

  var onChange = function () { clips.forEach(show); };
  if (reduce.addEventListener) reduce.addEventListener('change', onChange);
  else if (reduce.addListener) reduce.addListener(onChange);
})();
