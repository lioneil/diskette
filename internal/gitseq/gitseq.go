// Package gitseq reserves ticket sequence numbers on a git remote. The shared counters are kept in a hidden ref,
// refs/diskette/sequence, that holds one commit whose tree has a single file named sequence. A reservation fetches the
// ref, builds the next commit with git plumbing and pushes it as a fast-forward, so two clones can never take the same
// number.
package gitseq

import (
	"bytes"
	"context"
	"crypto/rand"
	"encoding/hex"
	"errors"
	"fmt"
	rand2 "math/rand/v2"
	"os"
	"os/exec"
	"path/filepath"
	"regexp"
	"strconv"
	"strings"
	"time"

	"github.com/lioneil/diskette/internal/store"
)

// Ref is the hidden ref that holds the shared sequence file.
const Ref = "refs/diskette/sequence"

// DefaultDeadline is the budget of one Reserve call.
const DefaultDeadline = 10 * time.Second

// Attempts is how many times Reserve tries again after the remote refuses a push because another clone got there
// first.
const Attempts = 10

// Remote is a git remote that holds the shared sequence.
type Remote struct {
	Dir      string        // the repository's working directory
	Name     string        // the remote's name
	Deadline time.Duration // the budget of one Reserve call
}

// Counters is what Reserve needs to format the file.
type Counters struct {
	DefaultKey string
	Order      []string
}

// Error is a reservation that failed. Reason says why in a few words, such as "could not reach origin"; Err is the
// git error behind it, when there is one.
type Error struct {
	Reason string
	Err    error
}

// Error returns the reason, then ": " and the git error when there is one.
func (e *Error) Error() string {
	if e.Err == nil {
		return e.Reason
	}
	return e.Reason + ": " + e.Err.Error()
}

// Unwrap returns the git error behind the reason.
func (e *Error) Unwrap() error { return e.Err }

// TopLevel returns the top level of the repository that holds dir, with symlinks resolved.
func TopLevel(dir string) (string, error) {
	ctx, cancel := context.WithTimeout(context.Background(), DefaultDeadline)
	defer cancel()
	out, err := run(ctx, dir, nil, "rev-parse", "--show-toplevel")
	if err != nil {
		return "", err
	}
	return filepath.EvalSymlinks(strings.TrimSpace(string(out)))
}

// Detect returns the remote to reserve on. configured is sequence.remote: "off" turns the feature off, any other
// name is used as is, and an empty one picks the remote the current branch tracks, then origin, then the only remote.
// It reports false outside a git repository and when the repository has no usable remote.
func Detect(dir, configured string) (Remote, bool) {
	if configured == "off" {
		return Remote{}, false
	}
	ctx, cancel := context.WithTimeout(context.Background(), DefaultDeadline)
	defer cancel()
	if _, err := run(ctx, dir, nil, "rev-parse", "--show-toplevel"); err != nil {
		return Remote{}, false
	}
	found := func(name string) (Remote, bool) {
		return Remote{Dir: dir, Name: name, Deadline: DefaultDeadline}, true
	}
	if configured != "" {
		return found(configured)
	}
	out, err := run(ctx, dir, nil, "remote")
	if err != nil {
		return Remote{}, false
	}
	names := strings.Fields(string(out))
	has := func(name string) bool {
		for _, n := range names {
			if n == name {
				return true
			}
		}
		return false
	}
	if up, err := run(ctx, dir, nil, "rev-parse", "--abbrev-ref", "--symbolic-full-name", "@{u}"); err == nil {
		if name, _, ok := strings.Cut(strings.TrimSpace(string(up)), "/"); ok && has(name) {
			return found(name)
		}
	}
	if has("origin") {
		return found("origin")
	}
	if len(names) == 1 {
		return found(names[0])
	}
	return Remote{}, false
}

// Reserve takes the next number of key above floor and, when the remote has no ref yet, above the result of seed. seed
// may be nil. The number is final once the push of the commit that holds it is accepted. Every git call shares one
// deadline of r.Deadline, so an unreachable remote fails instead of hanging.
func (r Remote) Reserve(key string, floor int, c Counters, seed func(ctx context.Context) (int, error)) (int, error) {
	deadline := r.Deadline
	if deadline <= 0 {
		deadline = DefaultDeadline
	}
	ctx, cancel := context.WithTimeout(context.Background(), deadline)
	defer cancel()
	n, err := r.reserve(ctx, key, floor, c, seed)
	if err != nil && errors.Is(ctx.Err(), context.DeadlineExceeded) {
		return 0, &Error{Reason: fmt.Sprintf("could not reach %s within %s", r.Name, deadline)}
	}
	return n, err
}

