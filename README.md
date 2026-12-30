# portfolio
personal website 

Static site for Sultan Haidar Ali. There is no build step: open `index.html` in a browser, or serve the folder with `python3 -m http.server 8000` and visit http://localhost:8000.

## Files

- `index.html`: all page content
- `styles.css`: layout, with the palette and font stack in `:root`
- `script.js`: mobile menu and active navigation state

## Adding content

Anything in square brackets is a placeholder.

- **Text:** replace the placeholder text in `index.html` and remove the `placeholder` class.
- **Images and video:** put files in a folder such as `assets/`, then replace the `<span>` inside a `.media` element with an `<img src="assets/example.jpg" alt="Description" loading="lazy">`, `<video>` or `<iframe>`.
- **More items:** copy an `<li class="item">` block within the same section.
- **Links:** wrap a title in an `<a href="...">`.
- **New section:** add a `<section>` with a unique `id` and a matching link in the navigation.
