package cli

import (
	"bytes"
	"errors"
	"io/fs"
	"os"
	"path/filepath"
	"runtime"
	"strconv"
	"strings"
	"sync"
	"sync/atomic"
	"time"

	"fyne.io/systray"
	"github.com/atotto/clipboard"
	"github.com/gen2brain/beeep"
	"github.com/spf13/cobra"

	"github.com/lioneil/diskette/assets/tray"
	"github.com/lioneil/diskette/internal/config"
	"github.com/lioneil/diskette/internal/fail"
	"github.com/lioneil/diskette/internal/lock"
	"github.com/lioneil/diskette/internal/userdb"
)

// trayRefresh is how often the tray reads the board and folder rows. A board stopped from a terminal leaves its row at
// once, so it leaves the menu within trayRefresh. An entry whose board or folder is gone is removed when it is clicked.
const trayRefresh = 2 * time.Second

// trayFolders is how many folders served before the menu offers to start.
const trayFolders = 10

func (a *app) trayCmd() *cobra.Command {
	var login string
	var foreground bool
	c := &cobra.Command{
		Use:     "tray",
		Short:   "Show the running boards in the system tray",
		Example: examples("diskette tray", "diskette tray --foreground", "diskette tray --login on"),
		Long:    "Starts the system tray in the background, prints the log file it writes to and returns, so the tray keeps running after you close the terminal. With --foreground it runs in this terminal until Quit. The tray is one Diskette icon. Its menu lists each running board with Open, Copy link and Stop, and under Not running the folders served before with Start and Remove. On macOS, a click on a board's name opens it too. Stop all stops every running board and Start all starts every project listed under Not running, one at a time: first the projects that set serve.port, then the others, each in name order. Each of the two shows when its list has two or more. The menu refreshes within 2 seconds of a board starting or stopping, and it checks an entry when you click it, removing one whose board or folder is gone. One tray runs per user: a second one says so and exits. On Linux the tray needs a display and a tray host; on GNOME, install the AppIndicator extension. With --login on it writes an entry that starts the tray when you log in, and with --login off it removes it; the menu's Start at login item does the same. After self-update, install.sh, install.ps1 or make install replaces diskette, the tray restarts itself on the new version.",
		Args:    args(0, "tray [--foreground] [--login on|off]"),
		RunE: func(c *cobra.Command, _ []string) error {
			if c.Flags().Changed("login") {
				return a.setLogin(login)
			}
			path, err := boardsDBPath()
			if err != nil {
				return fail.New(fail.Internal, "could not find the list of running boards: "+err.Error(), "set HOME, or XDG_CONFIG_HOME on Linux")
			}
			dir := filepath.Dir(path)
			l, got, err := lock.TryAcquire(filepath.Join(dir, "tray.lock"))
			if err != nil {
				return fail.New(fail.Internal, "could not start the tray: "+err.Error(), "check that "+dir+" can be written")
			}
			if !got {
				return a.trayStarted(trayAlreadyRunning, "")
			}
			if !foreground {
				// The new tray takes the lock itself.
				l.Release()
				return a.trayBackground(dir)
			}
			defer l.Release()
			if err := a.checkTrayHost(); err != nil {
				return err
			}
			db, dbPath, err := openBoards()
			if err != nil {
				return err
			}
			// The desktop shows this name as the sender of each notification.
			beeep.AppName = "Diskette"
			notificationIcon = notifyIcon()
			t := &trayMenu{db: db, dbPath: dbPath, lock: l, warn: a.warn, poke: make(chan struct{}, 1), stop: make(chan struct{})}
			if exe, err := os.Executable(); err == nil {
				t.exe = exe
				if program, err := newProgramFile(exe); err == nil {
					t.program = program
				}
			}
			a.info(trayRunning)
			// The messages above need the console, so it is left only now, when nothing more is printed.
			freeConsole()
			// Windows reports the small icon size as 16 to a process that is not DPI aware, so the icon would be stretched at 125% and 150%.
			dpiAware()
			systray.Run(t.ready, func() {
				close(t.stop)
				db.Close()
			})
			return nil
		},
	}
	c.Flags().BoolVar(&foreground, "foreground", false, "run the tray in this terminal until Quit")
	c.Flags().StringVar(&login, "login", "", "on writes the entry that starts the tray at login, off removes it")
	return c
}

// trayRunning is the line a foreground tray prints once it runs. trayBackground reads it in the log.
const trayRunning = "the tray is running until you choose Quit in its menu"

