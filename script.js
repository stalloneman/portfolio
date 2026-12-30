(() => {
  const list = document.querySelector(".tab-list");
  const tabs = Array.from(list.querySelectorAll(".tab"));
  const panels = tabs.map((tab) => document.getElementById(tab.hash.slice(1)));

  document.documentElement.classList.add("js");
  list.setAttribute("role", "tablist");
  list.setAttribute("aria-label", "Sections");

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

  /* Place tabs on staggered folder layers. Each tab keeps its horizontal
     position, and the folder holding the active tab comes to the front. */
  function layout() {
    const css = getComputedStyle(list);
    const num = (name) => parseFloat(css.getPropertyValue(name));
    const tabH = num("--tab-h");
    const step = num("--step");
    const inset = num("--inset");
    const slope = num("--slope");
    const overlap = num("--overlap");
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

    const xs = [];
    let groups;
    let gapY;
    if (single) {
      const gap = all.length > 1 ? (avail - span(all)) / (all.length - 1) : 0;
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

    // Back to front, ending with the active group.
    const frontIndex = groups.findIndex((g) => g.includes(current));
    let order = [...groups.slice(frontIndex + 1), ...groups.slice(0, frontIndex)];
    // On wide screens, alternate depths so neighbouring tabs are staggered.
    if (single) {
      const depth = (g) => (g[0] * 2) % (groups.length | 1) + g[0] / 100;
      order = order.sort((a, b) => depth(a) - depth(b));
    }
    order.push(groups[frontIndex]);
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
        drawTab(tab, tabH, slope, i === current);
      });
    });
  }

  /* Selection, driven by the URL hash */
  function indexFromHash() {
    const i = tabs.findIndex((tab) => tab.hash === location.hash);
    return i === -1 ? 0 : i;
  }

  function show(index) {
    tabs.forEach((tab, i) => {
      const active = i === index;
      tab.setAttribute("aria-selected", String(active));
      tab.tabIndex = active ? 0 : -1;
      panels[i].hidden = !active;
    });
    layout();
  }

  function select(index) {
    if (location.hash !== tabs[index].hash) {
      history.pushState(null, "", tabs[index].hash);
    }
    show(index);
    tabs[index].focus({ preventScroll: true });
  }

  tabs.forEach((tab, i) => {
    tab.addEventListener("click", (event) => {
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      select(i);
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
    });
  });

  const isTabHash = () => tabs.some((tab) => tab.hash === location.hash);
  // The browser jumps to the matching id. Keep the tabs in view instead.
  const toTop = () => {
    if (isTabHash()) window.scrollTo(0, 0);
  };
  const sync = () => {
    show(indexFromHash());
    toTop();
  };
  window.addEventListener("hashchange", sync);
  window.addEventListener("popstate", sync);
  sync();
  window.addEventListener("load", () => {
    requestAnimationFrame(() => {
      toTop();
      // Panels without links still need a keyboard stop.
      panels.forEach((panel) => {
        if (!panel.querySelector("a[href], button, input, video, iframe")) panel.tabIndex = 0;
      });
    });
  });

  let lastWidth = list.clientWidth;
  const onResize = () => {
    if (list.clientWidth === lastWidth) return;
    lastWidth = list.clientWidth;
    layout();
  };
  if ("ResizeObserver" in window) new ResizeObserver(onResize).observe(list);
  else window.addEventListener("resize", onResize);
})();
