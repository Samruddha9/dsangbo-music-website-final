// Lightweight interactions for the DSangbo music educator website.
const heroIntroRoot = document.documentElement;
const heroIntroSection = document.querySelector('.hero');
const heroIntroContent = heroIntroSection?.querySelector('.hero-content');
const heroIntroMobileViewport = window.matchMedia('(max-width: 820px)');
const heroIntroMotionPreference = window.matchMedia('(prefers-reduced-motion: reduce)');
let heroIntroDwellTimer = 0;
let heroIntroTransitionTimer = 0;
let heroIntroFailSafeTimer = 0;
let heroIntroHasStarted = false;

function dispatchHeroIntroPhase(phase) {
  document.dispatchEvent(new CustomEvent('hero-intro-phasechange', {
    detail: { phase }
  }));
}

function removeHeroIntroMotionListener() {
  if (heroIntroMotionPreference.removeEventListener) {
    heroIntroMotionPreference.removeEventListener('change', onHeroIntroMotionChange);
  } else {
    heroIntroMotionPreference.removeListener(onHeroIntroMotionChange);
  }
}

function onHeroIntroPhaseChange(event) {
  if (event.detail?.phase !== 'complete') return;

  window.clearTimeout(heroIntroDwellTimer);
  window.clearTimeout(heroIntroTransitionTimer);
  window.clearTimeout(heroIntroFailSafeTimer);
  if (heroIntroContent) heroIntroContent.inert = false;
  removeHeroIntroMotionListener();
  document.removeEventListener('hero-intro-phasechange', onHeroIntroPhaseChange);
}

function restoreDesktopHero() {
  const introWasActive = heroIntroRoot.classList.contains('hero-intro-pending')
    || heroIntroRoot.classList.contains('hero-intro-transition');
  window.clearTimeout(heroIntroDwellTimer);
  window.clearTimeout(heroIntroTransitionTimer);
  window.clearTimeout(heroIntroFailSafeTimer);
  heroIntroRoot.classList.remove(
    'hero-intro-pending',
    'hero-intro-transition',
    'hero-intro-complete'
  );
  if (heroIntroContent) heroIntroContent.inert = false;
  removeHeroIntroMotionListener();
  document.removeEventListener('hero-intro-phasechange', onHeroIntroPhaseChange);
  if (introWasActive) dispatchHeroIntroPhase('complete');
}

function finishHeroIntro() {
  if (!heroIntroMobileViewport.matches) {
    restoreDesktopHero();
    return;
  }

  window.clearTimeout(heroIntroDwellTimer);
  window.clearTimeout(heroIntroTransitionTimer);
  window.clearTimeout(heroIntroFailSafeTimer);
  if (heroIntroContent) heroIntroContent.inert = false;
  const isActive = heroIntroRoot.classList.contains('hero-intro-pending')
    || heroIntroRoot.classList.contains('hero-intro-transition');
  if (isActive) {
    heroIntroRoot.classList.remove('hero-intro-pending', 'hero-intro-transition');
    heroIntroRoot.classList.add('hero-intro-complete');
    dispatchHeroIntroPhase('complete');
  }
  removeHeroIntroMotionListener();
}

function beginHeroIntroTransition() {
  if (!heroIntroMobileViewport.matches) {
    restoreDesktopHero();
    return;
  }
  if (!heroIntroRoot.classList.contains('hero-intro-pending')) return;
  if (heroIntroMotionPreference.matches) {
    finishHeroIntro();
    return;
  }

  heroIntroRoot.classList.remove('hero-intro-pending');
  heroIntroRoot.classList.add('hero-intro-transition');
  dispatchHeroIntroPhase('transition');
  heroIntroTransitionTimer = window.setTimeout(finishHeroIntro, 1200);
}

function onHeroIntroMotionChange(event) {
  if (event.matches) finishHeroIntro();
}

function waitForHeroImage(image) {
  if (typeof image.decode === 'function') return image.decode();

  return new Promise((resolve, reject) => {
    if (image.complete) {
      if (image.naturalWidth > 0) resolve();
      else reject(new Error('The Hero image did not load.'));
      return;
    }

    image.addEventListener('load', resolve, { once: true });
    image.addEventListener('error', () => reject(new Error('The Hero image did not load.')), {
      once: true
    });
  });
}

function startHeroIntro() {
  if (heroIntroHasStarted || !heroIntroMobileViewport.matches) return;
  if (heroIntroMotionPreference.matches) {
    heroIntroHasStarted = true;
    heroIntroRoot.classList.remove('hero-intro-pending', 'hero-intro-transition');
    heroIntroRoot.classList.add('hero-intro-complete');
    if (heroIntroContent) heroIntroContent.inert = false;
    return;
  }

  heroIntroHasStarted = true;
  heroIntroRoot.classList.remove('hero-intro-transition', 'hero-intro-complete');
  heroIntroRoot.classList.add('hero-intro-pending');
  dispatchHeroIntroPhase('opening');
  if (!heroIntroSection || !heroIntroContent) {
    finishHeroIntro();
    return;
  }

  heroIntroContent.inert = true;
  document.addEventListener('hero-intro-phasechange', onHeroIntroPhaseChange);
  if (heroIntroMotionPreference.addEventListener) {
    heroIntroMotionPreference.addEventListener('change', onHeroIntroMotionChange);
  } else {
    heroIntroMotionPreference.addListener(onHeroIntroMotionChange);
  }
  heroIntroFailSafeTimer = window.setTimeout(finishHeroIntro, 10000);

  const imageMatch = window.getComputedStyle(heroIntroSection, '::after').backgroundImage.match(
    /url\((?:"([^"]+)"|'([^']+)'|([^)]*))\)/
  );
  const imageSource = imageMatch && (imageMatch[1] || imageMatch[2] || imageMatch[3]);
  if (!imageSource) {
    console.warn('[Hero intro] Intro image URL is unavailable; skipping the introduction.');
    finishHeroIntro();
    return;
  }

  const image = new Image();
  let imageReady;
  try {
    image.src = new URL(imageSource, document.baseURI).href;
    imageReady = waitForHeroImage(image);
  } catch (error) {
    console.warn('[Hero intro] Intro image could not be prepared; skipping the introduction.', error);
    finishHeroIntro();
    return;
  }
  imageReady.then(() => {
    if (!heroIntroRoot.classList.contains('hero-intro-pending')) return;
    if (heroIntroMotionPreference.matches) {
      finishHeroIntro();
      return;
    }
    window.clearTimeout(heroIntroFailSafeTimer);
    document.dispatchEvent(new CustomEvent('hero-intro-ready'));
    heroIntroDwellTimer = window.setTimeout(beginHeroIntroTransition, 3000);
  }).catch(error => {
    console.warn('[Hero intro] Intro image failed to load or decode; skipping the introduction.', error);
    finishHeroIntro();
  });
}

