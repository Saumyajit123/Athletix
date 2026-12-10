// ==========================================
// ATHLETIX GLOBAL DARK / LIGHT THEME
// ==========================================

(() => {
  const savedTheme = localStorage.getItem("athletix-theme") || "light";

  document.body.setAttribute("data-theme", savedTheme);

  const updateThemeIcon = (theme) => {
    const themeToggle = document.getElementById("themeToggle");

    if (!themeToggle) return;

    const icon = themeToggle.querySelector("i");

    if (!icon) return;

    icon.className = theme === "dark" ? "bi bi-sun-fill" : "bi bi-moon-stars";
  };

  updateThemeIcon(savedTheme);

  document.addEventListener("click", (event) => {
    const themeToggle = event.target.closest("#themeToggle");

    if (!themeToggle) return;

    const currentTheme = document.body.getAttribute("data-theme");

    const nextTheme = currentTheme === "dark" ? "light" : "dark";

    document.body.setAttribute("data-theme", nextTheme);

    localStorage.setItem("athletix-theme", nextTheme);

    updateThemeIcon(nextTheme);

    console.log("Athletix theme changed:", nextTheme);
  });
})();

document.addEventListener("DOMContentLoaded", () => {
  // -------------------------------
  // Sidebar
  // -------------------------------

  const sidebarToggle = document.getElementById("sidebarToggle");
  const sidebar = document.getElementById("dashboardSidebar");

  sidebarToggle?.addEventListener("click", () => {
    sidebar?.classList.toggle("sidebar-open");
  });

  document.addEventListener("click", (event) => {
    if (
      sidebar &&
      window.innerWidth < 992 &&
      !sidebar.contains(event.target) &&
      !sidebarToggle?.contains(event.target)
    ) {
      sidebar.classList.remove("sidebar-open");
    }
  });

  // -------------------------------
  // Registration role fields
  // -------------------------------

  const roleSelect = document.getElementById("registerRole");
  const sportsField = document.getElementById("sportsField");
  const departmentField = document.getElementById("departmentField");

  function updateRegistrationFields() {
    if (!roleSelect) return;

    const role = roleSelect.value;
    const needsSports = role === "PLAYER" || role === "COACH";
    const needsDepartment = role === "MANAGER";

    if (sportsField) {
      sportsField.classList.toggle("d-none", !needsSports);

      sportsField.querySelectorAll("select, input").forEach((field) => {
        field.disabled = !needsSports;
        field.required = needsSports;
      });
    }

    if (departmentField) {
      departmentField.classList.toggle("d-none", !needsDepartment);

      departmentField.querySelectorAll("input, select").forEach((field) => {
        field.disabled = !needsDepartment;
        field.required = needsDepartment;
      });
    }
  }

  roleSelect?.addEventListener("change", updateRegistrationFields);
  updateRegistrationFields();

  // -------------------------------
  // AOS
  // -------------------------------

  if (window.AOS) {
    AOS.init({
      duration: 800,
      once: true,
      offset: 70,
    });
  }

  // -------------------------------
  // Modal role form handling
  // -------------------------------

  document.querySelectorAll(".modal").forEach((modal) => {
    modal.addEventListener("hidden.bs.modal", () => {
      modal.querySelectorAll(".alert").forEach((alert) => {
        alert.remove();
      });
    });
  });
});
