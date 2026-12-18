// Shared helpers
const isTouch = matchMedia('(hover: none), (pointer: coarse)').matches;
const sleep = ms => new Promise(r => setTimeout(r, ms));

// Cursor
const dot = document.getElementById('dot');
const follower = document.getElementById('follower');

if(dot && follower && !isTouch) {
  let mouseX = 0, mouseY = 0;
  let followerX = 0, followerY = 0;
  const ease = 0.12;

  window.addEventListener('mousemove', (e) => {
    mouseX = e.clientX;
    mouseY = e.clientY;
    dot.style.left = mouseX + 'px';
    dot.style.top = mouseY + 'px';
  });

  (function render() {
    followerX += (mouseX - followerX) * ease;
    followerY += (mouseY - followerY) * ease;
    follower.style.left = followerX + 'px';
    follower.style.top = followerY + 'px';
    requestAnimationFrame(render);
  })();

  document.addEventListener('mouseover', (e) => {
    const isHoverTarget = e.target.closest('button, a, input[type="submit"], .btn, .pnlm-controls');
    if (isHoverTarget) {
      follower.classList.add('hovering');
    } else {
      follower.classList.remove('hovering');
    }
  });
}

// Nav highlight on scroll
// Works on any page where nav links point at "#section-id" and sections have ids.
// On pages without matching sections, it simply does nothing.
const navLinks = document.querySelectorAll('#nav a');
const navSections = document.querySelectorAll('section[id]');

if (navLinks.length && navSections.length) {
    const observer = new IntersectionObserver((entries) => {
        entries.forEach((entry) => {
            if (!entry.isIntersecting) return;
            navLinks.forEach(link => link.classList.remove('active'));
            const active = document.querySelector(`#nav a[href="#${entry.target.id}"]`);
            if (active) active.classList.add('active');
        });
    }, { rootMargin: '-50% 0px -50% 0px' });

    navSections.forEach(section => observer.observe(section));
}
