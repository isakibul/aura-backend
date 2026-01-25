const skills = [
  "Next.js",
  "React",
  "TypeScript",
  "Node.js",
  "MongoDB",
  "Tailwind CSS",
  "AWS",
  "AI",
];

const projects = [
  {
    title: "T4.Chat",
    description: "AI powered chat platform.",
    image:
      "https://www.techsmith.com/wp-content/uploads/2023/08/What-are-High-Resolution-Images.png",
  },
  {
    title: "Huminex",
    description: "AI recruiting platform.",
    image:
      "https://www.techsmith.com/wp-content/uploads/2023/08/What-are-High-Resolution-Images.png",
  },
  {
    title: "Build Portfolio",
    description: "Portfolio builder tool.",
    image:
      "https://www.techsmith.com/wp-content/uploads/2023/08/What-are-High-Resolution-Images.png",
  },
];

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
  themeIcon.textContent = theme === "dark" ? "☀️" : "🌙";
}

// Initial icon sync on page load
updateThemeIcon(document.documentElement.getAttribute("data-theme"));

toggleBtn.addEventListener("click", () => {
  const html = document.documentElement;
  const current = html.getAttribute("data-theme");
  const next = current === "dark" ? "light" : "dark";

  html.setAttribute("data-theme", next);
  localStorage.setItem("theme", next);

  updateThemeIcon(next);
});
