"use strict";

const DATA_URL = "data/portfolio.json";
const $ = (id) => document.getElementById(id);

function el(tag, props = {}, children = []) {
  const node = document.createElement(tag);
  Object.entries(props).forEach(([key, value]) => {
    if (key === "class") node.className = value;
    else if (key === "text") node.textContent = value;
    else node.setAttribute(key, value);
  });
  [].concat(children).forEach((child) => child && node.appendChild(child));
  return node;
}

async function loadPortfolio() {
  const loading = $("loading");
  const errorBox = $("error");
  const main = $("main");
  loading.hidden = false;
  errorBox.hidden = true;
  main.hidden = true;

  try {
    const response = await fetch(DATA_URL);
    if (!response.ok) throw new Error(`Server responded with ${response.status} ${response.statusText}`);
    const data = await response.json();
    renderAll(data);
    loading.hidden = true;
    main.hidden = false;
    $("site-footer").hidden = false;
    initNavHighlight();
    initReveal();
  } catch (err) {
    console.error("Portfolio load failed:", err);
    loading.hidden = true;
    $("error-message").textContent =
      "Sorry, the portfolio content could not be loaded. Please check your connection and try again. (" + err.message + ")";
    errorBox.hidden = false;
  }
}

function renderAll(data) {
  const { personalInfo, socialLinks = [], skills = [], education = [], projects = [] } = data;
  document.title = `${personalInfo.name} | Portfolio`;
  $("brand").textContent = personalInfo.siteTitle || personalInfo.name;
  renderHero(personalInfo);
  renderAbout(personalInfo.about || {});
  renderSkills(skills);
  renderProjects(projects);
  renderEducation(education);
  renderContact(socialLinks);
  renderFooter(personalInfo);
}

function renderHero(info) {
  const hero = $("home");
  hero.innerHTML = "";
  const text = el("div", { class: "hero-text" }, [
    el("p", { class: "role", text: info.role }),
    el("h1", { id: "hero-name", text: info.name }),
    el("p", { class: "tagline", text: info.tagline }),
    info.cta ? el("a", { class: "btn primary", href: info.cta.link, text: info.cta.text }) : null
  ]);
  const img = el("img", { class: "hero-img", src: info.profileImage, alt: info.profileAlt || `Photo of ${info.name}`, width: "320", height: "320" });
  img.addEventListener("error", () => img.remove());
  hero.append(text, img);
}

function renderAbout(about) {
  const box = $("about-content");
  box.innerHTML = "";
  Object.entries(about).forEach(([key, value]) => {
    const title = key.charAt(0).toUpperCase() + key.slice(1);
    const body = Array.isArray(value)
      ? el("ul", {}, value.map((item) => el("li", { text: item })))
      : el("p", { text: value });
    box.appendChild(el("article", { class: "card reveal" }, [el("h3", { text: title }), body]));
  });
}

function renderSkills(skills) {
  const box = $("skills-list");
  box.innerHTML = "";
  skills.forEach((group) => {
    const chips = el("ul", { class: "chips" }, group.items.map((item) => el("li", { class: "chip", text: item })));
    box.appendChild(el("article", { class: "card reveal" }, [el("h3", { text: group.category }), chips]));
  });
}

let allProjects = [];
let activeFilter = "All";

function renderProjects(projects) {
  allProjects = projects;
  activeFilter = "All";
  $("project-search").value = "";
  buildFilters();
  drawProjects();
}

function drawProjects() {
  const list = $("projects-list");
  const query = $("project-search").value.trim().toLowerCase();
  list.innerHTML = "";
  const visible = allProjects.filter((project) => {
    const matchesFilter = activeFilter === "All" || project.technologies.includes(activeFilter);
    const haystack = `${project.title} ${project.description} ${project.technologies.join(" ")}`.toLowerCase();
    return matchesFilter && haystack.includes(query);
  });
  visible.forEach((project) => {
    const img = el("img", { src: project.image, alt: project.imageAlt || project.title, loading: "lazy", width: "640", height: "400" });
    img.addEventListener("error", () => img.remove());
    const tags = el("ul", { class: "chips" }, project.technologies.map((tag) => el("li", { class: "chip", text: tag })));
    const link = el("a", { class: "btn", href: project.link, target: "_blank", rel: "noopener noreferrer", "aria-label": `View project: ${project.title}`, text: "View project" });
    list.appendChild(el("article", { class: "card project-card reveal" }, [
      img,
      el("div", { class: "project-body" }, [el("h3", { text: project.title }), el("p", { text: project.description }), tags, link])
    ]));
  });
  $("project-empty").hidden = visible.length > 0;
  initReveal();
}

