# Search the Planning page's Epics card from a search field in its header

Approved by the user on 2026-11-18. The mockup is [mockup/index.html](mockup/index.html): open it in a browser and use its Width, Theme and State switches, or click the search button, press Shift+F, type and press Escape.

## Closed header

- Today's header with one addition: an icon button holding `IconSearch` in `planning-epics-actions`, before New epic (+), at the same size as +: 36 px, 40 px at phone width.
- Its accessible name and title are "Search epics", with `aria-keyshortcuts="Shift+F"`.
- It is hidden while the card loads or shows its error, as the New epic button is, and when the project has no epics.

## Search header

- The whole header becomes the search box: `SearchInput`, `clearable`, with `shortcut` off, drawn with no border, no background and no focus ring, over the full header.
- The header keeps its height: 60 px, 64 px at phone width.
- The magnifier is 18 px and 16 px from the card's left edge, where the title starts. The text is 15 px (`--fs-base`), 16 px at phone width so a phone does not zoom into the field.
- The clear button shows whenever the search header is open. With text, it empties the field and keeps the search header open; on an empty field, it closes the search header and returns focus to the search button, as Escape does. Added by the user on 2026-11-18, after approving the rest.
- Hidden while searching: the title, the count, the search button and +. Kept: the line between the header and the list and, in the phone sheet, the close button at the right of the field.
- The field shows its focus by its caret alone.

## Motion

- Opening: the search button's magnifier slides to the start of the header (280 ms, `--ease-out`). The title, the count and + fade out (`--dur-instant`), and the text and the clear button fade in (`--dur`, starting 120 ms in).
- Closing runs it back: the text fades out and the magnifier slides back to the search button (240 ms), then the title, the count and + fade in.
- With reduced motion the two headers swap with no movement and no fade.

## Behaviour

- Click, Enter, Space or Shift+F opens the search header with focus in the field. At phone width Shift+F opens the Epics sheet with the search header open.
- Typing narrows the open and the Done epics to those whose code or title holds the query, ignoring case. The Done heading hides when no done epic matches. A query that matches nothing shows "No epics match" in the card's empty-message style.
- Escape clears the query, closes the search header and returns focus to the search button. Leaving an empty field closes it; leaving a field that holds a query keeps it open.

## States in the mockup

- Closed, Open and empty, Open with a query, and No matches.
- At 1440 px beside the sprint groups, and at 390 px in the Epics sheet.
- Light and dark themes.
