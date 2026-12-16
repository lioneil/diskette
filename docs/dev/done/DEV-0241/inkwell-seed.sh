#!/bin/sh
# Builds the Inkwell demo project that the README screenshots show.
#
#   sh inkwell-seed.sh <diskette-binary> <target-folder>
#
# The target folder must be missing or empty. Every ticket is made by a diskette command; no file is edited by hand.
# Tickets 18 to 22 are made a minute after the rest, so the Tickets list shows two relative-time groups.
set -e

BIN="$1"
DIR="$2"

if [ -z "$BIN" ] || [ -z "$DIR" ]; then
  echo "usage: sh inkwell-seed.sh <diskette-binary> <target-folder>" >&2
  exit 2
fi

mkdir -p "$DIR"
cd "$DIR"

if [ -n "$(ls -A .)" ]; then
  echo "$DIR is not empty" >&2
  exit 1
fi

d() {
  "$BIN" "$@" >/dev/null
}

d init --key INK --name Inkwell

d team add mara --name "Mara Quinn"
d team add theo --name "Theo Park"
d team add ines --name "Ines Alvarez"
d whoami mara

d sprint new "Kickoff" --start 2026-11-30 --end 2026-12-06 --goal "Get the first editor out"
d sprint new "Autumn polish" --start 2026-12-07 --end 2026-12-13 --goal "Offline editing and a darker editor"
d sprint new "Winter sharing" --start 2026-12-14 --end 2026-12-20 --goal "Share notes with other people"

# INK-0001 to INK-0004: the finished first sprint.
d new "Set up the CI pipeline" --type task --priority High --assignee mara --points 2 --sprint SPRINT-0001
d new "Markdown preview in the editor" --type feature --priority Medium --assignee theo --points 3 --sprint SPRINT-0001
d new "Fix crash when opening an empty notebook" --type bug --priority Critical --assignee ines --points 2 --sprint SPRINT-0001
d new "Notebook list screen" --type feature --priority Medium --assignee theo --points 5 --sprint SPRINT-0001
d sprint start SPRINT-0001
d move INK-0001 done
d move INK-0002 done
d move INK-0003 done
d move INK-0004 done
d sprint complete SPRINT-0001

# INK-0005 and INK-0006: the epics.
d new "Offline sync" --type epic --priority High
d new "Sharing and collaboration" --type epic --priority Medium

# INK-0007 to INK-0016: the active sprint.
d new "Sync queue for offline edits" --type feature --priority High --assignee theo --points 8 --label sync --parent INK-0005 --sprint SPRINT-0002
d new "Resolve conflicting edits on sync" --type feature --priority High --assignee ines --points 5 --label sync --parent INK-0005 --sprint SPRINT-0002
d new "Note content disappears after a rename" --type bug --priority Critical --assignee mara --points 3 --label editor --sprint SPRINT-0002
d new "Dark theme for the editor" --type feature --priority Medium --assignee ines --points 3 --label design --sprint SPRINT-0002
d new "Slow search on large notebooks" --type bug --priority High --assignee ines --points 5 --label performance --sprint SPRINT-0002
d new "Pin notes to the top of a list" --type feature --priority Low --assignee mara --points 2 --label editor --sprint SPRINT-0002
d new "Export a note to PDF" --type feature --priority Medium --assignee theo --points 3 --label editor --sprint SPRINT-0002
d new "Touch targets are too small on phones" --type bug --priority Medium --assignee theo --points 2 --label mobile --sprint SPRINT-0002
d new "Add a keyboard shortcuts cheat sheet" --type task --priority Trivial --assignee mara --points 1 --label design --sprint SPRINT-0002
d new "Upgrade the editor library" --type task --priority Low --assignee theo --points 2 --label infra --sprint SPRINT-0002

# INK-0017: planned for the next sprint, off the screenshots.
d new "Share a notebook by link" --type feature --priority Medium --points 5 --parent INK-0006 --sprint SPRINT-0003

d sprint start SPRINT-0002

d move INK-0007 in-progress
d move INK-0008 todo
d move INK-0009 in-progress
d move INK-0010 review
d move INK-0011 in-progress
d move INK-0012 todo
d move INK-0013 review
d move INK-0014 todo
d move INK-0015 done
d move INK-0016 done

BODY='### What happens

Renaming a note in the sidebar sometimes empties its body. The note comes back after a restart, so the text is still on disk.

### Steps to reproduce

1. Open a note longer than one screen
2. Rename it from the sidebar while the editor has focus
3. Watch the editor go blank

### Suspect

The rename handler reloads the note before the pending save finishes:

```js
await store.rename(id, title)
const note = await store.load(id)
editor.setContent(note.body)
```

### Expected result

The editor keeps its content, and the new title shows in the sidebar.'
d edit INK-0009 --body "$BODY"

d whoami theo
d comment INK-0007 "The queue needs a retry limit before we ship it."
d whoami ines
d comment INK-0009 "I can reproduce this on a 5,000 word note."
d whoami mara
d comment INK-0009 "Thanks, I will look at the rename handler first."

# Held back, so these five read as newer than the rest in the Tickets list.
sleep 65

d new "Invite teammates to a notebook" --type feature --priority Medium --points 8 --parent INK-0006 --sprint SPRINT-0003
d new "Tag autocomplete" --type feature --priority Low --points 3 --sprint SPRINT-0003
d new "Reduce app startup time" --type task --priority Medium --points 5
d new "Typo on the onboarding screen" --type bug --priority Trivial --points 1
d new "Voice notes" --type feature --priority Low --points 8
