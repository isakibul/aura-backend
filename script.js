import { projects, skills } from "./data.js";

const skillsContainer = document.getElementById("skillsContainer");
const projectsContainer = document.getElementById("projectsContainer");

skills.forEach((skill) => {
  const span = document.createElement("span");
  span.className = "skill";
  span.textContent = skill;
  skillsContainer.appendChild(span);
});

projects.forEach((project) => {
  const div = document.createElement("div");
  div.className = "project card";

  div.innerHTML = `
    <img src="${project.image}" alt="${project.title}" />
    <h3>${project.title}</h3>
    <p>${project.description}</p>
  `;

  projectsContainer.appendChild(div);
});

/* ======================
   THEME TOGGLE
====================== */

const toggleBtn = document.getElementById("themeToggle");
const themeIcon = document.getElementById("themeIcon");

function updateThemeIcon(theme) {
  if (theme === "dark") {
    themeIcon.classList.remove("fa-moon");
    themeIcon.classList.add("fa-sun");
  } else {
    themeIcon.classList.remove("fa-sun");
    themeIcon.classList.add("fa-moon");
  }
}

// Sync icon on page load
updateThemeIcon(document.documentElement.getAttribute("data-theme"));

toggleBtn.addEventListener("click", () => {
  const html = document.documentElement;
  const current = html.getAttribute("data-theme");
  const next = current === "dark" ? "light" : "dark";

  html.setAttribute("data-theme", next);
  localStorage.setItem("theme", next);

  updateThemeIcon(next);
});