// reserve is the fetch, build and push loop of Reserve.
func (r Remote) reserve(ctx context.Context, key string, floor int, c Counters, seed func(ctx context.Context) (int, error)) (int, error) {
	for attempt := range Attempts {
		if attempt > 0 {
			// Clones that lost a race together would collide again at once, so each waits a random while,
			// longer on every attempt.
			wait := time.Duration(rand2.Int64N(int64(100*time.Millisecond) << min(attempt, 4)))
			select {
			case <-ctx.Done():
				return 0, ctx.Err()
			case <-time.After(wait):
			}
		}
		if _, err := run(ctx, r.Dir, nil, "fetch", "--no-tags", r.Name, "+refs/diskette/*:refs/diskette/*"); err != nil {
			return 0, &Error{Reason: "could not reach " + r.Name, Err: err}
		}
		parent, err := r.parent(ctx)
		if err != nil {
			return 0, err
		}
		counters := map[string]int{}
		if parent != "" {
			data, err := run(ctx, r.Dir, nil, "cat-file", "-p", parent+":sequence")
			if err != nil {
				return 0, &Error{Reason: "the counter on " + r.Name + " is unreadable", Err: err}
			}
			if counters, err = store.ParseSequence(data, r.Name, c.DefaultKey); err != nil {
				return 0, &Error{Reason: "the counter on " + r.Name + " is unreadable", Err: err}
			}
		}
		base := max(counters[key], floor)
		if parent == "" && seed != nil {
			s, err := seed(ctx)
			if err != nil {
				return 0, err
			}
			base = max(base, s)
		}
		n := base + 1
		counters[key] = n

		commit, err := r.build(ctx, key, n, parent, store.FormatSequence(c.DefaultKey, c.Order, counters))
		if err != nil {
			return 0, err
		}
		// --no-verify keeps the clone's pre-push hook, which guards pushes of branches, out of a push of the counter.
		out, _ := run(ctx, r.Dir, nil, "push", "--porcelain", "--no-verify", r.Name, commit+":"+Ref)
		if ctx.Err() != nil {
			return 0, ctx.Err()
		}
		flag, ok := pushFlag(out)
		switch {
		case ok && (flag == '*' || flag == ' '):
			// The remote accepted the push, so n is this clone's whatever happens to the local copy of the ref:
			// it is a cache that the next fetch repairs.
			_, _ = run(ctx, r.Dir, nil, "update-ref", Ref, commit)
			return n, nil
		case ok && flag == '!' && lostRace(statusLine(out)):
			continue
		case ok && flag == '!' && remoteRejected(statusLine(out)):
			// A server words a lost race in its own way, so ask the remote whether the ref moved since this
			// attempt read it. A ref that did not move was refused for another reason, such as a hook.
			if _, err := run(ctx, r.Dir, nil, "fetch", "--no-tags", r.Name, "+refs/diskette/*:refs/diskette/*"); err != nil {
				return 0, &Error{Reason: "could not reach " + r.Name, Err: err}
			}
			if now, err := r.parent(ctx); err != nil {
				return 0, err
			} else if now != parent {
				continue
			}
			return 0, &Error{Reason: r.Name + " refused the push"}
		default:
			return 0, &Error{Reason: r.Name + " refused the push"}
		}
	}
	return 0, &Error{Reason: fmt.Sprintf("%s refused the push %d times", r.Name, Attempts)}
}

// Seed returns the highest ticket number of key found in the ticket folders on every branch of the remote, so the
// first reservation never reissues a code that only an unmerged branch uses. root is the ticket root relative to the
// repository's top level, with forward slashes. A branch that cannot be read is skipped.
func (r Remote) Seed(ctx context.Context, key, root string) (int, error) {
	pattern, err := regexp.Compile("^" + regexp.QuoteMeta(key) + "-([0-9]{4,})$")
	if err != nil {
		return 0, err
	}
	if _, err := run(ctx, r.Dir, nil, "fetch", "--no-tags", r.Name); err != nil {
		return 0, &Error{Reason: "could not reach " + r.Name, Err: err}
	}
	refs, err := run(ctx, r.Dir, nil, "for-each-ref", "--format=%(refname)", "refs/remotes/"+r.Name+"/")
	if err != nil {
		return 0, err
	}
	root = strings.Trim(root, "/")
	highest := 0
	for _, ref := range strings.Fields(string(refs)) {
		paths, err := run(ctx, r.Dir, nil, "ls-tree", "-r", "--name-only", ref, "--", root)
		if err != nil {
			if ctx.Err() != nil {
				return 0, ctx.Err()
			}
			continue
		}
		for _, path := range strings.Split(string(paths), "\n") {
			rest := strings.TrimPrefix(path, root+"/")
			for _, segment := range strings.Split(rest, "/") {
				if m := pattern.FindStringSubmatch(segment); m != nil {
					if n, err := strconv.Atoi(m[1]); err == nil {
						highest = max(highest, n)
					}
				}
			}
		}
	}
	return highest, nil
}

