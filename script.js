// ===== FEATURED PROJECTS RENDERER =====
// Reads from PROJECTS (assets/js/projects-data.js) and builds the
// homepage Featured Solutions grid. Output is identical to the previous
// hardcoded HTML.
(function renderFeaturedProjects() {
  const grid = document.getElementById("featured-project-grid");
  if (!grid || typeof PROJECTS === "undefined") return;

  // If cards are already pre-rendered in HTML, do not re-render DOM nodes
  if (!grid.querySelector(".project-card")) {
    const featured = PROJECTS
      .filter(p => p.published && p.featured && p.featuredData)
      .sort((a, b) => a.featuredOrder - b.featuredOrder);

    featured.forEach(project => {
      const fd = project.featuredData;

      // Build highlights list items
      const highlightItems = fd.highlights
        .map(h => `<li>${h}</li>`)
        .join("\n            ");

      // Build stack spans
      const stackSpans = fd.stackShort
        .map(s => `<span>${s}</span>`)
        .join("\n            ");

      // Build link elements
      const linkEls = fd.links.map(link => {
        const iconHtml = link.icon === "github"
          ? '<svg class="ico" aria-hidden="true"><use href="#ico-github"/></svg>'
          : `<i data-lucide="${link.icon}"></i>`;
        return `<a href="${link.href}" target="_blank" class="${link.cls}" aria-label="${link.ariaLabel}">${iconHtml} ${link.label}</a>`;
      }).join("\n            ");

      const plainTitle = (fd.titleShort || project.title)
        .replace(/&amp;/g, '&')
        .replace(/<[^>]+>/g, '')
        .trim();

      // 560px-wide variant (name-560w.webp) lets desktop load a smaller file; the original 800px file is the fallback
      const imageSrcset = /\.webp$/i.test(project.imageUrl || '')
        ? ` srcset="${encodeURI(project.imageUrl.replace(/\.webp$/i, '-560w.webp'))} 560w, ${encodeURI(project.imageUrl)} 800w"`
        : '';
      const hasImage = project.imageStatus === "uploaded" && project.showImage === true && Boolean(project.imageUrl);
      const imageHtml = hasImage
        ? `\n            <div class="project-image-box">
              <img src="${project.imageUrl}"${imageSrcset} sizes="(min-width: 1100px) 543px, 100vw" alt="${plainTitle} preview" class="project-img" width="800" height="450" loading="lazy" decoding="async" onerror="this.parentElement.style.display='none'" />
            </div>`
        : "";

      const card = document.createElement("div");
      card.className = "project-card";
      card.innerHTML = `
            <div class="project-header">
              <div class="project-icon-box"><i data-lucide="${fd.icon}"></i></div>
              <span class="project-metric">${fd.metric}</span>
            </div>${imageHtml}
            <h3 class="project-title">${fd.titleShort}</h3>
            <p class="project-description">
              ${fd.descriptionHtml}
            </p>
            <ul class="project-highlights">
              ${highlightItems}
            </ul>
            <div class="project-stack">
              ${stackSpans}
            </div>
            <div class="project-links">
              ${linkEls}
            </div>`;

      grid.appendChild(card);
    });
  }

  // Initialise lucide icons for elements (works for both pre-rendered and dynamic cards)
  if (typeof lucide !== "undefined") lucide.createIcons();
})();

// ===== SMOOTH SCROLL WITH OFFSET =====
const navbar = document.getElementById("navbar");
const navToggle = document.querySelector(".nav-toggle");

function getScrollOffset() {
  return navbar ? navbar.offsetHeight + 16 : 80;
}

function closeMobileNav() {
  if (!navbar || !navbar.classList.contains("nav-open")) return;
  navbar.classList.remove("nav-open");
  document.body.classList.remove("nav-open");
  if (navToggle) {
    navToggle.setAttribute("aria-expanded", "false");
    navToggle.setAttribute("aria-label", "Open menu");
  }
}