const trayAlreadyRunning = "the tray is already running"

// trayStarted prints message, or with --json that the tray runs and the log it writes to, when this command knows it.
func (a *app) trayStarted(message, log string) error {
	if a.json {
		return a.printJSON(struct {
			Running bool   `json:"running"`
			Log     string `json:"log,omitempty"`
		}{true, log})
	}
	a.info(message)
	return nil
}

// checkTrayHost warns when nothing on the desktop shows tray icons. The library registers again when a host appears, so
// the tray goes on without one. Without a session bus the library never shows an icon, so that is an error.
func (a *app) checkTrayHost() error {
	host, err := trayHost()
	if err != nil {
		return fail.New(fail.Internal, "could not start the tray: no session bus is available: "+err.Error(), "run diskette tray in a desktop session")
	}
	if !host {
		a.badge(a.stderr, badgeWarn, "no system tray is available", "on GNOME, install the AppIndicator extension")
	}
	return nil
}

// trayBackground starts the tray in the background, with its log in dir, and returns once it runs.
func (a *app) trayBackground(dir string) error {
	if !desktopAvailable() {
		return fail.New(fail.Internal, "could not start the tray: no display is available", "run diskette tray in a desktop session")
	}
	path := trayLogPath(dir)
	exe, err := os.Executable()
	if err != nil {
		return fail.New(fail.Internal, "could not find the diskette program: "+err.Error(), "")
	}
	child, err := startTrayProcess(exe, dir, "--foreground")
	if err != nil {
		return fail.New(fail.Internal, "could not start the tray: "+err.Error(), "check that "+path+" can be written")
	}
	exited := make(chan error, 1)
	go func() { exited <- child.Wait() }()
	deadline := time.After(upWait)
	tick := time.NewTicker(upPoll)
	defer tick.Stop()
	for {
		// The lock would tell too, but holding it to look would make the new tray think another one runs. Commands that
		// run at the same moment share the log, and the last one to empty it can leave only the line of a tray that found
		// another one running.
		data, _ := os.ReadFile(path)
		if log := string(data); strings.Contains(log, trayRunning) || strings.Contains(log, trayAlreadyRunning) {
			break
		}
		select {
		case err := <-exited:
			if err == nil {
				// Another tray took the lock after this command looked.
				return a.trayStarted(trayAlreadyRunning, "")
			}
			return startFailure(path, "the tray stopped before it was running")
		case <-deadline:
			child.Process.Kill()
			<-exited
			return startFailure(path, "the tray did not start within "+strconv.Itoa(int(upWait/time.Second))+" seconds")
		case <-tick.C:
		}
	}
	if err := a.trayStarted("the tray is running in the background (log: "+path+")", path); err != nil {
		return err
	}
	return a.checkTrayHost()
}

// setLogin writes the login entry for value on, or removes it for off, and prints the result.
func (a *app) setLogin(value string) error {
	if value != "on" && value != "off" {
		return fail.New(fail.Validation, `invalid --login "`+value+`"`, "use --login on or --login off")
	}
	path, err := loginPath()
	if err != nil {
		return fail.New(fail.Internal, "could not find the login entry: "+err.Error(), loginPathHint())
	}
	on := value == "on"
	if on {
		exe, err := os.Executable()
		if err == nil {
			err = loginOn(exe)
		}
		if err != nil {
			return fail.New(fail.Internal, "could not turn on Start at login: "+err.Error(), loginHint(path))
		}
	} else if err := loginOff(); err != nil {
		return fail.New(fail.Internal, "could not turn off Start at login: "+err.Error(), loginHint(path))
	}
	if a.json {
		return a.printJSON(struct {
			Login bool   `json:"login"`
			Path  string `json:"path"`
		}{on, path})
	}
	if on {
		a.info("Start at login is on: " + path)
	} else {
		a.info("Start at login is off")
	}
	return nil
}

// loginPathHint is the hint for a login entry whose place could not be found. Elsewhere loginPath fails only because the
// system has no login entry, which no setting fixes, so there is no hint.
func loginPathHint() string {
	if runtime.GOOS == "linux" || runtime.GOOS == "darwin" {
		return "set HOME, or XDG_CONFIG_HOME on Linux"
	}
	return ""
}

// loginHint is the hint for an entry at path that could not be written or removed.
func loginHint(path string) string {
	if runtime.GOOS == "windows" {
		return "check that the Run key of HKEY_CURRENT_USER can be written"
	}
	return "check that " + filepath.Dir(path) + " can be written"
}

