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
    document.querySelector("#dev-empty-msg").classList.add("show");
    document.querySelector("#view-all-btn").classList.add("grow");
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