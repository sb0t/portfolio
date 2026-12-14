// Cursor
const dot = document.getElementById('dot');
const follower = document.getElementById('follower');

// Track real mouse coordinates
let mouseX = 0;
let mouseY = 0;

// Track follower coordinates (lagging position)
let followerX = 0;
let followerY = 0;

// Delay factor (0.1 means 10% of the distance is closed per frame)
// Lower numbers = more lag/smoothness. Higher numbers = snappier.
const ease = 0.12;

// Update target mouse positions instantly on movement
window.addEventListener('mousemove', (e) => {
    mouseX = e.clientX;
    mouseY = e.clientY;

    // Small dot moves instantly
    dot.style.left = mouseX + 'px';
    dot.style.top = mouseY + 'px';
});

// Linear Interpolation (LERP) loop for the smooth lag effect
function render() {
    // Calculate distance between follower and actual mouse, then close a portion of it
    followerX += (mouseX - followerX) * ease;
    followerY += (mouseY - followerY) * ease;

    follower.style.left = followerX + 'px';
    follower.style.top = followerY + 'px';

    requestAnimationFrame(render);
}
// Start animation loop
requestAnimationFrame(render);

/* --- Hover State Logic --- */
// Select everything you consider "clickable"
const clickables = document.querySelectorAll('button, a, input[type="submit"], .btn');

clickables.forEach(element => {
    element.addEventListener('mouseenter', () => {
    follower.classList.add('hovering');
    });
    element.addEventListener('mouseleave', () => {
    follower.classList.remove('hovering');
    });
});

// Nav highlights on scroll
const sections = document.querySelectorAll("section[id]");
const navLinks = document.querySelectorAll("ul li a");

const observer = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
        if(entry.isIntersecting) {
            navLinks.forEach((link) => { link.classList.remove("active"); });
            const activeLink = document.querySelector(`ul li a[href="#${entry.target.id}"]`);
            if(activeLink) activeLink.classList.add("active");
        }
    });
}, { rootMargin: "-50% 0px -50% 0px" });

sections.forEach((section) => {
    observer.observe(section);
});

