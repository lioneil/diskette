#!/usr/bin/env bash
# Seeds a demo project (key SEL, named Select) with a closed, an active and a
# planned sprint plus backlog tickets. Usage: dev-seed.sh <folder> <diskette binary>
set -euo pipefail

if [ "$#" -ne 2 ]; then
	echo "usage: dev-seed.sh <folder> <diskette binary>" >&2
	exit 1
fi

DIR="$1"
D="$(realpath "$2")"

if [ -d "$DIR" ] && [ -n "$(ls -A "$DIR")" ]; then
	echo "refusing to seed $DIR: the folder exists and is not empty" >&2
	exit 1
fi

mkdir -p "$DIR"
cd "$DIR"

# A repository of its own keeps ticket numbers out of an enclosing repository's counter.
git init -q

"$D" init --key SEL --name Select
"$D" sprint new "Old"
"$D" sprint start SPRINT-0001
"$D" new "Old finished" --sprint SPRINT-0001 --points 2
"$D" move SEL-0001 done
"$D" sprint complete SPRINT-0001
"$D" sprint new "Now"
"$D" sprint start SPRINT-0002
"$D" sprint new "Next"
"$D" new "Active open" --sprint SPRINT-0002 --points 3
"$D" new "Active in progress" --sprint SPRINT-0002 --points 5
"$D" new "Active done" --sprint SPRINT-0002 --points 1
"$D" move SEL-0004 done
"$D" new "Next one" --sprint SPRINT-0003 --points 2
for p in 3 5 1 8 2 4; do
	"$D" new "Backlog $p points" --points "$p"
done
echo "Seeded $DIR"
