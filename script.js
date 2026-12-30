(() => {
  const header = document.querySelector(".site-header");
  const toggle = document.querySelector(".menu-toggle");
  const nav = document.getElementById("site-nav");
  const links = Array.from(nav.querySelectorAll('a[href^="#"]'));
  const sections = links.map((link) => document.querySelector(link.hash));
  const mobile = window.matchMedia("(max-width: 960px)");

  document.documentElement.classList.add("js");

  /* Mobile menu */

  const isOpen = () => nav.classList.contains("is-open");

  function setMenu(open) {
    nav.classList.toggle("is-open", open);
    toggle.setAttribute("aria-expanded", String(open));
    toggle.textContent = open ? "Close" : "Menu";
  }

  toggle.addEventListener("click", () => setMenu(!isOpen()));

  header.addEventListener("click", (event) => {
    if (event.target.closest("a")) setMenu(false);
  });

  document.addEventListener("click", (event) => {
    if (isOpen() && !header.contains(event.target)) setMenu(false);
  });

  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && isOpen()) {
      setMenu(false);
      toggle.focus();
    }
  });

  header.addEventListener("focusout", (event) => {
    if (isOpen() && event.relatedTarget && !header.contains(event.relatedTarget)) {
      setMenu(false);
    }
  });

  mobile.addEventListener("change", () => setMenu(false));

  /* Keep anchor offsets correct if the header wraps to several lines */
  const syncHeaderHeight = () => {
    document.documentElement.style.setProperty(
      "--scroll-offset",
      `${header.offsetHeight}px`
    );
  };
  syncHeaderHeight();
  if ("ResizeObserver" in window) {
    new ResizeObserver(syncHeaderHeight).observe(header);
  }

  /* Highlight the section in view */

  function updateActive() {
    const root = document.documentElement;
    const offset = header.offsetHeight + 8;
    let active = -1;

    sections.forEach((section, i) => {
      if (section && section.getBoundingClientRect().top <= offset) active = i;
    });

    // Short sections near the end can't reach the top of the viewport.
    const atBottom =
      window.scrollY > 0 &&
      window.innerHeight + window.scrollY >= root.scrollHeight - 2;
    if (atBottom) {
      const target = links.findIndex((link) => link.hash === location.hash);
      active = target > active ? target : sections.length - 1;
    }

    links.forEach((link, i) => {
      if (i === active) link.setAttribute("aria-current", "location");
      else link.removeAttribute("aria-current");
    });
  }

  window.addEventListener("scroll", updateActive, { passive: true });
  window.addEventListener("resize", updateActive);
  window.addEventListener("hashchange", updateActive);
  updateActive();
})();
