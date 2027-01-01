(() => {
  const root = document.documentElement;
  const list = document.querySelector(".tab-list");
  const tabs = Array.from(list.querySelectorAll(".tab"));
  const panels = tabs.map((tab) => document.getElementById(tab.hash.slice(1)));
  const leaflet = document.querySelector(".leaflet");
  const toggle = leaflet.querySelector(".toc-toggle");
  const currentLabel = leaflet.querySelector(".toc-current");
  const projectLabel = leaflet.querySelector(".leaflet-project");
  const leafletMeta = leaflet.querySelector(".leaflet-meta");
  const leafletNote = leaflet.querySelector(".leaflet-note");
  const tocList = leaflet.querySelector(".toc-list");
  const desktop = window.matchMedia("(min-width: 960px)");
  const baseTitle = document.title;

  root.classList.add("js");
  leaflet.hidden = false;
  list.setAttribute("role", "tablist");
  list.setAttribute("aria-label", "Projects");

  // One sheet edge behind each tab, so the tabs read as a stack of folders.
  const sheets = tabs.map(() => {
    const sheet = document.createElement("span");
    sheet.className = "sheet";
    sheet.setAttribute("aria-hidden", "true");
    list.prepend(sheet);
    return sheet;
  });

  tabs.forEach((tab, i) => {
    tab.setAttribute("role", "tab");
    tab.setAttribute("aria-controls", panels[i].id);
    panels[i].setAttribute("role", "tabpanel");
    panels[i].setAttribute("aria-labelledby", tab.id);
  });

  /* Draw a tab outline with sloped sides and rounded shoulders */
  function drawTab(tab, rise, slope, joined) {
    const w = tab.offsetWidth;
    const h = tab.offsetHeight;
    const b = rise - 0.5; // sits on the folder edge
    const t = 0.5;
    const k = slope;
    const edge = [
      `M0 ${b}`,
      `C${k * 0.3} ${b} ${k * 0.3} ${b - rise * 0.12} ${k * 0.42} ${rise * 0.62}`,
      `L${k * 0.62} ${rise * 0.28}`,
      `C${k * 0.75} ${t + rise * 0.06} ${k * 0.9} ${t} ${k + 6} ${t}`,
      `H${w - k - 6}`,
      `C${w - k * 0.9} ${t} ${w - k * 0.75} ${t + rise * 0.06} ${w - k * 0.62} ${rise * 0.28}`,
      `L${w - k * 0.42} ${rise * 0.62}`,
      `C${w - k * 0.3} ${b - rise * 0.12} ${w - k * 0.3} ${b} ${w} ${b}`,
    ].join("");
    const svg = tab.querySelector("svg");
    svg.setAttribute("viewBox", `0 0 ${w} ${h}`);
    svg.querySelector(".tab-edge").setAttribute("d", edge);
    svg.querySelector(".tab-fill").setAttribute("d", joined ? `${edge}V${h + 1}H0Z` : `${edge}Z`);
  }

  /* Place tabs on staggered folder layers */
  function layout() {
    const css = getComputedStyle(list);
    const num = (name) => parseFloat(css.getPropertyValue(name));
    const tabH = num("--tab-h");
    const step = num("--step");
    const inset = num("--inset");
    const slope = num("--slope");
    const overlap = num("--overlap");
    // WebKit can run this script before the stylesheet applies.
    // The load handlers below draw the tabs once the sizes are known.
    if ([tabH, step, inset, slope, overlap].some(Number.isNaN)) return;
    const avail = list.clientWidth - inset * 2;
    const widths = tabs.map((tab) => tab.offsetWidth);
    const span = (ids) =>
      ids.reduce((sum, i) => sum + widths[i], 0) - overlap * (ids.length - 1);
    const all = tabs.map((_, i) => i);
    const current = Math.max(0, tabs.findIndex((t) => t.getAttribute("aria-selected") === "true"));

    const rows = [[]];
    all.forEach((i) => {
      const row = rows[rows.length - 1];
      if (row.length && span([...row, i]) > avail) rows.push([i]);
      else row.push(i);
    });
    const single = rows.length === 1;
    list.classList.toggle("is-stacked", !single);

    const xs = [];
    let groups;
    let gapY;
    if (single) {
      const gap = all.length > 1 ? Math.min(48, (avail - span(all)) / (all.length - 1)) : 0;
      let x = inset;
      all.forEach((i) => {
        xs[i] = x;
        x += widths[i] - overlap + gap;
      });
      groups = all.map((i) => [i]);
      gapY = step;
    } else {
      rows.forEach((row, r) => {
        const free = Math.max(0, avail - span(row));
        const gap = row.length > 1 ? Math.min(free / row.length, 16) : 0;
        const spare = free - gap * (row.length - 1);
        let x = inset + spare * [0, 1, 0.5][r % 3];
        row.forEach((i) => {
          xs[i] = x;
          x += widths[i] - overlap + gap;
        });
      });
      groups = rows;
      gapY = tabH + step;
    }

    // Stacked rows keep their reading order. In a single row, depths
    // alternate so neighbouring tabs are staggered, and the active one is in front.
    let order = groups;
    if (single) {
      const depth = (g) => ((g[0] * 2) % (groups.length | 1)) + g[0] / 100;
      order = groups.filter((g) => g[0] !== current).sort((a, b) => depth(a) - depth(b));
      order.push(groups[current]);
    }
    const height = tabH + (order.length - 1) * gapY;
    list.style.height = `${height}px`;
    sheets.forEach((sheet) => (sheet.hidden = true));

    order.forEach((group, layer) => {
      const y = layer * gapY;
      const sheet = sheets[layer];
      sheet.hidden = false;
      sheet.style.top = `${y + tabH - 1}px`;
      sheet.style.zIndex = layer * 3;
      sheet.classList.toggle("is-front", layer === order.length - 1);
      group.forEach((i) => {
        const tab = tabs[i];
        tab.style.left = `${Math.round(xs[i])}px`;
        tab.style.top = `${y}px`;
        tab.style.height = `${tabH}px`;
        tab.style.zIndex = layer * 3 + (i === current ? 2 : 1);
        drawTab(tab, tabH, slope, i === current && layer === order.length - 1);
      });
    });
  }

  /* ---------- Contents leaflet ---------- */

  let entries = [];
  let pinned = -1; // entry chosen by a click, held until the reader scrolls
  let current = -1;

  const isOpen = () => leaflet.classList.contains("is-open");
  const plainClick = (e) => !(e.metaKey || e.ctrlKey || e.shiftKey || e.altKey);

  function setMenu(open) {
    leaflet.classList.toggle("is-open", open);
    toggle.setAttribute("aria-expanded", String(open));
  }

  toggle.addEventListener("click", () => setMenu(!isOpen()));
  document.addEventListener("click", (event) => {
    if (isOpen() && !leaflet.contains(event.target)) setMenu(false);
  });
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && isOpen()) {
      setMenu(false);
      toggle.focus();
    }
  });
  leaflet.addEventListener("focusout", (event) => {
    if (isOpen() && event.relatedTarget && !leaflet.contains(event.relatedTarget)) {
      setMenu(false);
    }
  });
  desktop.addEventListener("change", () => {
    setMenu(false);
    updateActive();
  });

  function setActive(index) {
    entries.forEach(({ link }, i) => {
      if (i === index) link.setAttribute("aria-current", "location");
      else link.removeAttribute("aria-current");
    });
    currentLabel.textContent = entries[index] ? entries[index].link.textContent : "";
  }

  function updateActive() {
    if (pinned !== -1 || !entries.length) return setActive(pinned);
    const line = (desktop.matches ? 0 : leaflet.offsetHeight) + window.innerHeight * 0.25;
    let index = 0;
    entries.forEach(({ item }, i) => {
      if (item.getBoundingClientRect().top <= line) index = i;
    });
    const atBottom =
      window.scrollY > 0 && window.innerHeight + window.scrollY >= root.scrollHeight - 2;
    setActive(atBottom ? entries.length - 1 : index);
  }

  const unpin = () => {
    pinned = -1;
  };
  ["wheel", "touchmove"].forEach((type) =>
    window.addEventListener(type, unpin, { passive: true })
  );
  window.addEventListener("pointerdown", (event) => {
    if (!leaflet.contains(event.target)) unpin();
  });
  window.addEventListener("keydown", (event) => {
    if (!["ArrowUp", "ArrowDown", "PageUp", "PageDown", "Home", "End", " "].includes(event.key)) return;
    if (event.target.closest && event.target.closest('[role="tab"], button')) return;
    unpin();
  });
  window.addEventListener("scroll", updateActive, { passive: true });
  window.addEventListener("resize", updateActive);

  function jumpTo(index, smooth) {
    pinned = index;
    setActive(index);
    entries[index].item.scrollIntoView({ behavior: smooth ? "auto" : "instant", block: "start" });
  }

  function fillLeafletMeta(panel) {
    const values = Array.from(panel.querySelectorAll(".project-meta dd"));
    ["type", "dates", "status"].forEach((field, i) => {
      const dest = leafletMeta.querySelector(`[data-field="${field}"]`);
      const src = values[i];
      dest.textContent = src ? src.textContent.trim() : "";
      dest.classList.toggle("placeholder", Boolean(src && src.classList.contains("placeholder")));
    });
    const type = values[0] ? values[0].textContent.trim() : "";
    leafletNote.hidden = type.toLowerCase() !== "research";
  }

  function buildContents(index) {
    const panel = panels[index];
    const prefix = `${panel.id}-`;
    projectLabel.textContent = tabs[index].textContent;
    fillLeafletMeta(panel);
    tocList.replaceChildren();
    entries = Array.from(panel.querySelectorAll(".item[id]")).map((item, i) => {
      const key = item.id.startsWith(prefix) ? item.id.slice(prefix.length) : item.id;
      const heading = item.querySelector("h2, h3");
      const link = document.createElement("a");
      link.href = `#${panel.id}/${key}`;
      link.textContent = item.dataset.toc || (heading ? heading.textContent.trim() : key);
      if (item.parentElement.closest(".item")) link.classList.add("toc-sub");
      link.addEventListener("click", (event) => {
        if (!plainClick(event)) return;
        event.preventDefault();
        // Replace the entry so Back returns to the previous project.
        history.replaceState(null, "", link.hash);
        setMenu(false);
        jumpTo(i, true);
        item.tabIndex = -1;
        item.focus({ preventScroll: true });
      });
      const li = document.createElement("li");
      li.append(link);
      tocList.append(li);
      return { item, link, key };
    });
  }

  /* ---------- Routing: #project or #project/section ---------- */

  function route() {
    let hash = "";
    try {
      hash = decodeURIComponent(location.hash.slice(1));
    } catch {
      // Malformed hashes fall back to the first project.
    }
    const [project, key] = hash.split("/");
    return { index: Math.max(0, panels.findIndex((p) => p.id === project)), key };
  }

  function show(index, key) {
    tabs.forEach((tab, i) => {
      const active = i === index;
      tab.setAttribute("aria-selected", String(active));
      tab.tabIndex = active ? 0 : -1;
      panels[i].hidden = !active;
    });
    layout();
    if (index !== current) {
      current = index;
      buildContents(index);
      document.title = `${tabs[index].textContent} | ${baseTitle}`;
    }
    setMenu(false);
    pinned = -1;
    const target = entries.findIndex((entry) => entry.key === key);
    if (target === -1) {
      window.scrollTo({ top: 0, behavior: "instant" });
      updateActive();
    } else {
      jumpTo(target, false);
    }
  }

  function select(index) {
    if (index === current) return;
    history.pushState(null, "", tabs[index].hash);
    show(index);
  }

  tabs.forEach((tab, i) => {
    tab.addEventListener("click", (event) => {
      if (!plainClick(event)) return;
      event.preventDefault();
      select(i);
      tab.focus({ preventScroll: true });
    });

    tab.addEventListener("keydown", (event) => {
      if (event.altKey || event.ctrlKey || event.metaKey) return;
      const last = tabs.length - 1;
      const targets = {
        ArrowRight: i === last ? 0 : i + 1,
        ArrowLeft: i === 0 ? last : i - 1,
        Home: 0,
        End: last,
        " ": i,
      };
      if (!(event.key in targets)) return;
      event.preventDefault();
      select(targets[event.key]);
      tabs[targets[event.key]].focus({ preventScroll: true });
    });
  });

  document.querySelectorAll(".pager a").forEach((link) => {
    link.addEventListener("click", (event) => {
      if (!plainClick(event)) return;
      event.preventDefault();
      const index = tabs.findIndex((tab) => tab.hash === link.hash);
      if (index === -1) return;
      select(index);
      const heading = panels[index].querySelector("h1");
      heading.tabIndex = -1;
      heading.focus({ preventScroll: true });
    });
  });

  const sync = () => {
    const { index, key } = route();
    show(index, key);
  };
  window.addEventListener("hashchange", sync);
  window.addEventListener("popstate", sync);
  if ("scrollRestoration" in history) history.scrollRestoration = "manual";
  sync();
  window.addEventListener("load", () => requestAnimationFrame(sync));

  let lastWidth = list.clientWidth;
  const onResize = () => {
    if (list.clientWidth === lastWidth) return;
    lastWidth = list.clientWidth;
    layout();
  };
  if ("ResizeObserver" in window) new ResizeObserver(onResize).observe(list);
  else window.addEventListener("resize", onResize);
  document.querySelectorAll('link[rel="stylesheet"]').forEach((link) =>
    link.addEventListener("load", layout)
  );
})();