document.querySelectorAll('a[href^="#"]').forEach(anchor => {
  anchor.addEventListener("click", function (e) {
    e.preventDefault();
    const target = document.querySelector(this.getAttribute("href"));
    if (target) {
      window.scrollTo({
        top: target.offsetTop - getScrollOffset(),
        behavior: "smooth"
      });

      // Close mobile menu after navigation
      closeMobileNav();
    }
  });
});

// ================= ACTIVE NAV =================
const sections = document.querySelectorAll("section");
const navLinks = document.querySelectorAll(".nav-menu a");

// Section positions are measured once (lazily, on first scroll) and re-measured
// on resize/load/font load, instead of reading layout on every scroll event.
let sectionMetrics = null;

function measureSections() {
  const offset = getScrollOffset();
  sectionMetrics = Array.from(sections, section => ({
    id: section.getAttribute("id"),
    top: section.offsetTop - offset - 80,
    height: section.offsetHeight
  }));
}

function invalidateSectionMetrics() {
  sectionMetrics = null;
}

let navTicking = false;

function updateActiveNav() {
  navTicking = false;
  if (!sectionMetrics) measureSections();

  let current = "";

  sectionMetrics.forEach(m => {
    if (scrollY >= m.top && scrollY < m.top + m.height) {
      current = m.id;
    }
  });

  navLinks.forEach(link => {
    link.classList.remove("active");
    if (link.getAttribute("href") === `#${current}`) {
      link.classList.add("active");
    }
  });
}

window.addEventListener("scroll", () => {
  if (!navTicking) {
    navTicking = true;
    requestAnimationFrame(updateActiveNav);
  }
}, { passive: true });

window.addEventListener("resize", invalidateSectionMetrics);
window.addEventListener("load", invalidateSectionMetrics);
if (document.fonts && document.fonts.ready) {
  document.fonts.ready.then(invalidateSectionMetrics);
}

// ================= EXPERIENCE TIMELINE SCROLL ROD =================
(function initExperienceTimeline() {
  const timeline = document.querySelector(".timeline");
  if (!timeline) return;

  const dots = Array.from(timeline.querySelectorAll(".exp-dot"));
  let metrics = null;
  let ticking = false;
  let lastProgress = -1;

  function measureTimeline() {
    const rect = timeline.getBoundingClientRect();
    const scrollTop = window.scrollY || window.pageYOffset || 0;
    const railOffset = window.innerWidth <= 640 ? 12 : 14;
    const railTop = rect.top + scrollTop + railOffset;
    const railHeight = Math.max(1, rect.height - railOffset);
    const dotOffsets = dots.map(dot => {
      const dRect = dot.getBoundingClientRect();
      return (dRect.top + scrollTop + dRect.height / 2) - railTop;
    });
    metrics = { railTop, railHeight, dotOffsets };
  }

  function updateTimeline() {
    ticking = false;
    if (!metrics) measureTimeline();

    const scrollTop = window.scrollY || window.pageYOffset || 0;
    const viewportAnchor = scrollTop + window.innerHeight * 0.58;
    const filledPx = Math.max(0, Math.min(metrics.railHeight, viewportAnchor - metrics.railTop));
    const progress = filledPx / metrics.railHeight;

    if (Math.abs(progress - lastProgress) > 0.0005) {
      lastProgress = progress;
      timeline.style.setProperty("--exp-progress", progress.toFixed(4));
    }

    dots.forEach((dot, idx) => {
      dot.classList.toggle("is-active", filledPx > 2 && filledPx >= metrics.dotOffsets[idx] - 2);
    });
  }

  function invalidate() {
    metrics = null;
    lastProgress = -1;
  }

  window.addEventListener("scroll", () => {
    if (!ticking) {
      ticking = true;
      requestAnimationFrame(updateTimeline);
    }
  }, { passive: true });

  window.addEventListener("resize", invalidate, { passive: true });
  window.addEventListener("load", invalidate, { passive: true });
  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(invalidate);
  }
})();

// ================= SCROLL REVEAL =================
const observer = new IntersectionObserver(entries => {
  entries.forEach(entry => {
    if (entry.isIntersecting) {
      entry.target.classList.add("show");
      observer.unobserve(entry.target);
    }
  });
}, { threshold: 0.08 });

