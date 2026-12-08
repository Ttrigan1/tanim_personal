(() => {
  'use strict';
  const root = document.documentElement;
  const header = document.querySelector('.site-header');
  const menuButton = document.getElementById('menu-toggle');
  const navigation = document.getElementById('site-nav');
  const progress = document.getElementById('progress');
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

  document.getElementById('year').textContent = String(new Date().getFullYear());

  const savedTheme = (() => { try { return localStorage.getItem('tanim-theme'); } catch { return null; } })();
  if (savedTheme === 'light') root.classList.add('theme-light');
  const themeButton = document.getElementById('theme-toggle');
  const syncThemeButton = () => {
    const light = root.classList.contains('theme-light');
    themeButton.setAttribute('aria-label', light ? 'Switch to dark theme' : 'Switch to light theme');
    themeButton.querySelector('span').textContent = light ? '☾' : '☼';
  };
  syncThemeButton();
  themeButton.addEventListener('click', () => {
    root.classList.toggle('theme-light');
    try { localStorage.setItem('tanim-theme', root.classList.contains('theme-light') ? 'light' : 'dark'); } catch {}
    syncThemeButton();
  });

  menuButton.addEventListener('click', () => {
    const expanded = menuButton.getAttribute('aria-expanded') === 'true';
    menuButton.setAttribute('aria-expanded', String(!expanded));
    menuButton.setAttribute('aria-label', expanded ? 'Open navigation' : 'Close navigation');
    navigation.classList.toggle('open', !expanded);
  });
  navigation.addEventListener('click', (event) => {
    if (event.target.closest('a')) {
      menuButton.setAttribute('aria-expanded', 'false');
      menuButton.setAttribute('aria-label', 'Open navigation');
      navigation.classList.remove('open');
    }
  });

  let scrollQueued = false;
  const updateScroll = () => {
    const max = document.documentElement.scrollHeight - window.innerHeight;
    progress.style.transform = `scaleX(${max > 0 ? window.scrollY / max : 0})`;
    header.classList.toggle('scrolled', window.scrollY > 24);
    scrollQueued = false;
  };
  window.addEventListener('scroll', () => {
    if (!scrollQueued) {
      window.requestAnimationFrame(updateScroll);
      scrollQueued = true;
    }
  }, { passive: true });
  updateScroll();

  const sections = [...document.querySelectorAll('main section[id]')];
  const navLinks = [...navigation.querySelectorAll('a[href^="#"]')];
  if ('IntersectionObserver' in window) {
    const revealObserver = new IntersectionObserver((entries, observer) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add('visible');
          observer.unobserve(entry.target);
        }
      });
    }, { threshold: 0.12, rootMargin: '0px 0px -35px 0px' });
    document.querySelectorAll('.reveal').forEach((item) => revealObserver.observe(item));

    const sectionObserver = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          navLinks.forEach((link) => link.classList.toggle('active', link.hash === `#${entry.target.id}`));
        }
      });
    }, { rootMargin: '-28% 0px -60% 0px' });
    sections.forEach((section) => sectionObserver.observe(section));
  } else {
    document.querySelectorAll('.reveal').forEach((item) => item.classList.add('visible'));
  }

  if (!reducedMotion.matches && window.matchMedia('(hover: hover) and (pointer: fine)').matches) {
    document.querySelectorAll('.magnetic').forEach((button) => {
      button.addEventListener('pointermove', (event) => {
        const box = button.getBoundingClientRect();
        const x = event.clientX - box.left - box.width / 2;
        const y = event.clientY - box.top - box.height / 2;
        button.style.transform = `translate(${x * 0.08}px, ${y * 0.12}px)`;
      });
      button.addEventListener('pointerleave', () => { button.style.transform = ''; });
    });
  }

  const message = document.getElementById('message');
  const characterCount = document.getElementById('char-count');
  message.addEventListener('input', () => { characterCount.textContent = String(message.value.length); });
  document.getElementById('contact-form').addEventListener('submit', (event) => {
    event.preventDefault();
    const form = event.currentTarget;
    if (!form.reportValidity()) return;
    const name = document.getElementById('name').value.trim();
    const email = document.getElementById('email').value.trim();
    const body = `${message.value.trim()}\n\n— ${name}\n${email}`;
    const subject = `Portfolio hello from ${name}`;
    document.getElementById('form-status').textContent = 'Opening your email app with the message filled in…';
    window.location.href = `mailto:etrigandemon4@gmail.com?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
  });

  // Ambient tones are synthesized locally and only start after an explicit user action.
  const soundButton = document.getElementById('sound-toggle');
  const soundLabel = document.getElementById('sound-label');
  let audioContext;
  let oscillators = [];
  let gainNode;
  let labelTimeout;
  const showSoundLabel = (text) => {
    soundLabel.textContent = text;
    soundLabel.classList.add('show');
    window.clearTimeout(labelTimeout);
    labelTimeout = window.setTimeout(() => soundLabel.classList.remove('show'), 2200);
  };
  const stopAmbient = () => {
    if (gainNode && audioContext) {
      gainNode.gain.cancelScheduledValues(audioContext.currentTime);
      gainNode.gain.setTargetAtTime(0, audioContext.currentTime, 0.18);
    }
    window.setTimeout(() => {
      oscillators.forEach((oscillator) => { try { oscillator.stop(); } catch {} });
      oscillators = [];
      if (audioContext) { audioContext.close().catch(() => {}); audioContext = null; }
    }, 750);
  };
  soundButton.addEventListener('click', async () => {
    const playing = soundButton.getAttribute('aria-pressed') === 'true';
    if (playing) {
      soundButton.setAttribute('aria-pressed', 'false');
      soundButton.setAttribute('aria-label', 'Turn ambient sound on');
      stopAmbient();
      showSoundLabel('Ambient sound off');
      return;
    }
    const AudioContext = window.AudioContext || window.webkitAudioContext;
    if (!AudioContext) { showSoundLabel('Ambient audio is not supported in this browser.'); return; }
    try {
      audioContext = new AudioContext();
      await audioContext.resume();
      gainNode = audioContext.createGain();
      gainNode.gain.setValueAtTime(0, audioContext.currentTime);
      gainNode.gain.linearRampToValueAtTime(0.018, audioContext.currentTime + 1.2);
      gainNode.connect(audioContext.destination);
      [110, 164.81, 220].forEach((frequency, index) => {
        const oscillator = audioContext.createOscillator();
        const voiceGain = audioContext.createGain();
        oscillator.type = index === 1 ? 'sine' : 'triangle';
        oscillator.frequency.value = frequency;
        voiceGain.gain.value = index === 0 ? 0.38 : 0.2;
        oscillator.connect(voiceGain).connect(gainNode);
        oscillator.start();
        oscillators.push(oscillator);
      });
      soundButton.setAttribute('aria-pressed', 'true');
      soundButton.setAttribute('aria-label', 'Turn ambient sound off');
      showSoundLabel('Soft ambient sound on · tap to turn off');
    } catch {
      soundButton.setAttribute('aria-pressed', 'false');
      showSoundLabel('Could not start ambient sound.');
    }
  });

  // Lightweight canvas stars; paused when motion is reduced or the tab is hidden.
  const canvas = document.getElementById('particles');
  const context = canvas.getContext && canvas.getContext('2d', { alpha: true });
  if (context && !reducedMotion.matches) {
    let width = 0;
    let height = 0;
    let frame = 0;
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    let dots = [];
    const resize = () => {
      const box = canvas.getBoundingClientRect();
      width = box.width;
      height = box.height;
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      context.setTransform(dpr, 0, 0, dpr, 0, 0);
      const count = Math.min(42, Math.max(14, Math.floor(width / 22)));
      dots = Array.from({ length: count }, () => ({ x: Math.random() * width, y: Math.random() * height, r: Math.random() * 1.5 + 0.3, a: Math.random() * 0.42 + 0.12, s: (Math.random() - 0.5) * 0.12 }));
    };
    const draw = () => {
      if (document.hidden) { frame = 0; return; }
      context.clearRect(0, 0, width, height);
      dots.forEach((dot) => {
        dot.y -= 0.12;
        dot.x += dot.s;
        if (dot.y < 0) dot.y = height;
        if (dot.x < 0) dot.x = width;
        if (dot.x > width) dot.x = 0;
        context.beginPath();
        context.fillStyle = `rgba(241, 187, 184, ${dot.a})`;
        context.arc(dot.x, dot.y, dot.r, 0, Math.PI * 2);
        context.fill();
      });
      frame = window.requestAnimationFrame(draw);
    };
    resize();
    draw();
    window.addEventListener('resize', resize, { passive: true });
    document.addEventListener('visibilitychange', () => {
      if (document.hidden && frame) { cancelAnimationFrame(frame); frame = 0; }
      else if (!document.hidden && !frame) draw();
    });
  }
})();
