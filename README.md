# portfolio
personal website 

Static site for Sultan Haidar Ali. There is no build step: open `index.html` in a browser, or serve the folder with `python3 -m http.server 8000` and visit http://localhost:8000.

## Files

- `index.html`: homepage with the bio and links to each section. On wide screens, one spur photo sits in each side margin (`assets/spur-rowel.jpg` upright on the left, `assets/spur-plain.jpg` turned over on the right). Both cutouts are shown at the same scale, so they stay in proportion to each other as in the source photo.
- `engineering.html`: one folder tab per engineering project, each holding the full write-up
- `paintings.html`, `writing.html`, `films.html`, `photography.html`: placeholder pages for the other sections
- `styles.css`: layout, with the palette, font stack and widths in `:root`
- `script.js`: project tabs and the contents leaflet on the engineering page

## Navigation

Each project has its own URL, such as `engineering.html#constantine`. Link to one of its sections with `engineering.html#constantine/design`. Arrow keys, Home and End move between tabs.

The contents leaflet is built automatically from the open project's `<section class="item">` blocks, using each heading. Add `data-toc="Short name"` to a section to use a different label. On narrow screens the leaflet becomes a Contents menu.

## Adding content

Anything in square brackets is a placeholder.

- **Text:** replace the placeholder text and remove the `placeholder` class.
- **Images and video:** put files in a folder such as `assets/`, then replace the `<span>` inside a `.media` element with an `<img src="assets/example.jpg" alt="Description" loading="lazy">`, `<video>` or `<iframe>`.
- **Plots, CAD and schematics:** use `class="media media-figure"` so the whole image is shown without cropping.
- **Project sections:** copy or remove a `<section class="item">`. Start its `id` with the project id, as in `constantine-design`.
- **New project:** in `engineering.html`, copy an `<article class="panel">` and give it and its sections unique ids. Copy an `<a class="tab">`, point its `href` at the new id, and set a short label. Then update the previous and next links on the neighboring projects.
- **Section links:** the header links are repeated in each page, so update all of them when renaming a section.
