function initSlide() {
  const container = document.querySelector('.slide-container');
  if (!container) return;
  const slides = container.querySelectorAll('.slide');
  const dots = document.querySelectorAll('.slide-dots .dot');
  if (!slides.length) return;

  let index = 0;
  const active = Array.from(slides).findIndex(s => s.classList.contains('active'));
  if (active >= 0) index = active;

  function show(i) {
    slides.forEach(s => s.classList.remove('active'));
    if (dots.length) dots.forEach(d => d.classList.remove('active'));
    slides[i].classList.add('active');
    if (dots[i]) dots[i].classList.add('active');
  }

  if (dots.length > 0) {
    dots.forEach((d, i) => {
      d.onclick = () => {
        index = i;
        show(index);
      };
    });
  }

  if (container._slideTimer) clearInterval(container._slideTimer);
  container._slideTimer = setInterval(() => {
    index = (index + 1) % slides.length;
    show(index);
  }, 5000);
}

document.addEventListener('DOMContentLoaded', initSlide);
document.addEventListener('pjax:complete', initSlide);
