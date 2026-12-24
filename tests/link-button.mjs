// Saved links include visible source metadata alongside the title.
export function linkButton(page, name) {
  return page
    .getByRole("button", { name })
    .and(page.locator("button[data-web]"));
}