// parent returns the commit the local ref points at, or "" when there is none.
func (r Remote) parent(ctx context.Context) (string, error) {
	out, err := run(ctx, r.Dir, nil, "rev-parse", "--verify", "--quiet", Ref)
	if err != nil {
		var exit *exec.ExitError
		if errors.As(err, &exit) && exit.ExitCode() == 1 && len(bytes.TrimSpace(out)) == 0 {
			return "", nil
		}
		return "", err
	}
	return strings.TrimSpace(string(out)), nil
}

// build writes the sequence file as a blob, a tree and a commit on parent, and returns the commit. The message holds
// a random nonce so two clones that build the same tree in the same second still make different commits.
func (r Remote) build(ctx context.Context, key string, n int, parent string, file []byte) (string, error) {
	blob, err := run(ctx, r.Dir, file, "hash-object", "-w", "--stdin")
	if err != nil {
		return "", err
	}
	tree, err := run(ctx, r.Dir, []byte("100644 blob "+strings.TrimSpace(string(blob))+"\tsequence\n"), "mktree")
	if err != nil {
		return "", err
	}
	nonce := make([]byte, 8)
	if _, err := rand.Read(nonce); err != nil {
		return "", err
	}
	args := []string{"commit-tree", strings.TrimSpace(string(tree))}
	if parent != "" {
		args = append(args, "-p", parent)
	}
	args = append(args, "-m", fmt.Sprintf("reserve %s-%04d %s", key, n, hex.EncodeToString(nonce)))
	commit, err := run(ctx, r.Dir, nil, args...)
	if err != nil {
		return "", err
	}
	return strings.TrimSpace(string(commit)), nil
}

// statusLine returns the porcelain line of a push that reports on Ref: the one whose second tab-separated field ends
// with ":" and Ref.
func statusLine(out []byte) []byte {
	for _, line := range bytes.Split(out, []byte("\n")) {
		fields := bytes.Split(line, []byte("\t"))
		if len(fields) >= 2 && bytes.HasSuffix(fields[1], []byte(":"+Ref)) {
			return line
		}
	}
	return nil
}

// lostRace reports whether a refused status line is a stale push, which git marks "[rejected]" because another clone
// moved the ref first. A "[remote rejected]" line is not decided by its wording: see remoteRejected.
func lostRace(line []byte) bool {
	return bytes.Contains(line, []byte("[rejected]"))
}

// remoteRejected reports whether the remote's own hooks or ref locking refused the push. Two pushes that create or
// update the ref at once make the loser "[remote rejected]", as does a hook's refusal, so the caller fetches the ref
// again to tell them apart.
func remoteRejected(line []byte) bool {
	return bytes.Contains(line, []byte("[remote rejected]"))
}

// LocalCounter returns the counter of key in this clone's own copy of the hidden ref, as its last fetch left it, and
// asks no remote. An absent or unreadable ref counts as 0.
func (r Remote) LocalCounter(key string, c Counters) int {
	ctx, cancel := context.WithTimeout(context.Background(), DefaultDeadline)
	defer cancel()
	data, err := run(ctx, r.Dir, nil, "cat-file", "-p", Ref+":sequence")
	if err != nil {
		return 0
	}
	counters, err := store.ParseSequence(data, r.Name, c.DefaultKey)
	if err != nil {
		return 0
	}
	return counters[key]
}

// pushFlag returns the flag character that opens the status line of a porcelain push, and false when there is none.
func pushFlag(out []byte) (byte, bool) {
	line := statusLine(out)
	if len(line) == 0 {
		return 0, false
	}
	return line[0], true
}

// run runs git in dir with stdin as its input and returns its standard output. The environment turns prompts off and
// names the author and committer, so no call waits on a terminal or needs a git identity. A killed process does not
// hold the call: WaitDelay closes the pipes soon after the deadline.
func run(ctx context.Context, dir string, stdin []byte, args ...string) ([]byte, error) {
	cmd := exec.CommandContext(ctx, "git", args...)
	cmd.Dir = dir
	if stdin != nil {
		cmd.Stdin = bytes.NewReader(stdin)
	}
	cmd.Env = append(os.Environ(),
		"GIT_TERMINAL_PROMPT=0",
		"GIT_AUTHOR_NAME=diskette", "GIT_AUTHOR_EMAIL=diskette@invalid",
		"GIT_COMMITTER_NAME=diskette", "GIT_COMMITTER_EMAIL=diskette@invalid",
	)
	cmd.WaitDelay = 200 * time.Millisecond
	var out, errOut bytes.Buffer
	cmd.Stdout = &out
	cmd.Stderr = &errOut
	if err := cmd.Run(); err != nil {
		if msg := strings.TrimSpace(errOut.String()); msg != "" {
			return out.Bytes(), fmt.Errorf("git %s: %w: %s", args[0], err, msg)
		}
		return out.Bytes(), fmt.Errorf("git %s: %w", args[0], err)
	}
	return out.Bytes(), nil
}
