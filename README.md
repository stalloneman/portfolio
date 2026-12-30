# portfolio
personal website 

Static site for Sultan Haidar Ali. There is no build step: open `index.html` in a browser, or serve the folder with `python3 -m http.server 8000` and visit http://localhost:8000.

## Files

- `index.html`: the five sections and their items
- `projects/`: one full page per engineering project
- `styles.css`: layout, with the palette, font stack and widths in `:root`
- `script.js`: folder tabs and the contents sidebar

## Navigation

Each section has its own tab. Link to a section with `#engineering`, `#paintings`, `#writing`, `#films` or `#photography`, or to one item with a link such as `#engineering/constantine`. Arrow keys, Home and End move between tabs.

The sidebar is built automatically from the current section. It shows the section's `.panel-summary` text and one entry for each `.item`, using the item's heading. Add `data-toc="Short name"` to an item to use a different label. On narrow screens the sidebar becomes a Contents menu.

## Adding content

Anything in square brackets is a placeholder.

- **Text:** replace the placeholder text and remove the `placeholder` class.
- **Images and video:** put files in a folder such as `assets/`, then replace the `<span>` inside a `.media` element with an `<img src="assets/example.jpg" alt="Description" loading="lazy">`, `<video>` or `<iframe>`. From a project page, start the path with `../`.
- **Plots, CAD and schematics:** use `class="media media-figure"` so the whole image is shown without cropping.
- **More items:** copy an `<li class="item">` block and give it a unique `id`.
- **New project:** copy a project `<li>` in `index.html` and a page in `projects/`. Update the `id`, the title and the links between them, including the previous and next links on neighboring pages.
- **Project page sections:** copy or remove a `<section class="item">`. Each needs a unique `id`.
- **New tab:** copy a `<section class="panel">` and give it a unique `id`. Then copy an `<a class="tab">`, point its `href` at that `id`, and give the tab its own unique `id`.
