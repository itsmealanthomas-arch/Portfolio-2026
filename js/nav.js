/* Nav menu (from v8) + About Me overlay visibility. */
(function () {
  'use strict';

  /* ── About Me fixed overlays (fades, dots) only while the About section is on screen ── */
  const aboutWrapper = document.getElementById('about-scroll-wrapper');
  function updateAboutVisibility() {
    if (!aboutWrapper) return;
    const rect = aboutWrapper.getBoundingClientRect();
    document.body.classList.toggle('about-visible', rect.top < window.innerHeight && rect.bottom > 0);
  }
  window.addEventListener('scroll', updateAboutVisibility, { passive: true });
  updateAboutVisibility();

  /* ── Logo: refresh the site from the top ── */
  const logo = document.querySelector('.nav__logo');
  if (logo) {
    logo.setAttribute('role', 'link'); logo.setAttribute('tabindex', '0'); logo.setAttribute('aria-label', 'Alan Thomas - reload the site');
    const reload = () => { try { history.scrollRestoration = 'manual'; } catch (_) {} window.scrollTo(0, 0); location.reload(); };
    logo.addEventListener('click', reload);
    logo.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); reload(); } });
  }

  /* ── Hamburger menu ── */
  const btn  = document.getElementById('navHamburger');
  const menu = document.getElementById('navMenu');
  if (!btn || !menu) return;

  function openMenu() {
    btn.classList.add('is-open'); menu.classList.add('is-visible');
    btn.setAttribute('aria-label', 'Close menu'); menu.setAttribute('aria-hidden', 'false');
  }
  function closeMenu() {
    btn.classList.remove('is-open'); menu.classList.remove('is-visible');
    btn.setAttribute('aria-label', 'Open menu'); menu.setAttribute('aria-hidden', 'true');
  }
  btn.addEventListener('click', e => { e.stopPropagation(); menu.classList.contains('is-visible') ? closeMenu() : openMenu(); });
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && menu.classList.contains('is-visible')) { closeMenu(); btn.focus(); } });
  document.addEventListener('click', e => { if (!menu.contains(e.target) && e.target !== btn && menu.classList.contains('is-visible')) closeMenu(); });

  function scrollToSection(id) {
    const target = document.getElementById(id);
    if (!target) return;
    let top = target.getBoundingClientRect().top + window.scrollY;
    // Selected Works lives inside the banner→stage scroll track, after the banner phase
    if (id === 'sw-scroll-wrapper') top += (window.__swFirst || 2.05) * window.innerHeight;   // land on the first project, not the banner hand-off
    // jump straight to the section: no travelling through the sections in between
    if (window.__lenis) window.__lenis.scrollTo(top, { immediate: true, force: true });
    else window.scrollTo({ top, behavior: 'instant' });
    window.dispatchEvent(new Event('nav-jump'));   // tell the scroll-driven scenes to snap instead of easing across
  }
  menu.querySelectorAll('.nav__menu-link').forEach(link => {
    link.addEventListener('click', () => {
      const id = link.getAttribute('data-target');
      closeMenu();
      setTimeout(() => scrollToSection(id), 60);
    });
  });

  // "Back to top" in the footer
  document.querySelectorAll('a[href="#top"]').forEach(a =>
    a.addEventListener('click', e => { e.preventDefault(); 
      // straight to the top, the same way the menu jumps: no scrolling back through the page
      if (window.__lenis) window.__lenis.scrollTo(0, { immediate: true, force: true });
      else window.scrollTo({ top: 0, behavior: 'instant' });
      window.dispatchEvent(new Event('nav-jump')); }));
})();