function updateHeroIntroForViewport() {
  if (!heroIntroMobileViewport.matches) {
    restoreDesktopHero();
    return;
  }
  if (heroIntroMotionPreference.matches) {
    heroIntroHasStarted = true;
    if (heroIntroRoot.classList.contains('hero-intro-pending')
      || heroIntroRoot.classList.contains('hero-intro-transition')) {
      finishHeroIntro();
    } else {
      heroIntroRoot.classList.add('hero-intro-complete');
      if (heroIntroContent) heroIntroContent.inert = false;
    }
    return;
  }
  startHeroIntro();
}

if (heroIntroMobileViewport.addEventListener) {
  heroIntroMobileViewport.addEventListener('change', updateHeroIntroForViewport);
} else {
  heroIntroMobileViewport.addListener(updateHeroIntroForViewport);
}
updateHeroIntroForViewport();

const menuToggle = document.getElementById('menuToggle');
const sideMenu = document.getElementById('sidemenu');
const navIndicator = sideMenu?.querySelector('.nav-indicator');
const menuLinks = [...(sideMenu?.querySelectorAll('[data-nav-link]') ?? [])];
const dockLinks = [...(document.querySelector('.mobile-dock')?.querySelectorAll('[data-nav-link]') ?? [])];
const navLinks = [...menuLinks, ...dockLinks];
const navSections = [...new Set(navLinks
  .map(link => document.querySelector(link.getAttribute('href')))
  .filter(section => section instanceof HTMLElement))];

function positionActiveNavIndicator() {
  const activeLink = menuLinks.find(link => link.getAttribute('aria-current') === 'page');
  if (!activeLink || !navIndicator || !sideMenu) return;

  const menuBounds = sideMenu.getBoundingClientRect();
  const linkBounds = activeLink.getBoundingClientRect();
  navIndicator.style.width = `${linkBounds.width}px`;
  navIndicator.style.transform = `translateX(${linkBounds.left - menuBounds.left}px)`;
  sideMenu.classList.add('indicator-ready');
}

function setActiveNavLink(sectionId) {
  const activeHash = `#${sectionId}`;
  if (!navLinks.some(link => link.hash === activeHash)) return;

  navLinks.forEach(link => {
    if (link.hash === activeHash) link.setAttribute('aria-current', 'page');
    else link.removeAttribute('aria-current');
  });
  positionActiveNavIndicator();
}

const initialSectionId = window.location.hash.slice(1);
setActiveNavLink(navSections.some(section => section.id === initialSectionId) ? initialSectionId : 'header');
window.addEventListener('resize', positionActiveNavIndicator);
document.fonts?.ready.then(positionActiveNavIndicator);

if ('IntersectionObserver' in window && navSections.length) {
  const activeSectionObserver = new IntersectionObserver(entries => {
    const activeEntry = entries
      .filter(entry => entry.isIntersecting)
      .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top)[0];
    if (activeEntry) setActiveNavLink(activeEntry.target.id);
  }, { rootMargin: '-30% 0px -60% 0px', threshold: 0 });
  navSections.forEach(section => activeSectionObserver.observe(section));
}

const mobileDock = document.querySelector('.mobile-dock');
const heroSection = document.querySelector('.hero');
const shortMobileViewport = window.matchMedia('(max-width: 820px) and (max-height: 620px)');

function updateShortViewportDock() {
  if (!mobileDock || !heroSection) return;

  const heroBounds = heroSection.getBoundingClientRect();
  const heroIsVisible = heroBounds.bottom > 0 && heroBounds.top < window.innerHeight;
  document.body.classList.toggle('mobile-dock-in-flow', shortMobileViewport.matches && heroIsVisible);
}

if (mobileDock && heroSection) {
  updateShortViewportDock();
  window.addEventListener('scroll', updateShortViewportDock, { passive: true });
  window.addEventListener('resize', updateShortViewportDock);
  window.addEventListener('pageshow', updateShortViewportDock);
}

menuToggle?.addEventListener('click', () => {
  const isOpen = sideMenu.classList.toggle('open');
  menuToggle.setAttribute('aria-expanded', String(isOpen));
  menuToggle.setAttribute('aria-label', isOpen ? 'Close navigation' : 'Open navigation');
  menuToggle.innerHTML = isOpen ? '<i class="fas fa-times"></i>' : '<i class="fas fa-bars"></i>';
});
sideMenu?.querySelectorAll('a').forEach(link => link.addEventListener('click', () => {
  if (link.matches('[data-nav-link]')) setActiveNavLink(link.hash.slice(1));
  sideMenu.classList.remove('open');
  menuToggle?.setAttribute('aria-expanded', 'false');
  if (menuToggle) { menuToggle.innerHTML = '<i class="fas fa-bars"></i>'; menuToggle.setAttribute('aria-label', 'Open navigation'); }
  if (window.matchMedia('(max-width: 900px)').matches) window.setTimeout(() => menuToggle?.focus(), 0);
}));
dockLinks.forEach(link => link.addEventListener('click', () => setActiveNavLink(link.hash.slice(1))));
document.addEventListener('keydown', event => {
  if (event.key !== 'Escape' || !sideMenu?.classList.contains('open')) return;
  sideMenu.classList.remove('open');
  menuToggle?.setAttribute('aria-expanded', 'false');
  menuToggle?.setAttribute('aria-label', 'Open navigation');
  if (menuToggle) {
    menuToggle.innerHTML = '<i class="fas fa-bars"></i>';
    menuToggle.focus();
  }
});