// Hero
(() => {
  // Tweak these. Units are pixels of your 2560x1440 artwork.
  const CFG = {
    shader: true,     // false = test without WebGL
    flickerMs: 90,    // length of each flicker step
    zoom: 1,          // enlarge eye-in if its edges peek through (try 1.35)
    maxX: 130,        // how far the eye slides sideways
    maxY: 85,         // how far it slides up and down
    radius: 400,      // eyeball radius, used for gloss and click area
    delay: 0.12,      // seconds; higher = lazier
    dilateMs: 1800,   // how long it stays dilated before fading
    shadow: 0.45,     // 0 to 1
    gloss: 0.85       // 0 to 1
  };

  const hero = document.querySelector('.eye-hero');
  const stage = hero.querySelector('.eye-stage');
  const layers = hero.querySelectorAll('.eye-in');
  const canvas = hero.querySelector('.eye-gloss');

  const target = { x: 0, y: 0 };   // -1..1
  const pos = { x: 0, y: 0 };
  let lastMove = -1e9, lockedUntil = 0, centering = false, flicks = [];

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

  hero.addEventListener('pointerdown', e => {
    const p = toArt(e);
    if (Math.hypot(p.x, p.y) > CFG.radius) return look(e);
    flicks.forEach(clearTimeout);
    hero.classList.remove('is-dilated', 'is-blinking');
    centering = true;                  // head to the centre first
    lockedUntil = Infinity;
  });

  const dilate = on => hero.classList.toggle('is-dilated', on);
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;

  // on, off, on, off, on (stays), then off (CSS fades it slowly)
  function flicker(now) {
    const step = CFG.flickerMs;
    const hold = (still ? 0 : step * 4) + CFG.dilateMs;
    lockedUntil = now + hold;
    dilate(true);
    flicks = [setTimeout(() => dilate(false), hold)];
    if (!still) [false, true, false, true].forEach((on, i) =>
      flicks.push(setTimeout(() => dilate(on), step * (i + 1))));
  }

  // ---- Blinking ----
  function blink() {
    const busy = centering || performance.now() < lockedUntil;
    if (!busy) {
      hero.classList.add('is-blinking');
      setTimeout(() => hero.classList.remove('is-blinking'), 200);
    }
    setTimeout(blink, 2000 + Math.random() * 4000);   // every 2 to 6 s
  }
  setTimeout(blink, 2000);

  // ---- Gloss and shadow shader (no textures needed) ----
  const gl = CFG.shader ? canvas.getContext('webgl') : null;
  let uLight;
  if (gl) {
    const compile = (type, src) => {
      const s = gl.createShader(type);
      gl.shaderSource(s, src);
      gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) console.error(gl.getShaderInfoLog(s));
      return s;
    };
    const prog = gl.createProgram();
    gl.attachShader(prog, compile(gl.VERTEX_SHADER,
      'attribute vec2 a; void main(){ gl_Position = vec4(a, 0.0, 1.0); }'));
    gl.attachShader(prog, compile(gl.FRAGMENT_SHADER, `
      precision mediump float;
      uniform vec2 light;
      uniform float radius, shadowAmt, glossAmt;

      float softBox(vec2 p, vec2 size, float corner, float blur) {
        vec2 q = abs(p) - size + corner;
        float d = length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - corner;
        return 1.0 - smoothstep(-blur, blur, d);
      }

      void main() {
        // canvas is half the artwork size; y points down like the page
        vec2 art = vec2(gl_FragCoord.x, 720.0 - gl_FragCoord.y) * 2.0 - vec2(1280.0, 720.0);
        vec2 p = art / radius;
        float r = length(p);
        if (r > 1.0) { gl_FragColor = vec4(0.0); return; }

        vec3 n = vec3(p, sqrt(1.0 - r * r));
        vec3 L = normalize(vec3(light, 1.1));
        vec3 H = normalize(L + vec3(0.0, 0.0, 1.0));

        float shade = 1.0 - smoothstep(0.1, 1.0, dot(n, L));
        shade = clamp(shade * 0.8 + pow(r, 5.0) * 0.6, 0.0, 1.0) * shadowAmt;

        vec2 d = p - H.xy * 0.55 - vec2(-0.08, -0.08);    // main glint
        float spec = softBox(d, vec2(0.075, 0.055), 0.035, 0.018);
        spec += pow(max(dot(n, H), 0.0), 60.0) * 0.22;    // soft bloom
        spec += softBox(p - vec2(0.17, 0.2), vec2(0.022), 0.022, 0.015) * 0.35; // fixed reflection
        spec = clamp(spec, 0.0, 1.0) * glossAmt;

        float edge = 1.0 - smoothstep(0.93, 1.0, r);
        gl_FragColor = vec4(vec3(spec), spec + shade * (1.0 - spec)) * edge;
      }`));
    gl.linkProgram(prog);
    gl.useProgram(prog);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1,-1, 3,-1, -1,3]), gl.STATIC_DRAW);
    const a = gl.getAttribLocation(prog, 'a');
    gl.enableVertexAttribArray(a);
    gl.vertexAttribPointer(a, 2, gl.FLOAT, false, 0, 0);
    uLight = gl.getUniformLocation(prog, 'light');
    gl.uniform1f(gl.getUniformLocation(prog, 'radius'), CFG.radius);
    gl.uniform1f(gl.getUniformLocation(prog, 'shadowAmt'), CFG.shadow);
    gl.uniform1f(gl.getUniformLocation(prog, 'glossAmt'), CFG.gloss);
  }

  let prev = performance.now();

  function frame(now) {
    const dt = Math.min((now - prev) / 1000, 0.05);
    prev = now;
    let tx = target.x, ty = target.y;
    if (now - lastMove > 3000 && !still) {        // look around when idle
      tx = Math.sin(now / 1700) * 0.5;
      ty = Math.sin(now / 2300) * 0.3;
    }
    const locked = now < lockedUntil;
    if (locked) tx = ty = 0;
    const k = 1 - Math.exp(-dt / (locked ? 0.04 : CFG.delay));
    pos.x += (tx - pos.x) * k;
    pos.y += (ty - pos.y) * k;

    if (centering && Math.hypot(pos.x, pos.y) < 0.01) {   // arrived
      centering = false;
      pos.x = pos.y = 0;
      lockedUntil = now + CFG.dilateMs;
      flicker(now);
    }

    const move = `translate(${pos.x * CFG.maxX / 25.6}%, ${pos.y * CFG.maxY / 14.4}%) scale(${CFG.zoom})`;
    layers.forEach(el => el.style.transform = move);

    if (gl) {
      gl.uniform2f(uLight, pos.x * 1.2, pos.y * 1.2);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    }
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
})();

