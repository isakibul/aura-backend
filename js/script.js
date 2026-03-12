import { projects, skills } from "../data/data.js";

const skillsContainer = document.getElementById("skillsContainer");
const projectsContainer = document.getElementById("projectsContainer");
const toggleBtn = document.getElementById("themeToggle");
const themeIcon = document.getElementById("themeIcon");

function renderSkills() {
  if (!skillsContainer) return;

  skillsContainer.innerHTML = skills
    .map((skill) => `<span class="skill">${skill}</span>`)
    .join("");
}

function renderProjects() {
  if (!projectsContainer) return;

  projectsContainer.innerHTML = projects
    .map(
      (project) => `
      <a href="${project.link}" target="_blank" rel="noopener noreferrer" class="project card">
        <img src="${project.image}" alt="${project.title}" />
        <h3>${project.title}</h3>
        <p>${project.description}</p>
      </a>
    `,
    )
    .join("");
}

function setTheme(theme) {
  document.documentElement.setAttribute("data-theme", theme);
  localStorage.setItem("theme", theme);
  updateThemeIcon(theme);
}

function updateThemeIcon(theme) {
  if (!themeIcon) return;

  themeIcon.classList.toggle("fa-moon", theme !== "dark");
  themeIcon.classList.toggle("fa-sun", theme === "dark");
}

function initTheme() {
  const stored = localStorage.getItem("theme");
  const prefersDark = window.matchMedia("(prefers-color-scheme: dark)").matches;
  const theme = stored ?? (prefersDark ? "dark" : "light");

  setTheme(theme);
}

function handleThemeToggle() {
  const current = document.documentElement.getAttribute("data-theme");
  const next = current === "dark" ? "light" : "dark";
  setTheme(next);
}

function init() {
  renderSkills();
  renderProjects();
  initTheme();

  if (toggleBtn) {
    toggleBtn.addEventListener("click", handleThemeToggle);
  }
}

init();