// trayMenu is the state of the running tray.
type trayMenu struct {
	db     *userdb.DB
	dbPath string
	// lock is tray.lock, which the tray holds while it runs.
	lock *lock.Lock
	// program is the file this tray was started from. It is nil when the file could not be found, and then the tray never
	// restarts itself.
	program *programFile
	// warn prints a warning on the tray's stderr, which is its log unless it runs in a terminal.
	warn func(string)
	// poke asks the loop to read the rows now, which a handler does when it finishes.
	poke chan struct{}
	stop chan struct{}
	// done is closed when the menu is rebuilt, which ends the goroutines that listen to the old items.
	done      chan struct{}
	signature string
	light     bool
	// starting holds the folders whose Start is running, under startingMu.
	starting   map[string]bool
	startingMu sync.Mutex
	// startingAll is held while Start all runs, and stopStarting tells it to start no further board.
	startingAll  sync.Mutex
	stopStarting atomic.Bool
	// handling counts the menu handlers that are running.
	handling atomic.Int32
	// exe is the path of this binary, which the login entry runs. It is empty when the path could not be found.
	exe string
	// login and loginItem are the state of the Start at login item, under loginMu. The library's update skips an item
	// that is no longer in the menu, and only a state change that races ResetMenu could add the old item to the new
	// menu, so rebuild holds loginMu from before ResetMenu until loginItem is the new item.
	login     bool
	loginItem *systray.MenuItem
	loginMu   sync.Mutex
}

func (t *trayMenu) ready() {
	t.light = lightTaskbar()
	setTrayIcon()
	t.login = loginEnabled()
	t.refresh(true)
	go t.loop()
}

// loop refreshes the menu every trayRefresh and on a poke. It checks the boards and folders once, when it starts, and
// after that each click checks its own entry.
func (t *trayMenu) loop() {
	refresh := time.NewTicker(trayRefresh)
	defer refresh.Stop()
	// A tray started after a reboot finds rows of boards and folders that are gone, so it drops them before the first tick.
	liveBoards(t.db)
	pruneFolders(t.db)
	t.refresh(false)
	for {
		select {
		case <-t.stop:
			return
		case <-t.poke:
			t.refresh(false)
		case <-refresh.C:
			if runtime.GOOS == "windows" {
				if light := lightTaskbar(); light != t.light {
					t.light = light
					setTrayIcon()
				}
			}
			t.refresh(false)
			t.syncLogin()
			if t.restart() {
				return
			}
		}
	}
}

// restart starts a new tray in place of this one when the program file was replaced, and reports whether this one quits.
// A new tray is a new process, since this one running the new program would keep the boards it started as children that
// nothing waits for.
func (t *trayMenu) restart() bool {
	if t.program == nil || !t.program.replaced() {
		return false
	}
	// A half-copied or broken program, or a release with no tray, leaves this tray running. A program that could not be
	// tried is not refused, so the next refresh tries it again.
	help, err := commandHelp(t.program.path, "tray")
	if err != nil {
		return false
	}
	if help == "" {
		t.program.refuse()
		return false
	}
	// Quitting would cut off a menu action that is still running, such as a Start or a Stop, and lose its failure
	// notification, so the tray looks again later. This is checked after the trial, during which an item can be clicked.
	if t.handling.Load() > 0 {
		return false
	}
	// Release 0.2.0 has no --foreground, and its tray runs in the foreground without it.
	var args []string
	if strings.Contains(help, "--foreground") {
		args = []string{"--foreground"}
	}
	// The new tray takes the lock itself.
	t.lock.Release()
	dir := filepath.Dir(t.dbPath)
	if child, err := startTrayProcess(t.program.path, dir, args...); err == nil {
		child.Process.Release()
	} else {
		t.warn("could not restart the tray: " + err.Error())
		// Without the lock this tray cannot tell that it is the only one, so it quits.
		if held, got, _ := lock.TryAcquire(filepath.Join(dir, "tray.lock")); got {
			t.lock = held
			t.program.refuse()
			return false
		}
	}
	systray.Quit()
	return true
}

