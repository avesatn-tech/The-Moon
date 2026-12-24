(() => {
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const flyButton = document.getElementById('flyToMoon');
  const flightOverlay = document.getElementById('flightOverlay');
  const flightCount = document.getElementById('flightCount');
  const flightClose = document.getElementById('flightClose');
  let flightTimers = [];
  const clearFlightTimers = () => { flightTimers.forEach(clearTimeout); flightTimers = []; };
  const flyToMoon = () => {
    clearFlightTimers();
    flightOverlay.classList.remove('launching','landed');
    flightOverlay.classList.add('is-open');
    flightOverlay.setAttribute('aria-hidden','false');
    document.body.style.overflow = 'hidden';
    flightCount.textContent = '3';
    flightCount.style.display = 'block';
    if (reduceMotion) {
      flightCount.style.display = 'none';
      flightOverlay.classList.add('launching');
      flightTimers.push(setTimeout(() => {
        flightOverlay.classList.remove('launching');
        flightOverlay.classList.add('landed');
      }, 1350));
      return;
    }
    flightTimers.push(setTimeout(() => { flightCount.textContent = '2'; }, 750));
    flightTimers.push(setTimeout(() => { flightCount.textContent = '1'; }, 1500));
    flightTimers.push(setTimeout(() => {
      flightOverlay.classList.add('launching');
      flightCount.style.display = 'none';
    }, 2250));
    flightTimers.push(setTimeout(() => {
      flightOverlay.classList.remove('launching');
      flightOverlay.classList.add('landed');
    }, 4550));
  };
  const closeFlight = () => {
    clearFlightTimers();
    flightOverlay.classList.remove('is-open','launching','landed');
    flightOverlay.setAttribute('aria-hidden','true');
    document.body.style.overflow = '';
  };
  if (flyButton && flightOverlay && flightClose) {
    flyButton.addEventListener('click',flyToMoon);
    flightClose.addEventListener('click',closeFlight);
    document.addEventListener('keydown',event => { if(event.key === 'Escape' && flightOverlay.classList.contains('is-open')) closeFlight(); });
  }

  const canvas = document.getElementById('starfield');
  const ctx = canvas && canvas.getContext('2d');

  // Тихое звёздное небо: звёзды медленно мерцают и плывут, не отвлекая от текста.
  if (ctx && !reduceMotion) {
    let width = 0, height = 0, stars = [], frame = 0, running = true;
    const makeStars = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      width = window.innerWidth; height = window.innerHeight;
      canvas.width = Math.round(width * dpr); canvas.height = Math.round(height * dpr);
      canvas.style.width = width + 'px'; canvas.style.height = height + 'px';
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const count = Math.min(105, Math.max(42, Math.floor(width * height / 11500)));
      stars = Array.from({length:count}, () => ({
        x:Math.random()*width, y:Math.random()*height,
        r:.45+Math.random()*1.15, phase:Math.random()*Math.PI*2,
        speed:.25+Math.random()*.7, drift:.08+Math.random()*.22
      }));
    };
    const draw = () => {
      if (!running) return;
      ctx.clearRect(0,0,width,height); frame += .012;
      for (const star of stars) {
        const glow = .28 + (Math.sin(frame*star.speed+star.phase)+1)*.27;
        ctx.beginPath(); ctx.arc(star.x,star.y,star.r,0,Math.PI*2);
        ctx.fillStyle = `rgba(210,231,255,${glow})`; ctx.shadowBlur = star.r*5;
        ctx.shadowColor = 'rgba(115,231,244,.65)'; ctx.fill(); ctx.shadowBlur = 0;
        star.y -= star.drift*.12;
        if (star.y < -3) { star.y = height+3; star.x = Math.random()*width; }
      }
      requestAnimationFrame(draw);
    };
    makeStars(); draw();
    window.addEventListener('resize',makeStars,{passive:true});
    document.addEventListener('visibilitychange',() => { running = !document.hidden; if(running) draw(); });
  }

  // Разделы и карточки мягко появляются по мере прокрутки.
  const revealItems = document.querySelectorAll('section:not(.hero) .section-kicker, section:not(.hero) h2, section:not(.hero) .intro, .dream-card, .memory .card, .letter');
  if ('IntersectionObserver' in window && !reduceMotion) {
    revealItems.forEach((item,index) => { item.classList.add('reveal'); item.style.transitionDelay = (index % 3) * 75 + 'ms'; });
    const observer = new IntersectionObserver(entries => {
      entries.forEach(entry => {
        if(entry.isIntersecting){ entry.target.classList.add('is-visible'); observer.unobserve(entry.target); }
      });
    },{threshold:.12,rootMargin:'0px 0px -35px 0px'});
    revealItems.forEach(item => observer.observe(item));
  }

  // Open tile copy in a centered dialog so the grid tiles stay image-sized.
  const tileModal = document.getElementById('tileModal');
  const tileDialogTitle = document.getElementById('tileDialogTitle');
  const tileDialogBody = document.getElementById('tileDialogBody');
  const tileDialogClose = document.getElementById('closeTileDialog');
  let tileReturnFocus = null;

  const closeTileDialog = () => {
    if (!tileModal || !tileModal.classList.contains('is-open')) return;
    tileModal.classList.remove('is-open');
    tileModal.setAttribute('aria-hidden','true');
    document.body.style.overflow = '';
    if (tileReturnFocus) tileReturnFocus.focus();
  };

  const openTileDialog = trigger => {
    const tile = trigger.closest('details.text-tile');
    const copy = tile && tile.querySelector('.text-tile-copy');
    if (!copy || !tileModal || !tileDialogTitle || !tileDialogBody || !tileDialogClose) return;
    tileReturnFocus = trigger;
    tileDialogTitle.textContent = (trigger.getAttribute('aria-label') || 'Текст').replace(/^Открыть блок:\s*/,'');
    tileDialogBody.innerHTML = copy.innerHTML;
    tileDialogBody.querySelectorAll('.reveal').forEach(item => item.classList.remove('reveal','is-visible'));
    tileModal.classList.add('is-open');
    tileModal.setAttribute('aria-hidden','false');
    document.body.style.overflow = 'hidden';
    tileDialogClose.focus();
  };

  document.addEventListener('click', event => {
    const trigger = event.target.closest('.text-tile-trigger');
    if (trigger && trigger.closest('details.text-tile')) {
      event.preventDefault();
      openTileDialog(trigger);
      return;
    }
    if (tileModal && (event.target === tileModal || event.target.hasAttribute('data-close-tile'))) closeTileDialog();
  });

  if (tileDialogClose) tileDialogClose.addEventListener('click', closeTileDialog);
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape') closeTileDialog();
  });

  const letterOpen = document.getElementById('openLetter');
  const letterModal = document.getElementById('letterDialog');
  const letterClose = document.getElementById('closeLetter');
  let letterReturnFocus = null;

  const closeLetter = () => {
    if (!letterModal || !letterModal.classList.contains('is-open')) return;
    letterModal.classList.remove('is-open');
    letterModal.setAttribute('aria-hidden','true');
    document.body.style.overflow = '';
    if (letterReturnFocus) letterReturnFocus.focus();
  };

  if (letterOpen && letterModal && letterClose) {
    letterOpen.addEventListener('click', () => {
      letterReturnFocus = letterOpen;
      letterModal.classList.add('is-open');
      letterModal.setAttribute('aria-hidden','false');
      document.body.style.overflow = 'hidden';
      letterClose.focus();
    });
    letterClose.addEventListener('click', closeLetter);
    letterModal.addEventListener('click', event => {
      if (event.target === letterModal || event.target.hasAttribute('data-close-letter')) closeLetter();
    });
    document.addEventListener('keydown', event => {
      if (event.key === 'Escape') closeLetter();
    });
  }

  const siteMusic = document.getElementById('siteMusic');
  if (siteMusic) {
    const startMusic = () => {
      const playAttempt = siteMusic.play();
      if (playAttempt && typeof playAttempt.then === 'function') {
        playAttempt.then(() => {
          document.removeEventListener('pointerdown', startMusic);
          document.removeEventListener('keydown', startMusic);
        }).catch(() => {});
      }
    };
    const autoPlayAttempt = siteMusic.play();
    if (autoPlayAttempt && typeof autoPlayAttempt.catch === 'function') {
      autoPlayAttempt.catch(() => {
        document.addEventListener('pointerdown', startMusic, { once:true });
        document.addEventListener('keydown', startMusic, { once:true });
      });
    }
  }
})();