function buildFilters() {
  const box = $("project-filters");
  box.innerHTML = "";
  const technologies = ["All", ...new Set(allProjects.flatMap((project) => project.technologies))];
  technologies.forEach((technology) => {
    const button = el("button", { type: "button", "aria-pressed": String(technology === activeFilter), text: technology });
    button.addEventListener("click", () => {
      activeFilter = technology;
      box.querySelectorAll("button").forEach((item) => item.setAttribute("aria-pressed", String(item === button)));
      drawProjects();
    });
    box.appendChild(button);
  });
}

function renderEducation(education) {
  const list = $("education-list");
  list.innerHTML = "";
  education.forEach((item) => {
    list.appendChild(el("li", {}, [
      el("article", { class: "card" }, [
        el("p", { class: "period", text: item.year || item.period }),
        el("h3", { text: item.institution }),
        el("p", { text: item.program }),
        el("p", { text: item.description })
      ])
    ]));
  });
}

function renderContact(socialLinks) {
  const box = $("contact-content");
  box.innerHTML = "";
  box.appendChild(el("p", { text: "Let's connect! Reach out through any of these:" }));
  socialLinks.forEach((social) => {
    const isMail = social.url.startsWith("mailto:");
    const attrs = { class: "btn", href: social.url };
    if (!isMail) { attrs.target = "_blank"; attrs.rel = "noopener noreferrer"; }
    const label = isMail ? `${social.label}: ${social.url.replace("mailto:", "")}` : social.label;
    box.appendChild(el("a", { ...attrs, text: label }));
  });
}

function renderFooter(info) {
  const footer = $("site-footer");
  footer.innerHTML = "";
  footer.appendChild(el("p", {}, [el("strong", { text: info.siteTitle || info.name })]));
  footer.appendChild(el("p", { text: `© ${new Date().getFullYear()} ${info.name}. All rights reserved.` }));
}

function initTheme() {
  const root = document.documentElement;
  const button = $("theme-toggle");
  const label = $("theme-toggle-label");
  let saved = null;
  try { saved = localStorage.getItem("theme"); } catch (error) { /* Storage unavailable. */ }
  const prefersDark = window.matchMedia("(prefers-color-scheme: dark)").matches;
  apply(saved || (prefersDark ? "dark" : "light"));
  function apply(theme) {
    root.setAttribute("data-theme", theme);
    button.setAttribute("aria-pressed", String(theme === "dark"));
    label.textContent = theme === "dark" ? "Light mode" : "Dark mode";
  }
  button.addEventListener("click", () => {
    const next = root.getAttribute("data-theme") === "dark" ? "light" : "dark";
    apply(next);
    try { localStorage.setItem("theme", next); } catch (error) { /* Storage unavailable. */ }
  });
}

function initMobileMenu() {
  const toggle = $("nav-toggle");
  const nav = $("site-nav");
  const setOpen = (open) => {
    nav.classList.toggle("open", open);
    toggle.setAttribute("aria-expanded", String(open));
  };
  toggle.addEventListener("click", () => setOpen(!nav.classList.contains("open")));
  nav.addEventListener("click", (event) => { if (event.target.closest("a")) setOpen(false); });
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && nav.classList.contains("open")) { setOpen(false); toggle.focus(); }
  });
}

function initBackToTop() {
  const button = $("back-to-top");
  const toggleVisibility = () => { button.hidden = window.scrollY < 400; };
  window.addEventListener("scroll", toggleVisibility, { passive: true });
  button.addEventListener("click", () => window.scrollTo({ top: 0, behavior: "smooth" }));
  toggleVisibility();
}

function initNavHighlight() {
  const links = [...document.querySelectorAll(".site-nav a")];
  const sections = links.map((link) => document.querySelector(link.getAttribute("href"))).filter(Boolean);
  if (!("IntersectionObserver" in window)) return;
  const observer = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        links.forEach((link) => link.classList.toggle("active", link.getAttribute("href") === `#${entry.target.id}`));
      }
    });
  }, { rootMargin: "-40% 0px -55% 0px" });
  sections.forEach((section) => observer.observe(section));
}

function initProjectSearch() {
  $("project-search").addEventListener("input", drawProjects);
}

function initReveal() {
  const items = [...document.querySelectorAll(".reveal")];
  if (!("IntersectionObserver" in window)) {
    items.forEach((item) => item.classList.add("is-visible"));
    return;
  }
  const observer = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        entry.target.classList.add("is-visible");
        observer.unobserve(entry.target);
      }
    });
  }, { threshold: 0.12 });
  items.forEach((item, index) => {
    item.style.transitionDelay = `${Math.min(index % 3, 2) * 90}ms`;
    observer.observe(item);
  });
}

document.addEventListener("DOMContentLoaded", () => {
  initTheme();
  initMobileMenu();
  initBackToTop();
  initProjectSearch();
  $("retry-btn").addEventListener("click", loadPortfolio);
  loadPortfolio();
});