document.querySelectorAll("section:not(.hero)").forEach(sec => {
  sec.classList.add("hidden");
  observer.observe(sec);
});

// ================= TYPING EFFECT =================
const roles = [
  " AI Engineer ",
  " Machine Learning Engineer ",
  " Data & Business Analyst ",
  " Data Engineer"
];
let roleIndex = 0;
let charIndex = 0;
let isDeleting = false;

const subtitle = document.querySelector(".subtitle");

function typeEffect() {
  const current = roles[roleIndex];

  if (!isDeleting) {
    subtitle.textContent = current.substring(0, charIndex++);
  } else {
    subtitle.textContent = current.substring(0, charIndex--);
  }

  let speed = isDeleting ? 50 : 100;

  if (!isDeleting && charIndex === current.length) {
    speed = 1500;
    isDeleting = true;
  } else if (isDeleting && charIndex === 0) {
    isDeleting = false;
    roleIndex = (roleIndex + 1) % roles.length;
    speed = 500;
  }

  setTimeout(typeEffect, speed);
}

typeEffect();

// ================= MOUSE-FOLLOW GLOW =================
(function initMouseGlow() {
  // Skip on touch-primary devices (no mousemove, no value, just overhead)
  if (window.matchMedia('(hover: none)').matches) return;

  const glow = document.createElement('div');
  glow.classList.add('mouse-glow');
  document.body.appendChild(glow);

  let mouseX = 0, mouseY = 0;
  let glowX = 0, glowY = 0;
  let glowRunning = false;

  document.addEventListener('mousemove', e => {
    mouseX = e.clientX;
    mouseY = e.clientY;
    // Restart the loop only if it has stopped (glow had caught up with the cursor)
    if (!glowRunning) {
      glowRunning = true;
      requestAnimationFrame(animateGlow);
    }
  }, { passive: true });

  function animateGlow() {
    // Smooth lerp
    glowX += (mouseX - glowX) * 0.08;
    glowY += (mouseY - glowY) * 0.08;

    // GPU-composited transform only - never touches top/left
    glow.style.transform = `translate3d(calc(${glowX}px - 50%), calc(${glowY}px - 50%), 0)`;

    // Keep animating only while the glow is still moving toward the cursor
    if (Math.abs(mouseX - glowX) > 0.1 || Math.abs(mouseY - glowY) > 0.1) {
      requestAnimationFrame(animateGlow);
    } else {
      glowRunning = false;
    }
  }

  animateGlow();
})();

// ================= PARTICLES (Space Theme) =================
const isPhone = window.matchMedia("(max-width: 768px)").matches;
const startParticles = () => tsParticles.load("particles", {
  fpsLimit: isPhone ? 30 : 60,
  particles: {
    number: { value: isPhone ? 45 : 120, density: { enable: !isPhone, area: 1000 } },
    size: { value: { min: 0.5, max: 1.8 } },
    color: { value: ["#00f2fe", "#005fff", "#9e7aff", "#00d2ff"] },
    opacity: {
      value: { min: 0.15, max: 0.5 },
      animation: { enable: true, speed: 0.8, minimumValue: 0.1 }
    },
    move: {
      enable: true,
      speed: 0.5,
      direction: "none",
      random: true,
      straight: false,
      outModes: { default: "out" }
    },
    links: {
      enable: true,
      color: "#00f2fe",
      opacity: 0.35,
      distance: 150,
      width: 1
    },
    twinkle: {
      particles: {
        enable: true,
        frequency: 0.08,
        opacity: 0.4,
        color: { value: "#00f2fe" }
      }
    }
  },
  interactivity: {
    events: {
      onHover: { enable: true, mode: "grab" },
      resize: true
    },
    modes: {
      grab: {
        distance: 150,
        links: { opacity: 0.4, color: "#00f2fe" }
      }
    }
  },
  detectRetina: !isPhone
});

// Start particles once the browser is idle; skip for reduced-motion users
if (!window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
  if ("requestIdleCallback" in window) {
    requestIdleCallback(startParticles, { timeout: 2000 });
  } else {
    setTimeout(startParticles, 200);
  }
}