// Accessible About tabs; retain the original tab content and IDs.
const tabs = [...document.querySelectorAll('[data-tab]')];
const tabPanels = [...document.querySelectorAll('.tab-panels .tab-panel')];
const tabPanelsContainer = document.querySelector('.tab-panels');

function reserveTabPanelHeight() {
  if (!tabPanelsContainer || !tabPanels.length) return;

  const activePanel = tabPanels.find(panel => panel.classList.contains('active')) ?? tabPanels[0];
  let tallestHeight = 0;

  tabPanels.forEach(panel => {
    panel.hidden = false;
    panel.style.position = 'absolute';
    panel.style.left = '0';
    panel.style.right = '0';
    panel.style.visibility = 'hidden';
    panel.style.pointerEvents = 'none';
    tallestHeight = Math.max(tallestHeight, panel.getBoundingClientRect().height);
  });

  tabPanelsContainer.style.height = `${tallestHeight}px`;
  tabPanels.forEach(panel => {
    panel.style.position = '';
    panel.style.left = '';
    panel.style.right = '';
    panel.style.visibility = '';
    panel.style.pointerEvents = '';
    panel.hidden = panel !== activePanel;
  });
}

if (tabPanelsContainer) {
  reserveTabPanelHeight();
  document.fonts?.ready.then(reserveTabPanelHeight);
  let resizeFrame = 0;
  window.addEventListener('resize', () => {
    cancelAnimationFrame(resizeFrame);
    resizeFrame = requestAnimationFrame(reserveTabPanelHeight);
  });
}

tabs.forEach(tab => tab.addEventListener('click', () => {
  tabs.forEach(item => { item.classList.remove('active'); item.setAttribute('aria-selected', 'false'); });
  document.querySelectorAll('.tab-panel').forEach(panel => { panel.classList.remove('active'); panel.hidden = true; });
  tab.classList.add('active'); tab.setAttribute('aria-selected', 'true');
  const panel = document.getElementById(tab.dataset.tab);
  if (panel) { panel.hidden = false; panel.classList.add('active'); }
}));

// Subtle reveal-on-scroll motion, with a graceful fallback for older browsers.
const revealItems = document.querySelectorAll('.reveal');
const revealMotionPreference = window.matchMedia('(prefers-reduced-motion: reduce)');
let typewriterObserver;
const typewriterRecords = [];
if ('IntersectionObserver' in window && !revealMotionPreference.matches) {
  document.documentElement.classList.add('motion-ready');
  const typewriterTargets = [
    { element: document.querySelector('.hero h1.reveal'), waitForHeroIntro: true },
    { element: document.querySelector('.about-copy > .section-title'), waitForHeroIntro: false },
    { element: document.querySelector('.services-section .section-heading .section-title'), waitForHeroIntro: false },
    { element: document.querySelector('.portfolio-section .section-heading .section-title'), waitForHeroIntro: false },
    { element: document.querySelector('.closing-quote .container.reveal > p'), waitForHeroIntro: false },
    { element: document.querySelector('.contact-copy > .section-title'), waitForHeroIntro: false }
  ];

  function getGraphemes(text) {
    if (typeof Intl.Segmenter === 'function') {
      return [...new Intl.Segmenter(undefined, { granularity: 'grapheme' }).segment(text)]
        .map(part => part.segment);
    }
    return Array.from(text);
  }

  function splitTypewriterText(element) {
    const accessibleText = element.cloneNode(true);
    accessibleText.querySelectorAll('br').forEach(lineBreak => lineBreak.replaceWith(' '));
    element.setAttribute('aria-label', accessibleText.textContent.replace(/\s+/g, ' ').trim());

    const walker = document.createTreeWalker(element, NodeFilter.SHOW_TEXT);
    const textNodes = [];
    while (walker.nextNode()) textNodes.push(walker.currentNode);

    const characters = [];
    textNodes.forEach(textNode => {
      const fragment = document.createDocumentFragment();
      getGraphemes(textNode.textContent).forEach(grapheme => {
        const character = document.createElement('span');
        character.textContent = grapheme;
        character.style.opacity = '0';
        characters.push(character);
        fragment.append(character);
      });
      textNode.replaceWith(fragment);
    });
    return characters;
  }

  typewriterTargets.forEach(target => {
    const element = target.element;
    const revealElement = element?.closest('.reveal');
    if (!element || !revealElement) return;
    typewriterRecords.push({
      element,
      revealElement,
      waitForHeroIntro: target.waitForHeroIntro,
      characters: splitTypewriterText(element),
      enteredViewport: false,
      revealSettled: false,
      revealWaitStarted: false,
      started: false,
      completed: false,
      timer: 0,
      revealTimer: 0,
      onRevealTransitionEnd: null
    });
  });

  function showTypewriterText(record) {
    window.clearTimeout(record.timer);
    record.characters.forEach(character => { character.style.opacity = '1'; });
    record.completed = true;
  }

  function startTypewriter(record) {
    if (record.started || record.completed) return;
    if (record.waitForHeroIntro
      && heroIntroMobileViewport.matches
      && !document.documentElement.classList.contains('hero-intro-complete')) return;

    record.started = true;
    let characterIndex = 0;
    const revealNextCharacter = () => {
      if (record.completed || characterIndex >= record.characters.length) {
        record.completed = true;
        return;
      }

      const character = record.characters[characterIndex];
      character.style.opacity = '1';
      characterIndex += 1;
      const pause = /[.!?,;:]/.test(character.textContent) ? 160 : 34;
      record.timer = window.setTimeout(revealNextCharacter, pause);
    };
    revealNextCharacter();
  }

  function maybeStartTypewriter(record) {
    if (record.enteredViewport && record.revealSettled) startTypewriter(record);
  }

  function waitForRevealTransition(record) {
    if (record.revealWaitStarted) return;
    record.revealWaitStarted = true;

    const revealStyle = window.getComputedStyle(record.revealElement);
    const durations = revealStyle.transitionDuration.split(',').map(value => {
      const time = value.trim();
      const amount = Number.parseFloat(time) || 0;
      return time.endsWith('ms') ? amount : amount * 1000;
    });
    const delays = revealStyle.transitionDelay.split(',').map(value => {
      const time = value.trim();
      const amount = Number.parseFloat(time) || 0;
      return time.endsWith('ms') ? amount : amount * 1000;
    });
    const transitionTime = Math.max(0, ...durations.map((duration, index) => (
      duration + delays[index % delays.length]
    )));

    const finishRevealWait = () => {
      if (record.revealSettled || window.getComputedStyle(record.revealElement).opacity !== '1') return;
      record.revealSettled = true;
      window.clearTimeout(record.revealTimer);
      record.revealElement.removeEventListener('transitionend', record.onRevealTransitionEnd);
      maybeStartTypewriter(record);
    };
    record.onRevealTransitionEnd = event => {
      if (event.target === record.revealElement
        && (event.propertyName === 'opacity' || event.propertyName === 'transform')) {
        finishRevealWait();
      }
    };
    record.revealElement.addEventListener('transitionend', record.onRevealTransitionEnd);
    record.revealTimer = window.setTimeout(finishRevealWait, transitionTime + 100);
    if (transitionTime === 0) requestAnimationFrame(finishRevealWait);
  }

  typewriterObserver = new IntersectionObserver((entries, observer) => {
    entries.forEach(entry => {
      if (!entry.isIntersecting) return;
      const record = typewriterRecords.find(item => item.element === entry.target);
      if (!record || record.enteredViewport) return;
      record.enteredViewport = true;
      observer.unobserve(entry.target);
      maybeStartTypewriter(record);
    });
  }, { threshold: 0.12, rootMargin: '0px 0px -35px 0px' });
  typewriterRecords.forEach(record => typewriterObserver.observe(record.element));

  const observer = new IntersectionObserver((entries, instance) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        entry.target.classList.add('is-visible');
        instance.unobserve(entry.target);
        typewriterRecords
          .filter(record => record.revealElement === entry.target)
          .forEach(waitForRevealTransition);
      }
    });
  }, { threshold: 0.12, rootMargin: '0px 0px -35px 0px' });
  revealItems.forEach(item => observer.observe(item));

  document.addEventListener('hero-intro-phasechange', event => {
    if (event.detail?.phase !== 'complete') return;
    typewriterRecords
      .filter(record => record.waitForHeroIntro)
      .forEach(maybeStartTypewriter);
  });

  const onTypewriterMotionPreferenceChange = event => {
    if (!event.matches) return;
    typewriterObserver.disconnect();
    typewriterRecords.forEach(showTypewriterText);
  };
  if (revealMotionPreference.addEventListener) {
    revealMotionPreference.addEventListener('change', onTypewriterMotionPreferenceChange);
  } else {
    revealMotionPreference.addListener(onTypewriterMotionPreferenceChange);
  }
} else { revealItems.forEach(item => item.classList.add('is-visible')); }

