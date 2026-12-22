# Apply Folio to the requested interface

1. Read DESIGN.md and tokens.json. Inspect index.html for markup and demo.js for examples. Reuse folio.css and its relative dependencies. Do not ship demo.js, specimen navigation, placeholder data or the Folio mark as application features.
2. Map existing components to semantic roles. Use --f-* variables. Keep theme values in tokens.json and tokens.css synchronised. Never hardcode light or dark colours in a component. Artwork is independent.
3. Start with the task title, one optional muted context line and one primary action. Put filters next, then content. Keep navigation in a quiet rail. No oversized hero, gradients on UI panels, tinted sidebar, dashboard metrics or nested card shells.
4. Use Allo Variable throughout. Keep hierarchy, spacing, geometry and actions identical across themes. Adapt nouns to the project. Collections, Inbox and Save are examples, not required routes.
5. Implement real semantics and events in the host framework. Use safe text nodes for user input, restrict external links to allowed schemes and preserve source attribution. Do not render untrusted HTML or SVG inline.
6. Validate using the checklist in DESIGN.md. Report what you tested, any unsupported behaviour and why any new token or variant was necessary.