// ===== NAVBAR SCROLL EFFECT & MOBILE MENU =====
window.addEventListener("scroll", () => {
  if (window.scrollY > 50) {
    navbar.classList.add("scrolled");
  } else {
    navbar.classList.remove("scrolled");
  }
}, { passive: true });

if (navToggle) {
  navToggle.addEventListener("click", () => {
    const isOpen = navbar.classList.toggle("nav-open");
    document.body.classList.toggle("nav-open", isOpen);
    navToggle.setAttribute("aria-expanded", isOpen);
    navToggle.setAttribute("aria-label", isOpen ? "Close menu" : "Open menu");
  });

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") {
      closeMobileNav();
    }
  });
}

// ===== STAGGERED CARD ANIMATIONS =====
const cardObserver = new IntersectionObserver(entries => {
  entries.forEach((entry, i) => {
    if (entry.isIntersecting) {
      cardObserver.unobserve(entry.target);
      // Add a small stagger delay per card/item
      const cards = entry.target.querySelectorAll('.project-card, .skill-card, .proof-item');
      cards.forEach((card, index) => {
        card.style.opacity = '0';
        card.style.transform = 'translateY(20px)';
        card.style.transition = `opacity 0.6s cubic-bezier(0.16, 1, 0.3, 1) ${index * 0.1}s, transform 0.6s cubic-bezier(0.16, 1, 0.3, 1) ${index * 0.1}s`;

        requestAnimationFrame(() => {
          card.style.opacity = '1';
          card.style.transform = 'translateY(0)';
        });
      });
    }
  });
}, { threshold: 0.1 });

document.querySelectorAll('.hero-proof-strip, .project-grid, .skill-grid').forEach(container => {
  cardObserver.observe(container);
});

// ===== CONTACT FORM SUBMISSION =====
const contactForm = document.getElementById("contact-form");
const formSubmitBtn = document.getElementById("form-submit-btn");
const formStatus = document.getElementById("form-status");

if (contactForm) {
  contactForm.addEventListener("submit", function (e) {
    e.preventDefault();

    // Reset status message
    hideStatus();

    // Perform validation check
    const name = document.getElementById("name").value.trim();
    const email = document.getElementById("email").value.trim();
    const subject = document.getElementById("subject").value.trim();
    const message = document.getElementById("message").value.trim();

    if (!name || !email || !subject || !message) {
      showStatus("Please fill in all fields.", "error");
      return;
    }

    // Simple email format validation
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      showStatus("Please enter a valid email address.", "error");
      return;
    }

    // Show sending state
    formSubmitBtn.disabled = true;
    const originalBtnText = formSubmitBtn.innerHTML;
    formSubmitBtn.innerHTML = `<span>Sending...</span> <svg class="ico ico-spin" aria-hidden="true"><use href="#ico-spinner"/></svg>`;
    showStatus("Sending your message...", "info");

    const formData = new FormData(contactForm);
    const object = Object.fromEntries(formData);
    const json = JSON.stringify(object);

    fetch("https://api.web3forms.com/submit", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json"
      },
      body: json
    })
      .then(async (response) => {
        let jsonRes = await response.json();
        if (response.status === 200) {
          showStatus("Your message has been sent successfully!", "success");
          contactForm.reset();
        } else {
          console.log(response);
          showStatus(jsonRes.message || "Something went wrong. Please try again later.", "error");
        }
      })
      .catch((error) => {
        console.log(error);
        showStatus("Failed to send message. Please check your connection and try again.", "error");
      })
      .then(() => {
        // Reset button state
        formSubmitBtn.disabled = false;
        formSubmitBtn.innerHTML = originalBtnText;
        if (typeof lucide !== "undefined") {
          lucide.createIcons();
        }
      });
  });
}

function showStatus(msg, type) {
  if (!formStatus) return;
  formStatus.textContent = msg;
  formStatus.className = "form-status " + type;
}

function hideStatus() {
  if (!formStatus) return;
  formStatus.textContent = "";
  formStatus.className = "form-status";
}

