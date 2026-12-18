// Hero
(() => {
  // Tweak these. Units are pixels of your 2560x1440 artwork.
    const CFG = {
    zoom: 1,
    maxX: 130,
    maxY: 85,
    radius: 400,
    delay: 0.12,
    glossFollow: 0.5,
    // click sequence
    flickerMs: 60,        // each on/off step of a flash
    centerDelay: 0.06,    // lower = snappier return to center
    erraticDelay: 0.035,  // lower = twitchier eye movement
    erraticMs: 1100,      // length of each erratic phase
    holdMs: 2600,         // final dilation hold
    fadeMs: 1500          // keep equal to the CSS .is-fading transition
  };

  const hero = document.querySelector('.eye-hero');
  const stage = hero.querySelector('.eye-stage');
  const layers = hero.querySelectorAll('.eye-in');
  const gloss = hero.querySelector('.eye-gloss');

  const target = { x: 0, y: 0 };   // -1..1, follows the pointer
  const pos = { x: 0, y: 0 };
  const jitter = { x: 0, y: 0 };   // erratic target
  let lastMove = -1e9;
  let mode = 'follow';             // 'follow' | 'center' | 'erratic'
  let busy = false;                // true while the click sequence runs
  let arrive = null;               // resolves when the eye reaches the center

  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const dilate = on => hero.classList.toggle('is-dilated', on);

  // Pointer position relative to the eye centre, in artwork pixels
  function toArt(e) {
    const r = stage.getBoundingClientRect();
    return {
      x: (e.clientX - r.left) / r.width * 2560 - 1280,
      y: (e.clientY - r.top) / r.height * 1440 - 720
    };
  }

  function look(e) {
    const p = toArt(e);
    const len = Math.hypot(p.x, p.y);
    const k = len ? Math.min(len / 900, 1) / len : 0;
    target.x = p.x * k;
    target.y = p.y * k;
    lastMove = performance.now();
  }
  addEventListener('pointermove', look);

  // ---- Click sequence ----
  function goCenter() {
    mode = 'center';
    return new Promise(resolve => { arrive = resolve; });
  }

    // n on/off pulses. If keepOn, the last pulse stays on instead of turning off.
  async function flash(n, keepOn = false) {
    for (let i = 0; i < n; i++) {
      dilate(true);
      await sleep(CFG.flickerMs);
      if (keepOn && i === n - 1) return;         // leave it dilated
      dilate(false);
      await sleep(CFG.flickerMs);
    }
  }

  async function erratic(ms) {                   // random darting around
    mode = 'erratic';
    const end = performance.now() + ms;
    while (performance.now() < end) {
      const a = Math.random() * Math.PI * 2;
      const r = 0.4 + Math.random() * 0.6;
      jitter.x = Math.cos(a) * r;
      jitter.y = Math.sin(a) * r;
      await sleep(90 + Math.random() * 170);
    }
  }

  async function holdAndFade() {
    dilate(true);
    await sleep(CFG.holdMs);
    hero.classList.add('is-fading');             // enables the slow CSS fade
    dilate(false);
    mode = 'follow';                             // eye follows the cursor again while fading
    await sleep(CFG.fadeMs);
    hero.classList.remove('is-fading');
  }

    async function sequence() {
    busy = true;
    hero.classList.remove('is-blinking');
    if (!still) {
      await goCenter();  await flash(1);  await erratic(CFG.erraticMs);   // 1 flash
      await goCenter();  await flash(2);  await erratic(CFG.erraticMs);   // 2 flashes
      await goCenter();  await flash(3, true);                            // 3 flashes, stays on
    } else {
      await goCenter();
      dilate(true);
    }
    await holdAndFade();
    busy = false;
  }

  hero.addEventListener('pointerdown', e => {
    const p = toArt(e);
    if (Math.hypot(p.x, p.y) > CFG.radius) return look(e);
    if (busy) return;
    sequence();
  });

  // ---- Blinking ----
  function blink() {
    if (!busy) {
      hero.classList.add('is-blinking');
      setTimeout(() => hero.classList.remove('is-blinking'), 200);
    }
    setTimeout(blink, 2000 + Math.random() * 4000);
  }
  setTimeout(blink, 2000);

  let prev = performance.now();

    function frame(now) {
    const dt = Math.min((now - prev) / 1000, 0.05);
    prev = now;

    let tx = target.x, ty = target.y, delay = CFG.delay;
    if (mode === 'center') {
      tx = ty = 0;
      delay = CFG.centerDelay;
    } else if (mode === 'erratic') {
      tx = jitter.x; ty = jitter.y;
      delay = CFG.erraticDelay;
    } else if (now - lastMove > 3000 && !still) {
      tx = Math.sin(now / 1700) * 0.5;
      ty = Math.sin(now / 2300) * 0.3;
    }

    const k = 1 - Math.exp(-dt / delay);
    pos.x += (tx - pos.x) * k;
    pos.y += (ty - pos.y) * k;

    if (mode === 'center' && arrive && Math.hypot(pos.x, pos.y) < 0.01) {
      pos.x = pos.y = 0;
      const done = arrive;
      arrive = null;
      done();
    }

    const move = `translate(${pos.x * CFG.maxX / 25.6}%, ${pos.y * CFG.maxY / 14.4}%) scale(${CFG.zoom})`;
    layers.forEach(el => el.style.transform = move);

    // gloss moves with the eye, but by a fraction, so it slides across the surface
    gloss.style.transform =
      `translate(${pos.x * CFG.maxX * CFG.glossFollow / 25.6}%, ${pos.y * CFG.maxY * CFG.glossFollow / 14.4}%)`;

    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
})();

// Dev anims
const projectItems = Array.from(document.querySelectorAll("#dev-list li"));
const dismissed = new Set();
const emptyMsg = document.querySelector("#dev-empty-msg");
const CHAR_MS = 45;
let activeLi = null;
let runId = 0;
let emptyTimer = null;

// Types one element out. Resolves true only if this run is still the current one.
async function typeOut(el, id, keepCaret = false) {
    const len = el.textContent.length;
    const dur = len * CHAR_MS;
    el.style.setProperty("--len", len);
    el.classList.add("reveal", "typing");
    el.style.animation =
        `typing ${dur}ms steps(${len}, end) forwards,
        cursor 0.4s step-end infinite alternate`;
    await sleep(dur);
    if (id !== runId) return false;
    if (!keepCaret) el.classList.remove("typing");
    return true;
}

function resetLi(li) {
    runId++;                                   // cancels any sequence still running
    li.classList.remove("active-hover", "ready");
    ["tags", "desc", "prompt"].forEach(cls => {
        const el = li.querySelector(`.${cls}`);
        el.classList.remove("reveal", "typing");
        el.style.animation = "";
    });
}

async function runSequence(li) {
    const id = ++runId;
    li.classList.add("active-hover");
    const tags = li.querySelector(".tags");
    const desc = li.querySelector(".desc");
    const prompt = li.querySelector(".prompt");

    if (!(await typeOut(tags, id))) return;
    if (!(await typeOut(desc, id))) return;

    prompt.textContent = isTouch ? "open project?" : "open project? [y/n]";
    if (!(await typeOut(prompt, id, true))) return;
    li.classList.add("ready");                 // shows yes/no buttons on touch
}

function activate(li) {
    if (activeLi && activeLi !== li) resetLi(activeLi);
    activeLi = li;
    resetLi(li);
    runSequence(li);
}

function deactivate(li) {
    if (activeLi !== li) return;
    resetLi(li);
    activeLi = null;
}

function openProject(li) {
    window.location.href = li.querySelector("a").getAttribute("href");
}

function getNextAfter(li) {
    const idx = projectItems.indexOf(li);
    for (let i = 1; i <= projectItems.length; i++) {
        const candidate = projectItems[(idx + i) % projectItems.length];
        if (!dismissed.has(candidate)) return candidate;
    }
    return null;
}

function showEmptyState() {
    emptyMsg.classList.add("show");
    clearTimeout(emptyTimer);
    emptyTimer = setTimeout(() => {
        emptyMsg.classList.remove("show");
        dismissed.clear();                     // start over
        projectItems.forEach(li => li.classList.remove("dismissed"));
    }, 10000);
}

function dismiss(li) {
    dismissed.add(li);
    li.classList.add("dismissed");
    resetLi(li);
    const next = getNextAfter(li);
    if (next) {
        activate(next);
        next.scrollIntoView({ behavior: "smooth", block: "nearest" });
    } else {
        activeLi = null;
        showEmptyState();
    }
}

projectItems.forEach(li => {
    li.querySelector("a").addEventListener("click", e => e.preventDefault());

    if (isTouch) {
        // tap to open the prompt, tap again to close it
        li.addEventListener("click", e => {
            if (e.target.closest(".actions")) return;
            activeLi === li ? deactivate(li) : activate(li);
        });
    } else {
        li.addEventListener("mouseenter", () => activate(li));
        li.addEventListener("mouseleave", () => deactivate(li));
    }

    li.querySelector(".yes").addEventListener("click", () => openProject(li));
    li.querySelector(".no").addEventListener("click", () => dismiss(li));
});

// tapping outside the list closes the active prompt (touch)
if (isTouch) {
    document.addEventListener("click", e => {
        if (activeLi && !e.target.closest("#dev-list")) deactivate(activeLi);
    });
}

// keyboard y/n (desktop), ignoring form fields and shortcuts
document.addEventListener("keydown", e => {
    if (!activeLi || e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.target.matches("input, textarea, select")) return;
    const key = e.key.toLowerCase();
    if (key === "y") openProject(activeLi);
    else if (key === "n") dismiss(activeLi);
});

// Portrait
const portrait = document.querySelector(".portrait");
const video = portrait.querySelector("video");
let fadeTimeout;

portrait.addEventListener("click", () => {
  const isPlaying = portrait.classList.toggle("is-playing");
  if(isPlaying) {
    clearTimeout(fadeTimeout);
    video.play();
  } else {
    fadeTimeout = setTimeout(() => {
      video.pause();
    }, 600)
  }
});

// Contact Email
emailjs.init({
    publicKey: "jbH1CfdqVceg4mMwS",
});
function sendEmail(event) {
    event.preventDefault();
    emailjs
    .sendForm(
        "service_vz4djf4",
        "template_vklsw0t",
        event.target,
        {
            publicKey: "jbH1CfdqVceg4mMwS"
        }
    )
    .then(
        function () {
            alert("Message sent successfully!");
            event.target.reset();
        },
        function (error) {
            alert("Failed to send message");
            console.error(error);
        }
    );
}