const squashStretchMotionPreference = window.matchMedia('(prefers-reduced-motion: reduce)');
const squashStretchControls = document.querySelectorAll([
  '.hero-actions > a.button.button-gold[href="#about"]',
  '.hero-actions > a.text-link[href="#services"]',
  '.contact-form-wrap form > button.button.button-gold[type="submit"]',
  '.nav-cv[href="Images/DSangbo-New-CV.pdf"][download]',
  '.nav-mobile-cv > a[href="Images/DSangbo-New-CV.pdf"][download]'
].join(','));
const squashStretchStates = new Map([...squashStretchControls].map(control => [control, {
  phase: 'idle',
  pointerId: null,
  keyboardKey: null,
  restingScale: '1 1',
  animation: null,
  clickGuardTimer: 0,
  ignoreNativeClick: false
}]));
const activeSquashStretchPointers = new Map();

function cancelSquashStretch(control) {
  const state = squashStretchStates.get(control);
  if (!state) return;

  if (state.pointerId !== null) activeSquashStretchPointers.delete(state.pointerId);
  if (state.clickGuardTimer) window.clearTimeout(state.clickGuardTimer);
  const animation = state.animation;
  state.animation = null;
  if (animation) animation.cancel();
  control.classList.remove('squash-stretch-pressed');
  state.phase = 'idle';
  state.pointerId = null;
  state.keyboardKey = null;
  state.clickGuardTimer = 0;
  state.ignoreNativeClick = false;
}

function beginSquashStretchPress(control) {
  if (squashStretchMotionPreference.matches
    || typeof control.animate !== 'function'
    || !window.CSS
    || !window.CSS.supports('scale', '1')) return false;

  cancelSquashStretch(control);
  const state = squashStretchStates.get(control);
  const computedScale = window.getComputedStyle(control).scale;
  state.restingScale = computedScale === 'none' ? '1 1' : computedScale;
  state.phase = 'pressed';
  control.classList.add('squash-stretch-pressed');
  return true;
}

function releaseSquashStretchPress(control) {
  const state = squashStretchStates.get(control);
  if (!state || state.phase !== 'pressed') return;
  if (squashStretchMotionPreference.matches) {
    cancelSquashStretch(control);
    return;
  }

  control.classList.remove('squash-stretch-pressed');
  state.phase = 'releasing';
  const releaseStretchScale = control.matches(
    '.nav-cv[href="Images/DSangbo-New-CV.pdf"][download], .nav-mobile-cv > a[href="Images/DSangbo-New-CV.pdf"][download]'
  ) ? '0.99 1.02' : '1.015 0.99';
  const animation = control.animate([
    { scale: '1.04 0.94', offset: 0 },
    { scale: releaseStretchScale, offset: 0.38 },
    { scale: state.restingScale, offset: 1 }
  ], {
    duration: 300,
    easing: 'cubic-bezier(.22,.61,.36,1)',
    fill: 'none'
  });
  state.animation = animation;
  const finish = () => {
    if (state.animation !== animation) return;
    state.animation = null;
    state.phase = 'idle';
  };
  animation.addEventListener('finish', finish, { once: true });
  animation.addEventListener('cancel', finish, { once: true });
}

