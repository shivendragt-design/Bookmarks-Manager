# Folio 1.0

A portable web design system for collections, creative references and resource directories. Unzip the folder and open index.html in a modern browser. No network, dependencies or build step required.

Use the appearance menu to compare System, Light and Dark. Open Design for a gallery, Skills for compact rows, Foundations for computed values and Components for states. Save accepts sample links in memory until reload. Only the theme preference uses local storage where available. The illustrative motion thumbnails are stills. This is a specimen, without a backend or imports.

## Give this to an agent

> Read Folio/AGENTS.md and Folio/DESIGN.md first. Apply Folio to the requested screens using the included CSS and Allo font. Keep my project's existing navigation, behaviour and framework. Use the preview for interaction examples. Check narrow and wide layouts in both themes and report any deviations.

## Integrate

Serve folio.css, tokens.css and fonts/ together, preserving paths. Link folio.css once. Add f-ui to the app root and set data-theme to light, dark or system on that same element. Omit the attribute for OS defaults. In React use className. Keep dialogs inside the themed root. The demo script is only for index.html.

~~~html
<link rel="stylesheet" href="./Folio/folio.css">
<main class="f-ui" data-theme="system">
  <header class="f-line f-between">
    <h1 class="f-title">References</h1>
    <button class="f-btn f-primary">Save</button>
  </header>
  <div class="f-bar" role="group" aria-label="Format">
    <button class="f-chip" aria-pressed="true">All</button>
    <button class="f-chip" aria-pressed="false">Images</button>
  </div>
</main>
~~~

## Origin and reuse

The Design and Skills views at https://recent.design/ informed the layout. Folio's name, examples, illustrations, measurements and dark palette are independent design choices. No Recent assets are included. Allo Variable 1.2.5 by Josh Puckett comes from https://allo.joshpuckett.me/downloads/Allo-1.2.5.zip. The unmodified webfont is distributed under SIL OFL 1.1. Keep fonts/OFL.txt with it, including in commercial projects.