// refresh reads the rows and rebuilds the menu when they differ from the last build, or when force is set.
func (t *trayMenu) refresh(force bool) {
	boards, err := t.db.Boards()
	if err != nil {
		return
	}
	folders, err := t.db.Folders()
	if err != nil {
		return
	}
	var sig strings.Builder
	for _, b := range boards {
		// The PID tells a board that restarted at the same address from the one it replaced, whose Stop closure holds the old secret.
		sig.WriteString(b.Folder + "\x00" + b.Name + "\x00" + b.Key + "\x00" + b.URL + "\x00" + strconv.Itoa(b.PID) + "\x01")
	}
	sig.WriteString("\x02")
	for _, f := range folders {
		sig.WriteString(f.Folder + "\x00" + f.Name + "\x00" + f.Key + "\x01")
	}
	if !force && sig.String() == t.signature {
		return
	}
	t.signature = sig.String()
	t.rebuild(boards, folders)
}

// rebuild replaces the menu: each running board with Open, Copy link and Stop, then Stop all; a Not running label and the
// first folders served before that no board runs, each with Start and Remove, then Start all; a separator, the Start at
// login item and Quit.
func (t *trayMenu) rebuild(boards []userdb.Board, folders []userdb.Folder) {
	// This reads each folder from the disk, which can be slow, so it comes before the old menu goes.
	offered := idleFolders(folders, boards)
	offered = offered[:min(len(offered), trayFolders)]
	t.loginMu.Lock()
	systray.ResetMenu()
	if t.done != nil {
		close(t.done)
	}
	t.done = make(chan struct{})
	done := t.done
	for _, b := range boards {
		item := systray.AddMenuItem(boardTitle(b), "")
		open := func() {
			if t.dropIfGone(b) {
				return
			}
			if err := openBrowser(b.URL); err != nil {
				notify("Could not open a browser", err.Error(), "open "+b.URL+" yourself")
			}
		}
		// Only macOS reports a click on an item that has a submenu. The menus of Linux panels and Windows open the submenu.
		t.listen(item, done, open)
		t.listen(item.AddSubMenuItem("Open", ""), done, open)
		t.listen(item.AddSubMenuItem("Copy link", ""), done, func() {
			if t.dropIfGone(b) {
				return
			}
			if err := clipboard.WriteAll(b.URL); err != nil {
				reason := err.Error()
				if clipboard.Unsupported {
					reason = ""
				}
				notify("Could not copy the link", reason, "on Linux, install wl-copy, xclip or xsel")
			}
		})
		t.listen(item.AddSubMenuItem("Stop", ""), done, func() { t.stopRunning(b) })
	}
	// With one entry in a list, the entry's own Start or Stop does the same.
	if len(boards) > 1 {
		t.listen(systray.AddMenuItem("Stop all", ""), done, t.stopAll)
	}
	if len(boards) > 0 && len(offered) > 0 {
		systray.AddSeparator()
	}
	if len(offered) > 0 {
		systray.AddMenuItem("Not running", "").Disable()
	}
	for _, f := range offered {
		item := systray.AddMenuItem(menuLabel(f.Name), "")
		t.listen(item.AddSubMenuItem("Start", ""), done, func() { t.start(f) })
		t.listen(item.AddSubMenuItem("Remove", ""), done, func() { t.remove(f) })
	}
	if len(offered) > 1 {
		t.listen(systray.AddMenuItem("Start all", ""), done, func() { t.startAll(offered) })
	}
	if len(boards) == 0 && len(offered) == 0 {
		systray.AddMenuItem("No boards yet: run diskette up in a project folder", "").Disable()
	}
	systray.AddSeparator()
	t.loginItem = systray.AddMenuItemCheckbox("Start at login", "", t.login)
	login := t.loginItem
	t.loginMu.Unlock()
	t.listen(login, done, t.toggleLogin)
	t.listen(systray.AddMenuItem("Quit", ""), done, systray.Quit)
	systray.SetTooltip(trayTooltip(len(boards)))
}

// listen runs handle off the menu thread each time item is clicked, until done is closed, and asks the loop to read the
// rows again when handle returns. Quit has nothing to read afterwards, and the loop is gone by then.
func (t *trayMenu) listen(item *systray.MenuItem, done <-chan struct{}, handle func()) {
	go func() {
		for {
			select {
			case _, ok := <-item.ClickedCh:
				// The library closes the channel when it removes the item, and a closed channel is always ready,
				// so without this return a menu rebuild would run the removed item's action again and again.
				if !ok {
					return
				}
				t.handling.Add(1)
				go func() {
					handle()
					t.handling.Add(-1)
					select {
					case t.poke <- struct{}{}:
					default:
					}
				}()
			case <-done:
				return
			}
		}
	}()
}