function setSquashStretchClickGuard(state) {
  if (state.clickGuardTimer) window.clearTimeout(state.clickGuardTimer);
  state.ignoreNativeClick = true;
  state.clickGuardTimer = window.setTimeout(() => {
    state.ignoreNativeClick = false;
    state.clickGuardTimer = 0;
  }, 0);
}

squashStretchControls.forEach(control => {
  const state = squashStretchStates.get(control);
  control.addEventListener('pointerdown', event => {
    if (event.button !== 0 || !event.isPrimary) return;
    if (!beginSquashStretchPress(control)) return;
    state.pointerId = event.pointerId;
    activeSquashStretchPointers.set(event.pointerId, control);
  });
  control.addEventListener('lostpointercapture', event => {
    if (state.pointerId === event.pointerId) cancelSquashStretch(control);
  });
  control.addEventListener('keydown', event => {
    const isActivationKey = event.key === 'Enter'
      || (event.key === ' ' && control.matches('button[type="submit"]'));
    if (!isActivationKey || event.repeat || !beginSquashStretchPress(control)) return;
    state.keyboardKey = event.key;
  });
  control.addEventListener('click', event => {
    if (state.keyboardKey || state.ignoreNativeClick || event.detail !== 0) return;
    if (beginSquashStretchPress(control)) releaseSquashStretchPress(control);
  });
  control.addEventListener('pointercancel', () => cancelSquashStretch(control));
});

window.addEventListener('pointerup', event => {
  const control = activeSquashStretchPointers.get(event.pointerId);
  if (!control) return;

  const state = squashStretchStates.get(control);
  activeSquashStretchPointers.delete(event.pointerId);
  state.pointerId = null;
  if (event.target === control || (event.target instanceof Node && control.contains(event.target))) {
    setSquashStretchClickGuard(state);
    releaseSquashStretchPress(control);
  } else {
    cancelSquashStretch(control);
  }
}, true);
window.addEventListener('pointercancel', event => {
  const control = activeSquashStretchPointers.get(event.pointerId);
  if (control) cancelSquashStretch(control);
}, true);
window.addEventListener('keyup', event => {
  squashStretchStates.forEach((state, control) => {
    if (state.keyboardKey !== event.key) return;
    state.keyboardKey = null;
    setSquashStretchClickGuard(state);
    releaseSquashStretchPress(control);
  });
}, true);
window.addEventListener('blur', () => {
  squashStretchControls.forEach(cancelSquashStretch);
});

const onSquashStretchMotionPreferenceChange = event => {
  if (!event.matches) return;
  squashStretchControls.forEach(cancelSquashStretch);
};
if (squashStretchMotionPreference.addEventListener) {
  squashStretchMotionPreference.addEventListener('change', onSquashStretchMotionPreferenceChange);
} else {
  squashStretchMotionPreference.addListener(onSquashStretchMotionPreferenceChange);
}


