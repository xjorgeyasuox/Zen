(() => {
 const carousel = document.getElementById('social-carousel');
 const controls = document.querySelector('.social-controls');
 const [previous, next] = controls.querySelectorAll('button');
 const [firstCard, secondCard] = carousel.children;
 const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');

 function updateControls() {
  const remaining = carousel.scrollWidth - carousel.clientWidth - carousel.scrollLeft;
  previous.setAttribute('aria-disabled', carousel.scrollLeft <= 1);
  next.setAttribute('aria-disabled', remaining <= 1);
 }

 function move(button, direction) {
  if (button.getAttribute('aria-disabled') === 'true') return;
  const step = secondCard.getBoundingClientRect().left - firstCard.getBoundingClientRect().left;
  const index = Math.round(carousel.scrollLeft / step);
  carousel.scrollTo({left: (index + direction) * step, behavior: reducedMotion.matches ? 'instant' : 'smooth'});
 }

 previous.addEventListener('click', () => move(previous, -1));
 next.addEventListener('click', () => move(next, 1));
 carousel.addEventListener('scroll', updateControls, {passive: true});
 new ResizeObserver(updateControls).observe(carousel);
 controls.hidden = false;
 updateControls();
})();
