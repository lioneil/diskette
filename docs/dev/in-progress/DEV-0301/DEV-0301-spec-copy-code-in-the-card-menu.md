# Copy code in the card menu

A card's menu on the board copies the ticket's code. The ticket's Feature checklist holds the details, and this spec states the bar.

## Decisions

- **Copy code has the copy icon,** as in a sprint's menu. Copy file path had that icon and takes the file icon, so that the three copies look different.
- **The other menus keep the copy icon on Copy file path.** The drawer's More actions menu and a wiki page's menu have no Copy code item beside it.

## User Stories

**US-1. As a developer working from the board**, _I want to copy a ticket's code from its card's menu_, **so that** _I can paste it into a branch name, a commit or a message without opening the ticket_. Where: this ticket.

## Acceptance Criteria

- AC-1: When a card's menu opens, it shall list Copy code, Copy link and Copy file path in this order, each with its own icon. (US-1)
- AC-2: When Copy code is picked, the board shall put the ticket's code on the clipboard and show the toast "Copied INK-0001". (US-1)
- AC-3: When the browser refuses the clipboard, the board shall show the code in the toast. (US-1)
- AC-4: While the viewer has no write access, the menu shall still list Copy code. (US-1)
- AC-5: When several cards are selected, their menu shall have no Copy code. (US-1)

## Verification Plan

### VP-1: Copy code (covers AC-1, AC-2, AC-3, AC-4, AC-5)

- **Preconditions:** a board with two tickets, open in Chrome.
- **Expectations:** the item is in the menu opened by a right click, by the keyboard and by a long press at 390 px, and the code is copied.
- **Verified when:** the clipboard holds the code and the toast names it, a refused clipboard shows the code, a read-only board has the item, and the menu of two selected cards does not.

## Amendments

None yet.