/* Enquiry wizard — conditional step-by-step contact flow ending in a WhatsApp handoff. */
(() => {
  const root = document.getElementById('enquiryWizard');
  if (!root) return;

  const stepHost = document.getElementById('wizardStepHost');
  const progressEl = document.getElementById('wizardProgress');
  const stepCountEl = document.getElementById('wizardStepCount');
  const errorEl = document.getElementById('wizardError');
  const navEl = document.getElementById('wizardNav');
  const backBtn = document.getElementById('wizardBack');
  const nextBtn = document.getElementById('wizardNext');
  const statusEl = document.getElementById('wizardStatus');

  const WHATSAPP_NUMBER = '919226820758';

  const PERSON_OPTIONS = [
    ['myself', 'Myself'],
    ['child', 'My child'],
    ['other', 'Another person']
  ];
  const LEVEL_LESSON_OPTIONS = [
    ['beginner', 'Beginner'],
    ['some', 'Some experience'],
    ['exam', 'Exam preparation']
  ];
  const LEVEL_VIOLIN_OPTIONS = [
    ['beginner', 'Beginner'],
    ['some', 'Some experience'],
    ['trinity', 'Trinity exam preparation']
  ];
  const LEVEL_GENERIC_OPTIONS = [
    ['beginner', 'Beginner'],
    ['some', 'Some experience'],
    ['advanced', 'Advanced']
  ];
  const GUIDANCE_OPTIONS = [
    ['exam', 'Exam & competition prep'],
    ['coaching', 'Performance coaching'],
    ['career', 'Career guidance'],
    ['general', 'General mentorship']
  ];
  const EVENT_OPTIONS = [
    ['family', 'Family music show'],
    ['private', 'Private event or celebration'],
    ['live', 'Live performance'],
    ['other', 'Other musical event']
  ];
  const CATEGORY_ICONS = {
    piano: 'fa-solid fa-keyboard',
    violin: 'fa-solid fa-music',
    other: 'fa-solid fa-guitar',
    mentoring: 'fa-solid fa-user-graduate',
    bookings: 'fa-solid fa-microphone-lines'
  };

  const CATEGORIES = [
    {
      id: 'piano',
      label: 'Piano lessons',
      steps: [
        { kind: 'choice', key: 'person', q: 'Who is the lesson for?', options: PERSON_OPTIONS, required: true },
        { kind: 'choice', key: 'level', q: "What is the learner's experience level?", options: LEVEL_LESSON_OPTIONS, required: true },
        { kind: 'textarea', key: 'notes', q: 'Any requirements or goals?', hint: '(schedule, location, genre — optional)', maxlength: 500 }
      ]
    },
    {
      id: 'violin',
      label: 'Violin lessons',
      steps: [
        { kind: 'choice', key: 'person', q: 'Who is the lesson for?', options: PERSON_OPTIONS, required: true },
        { kind: 'choice', key: 'level', q: "What is the learner's experience level?", options: LEVEL_VIOLIN_OPTIONS, required: true },
        { kind: 'textarea', key: 'notes', q: 'Any requirements or goals?', hint: '(schedule, location, genre — optional)', maxlength: 500 }
      ]
    },
    {
      id: 'other',
      label: 'Other instrument lessons',
      steps: [
        { kind: 'text', key: 'instrument', q: 'Which instrument are you interested in?', required: true, maxlength: 60, placeholder: 'e.g. Mandolin, Keyboard, Guitar' },
        { kind: 'choice', key: 'person', q: 'Who is the lesson for?', options: PERSON_OPTIONS, required: true },
        {
          kind: 'combo', key: 'levelnotes', q: 'Experience level and any requirements?',
          fields: [
            { kind: 'choice', key: 'level', label: 'Experience level', options: LEVEL_GENERIC_OPTIONS, required: true },
            { kind: 'textarea', key: 'notes', label: 'Any additional requirements?', maxlength: 500 }
          ]
        }
      ]
    },
    {
      id: 'mentoring',
      label: 'Music mentoring',
      steps: [
        { kind: 'choice', key: 'guidance', q: 'What kind of musical guidance do you need?', options: GUIDANCE_OPTIONS, required: true },
        { kind: 'choice', key: 'level', q: 'What is your current experience level?', options: LEVEL_GENERIC_OPTIONS, required: true },
        { kind: 'textarea', key: 'achieve', q: 'What would you like to achieve?', hint: '(optional)', maxlength: 500 }
      ]
    },
    {
      id: 'bookings',
      label: 'Live performances and bookings',
      steps: [
        { kind: 'choice', key: 'event', q: 'What type of event is it?', options: EVENT_OPTIONS, required: true },
        { kind: 'dateflex', key: 'date', q: 'What is the proposed event date?', required: true },
        { kind: 'text', key: 'location', q: 'Where will the event take place?', required: true, maxlength: 120, placeholder: 'City or venue' },
        { kind: 'textarea', key: 'performance', q: 'Tell us about the performance', hint: '(duration, style, ensemble size — optional)', maxlength: 500 }
      ]
    }
  ];

  const CONTACT_STEP = { kind: 'contact', key: 'contact' };
  const REVIEW_STEP = { kind: 'review', key: 'review' };

  const state = {
    category: null,
    stepIndex: 0,
    answers: {},
    contact: { name: '', whatsapp: '' }
  };
  let waClickLock = false;

  function esc(value) {
    return String(value).replace(/[&<>"']/g, char => ({
      '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
    }[char]));
  }

  function categoryDef() {
    return CATEGORIES.find(cat => cat.id === state.category) || null;
  }

  function answersFor(catId) {
    if (!state.answers[catId]) state.answers[catId] = {};
    return state.answers[catId];
  }

  function currentPath() {
    const steps = [{ kind: 'category', key: 'category' }];
    const cat = categoryDef();
    if (cat) steps.push(...cat.steps, CONTACT_STEP, REVIEW_STEP);
    return steps;
  }

  function choiceCardsHTML(name, options, current, icons) {
    return options.map(([value, label]) => {
      const icon = icons && icons[value] ? icons[value] : '';
      const iconHtml = icon
        ? `<span class="choice-icon" aria-hidden="true"><i class="${icon}"></i></span>`
        : '';
      return `<label class="choice-card">`
        + `<input type="radio" name="${esc(name)}" value="${esc(value)}"${current === value ? ' checked' : ''}>`
        + iconHtml
        + `<span class="choice-text">${esc(label)}</span>`
        + `<i class="fa-solid fa-check choice-check" aria-hidden="true"></i></label>`;
    }).join('');
  }

  function questionHTML(text, hint) {
    return `<h3 class="wizard-question" tabindex="-1">${esc(text)}</h3>`
      + (hint ? `<p class="wizard-hint">${esc(hint)}</p>` : '');
  }

  function renderStepHTML(step) {
    const cat = categoryDef();
    const answers = cat ? answersFor(cat.id) : {};
    let inner = '';

    if (step.kind === 'category') {
      inner = questionHTML('What are you interested in?')
        + `<div class="choice-list">${choiceCardsHTML('wf-category', CATEGORIES.map(item => [item.id, item.label]), state.category, CATEGORY_ICONS)}</div>`;
    } else if (step.kind === 'choice') {
      inner = questionHTML(step.q)
        + `<div class="choice-list">${choiceCardsHTML(`wf-${step.key}`, step.options, answers[step.key])}</div>`;
    } else if (step.kind === 'text') {
      inner = questionHTML(step.q, step.hint)
        + `<input class="wizard-input" id="wf-${step.key}" name="wf-${step.key}" type="text" maxlength="${step.maxlength || 120}" placeholder="${esc(step.placeholder || '')}" aria-label="${esc(step.q)}" value="${esc(answers[step.key] || '')}">`;
    } else if (step.kind === 'textarea') {
      inner = questionHTML(step.q, step.hint)
        + `<textarea class="wizard-input" id="wf-${step.key}" name="wf-${step.key}" rows="4" maxlength="${step.maxlength || 500}" placeholder="${esc(step.hint || '')}" aria-label="${esc(step.q)}">${esc(answers[step.key] || '')}</textarea>`;
    } else if (step.kind === 'combo') {
      inner = questionHTML(step.q);
      step.fields.forEach(field => {
        if (field.kind === 'choice') {
          inner += `<p class="field-tag">${esc(field.label)}</p><div class="choice-list">${choiceCardsHTML(`wf-${field.key}`, field.options, answers[field.key])}</div>`;
        } else {
          inner += `<label class="wizard-label" for="wf-${field.key}">${esc(field.label)}</label>`
            + `<textarea class="wizard-input" id="wf-${field.key}" name="wf-${field.key}" rows="3" maxlength="${field.maxlength || 500}" aria-label="${esc(field.label)}">${esc(answers[field.key] || '')}</textarea>`;
        }
      });
    } else if (step.kind === 'dateflex') {
      const kind = answers.dateKind || '';
      inner = questionHTML(step.q)
        + `<div class="choice-list">`
        + `<label class="choice-card"><input type="radio" name="wf-dateKind" value="specific"${kind === 'specific' ? ' checked' : ''}><span class="choice-text">I have a specific date</span><i class="fa-solid fa-check choice-check" aria-hidden="true"></i></label>`
        + `<label class="choice-card"><input type="radio" name="wf-dateKind" value="flexible"${kind === 'flexible' ? ' checked' : ''}><span class="choice-text">Date to be discussed (flexible)</span><i class="fa-solid fa-check choice-check" aria-hidden="true"></i></label>`
        + `</div>`
        + `<div id="wf-dateWrap"${kind === 'specific' ? '' : ' hidden'}>`
        + `<label class="wizard-label" for="wf-date">Event date</label>`
        + `<input class="wizard-input" id="wf-date" name="wf-date" type="date" value="${esc(answers.date || '')}" aria-label="Proposed event date">`
        + `</div>`;
    } else if (step.kind === 'contact') {
      inner = questionHTML('Your details', 'Almost done — where should D Sang reach you?')
        + `<div class="contact-fields">`
        + `<div class="contact-field"><label class="wizard-label" for="wf-vname">Your name</label>`
        + `<input class="wizard-input" id="wf-vname" name="wf-vname" type="text" autocomplete="name" maxlength="80" placeholder="Your name" value="${esc(state.contact.name)}" aria-required="true"></div>`
        + `<div class="contact-field"><label class="wizard-label" for="wf-whatsapp">Your WhatsApp number</label>`
        + `<input class="wizard-input" id="wf-whatsapp" name="wf-whatsapp" type="tel" inputmode="tel" autocomplete="tel" maxlength="20" placeholder="+91 98765 43210" value="${esc(state.contact.whatsapp)}" aria-required="true">`
        + `<p class="field-hint">Include country code if you're outside India.</p></div>`
        + `</div>`;
    } else if (step.kind === 'review') {
      inner = questionHTML('Review your enquiry', 'Your enquiry is ready. Continue to WhatsApp and press Send to share it with D Sang.')
        + `<dl class="review-list" id="reviewList"></dl>`
        + `<div class="review-actions">`
        + `<button type="button" class="wizard-back" id="wizardReviewBack"><i class="fa-solid fa-arrow-left" aria-hidden="true"></i> Back</button>`
        + `<button type="button" class="wizard-restart" id="wizardRestart"><i class="fa-solid fa-arrow-rotate-left" aria-hidden="true"></i> Start over</button>`
        + `<a class="button button-gold wizard-send" id="wizardSend" href="#" target="_blank" rel="noopener">Continue to WhatsApp <span>↗</span></a>`
        + `</div>`;
    }

    return `<div class="wstep">${inner}</div>`;
  }

  function reviewRows() {
    const cat = categoryDef();
    const answers = answersFor(cat.id);
    const rows = [
      ['Your name', state.contact.name.trim()],
      ['Your WhatsApp number', state.contact.whatsapp.trim()],
      ['Interested in', cat.label]
    ];
    const pushIfFilled = (label, value) => {
      if (value && String(value).trim()) rows.push([label, String(value).trim()]);
    };
    const stripQuestionMark = text => String(text).replace(/\?$/, '');

    cat.steps.forEach(step => {
      if (step.kind === 'choice') {
        const found = step.options.find(option => option[0] === answers[step.key]);
        if (found) rows.push([stripQuestionMark(step.q), found[1]]);
      } else if (step.kind === 'text' || step.kind === 'textarea') {
        pushIfFilled(stripQuestionMark(step.q), answers[step.key]);
      } else if (step.kind === 'combo') {
        step.fields.forEach(field => {
          if (field.kind === 'choice') {
            const found = field.options.find(option => option[0] === answers[field.key]);
            if (found) rows.push([stripQuestionMark(field.label), found[1]]);
          } else {
            pushIfFilled(stripQuestionMark(field.label), answers[field.key]);
          }
        });
      } else if (step.kind === 'dateflex') {
        rows.push(['Proposed event date', answers.dateKind === 'specific' ? formatDate(answers.date) : 'Date to be discussed (flexible)']);
      }
    });
    return rows;
  }

  function formatDate(value) {
    const date = new Date(`${value}T00:00:00`);
    return Number.isNaN(date.getTime())
      ? value
      : date.toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' });
  }

  function buildMessage() {
    const cat = categoryDef();
    const lines = [
      'New enquiry — DSangbo website',
      '',
      `Name: ${state.contact.name.trim()}`,
      '',
      `WhatsApp: ${state.contact.whatsapp.trim()}`,
      '',
      `Interested in: ${cat.label}`,
      ''
    ];
    reviewRows().slice(3).forEach(([label, value]) => lines.push(`${label}: ${value}`));
    lines.push('', '— Sent from the DSangbo website');
    return lines.join('\n');
  }

  function setupReview() {
    const rows = reviewRows();
    const list = document.getElementById('reviewList');
    if (list) {
      list.innerHTML = rows.map(([label, value]) =>
        `<div class="review-row"><dt>${esc(label)}</dt><dd>${esc(value)}</dd></div>`
      ).join('');
    }
    const send = document.getElementById('wizardSend');
    if (send) {
      send.href = `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(buildMessage())}`;
      send.addEventListener('click', onWhatsAppClick);
    }
    document.getElementById('wizardReviewBack')
      ?.addEventListener('click', () => showStep(state.stepIndex - 1));
    document.getElementById('wizardRestart')?.addEventListener('click', startOver);
  }

  function onWhatsAppClick(event) {
    if (waClickLock) {
      event.preventDefault();
      return;
    }
    waClickLock = true;
    statusEl.textContent = 'Opening WhatsApp…';
    window.setTimeout(() => { waClickLock = false; }, 2000);
  }

  function focusStep(step) {
    const fieldStep = step.kind === 'text' || step.kind === 'textarea' || step.kind === 'contact';
    const target = fieldStep
      ? stepHost.querySelector('input:not([type="radio"]), textarea')
      : stepHost.querySelector('.wizard-question');
    if (target) target.focus({ preventScroll: true });
  }

  function showStep(index) {
    const path = currentPath();
    state.stepIndex = Math.max(0, Math.min(index, path.length - 1));
    const step = path[state.stepIndex];
    clearError();

    progressEl.innerHTML = path.map((_, i) =>
      `<span class="seg${i < state.stepIndex ? ' done' : i === state.stepIndex ? ' current' : ''}"></span>`
    ).join('');
    stepHost.innerHTML = renderStepHTML(step);
    stepCountEl.textContent = `Step ${state.stepIndex + 1} of ${path.length}`;
    statusEl.textContent = '';

    const isReview = step.kind === 'review';
    navEl.hidden = isReview;
    backBtn.hidden = state.stepIndex === 0;
    nextBtn.innerHTML = step.kind === 'contact'
      ? 'Review enquiry <span>→</span>'
      : 'Next <span>→</span>';

    if (isReview) setupReview();
    focusStep(step);
  }

  function clearError() {
    errorEl.hidden = true;
    errorEl.textContent = '';
    stepHost.querySelectorAll('[aria-invalid="true"]').forEach(el => el.removeAttribute('aria-invalid'));
  }

  function showError(result) {
    errorEl.textContent = result.msg;
    errorEl.hidden = false;
    if (result.el) {
      result.el.setAttribute('aria-invalid', 'true');
      result.el.focus({ preventScroll: true });
    }
  }

  function isValidWhatsApp(value) {
    let cleaned = value.trim().replace(/[\s\-().]/g, '');
    if (cleaned.indexOf('00') === 0) cleaned = cleaned.slice(2);
    return /^\+?\d{8,15}$/.test(cleaned);
  }

  function validateStep(step) {
    const q = selector => stepHost.querySelector(selector);

    if (step.kind === 'category') {
      if (!q('input[name="wf-category"]:checked')) {
        return { ok: false, msg: 'Please choose what you are interested in.', el: q('input[name="wf-category"]') };
      }
      return { ok: true };
    }
    if (step.kind === 'choice') {
      if (!q(`input[name="wf-${step.key}"]:checked`)) {
        return { ok: false, msg: 'Please choose an option to continue.', el: q(`input[name="wf-${step.key}"]`) };
      }
      return { ok: true };
    }
    if (step.kind === 'text') {
      const el = q(`[name="wf-${step.key}"]`);
      if (step.required && el && !el.value.trim()) {
        return { ok: false, msg: 'This field is required — please fill it in to continue.', el };
      }
      return { ok: true };
    }
    if (step.kind === 'textarea') return { ok: true };
    if (step.kind === 'combo') {
      for (const field of step.fields) {
        if (field.kind === 'choice' && !q(`input[name="wf-${field.key}"]:checked`)) {
          return { ok: false, msg: 'Please choose an option to continue.', el: q(`input[name="wf-${field.key}"]`) };
        }
      }
      return { ok: true };
    }
    if (step.kind === 'dateflex') {
      const kindEl = q('input[name="wf-dateKind"]:checked');
      if (!kindEl) {
        return { ok: false, msg: 'Please choose a date option to continue.', el: q('input[name="wf-dateKind"]') };
      }
      if (kindEl.value === 'specific') {
        const dateEl = q('[name="wf-date"]');
        const value = dateEl ? dateEl.value : '';
        if (!value || Number.isNaN(new Date(`${value}T00:00:00`).getTime())) {
          return { ok: false, msg: 'Please choose a date, or select "Date to be discussed".', el: dateEl };
        }
      }
      return { ok: true };
    }
    if (step.kind === 'contact') {
      const nameEl = q('[name="wf-vname"]');
      const waEl = q('[name="wf-whatsapp"]');
      if (nameEl && !nameEl.value.trim()) {
        return { ok: false, msg: 'Please enter your name to continue.', el: nameEl };
      }
      if (waEl && !isValidWhatsApp(waEl.value)) {
        return { ok: false, msg: 'Please enter a valid WhatsApp number (8–15 digits, with country code if outside India).', el: waEl };
      }
      return { ok: true };
    }
    return { ok: true };
  }

  function goNext() {
    const step = currentPath()[state.stepIndex];
    const result = validateStep(step);
    if (!result.ok) {
      showError(result);
      return;
    }
    showStep(state.stepIndex + 1);
  }

  function startOver() {
    state.category = null;
    state.stepIndex = 0;
    state.answers = {};
    state.contact = { name: '', whatsapp: '' };
    showStep(0);
  }

  backBtn.addEventListener('click', () => showStep(state.stepIndex - 1));
  nextBtn.addEventListener('click', goNext);

  stepHost.addEventListener('change', event => {
    const target = event.target;
    if (!(target instanceof HTMLInputElement) || target.type !== 'radio') return;
    const match = target.name && target.name.match(/^wf-(.+)$/);
    if (!match) return;
    const key = match[1];
    if (key === 'category') {
      state.category = target.value;
    } else if (state.category) {
      answersFor(state.category)[key] = target.value;
    }
    if (key === 'dateKind') {
      const wrap = document.getElementById('wf-dateWrap');
      if (wrap) wrap.hidden = target.value !== 'specific';
    }
    clearError();
  });

  stepHost.addEventListener('input', event => {
    const target = event.target;
    if (!(target instanceof HTMLInputElement || target instanceof HTMLTextAreaElement)) return;
    const match = target.name && target.name.match(/^wf-(.+)$/);
    if (!match) return;
    const key = match[1];
    if (key === 'vname') state.contact.name = target.value;
    else if (key === 'whatsapp') state.contact.whatsapp = target.value;
    else if (state.category) answersFor(state.category)[key] = target.value;
    clearError();
  });

  stepHost.addEventListener('keydown', event => {
    if (event.key !== 'Enter') return;
    const target = event.target;
    if (target instanceof HTMLInputElement
      && ['text', 'tel', 'date'].includes(target.type)
      && !navEl.hidden) {
      event.preventDefault();
      nextBtn.click();
    }
  });

  showStep(0);
})();