// Dev anims
const projectItems = Array.from(document.querySelectorAll("#dev-list li"));
const dismissed = new Set();
let activeLi = null;

function measure(el) {
    const len = el.textContent.length;
    el.style.setProperty("--len", len);
    el.dataset.dur = len * 45; // 45ms/char
    el.dataset.steps = len;
}
function startTyping(el) {
    el.style.animation = 
        `typing ${el.dataset.dur}ms steps(${el.dataset.steps}, end) forwards,
        cursor 0.4s step-end infinite alternate`;
}
function resetLi(li) {
    li.classList.remove("active-hover");
    ["tags", "desc", "prompt"].forEach(cls => {
        const el = li.querySelector(`.${cls}`);
        el.classList.remove("reveal", "typing");
        el.style.animation = "";
    });
}
function runSequence(li) {
    li.classList.add("active-hover");
    const tags = li.querySelector(".tags");
    const desc = li.querySelector(".desc");
    const prompt = li.querySelector(".prompt");

    tags.classList.add("reveal", "typing");
    startTyping(tags);

    tags.addEventListener("animationend", function onTags(e) {
        if(e.animationName !== "typing") return;
        tags.removeEventListener("animationend", onTags);
        tags.classList.remove("typing");

        desc.classList.add("reveal", "typing");
        startTyping(desc);

        desc.addEventListener("animationend", function onDesc(e2) {
            if(e2.animationName !== "typing") return;
            desc.removeEventListener("animationend", onDesc);
            desc.classList.remove("typing");

            prompt.textContent = "open project? [y/n]";
            measure(prompt);
            prompt.classList.add("reveal", "typing");
            startTyping(prompt);
        }, { once: true });
    }, { once: true });
}

function getNextAfter(li) {
    const idx = projectItems.indexOf(li);
    for(let i = 1; i <= projectItems.length; i++) {
        const candidate = projectItems[(idx + i) % projectItems.length];
        if(!dismissed.has(candidate)) return candidate;
    }
    return null;
}

function showEmptyState() {
    emptyMsg = document.querySelector("#dev-empty-msg");
    // viewAllBtn = document.querySelector("#view-all-btn");

    emptyMsg.classList.add("show");
    // viewAllBtn.classList.add("grow");
    
    setTimeout(() => {
        emptyMsg.classList.remove("show");
        // viewAllBtn.classList.remove("grow");
    }, 10000)
}

document.querySelectorAll("#dev-list .tags, #dev-list .desc").forEach(measure);

projectItems.forEach(li => {
    li.querySelector("a").addEventListener("click", (e) => e.preventDefault());

    li.addEventListener("mouseenter", () => {
        if(activeLi && activeLi !== li) resetLi(activeLi);
        activeLi = li;
        resetLi(li);
        runSequence(li);
    });

    li.addEventListener("mouseleave", () => {
        if(activeLi === li) {
            resetLi(li);
            activeLi = null;
        }
    });
});

document.addEventListener("keydown", (e) => {
    if(!activeLi) return;
    const key = e.key.toLowerCase();

    if(key === "y") {
        window.location.href = activeLi.querySelector("a").getAttribute("href");
    } else if(key === "n") {
        const finished = activeLi;
        dismissed.add(finished);
        resetLi(finished);
        
        const next = getNextAfter(finished);
        if(next) {
            activeLi = next;
            runSequence(next);
        } else {
            activeLi = null;
            showEmptyState();
        }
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