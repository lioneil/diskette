# Mockups

Every new or changed part of the board's UI gets a mockup that is approved before the UI is built. This page is the standard for that mockup: the page around it, the captured board inside it, and the check before it is handed over. The template at the end is the starting point for each new one.

## Files

A mockup is a folder of plain HTML files, `progress/mockup/`, in its ticket's folder. Git ignores `progress/`, so the mockup stays on the machine that made it. `index.html` is the page to open. It has the controls and shows one captured page of the board at a time in a frame.

## The page around the mockup

The page matches the board: a gray page, white cards with a 12 px corner, 36 px dropdowns and one blue button. Bare browser controls are never used.

- **View** is the first card. It has **Show** (the mockup or today's look), **Width** (1440 px or 390 px) and **Theme** (Light, Dark, Retro Light and Retro Dark). A mockup that covers several pages of the board adds **Page** before them.
- **Your choices** is the second card, with one dropdown for each decision and **Copy choices** after them. Each option starts with its letter, such as "(a) Colored text", and the recommended option is (a). The button copies the picks as text to paste into the review. A mockup with nothing to decide leaves this card out.
- One short paragraph under the title says what to try and that the data is made up.

## The board inside the frame

- Capture the real pages from a scratch project with made-up tickets, at 1440 px and 390 px, so today's look is exact. A small script then adds the proposed change to the captured page.
- Include the difficult cases: a long title, a full card, an empty state and a crowded toolbar.
- Make the new controls work: a menu opens, a filter filters, and the arrow keys move.
- **Today's look** shows the captured page with no change.

## Loading from disk

A mockup is opened as a `file://` page in a normal browser, which blocks some of what a server allows. The captured pages need these changes:

- Remove every `crossorigin` attribute. The build adds it to its stylesheet links, and the browser then refuses to load them.
- Remove the font's `preload` link, and put the font in the stylesheet as a data URI.
- Use relative paths, and classic scripts without `type="module"`.

## Check before the hand-off

1. Open the exact `index.html` path in Chrome, started without `--allow-file-access-from-files`. That flag hides the blocked stylesheets.
2. Confirm that every stylesheet and font loaded, at both widths.
3. Look at a screenshot of the page and its controls, and of each option in at least one light and one dark theme.
4. Press **Copy choices** and confirm that it copies the picks.

## Template

Copy this file to `progress/mockup/index.html`, then change the title, the paragraph, the choices, `PICKS` and the name of the captured page. This example loads `board-wide.html` and `board-phone.html`, and passes every control to them in the address, where the captured page's script reads them.

```html
<!doctype html>
<html lang="en">
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Due dates on cards</title>
<style>
  body { margin: 0; padding: 20px 24px; font: 14px/1.5 'Noto Sans', system-ui, sans-serif; background: #f3f3f3; color: #333; }
  h1 { font-size: 22px; margin: 0 0 4px; color: #1b2b52; }
  p { margin: 0 0 14px; max-width: 80ch; color: #646464; }
  form { display: flex; flex-wrap: wrap; align-items: stretch; gap: 12px; margin-bottom: 16px; }
  fieldset { display: flex; flex-wrap: wrap; align-items: end; gap: 10px 14px; margin: 0; padding: 12px 14px 14px; background: #fff; border: 1px solid #e5e5e5; border-radius: 12px; }
  legend { float: left; width: 100%; padding: 0; font-size: 12px; font-weight: 700; letter-spacing: 0.04em; text-transform: uppercase; color: #646464; }
  label { display: grid; gap: 4px; font-size: 13px; font-weight: 600; color: #333; }
  select, button { box-sizing: border-box; height: 36px; font: inherit; font-size: 14px; border-radius: 8px; cursor: pointer; }
  select { appearance: none; padding: 0 34px 0 12px; border: 1px solid #cdcdcd; font-weight: 400; color: #333; background: #fff url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='16' height='16' fill='none' stroke='%23646464' stroke-width='2' stroke-linecap='round' stroke-linejoin='round' viewBox='0 0 24 24'%3E%3Cpath d='m6 9 6 6 6-6'/%3E%3C/svg%3E") no-repeat right 10px center; }
  select:hover { background-color: #f3f3f3; }
  button { padding: 0 16px; border: 0; background: #1848cc; color: #fff; font-weight: 600; }
  button:hover { background: #1743bd; }
  select:focus-visible, button:focus-visible { outline: 2px solid #1848cc; outline-offset: 2px; }
  .frame { overflow-x: auto; }
  iframe { display: block; border: 1px solid #e5e5e5; border-radius: 12px; background: #fff; }
</style>
<h1>Due dates on cards</h1>
<p>What the page shows, what to try, and that the data is made up.</p>
<form>
  <fieldset>
    <legend>View</legend>
    <label>Show
      <select name="show"><option value="new">The mockup</option><option value="today">Today's look</option></select>
    </label>
    <label>Width
      <select name="width"><option value="1440">1440 px</option><option value="390">390 px</option></select>
    </label>
    <label>Theme
      <select name="theme"><option value="light">Light</option><option value="dark">Dark</option><option value="retro-light">Retro Light</option><option value="retro-dark">Retro Dark</option></select>
    </label>
  </fieldset>
  <fieldset>
    <legend>Your choices</legend>
    <label>Look
      <select name="look"><option value="text">(a) Colored text</option><option value="badge">(b) Tinted badge</option></select>
    </label>
    <button type="button" id="copy">Copy choices</button>
  </fieldset>
</form>
<div class="frame"><iframe title="Due dates on cards"></iframe></div>
<script>
  const form = document.querySelector('form'), frame = document.querySelector('iframe'), PICKS = ['look'];
  const draw = (e) => {
    if (PICKS.includes(e?.target.name)) form.elements.show.value = 'new';
    const o = Object.fromEntries(new FormData(form));
    frame.style.width = `${o.width}px`; frame.style.height = o.width === '390' ? '844px' : '900px';
    frame.src = `board-${o.width === '390' ? 'phone' : 'wide'}.html?${new URLSearchParams(o)}`;
  };
  form.addEventListener('change', draw);
  document.querySelector('#copy').onclick = async (e) => {
    const text = PICKS.map((n) => `${form.elements[n].parentElement.firstChild.data.trim()}: ${form.elements[n].selectedOptions[0].textContent}`).join('\n');
    try { await navigator.clipboard.writeText(text); } catch {
      const t = document.body.appendChild(Object.assign(document.createElement('textarea'), { value: text }));
      t.select(); document.execCommand('copy'); t.remove();
    }
    e.target.textContent = 'Copied'; setTimeout(() => (e.target.textContent = 'Copy choices'), 1500);
  };
  draw();
</script>
</html>
```
