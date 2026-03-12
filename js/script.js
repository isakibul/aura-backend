import { projects, skills } from "../data/data.js";

const skillsContainer = document.getElementById("skillsContainer");
const projectsContainer = document.getElementById("projectsContainer");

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

function init() {
  renderSkills();
  renderProjects();
}

init();