// toggleLogin turns the login entry off when it is on and on when it is off, and sets the check mark to what the entry
// is afterwards, whether or not the change worked.
func (t *trayMenu) toggleLogin() {
	var title, reason, hint string
	t.loginMu.Lock()
	path, perr := loginPath()
	if perr != nil {
		title, reason, hint = "Could not turn on Start at login", perr.Error(), loginPathHint()
		if t.login {
			title = "Could not turn off Start at login"
		}
	} else if t.login {
		if err := loginOff(); err != nil {
			title, reason, hint = "Could not turn off Start at login", err.Error(), loginHint(path)
		}
	} else if t.exe == "" {
		title, reason, hint = "Could not turn on Start at login", "could not find the diskette binary", "run diskette tray --login on in a terminal"
	} else if err := loginOn(t.exe); err != nil {
		title, reason, hint = "Could not turn on Start at login", err.Error(), loginHint(path)
	}
	t.login = loginEnabled()
	t.markLogin()
	t.loginMu.Unlock()
	if title != "" {
		notify(title, reason, hint)
	}
}

// syncLogin sets the check mark to the entry, which another process may have written or removed.
func (t *trayMenu) syncLogin() {
	t.loginMu.Lock()
	defer t.loginMu.Unlock()
	if on := loginEnabled(); on != t.login {
		t.login = on
		t.markLogin()
	}
}

// markLogin checks the item of the current menu when login is set and unchecks it otherwise. The caller holds loginMu.
func (t *trayMenu) markLogin() {
	if t.loginItem == nil {
		return
	}
	if t.login {
		t.loginItem.Check()
	} else {
		t.loginItem.Uncheck()
	}
}

// start starts the board of folder f as serve does with no flags. A second click while the first start still runs does
// nothing, since both would race to start the same board.
func (t *trayMenu) start(f userdb.Folder) {
	t.startingMu.Lock()
	if t.starting[f.Folder] {
		t.startingMu.Unlock()
		return
	}
	if t.starting == nil {
		t.starting = map[string]bool{}
	}
	t.starting[f.Folder] = true
	t.startingMu.Unlock()
	defer func() {
		t.startingMu.Lock()
		delete(t.starting, f.Folder)
		t.startingMu.Unlock()
	}()
	cfg, err := config.Load(f.Folder)
	if errors.Is(err, fs.ErrNotExist) {
		if err := t.db.RemoveFolder(f.Folder); err != nil {
			notify("Could not remove "+f.Name, err.Error(), "run diskette forget "+f.Folder+" in a terminal")
			return
		}
		notify("Could not start "+f.Name, "The Diskette project is not found.", "")
		return
	}
	if err == nil {
		_, _, err = startBoard(t.db, t.dbPath, cfg, startOptions{host: "127.0.0.1"})
	}
	if err != nil {
		e := fail.As(err)
		notify("Could not start "+f.Name, e.Message, e.Hint)
	}
}

// startAll starts the boards of folders one at a time, in the order of startOrder, until Stop all is clicked. A second
// click while the first still runs does nothing, since it would start later boards ahead of their turn.
func (t *trayMenu) startAll(folders []userdb.Folder) {
	if !t.startingAll.TryLock() {
		return
	}
	defer t.startingAll.Unlock()
	t.stopStarting.Store(false)
	for _, f := range startOrder(folders) {
		if t.stopStarting.Load() {
			return
		}
		if stillIdle(t.db, f) {
			t.start(f)
		}
	}
}

// stopRunning stops board b. A board already gone has nothing to stop, so its row is removed with no notification.
func (t *trayMenu) stopRunning(b userdb.Board) {
	if probe(b) == gone {
		if err := t.db.RemoveBoard(b.Folder, b.PID); err != nil {
			notify("Could not remove "+b.Name, err.Error(), "run diskette boards in a terminal")
		}
		return
	}
	if err := stopBoard(t.db, b); err != nil {
		notify("Could not stop "+b.Name, err.Error(), "run diskette down "+b.Folder+" in a terminal")
	}
}

// stopAll ends a Start all that still runs, then stops every board at the same time, so a few stuck boards cost one wait
// in all. It waits for the board Start all is starting and reads the boards after that, since the menu can be older.
func (t *trayMenu) stopAll() {
	t.stopStarting.Store(true)
	t.startingAll.Lock()
	t.startingAll.Unlock()
	boards, err := t.db.Boards()
	if err != nil {
		notify("Could not stop the boards", err.Error(), "run diskette down --all in a terminal")
		return
	}
	var wg sync.WaitGroup
	for _, b := range boards {
		wg.Add(1)
		go func() {
			defer wg.Done()
			t.stopRunning(b)
		}()
	}
	wg.Wait()
}

