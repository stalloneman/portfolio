(() => {
  const root = document.documentElement;
  const sidebar = document.querySelector(".sidebar");
  const toggle = sidebar.querySelector(".toc-toggle");
  const currentLabel = sidebar.querySelector(".toc-current");
  const summary = sidebar.querySelector(".toc-summary");
  const tocList = sidebar.querySelector(".toc-list");
  const desktop = window.matchMedia("(min-width: 960px)");

  root.classList.add("js");
  sidebar.hidden = false;

  /* ---------- Contents sidebar ---------- */

  let entries = []; // { item, link, hash }
  let pinned = -1; // entry chosen by a click, held until the reader scrolls
  let activePanel = null;
  let activeSummary = null;

  const isOpen = () => sidebar.classList.contains("is-open");

  function setMenu(open) {
    sidebar.classList.toggle("is-open", open);
    toggle.setAttribute("aria-expanded", String(open));
  }

  toggle.addEventListener("click", () => setMenu(!isOpen()));
  document.addEventListener("click", (event) => {
    if (isOpen() && !sidebar.contains(event.target)) setMenu(false);
  });
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && isOpen()) {
      setMenu(false);
      toggle.focus();
    }
  });
  sidebar.addEventListener("focusout", (event) => {
    if (isOpen() && event.relatedTarget && !sidebar.contains(event.relatedTarget)) {
      setMenu(false);
    }
  });
  // The summary sits in the sidebar on wide screens and above the content on narrow ones.
  function placeSummary() {
    if (!activeSummary) return;
    if (desktop.matches) summary.append(activeSummary);
    else activePanel.querySelector(".items, .item").before(activeSummary);
  }

  desktop.addEventListener("change", () => {
    setMenu(false);
    placeSummary();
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
    if (!entries.length) return;
    if (pinned !== -1) return setActive(pinned);
    const line = (desktop.matches ? 0 : sidebar.offsetHeight) + window.innerHeight * 0.25;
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
    if (!sidebar.contains(event.target)) unpin();
  });
  window.addEventListener("keydown", (event) => {
    if (["ArrowUp", "ArrowDown", "PageUp", "PageDown", "Home", "End", " "].includes(event.key)) {
      if (!event.target.closest || !event.target.closest('[role="tab"], button')) unpin();
    }
  });
  window.addEventListener("scroll", updateActive, { passive: true });
  window.addEventListener("resize", updateActive);

  function jumpTo(index, smooth) {
    const { item } = entries[index];
    pinned = index;
    setActive(index);
    const behavior = smooth ? "auto" : "instant";
    // For the first item, keep the top of the page in view.
    const nearTop = item.getBoundingClientRect().top + window.scrollY < window.innerHeight * 0.6;
    if (index === 0 && nearTop) window.scrollTo({ top: 0, behavior });
    else item.scrollIntoView({ behavior, block: "start" });
  }

  function buildContents(panel, prefix) {
    if (panel === activePanel) return;
    if (activeSummary) activePanel.querySelector(".items, .item").before(activeSummary);
    activePanel = panel;
    activeSummary = panel.querySelector(".panel-summary");
    placeSummary();

    tocList.replaceChildren();
    entries = Array.from(panel.querySelectorAll(".item[id]")).map((item, i) => {
      const heading = item.querySelector("h2, h3");
      const link = document.createElement("a");
      const hash = `#${prefix}${item.id}`;
      link.href = hash;
      link.textContent = item.dataset.toc || (heading ? heading.textContent.trim() : item.id);
      link.addEventListener("click", (event) => {
        if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
        event.preventDefault();
        // Replace the entry so Back leaves the page in one step.
        history.replaceState(null, "", hash);
        setMenu(false);
        jumpTo(i, true);
        item.tabIndex = -1;
        item.focus({ preventScroll: true });
      });
      const li = document.createElement("li");
      li.append(link);
      tocList.append(li);
      return { item, link, hash };
    });
    pinned = -1;
  }

  function showEntry(id) {
    const index = entries.findIndex(({ item }) => item.id === id);
    if (index === -1) {
      pinned = -1;
      window.scrollTo({ top: 0, behavior: "instant" });
      updateActive();
    } else {
      jumpTo(index, false);
    }
  }

  function readHash() {
    try {
      return decodeURIComponent(location.hash.slice(1));
    } catch {
      return "";
    }
  }

  /* ---------- Project pages ---------- */

  const list = document.querySelector(".tab-list");
  if (!list) {
    buildContents(document.querySelector(".panel"), "");
    const syncPage = () => showEntry(readHash());
    window.addEventListener("hashchange", syncPage);
    syncPage();
    window.addEventListener("load", () => pinned !== -1 && jumpTo(pinned, false));
    return;
  }

  /* ---------- Folder tabs ---------- */
  {
    const tabs = Array.from(list.querySelectorAll(".tab"));
    const panels = tabs.map((tab) => document.getElementById(tab.hash.slice(1)));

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

    // Hashes look like #engineering or #engineering/item-id.
    function route() {
      const [section, item] = readHash().split("/");
      let index = panels.findIndex((panel) => panel.id === section);
      let target = item;
      if (index === -1) {
        // Also accept a bare item id.
        index = panels.findIndex((panel) =>
          Array.from(panel.querySelectorAll(".item[id]")).some((el) => el.id === section)
        );
        target = index === -1 ? undefined : section;
      }
      return { index: Math.max(index, 0), target };
    }

    function show(index) {
      tabs.forEach((tab, i) => {
        const active = i === index;
        tab.setAttribute("aria-selected", String(active));
        tab.tabIndex = active ? 0 : -1;
        panels[i].hidden = !active;
      });
      layout();
      buildContents(panels[index], `${panels[index].id}/`);
    }

    function select(index) {
      const hash = tabs[index].hash;
      if (route().index !== index) history.pushState(null, "", hash);
      else if (!location.hash) history.replaceState(null, "", hash);
      setMenu(false);
      show(index);
      tabs[index].focus({ preventScroll: true });
      updateActive();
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

    // Remember the item so that Back returns to the same place.
    document.querySelector(".folder").addEventListener("click", (event) => {
      const link = event.target.closest("a[href]");
      if (!link || link.getAttribute("href").startsWith("#")) return;
      const entry = entries.find(({ item }) => item.contains(link));
      if (entry) history.replaceState(null, "", entry.hash);
    });

    const sync = () => {
      const { index, target } = route();
      setMenu(false);
      show(index);
      showEntry(target);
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
  }
})();