// remove deletes the row of folder f, so the tray no longer offers it. listen asks the loop to read the rows again
// when this returns, which rebuilds the menu without it.
func (t *trayMenu) remove(f userdb.Folder) {
	if err := t.db.RemoveFolder(f.Folder); err != nil {
		notify("Could not remove "+f.Name, err.Error(), "run diskette forget "+f.Folder+" in a terminal")
	}
}

// dropIfGone reports whether b no longer answers at its address, and then removes its row and says so. A board that did
// not answer in time counts as running, as in liveBoards, since a busy board is still there.
func (t *trayMenu) dropIfGone(b userdb.Board) bool {
	if probe(b) != gone {
		return false
	}
	if err := t.db.RemoveBoard(b.Folder, b.PID); err != nil {
		notify("Could not remove "+b.Name, err.Error(), "run diskette boards in a terminal")
		return true
	}
	notify(b.Name+" is not running", "it was removed from the running boards", "start it again from the menu")
	return true
}

// notificationIcon is the path of the icon file the notifications show, empty when it could not be written.
var notificationIcon string

// notifyIcon writes the 16 px Linux tray icon, the size GNOME draws in a notification's header, to the user's cache
// folder, unless a file with the same bytes is already there, and returns its absolute path. The notification server
// reads the icon from a file, and writing it from the binary itself shows the icon for a build that is not installed.
// It returns the empty string on any error, so the notifications are shown without an icon.
func notifyIcon() string {
	dir, err := os.UserCacheDir()
	if err != nil {
		return ""
	}
	dir = filepath.Join(dir, "diskette")
	path := filepath.Join(dir, "notify-icon.png")
	if have, err := os.ReadFile(path); err == nil && bytes.Equal(have, tray.Linux[0]) {
		return path
	}
	if err := os.MkdirAll(dir, 0o700); err != nil {
		return ""
	}
	if err := os.WriteFile(path, tray.Linux[0], 0o644); err != nil {
		return ""
	}
	return path
}

// notify shows a desktop notification titled title, whose body is reason and then hint, each as a sentence. GNOME
// shows a body as one run of text, so the two are joined as sentences instead of lines. A tray with no way to
// notify has nothing better to do, so a failure is ignored.
func notify(title, reason, hint string) {
	body := strings.TrimSpace(sentence(reason) + " " + sentence(hint))
	_ = beeep.Notify(title, body, notificationIcon)
}

// trayTooltip is the tooltip of the icon for n running boards.
func trayTooltip(n int) string {
	if n == 1 {
		return "Diskette: 1 board running"
	}
	return "Diskette: " + strconv.Itoa(n) + " boards running"
}

// boardTitle is the menu title of a running board: its name.
func boardTitle(b userdb.Board) string {
	return menuLabel(b.Name)
}

// menuLabel is s as a menu label that shows s as written. GTK menus on Linux read an underscore as the mark of a
// shortcut letter and Windows menus read an ampersand the same way, so each is doubled; macOS reads neither.
func menuLabel(s string) string {
	switch runtime.GOOS {
	case "linux":
		return strings.ReplaceAll(s, "_", "__")
	case "windows":
		return strings.ReplaceAll(s, "&", "&&")
	}
	return s
}

// setTrayIcon sets the icon of the system: a template image on macOS, which the menu bar tints, the icon that suits the
// taskbar on Windows, and the panel icon elsewhere.
func setTrayIcon() {
	switch runtime.GOOS {
	case "darwin":
		systray.SetTemplateIcon(tray.MacTemplate, tray.MacTemplate)
	case "windows":
		if lightTaskbar() {
			systray.SetIcon(tray.WindowsLight)
		} else {
			systray.SetIcon(tray.WindowsDark)
		}
	default:
		systray.SetIcons(tray.Linux...)
	}
}

// pruneFolders removes the folders whose configuration file is gone. Any other error keeps the row, since a folder that
// cannot be read for now may be readable later.
func pruneFolders(db *userdb.DB) {
	folders, err := db.Folders()
	if err != nil {
		return
	}
	for _, f := range folders {
		if _, err := config.Load(f.Folder); errors.Is(err, fs.ErrNotExist) {
			db.RemoveFolder(f.Folder)
		}
	}
}
