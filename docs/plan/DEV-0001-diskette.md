# Diskette implementation plan

> **For agentic workers:** REQUIRED: use the delegating skill (recommended) or the executing skill to build this task by task. Steps use `- [ ]` checkboxes.

**Code:** DEV-0001 · **Date:** 2026-10-27

**Goal:** Prove a single-binary stack with a spike, then build Diskette through six child tickets, each with its own spec and plan. The spike measured Laravel on FrankenPHP (Tasks 1 to 6) and then Go (Task 6b); Diskette is written in Go.

**Architecture:** This is the umbrella plan for the spec at `/storage/development/lioneil/diskette/docs/specs/DEV-0001-diskette.md`. Phase 1 is the spike, planned here step by step: a Laravel app with one artisan command that lists tickets into SQLite and one MCP tool, embedded into a FrankenPHP static binary and measured. Phases 2 to 7 each take one child ticket (DEV-0002 to DEV-0007) through the brainstorming, planning, delegating and verification skills; their step-level plans are written when each ticket is picked up.

**Tech stack, Phase 2 onwards:** Go 1.26, `modernc.org/sqlite`, `modelcontextprotocol/go-sdk`, `cobra`, `go test` with `testscript`, Vue 3 with Vite, GoReleaser. See the spec's Stack and Code layout.

**Tech stack, Phase 1 spike:** PHP 8.5 (local CLI), Laravel 13, Pest, `laravel/mcp`, FrankenPHP static builder (`dunglas/frankenphp:static-builder-gnu`), Docker 29 with buildx, Python 3 for the measurement script, GitHub Actions `macos-14` for the macOS build.

## Global constraints

- Repo: `/storage/development/lioneil/diskette`, branch `main`. Commits use the repo-local identity John Lioneil Dionisio <john.dionisio1@gmail.com> (already set with `git config --local`).
- Commit messages are a Conventional Commits subject line only, with no trailer of any kind (no `Co-Authored-By`, no `Generated with`, no session URL).
- Source files, test names and commit messages that touch source never mention ticket codes, phases, tasks, acceptance criteria, specs or plans. Commits whose diff is only `docs/` may name the ticket code.
- Tests are `go test` (Pest for the PHP spike), happy paths plus a test only where it guards a real invariant. Tests use real temp directories and real SQLite; the filesystem is never mocked.
- Markdown is never hard-wrapped: one paragraph, bullet or table cell per line.
- Until DEV-0002 ships `diskette import`, this repo is tracked with agent-kit's installed `tracker` CLI (`tracker move`, and `tracker build` before every commit).
- Spike code is the Laravel app (`app/`, `bootstrap/`, `config/`, `routes/`, `tests/` and the rest of the skeleton, plus `static-build.Dockerfile` and `spike-static-build.yml`) and the Go spike in `go/`. DEV-0002 deletes the Laravel app, moves the Go code into the spec's code layout, and replaces the spike code with its domain layer.

## Code grounding

- Create: Laravel 13 skeleton at the repo root (`artisan`, `app/`, `bootstrap/`, `config/`, `routes/`, `tests/`, `composer.json`) with Pest.
- Create: `app/Spike/Workdir.php`: the directory the user ran the command from (`DISKETTE_CWD`, else `getcwd()`).
- Create: `app/Spike/TicketScan.php`: reads `docs/dev/<column>/<CODE>/<CODE>-ticket-*.md` frontmatter into rows.
- Create: `app/Spike/TicketIndex.php`: writes the rows into `.diskette/state.sqlite` through PDO in WAL mode.
- Create: `app/Console/Commands/Tickets.php`: `artisan tickets`, prints the rows as a borderless table.
- Create: `app/Mcp/Servers/DisketteServer.php` and `app/Mcp/Tools/TicketSearchTool.php`: the `ticket_search` MCP tool.
- Modify: `routes/ai.php` (published by `laravel/mcp`): registers the local `diskette` server.
- Modify: `bootstrap/app.php`: uses `DISKETTE_STORAGE_PATH` as the storage path when set, because the embedded app is unpacked into a temp directory.
- Create: `static-build.Dockerfile` and `.dockerignore`: the Linux static build.
- Create: `scripts/spike-measure.py`: size, start times, cwd handling and one MCP call against a built binary.
- Create: `.github/workflows/spike-static-build.yml`: the macOS build and measurement on `workflow_dispatch`.
- Create: `docs/wiki/frankenphp-static-binary-spike.md`: the recorded numbers and the go or no-go decision.
- Test: `tests/Feature/TicketsCommandTest.php`, `tests/Feature/TicketSearchToolTest.php`.

Reuse and confidence:

- Frontmatter parsing: a `key: value` line parser, mirroring agent-kit's hand-rolled `parse_frontmatter` in `/home/lioneil/Code/lioneil/agent-kit/tools/tracker/tracker.py`. Rejected `symfony/yaml` for the spike: existing tickets carry unquoted titles such as `title: Diskette: standalone ...`, which YAML refuses ("A colon cannot be used in an unquoted mapping value"). DEV-0002 decides the real parser with that compatibility in mind.
- The command is named `tickets` because artisan already defines `list`. How the shipped binary exposes `diskette list` (a launcher, or renaming artisan's own command) is a spike finding for DEV-0002 and DEV-0006.
- MCP: `laravel/mcp` as documented at https://laravel.com/docs/13.x/mcp (`Tool::handle(Request $request): Response`, `Tool::schema(JsonSchema $schema): array`, `Mcp::local()`, `Server::tool()->assertOk()->assertSee()`). It has no `Response::json`, so the tool returns `Response::text(json_encode(...))`.
- Static build: FrankenPHP's documented Laravel recipe at https://frankenphp.dev/docs/laravel/ (static-builder image, `EMBED=dist/app/ ./build-static.sh`, `php-cli artisan`, `useStoragePath()` for a writable storage directory outside the unpacked app).

---

## Phase 1: Spike, the single-binary stack

A Laravel app that lists tickets into SQLite and answers one MCP tool call, built as a static binary on Linux and macOS and measured. It is independently testable: Pest proves the app, the measurement script proves the binary, and the gate decides whether Phases 2 to 7 proceed on this stack.

### Task 1: Laravel skeleton with Pest

**Files:**
- Create: the Laravel 13 skeleton at `/storage/development/lioneil/diskette` (the existing `docs/` tree stays as it is).

**Interfaces:**
- Produces: `php artisan --version` prints `Laravel Framework 13.` followed by the patch version; `./vendor/bin/pest` runs the skeleton's example tests.

- [x] **Step 1: Create the skeleton beside the repo**

```bash
cd /storage/development/lioneil
laravel new diskette-skeleton --pest --database=sqlite --no-interaction
```

If the installer rejects a flag, use Composer and add Pest by hand:

```bash
cd /storage/development/lioneil
composer create-project laravel/laravel diskette-skeleton
cd diskette-skeleton
composer remove phpunit/phpunit --dev
composer require pestphp/pest pestphp/pest-plugin-laravel --dev -W
./vendor/bin/pest --init
```

- [x] **Step 2: Copy it into the repo and remove the scratch copy**

```bash
rsync -a --exclude .git /storage/development/lioneil/diskette-skeleton/ /storage/development/lioneil/diskette/
rm -rf /storage/development/lioneil/diskette-skeleton
```

- [x] **Step 3: Run it:** `cd /storage/development/lioneil/diskette && php artisan --version && ./vendor/bin/pest` prints `Laravel Framework 13.x.y`, then the example tests PASS.
- [x] **Step 4: Commit:** `git add -A && git commit -m "chore: scaffold the Laravel app with Pest"`.

### Task 2: The `tickets` command and the SQLite index

**Files:**
- Create: `app/Spike/Workdir.php`, `app/Spike/TicketScan.php`, `app/Spike/TicketIndex.php`, `app/Console/Commands/Tickets.php`
- Test: `tests/Feature/TicketsCommandTest.php`

**Interfaces:**
- Produces: `Workdir::path(): string`
- Produces: `TicketScan::scan(string $root): array` returning `list<array{code: string, status: string, priority: int, title: string}>`, sorted by code
- Produces: `TicketIndex::write(string $root, array $tickets): string` returning the SQLite path `<root>/.diskette/state.sqlite`
- Produces: `php artisan tickets`, a compact table with headers `ID`, `P`, `STATUS`, `TITLE`

- [x] **Step 1: Write the failing test** in `tests/Feature/TicketsCommandTest.php`

```php
<?php

use Illuminate\Support\Facades\File;

beforeEach(function () {
    $this->root = sys_get_temp_dir().'/diskette-tickets-'.uniqid();
    File::ensureDirectoryExists($this->root.'/docs/dev/todo/DEV-0001');
    File::put(
        $this->root.'/docs/dev/todo/DEV-0001/DEV-0001-ticket-cache-the-config.md',
        "---\ntitle: Cache the config\npriority: High\n---\n\nBody.\n",
    );
    $this->previousCwd = getcwd();
    chdir($this->root);
});

afterEach(function () {
    chdir($this->previousCwd);
    File::deleteDirectory($this->root);
});

test('lists the tickets under the current directory and indexes them', function () {
    $this->artisan('tickets')
        ->expectsTable(['ID', 'P', 'STATUS', 'TITLE'], [['DEV-0001', 2, 'todo', 'Cache the config']], 'compact')
        ->assertExitCode(0);

    $db = new PDO('sqlite:'.$this->root.'/.diskette/state.sqlite');
    expect($db->query('SELECT title FROM tickets')->fetchColumn())->toBe('Cache the config');
});
```

- [x] **Step 2: Run it, watch it fail:** `./vendor/bin/pest tests/Feature/TicketsCommandTest.php` FAILS with `The command "tickets" does not exist.`
- [x] **Step 3: Minimal implementation**

`app/Spike/Workdir.php`:

```php
<?php

namespace App\Spike;

class Workdir
{
    /**
     * The directory the user ran the command from. The static binary may run PHP
     * from its unpacked app directory, so the caller can pass its own directory
     * in DISKETTE_CWD.
     */
    public static function path(): string
    {
        return getenv('DISKETTE_CWD') ?: (string) getcwd();
    }
}
```

`app/Spike/TicketScan.php`:

```php
<?php

namespace App\Spike;

class TicketScan
{
    private const PRIORITY = ['Highest' => 1, 'High' => 2, 'Medium' => 3, 'Low' => 4, 'Lowest' => 5];

    /** @return list<array{code: string, status: string, priority: int, title: string}> */
    public function scan(string $root): array
    {
        $tickets = [];

        foreach (glob($root.'/docs/dev/*/*/*-ticket-*.md') ?: [] as $file) {
            $front = $this->frontmatter((string) file_get_contents($file));
            $tickets[] = [
                'code' => basename(dirname($file)),
                'status' => basename(dirname($file, 2)),
                'priority' => self::PRIORITY[$front['priority'] ?? 'Medium'] ?? 3,
                'title' => $front['title'] ?? '',
            ];
        }

        usort($tickets, fn (array $a, array $b) => strnatcmp($a['code'], $b['code']));

        return $tickets;
    }

    /** @return array<string, string> */
    private function frontmatter(string $text): array
    {
        if (! preg_match('/\A---\n(.*?)\n---\n/s', $text, $match)) {
            return [];
        }

        $fields = [];

        foreach (explode("\n", $match[1]) as $line) {
            if (str_contains($line, ':')) {
                [$key, $value] = explode(':', $line, 2);
                $fields[trim($key)] = trim($value);
            }
        }

        return $fields;
    }
}
```

`app/Spike/TicketIndex.php`:

```php
<?php

namespace App\Spike;

use PDO;

class TicketIndex
{
    /** @param list<array{code: string, status: string, priority: int, title: string}> $tickets */
    public function write(string $root, array $tickets): string
    {
        $dir = $root.'/.diskette';

        if (! is_dir($dir)) {
            mkdir($dir, 0755, true);
        }

        $path = $dir.'/state.sqlite';
        $db = new PDO('sqlite:'.$path);
        $db->exec('PRAGMA journal_mode=WAL');
        $db->exec('CREATE TABLE IF NOT EXISTS tickets (code TEXT PRIMARY KEY, status TEXT, priority INTEGER, title TEXT)');

        $db->beginTransaction();
        $db->exec('DELETE FROM tickets');
        $insert = $db->prepare('INSERT INTO tickets (code, status, priority, title) VALUES (?, ?, ?, ?)');

        foreach ($tickets as $ticket) {
            $insert->execute([$ticket['code'], $ticket['status'], $ticket['priority'], $ticket['title']]);
        }

        $db->commit();

        return $path;
    }
}
```

`app/Console/Commands/Tickets.php`:

```php
<?php

namespace App\Console\Commands;

use App\Spike\TicketIndex;
use App\Spike\TicketScan;
use App\Spike\Workdir;
use Illuminate\Console\Command;

class Tickets extends Command
{
    protected $signature = 'tickets';

    protected $description = 'List the tickets under docs/dev in the current directory';

    public function handle(TicketScan $scan, TicketIndex $index): int
    {
        $root = Workdir::path();
        $tickets = $scan->scan($root);
        $index->write($root, $tickets);

        $this->table(
            ['ID', 'P', 'STATUS', 'TITLE'],
            array_map(fn (array $t) => [$t['code'], $t['priority'], $t['status'], $t['title']], $tickets),
            'compact',
        );

        return self::SUCCESS;
    }
}
```

- [x] **Step 4: Run it, watch it pass:** `./vendor/bin/pest tests/Feature/TicketsCommandTest.php` PASSES.
- [x] **Step 5: Commit:** `git add -A && git commit -m "feat: list tickets from docs/dev into a SQLite index"`.

### Task 3: The `ticket_search` MCP tool

**Files:**
- Create: `app/Mcp/Servers/DisketteServer.php`, `app/Mcp/Tools/TicketSearchTool.php`
- Modify: `routes/ai.php`
- Test: `tests/Feature/TicketSearchToolTest.php`

**Interfaces:**
- Consumes: `TicketScan::scan(string $root): array` returning `list<array{code: string, status: string, priority: int, title: string}>`
- Consumes: `Workdir::path(): string`
- Produces: MCP tool `ticket_search` with an optional string argument `status`, returning the matching rows as JSON text
- Produces: local MCP server `diskette`, started with `php artisan mcp:start diskette`

- [x] **Step 1: Install the package and publish the routes file**

```bash
cd /storage/development/lioneil/diskette
composer require laravel/mcp
php artisan vendor:publish --tag=ai-routes
```

- [x] **Step 2: Write the failing test** in `tests/Feature/TicketSearchToolTest.php`

```php
<?php

use App\Mcp\Servers\DisketteServer;
use App\Mcp\Tools\TicketSearchTool;
use Illuminate\Support\Facades\File;

beforeEach(function () {
    $this->root = sys_get_temp_dir().'/diskette-mcp-'.uniqid();
    File::ensureDirectoryExists($this->root.'/docs/dev/todo/DEV-0001');
    File::ensureDirectoryExists($this->root.'/docs/dev/done/DEV-0002');
    File::put($this->root.'/docs/dev/todo/DEV-0001/DEV-0001-ticket-cache-the-config.md', "---\ntitle: Cache the config\n---\n");
    File::put($this->root.'/docs/dev/done/DEV-0002/DEV-0002-ticket-ship-it.md', "---\ntitle: Ship it\n---\n");
    $this->previousCwd = getcwd();
    chdir($this->root);
});

afterEach(function () {
    chdir($this->previousCwd);
    File::deleteDirectory($this->root);
});

test('ticket_search returns the tickets in the requested column', function () {
    DisketteServer::tool(TicketSearchTool::class, ['status' => 'todo'])
        ->assertOk()
        ->assertSee('Cache the config')
        ->assertDontSee('Ship it');
});
```

If `assertDontSee` does not exist in the installed `laravel/mcp` version, drop that line; `assertSee('Cache the config')` alone still proves the filtered call returns the `todo` ticket.

- [x] **Step 3: Run it, watch it fail:** `./vendor/bin/pest tests/Feature/TicketSearchToolTest.php` FAILS with `Class "App\Mcp\Servers\DisketteServer" not found`.
- [x] **Step 4: Minimal implementation**

`app/Mcp/Tools/TicketSearchTool.php`:

```php
<?php

namespace App\Mcp\Tools;

use App\Spike\TicketScan;
use App\Spike\Workdir;
use Illuminate\Contracts\JsonSchema\JsonSchema;
use Laravel\Mcp\Request;
use Laravel\Mcp\Response;
use Laravel\Mcp\Server\Attributes\Description;
use Laravel\Mcp\Server\Attributes\Name;
use Laravel\Mcp\Server\Tool;
use Laravel\Mcp\Server\Tools\Annotations\IsReadOnly;

#[Name('ticket_search')]
#[Description('Lists the tickets under docs/dev in the current directory, optionally only those in one column.')]
#[IsReadOnly]
class TicketSearchTool extends Tool
{
    public function handle(Request $request, TicketScan $scan): Response
    {
        $tickets = $scan->scan(Workdir::path());
        $status = $request->get('status');

        if ($status) {
            $tickets = array_values(array_filter($tickets, fn (array $t) => $t['status'] === $status));
        }

        return Response::text(json_encode($tickets, JSON_PRETTY_PRINT));
    }

    /** @return array<string, \Illuminate\JsonSchema\Types\Type> */
    public function schema(JsonSchema $schema): array
    {
        return [
            'status' => $schema->string()->description('Only return tickets in this column, for example todo.'),
        ];
    }
}
```

`app/Mcp/Servers/DisketteServer.php`:

```php
<?php

namespace App\Mcp\Servers;

use App\Mcp\Tools\TicketSearchTool;
use Laravel\Mcp\Server;
use Laravel\Mcp\Server\Attributes\Instructions;
use Laravel\Mcp\Server\Attributes\Name;
use Laravel\Mcp\Server\Attributes\Version;

#[Name('Diskette')]
#[Version('0.0.1')]
#[Instructions('Reads the file-based tickets of the repository the server was started in.')]
class DisketteServer extends Server
{
    protected array $tools = [
        TicketSearchTool::class,
    ];
}
```

Add to `routes/ai.php`, merging with the `use` lines the publish step wrote:

```php
use App\Mcp\Servers\DisketteServer;
use Laravel\Mcp\Facades\Mcp;

Mcp::local('diskette', DisketteServer::class);
```

- [x] **Step 5: Run it, watch it pass:** `./vendor/bin/pest` PASSES (the example tests, `TicketsCommandTest` and `TicketSearchToolTest`).
- [x] **Step 6: Commit:** `git add -A && git commit -m "feat: expose ticket_search over a local MCP server"`.

### Task 4: Linux static binary

**Files:**
- Modify: `bootstrap/app.php`
- Create: `static-build.Dockerfile`, `.dockerignore`
- Modify: `.gitignore` (add `/dist`)

**Interfaces:**
- Consumes: environment variable `DISKETTE_STORAGE_PATH`, an absolute writable directory containing `framework/cache/data`, `framework/views` and `logs`
- Produces: `dist/diskette-linux-x86_64`, run as `dist/diskette-linux-x86_64 php-cli artisan <command>`

- [x] **Step 1: Make the storage path configurable.** `bootstrap/app.php` ends with a chain from `Application::configure(basePath: dirname(__DIR__))` to `->create();` that it returns directly. Assign the result, set the storage path when the variable is present, then return it:

```php
$app = Application::configure(basePath: dirname(__DIR__))
    // the existing ->withRouting(...), ->withMiddleware(...) and ->withExceptions(...) calls stay unchanged
    ->create();

if ($storage = getenv('DISKETTE_STORAGE_PATH')) {
    $app->useStoragePath($storage);
}

return $app;
```

- [x] **Step 2: Run the suite:** `./vendor/bin/pest` PASSES (nothing sets the variable in tests, so behaviour is unchanged).
- [x] **Step 3: Write `static-build.Dockerfile`**

```dockerfile
FROM --platform=linux/amd64 dunglas/frankenphp:static-builder-gnu

WORKDIR /go/src/app/dist/app
COPY . .

RUN rm -rf tests/ docs/ \
 && cp .env.example .env \
 && sed -i 's/^APP_ENV=.*/APP_ENV=production/; s/^APP_DEBUG=.*/APP_DEBUG=false/; s/^CACHE_STORE=.*/CACHE_STORE=array/; s/^SESSION_DRIVER=.*/SESSION_DRIVER=array/; s/^LOG_CHANNEL=.*/LOG_CHANNEL=stderr/' .env \
 && composer install --ignore-platform-reqs --no-dev -a \
 && php artisan key:generate --force

WORKDIR /go/src/app/
RUN EMBED=dist/app/ PHP_EXTENSIONS=ctype,curl,dom,fileinfo,filter,iconv,mbstring,openssl,pcntl,pdo,pdo_sqlite,phar,posix,session,sodium,sqlite3,tokenizer,xml,xmlwriter,zlib ./build-static.sh
```

- [x] **Step 4: Write `.dockerignore`**

```
.git
vendor
node_modules
dist
.diskette
.env
```

- [x] **Step 5: Ignore build output:** `printf '/dist\n' >> .gitignore`.
- [x] **Step 6: Build and extract the binary.** The first build compiles PHP and can take 20 to 40 minutes.

```bash
cd /storage/development/lioneil/diskette
docker build -t diskette-static -f static-build.Dockerfile .
mkdir -p dist
docker cp "$(docker create --name diskette-static-tmp diskette-static)":/go/src/app/dist/frankenphp-linux-x86_64 dist/diskette-linux-x86_64
docker rm diskette-static-tmp
```

If the build fails on an extension name, remove that name from `PHP_EXTENSIONS`, rebuild, and note the removal for the spike page written in Task 6.

- [x] **Step 7: Smoke-run it:** `dist/diskette-linux-x86_64 php-cli artisan --version` prints `Laravel Framework 13.x.y`.
- [x] **Step 8: Commit:** `git add -A && git commit -m "build: embed the app in a FrankenPHP static binary"`.

### Task 5: Measurement script and the macOS build

**Files:**
- Create: `scripts/spike-measure.py`, `.github/workflows/spike-static-build.yml`

**Interfaces:**
- Consumes: a built binary path, run as `<binary> php-cli artisan tickets` and `<binary> php-cli artisan mcp:start diskette`
- Produces: `python3 scripts/spike-measure.py <binary>` prints one `key value` line each for `size_mb`, `first_run_ms`, `lists_fixture`, `warm_median_ms`, `optimized_warm_median_ms`, `native_cwd_is_repo`, `mcp_tool_call_ok`

- [x] **Step 1: Write `scripts/spike-measure.py`**

```python
#!/usr/bin/env python3
"""Measure an embedded Diskette binary: size, start times, cwd handling and one MCP tool call."""
import json
import os
import statistics
import subprocess
import sys
import tempfile
import time

binary = os.path.abspath(sys.argv[1])

repo = os.path.realpath(tempfile.mkdtemp(prefix="diskette-repo-"))
ticket_dir = os.path.join(repo, "docs", "dev", "todo", "DEV-0001")
os.makedirs(ticket_dir)
with open(os.path.join(ticket_dir, "DEV-0001-ticket-cache-the-config.md"), "w") as f:
    f.write("---\ntitle: Cache the config\npriority: High\n---\n\nBody.\n")

storage = tempfile.mkdtemp(prefix="diskette-storage-")
for sub in ("framework/cache/data", "framework/views", "logs"):
    os.makedirs(os.path.join(storage, sub))

env = dict(os.environ, DISKETTE_CWD=repo, DISKETTE_STORAGE_PATH=storage)


def run(*args, stdin=None, timeout=300):
    started = time.perf_counter()
    try:
        done = subprocess.run([binary, *args], cwd=repo, env=env, input=stdin, capture_output=True, text=True, timeout=timeout)
        out = done.stdout
    except subprocess.TimeoutExpired as expired:
        out = expired.stdout or ""
        out = out.decode() if isinstance(out, bytes) else out
    return out, (time.perf_counter() - started) * 1000


def warm_median(runs=10):
    return statistics.median(run("php-cli", "artisan", "tickets")[1] for _ in range(runs))


print(f"size_mb {os.path.getsize(binary) / 1_000_000:.1f}")

out, first_ms = run("php-cli", "artisan", "tickets")
print(f"first_run_ms {first_ms:.0f}")
print(f"lists_fixture {'DEV-0001' in out}")
print(f"warm_median_ms {warm_median():.0f}")

run("php-cli", "artisan", "optimize")
print(f"optimized_warm_median_ms {warm_median():.0f}")

cwd, _ = run("php-cli", "-r", "echo getcwd();")
print(f"native_cwd_is_repo {os.path.realpath(cwd.strip() or '/') == repo}")

messages = [
    {"jsonrpc": "2.0", "id": 1, "method": "initialize", "params": {"protocolVersion": "2025-06-18", "capabilities": {}, "clientInfo": {"name": "spike", "version": "0"}}},
    {"jsonrpc": "2.0", "method": "notifications/initialized"},
    {"jsonrpc": "2.0", "id": 2, "method": "tools/call", "params": {"name": "ticket_search", "arguments": {}}},
]
mcp, _ = run("php-cli", "artisan", "mcp:start", "diskette", stdin="".join(json.dumps(m) + "\n" for m in messages), timeout=20)
print(f"mcp_tool_call_ok {'Cache the config' in mcp}")
```

- [x] **Step 2: Run it on the Linux binary:** `python3 scripts/spike-measure.py dist/diskette-linux-x86_64` prints seven `key value` lines, including `lists_fixture True` and `mcp_tool_call_ok True`. Keep the output for Task 6.
- [x] **Step 3: Write `.github/workflows/spike-static-build.yml`**

```yaml
name: spike-static-build

on: workflow_dispatch

jobs:
  macos:
    runs-on: macos-14
    steps:
      - uses: actions/checkout@v4

      - uses: shivammathur/setup-php@v2
        with:
          php-version: '8.5'
          tools: composer

      - name: Prepare the app
        run: |
          rm -rf tests docs
          cp .env.example .env
          sed -i '' 's/^APP_ENV=.*/APP_ENV=production/; s/^APP_DEBUG=.*/APP_DEBUG=false/; s/^CACHE_STORE=.*/CACHE_STORE=array/; s/^SESSION_DRIVER=.*/SESSION_DRIVER=array/; s/^LOG_CHANNEL=.*/LOG_CHANNEL=stderr/' .env
          composer install --ignore-platform-reqs --no-dev -a
          php artisan key:generate --force

      - name: Build the static binary
        run: |
          git clone --depth 1 https://github.com/php/frankenphp "$RUNNER_TEMP/frankenphp"
          cd "$RUNNER_TEMP/frankenphp"
          EMBED="$GITHUB_WORKSPACE" PHP_EXTENSIONS=ctype,curl,dom,fileinfo,filter,iconv,mbstring,openssl,pcntl,pdo,pdo_sqlite,phar,posix,session,sodium,sqlite3,tokenizer,xml,xmlwriter,zlib ./build-static.sh
          cp dist/frankenphp-mac-* "$GITHUB_WORKSPACE/diskette-macos"

      - name: Measure
        run: python3 scripts/spike-measure.py diskette-macos

      - uses: actions/upload-artifact@v4
        with:
          name: diskette-macos
          path: diskette-macos
```

The workflow deletes `docs/` and `tests/` only inside the runner's checkout.

- [x] **Step 4: Commit:** `git add -A && git commit -m "build: measure the static binary and build it on macOS"`.
- [x] **Step 5 (needs the user): Publish the repo and run the workflow.** Creating the GitHub repo and pushing to it is the user's decision. Once the user has created `lioneil/diskette` and added it as `origin`: `git push -u origin main && gh workflow run spike-static-build.yml && gh run watch`. Copy the seven `key value` lines from the **Measure** step's log for Task 6.

### Task 6: Record the results and apply the gate

**Files:**
- Create: `docs/wiki/frankenphp-static-binary-spike.md`

- [x] **Step 1: Write the page** in this shape, filling every `<...>` cell with the value the measurement script printed for that key on that platform:

```markdown
# FrankenPHP static binary spike

Measured on <date> with `scripts/spike-measure.py`. The binary is Laravel 13 plus `laravel/mcp`, embedded with FrankenPHP's static builder.

| Measure | Linux x86_64 | macOS arm64 |
|---|---|---|
| Binary size (MB) | <size_mb> | <size_mb> |
| First run, unpacking the app (ms) | <first_run_ms> | <first_run_ms> |
| Median start of `tickets` (ms) | <warm_median_ms> | <warm_median_ms> |
| Median start after `artisan optimize` (ms) | <optimized_warm_median_ms> | <optimized_warm_median_ms> |
| Native `getcwd()` is the caller's directory | <native_cwd_is_repo> | <native_cwd_is_repo> |
| `ticket_search` over stdio MCP | <mcp_tool_call_ok> | <mcp_tool_call_ok> |

Extensions removed from `PHP_EXTENSIONS` to get a build: <the names, or none>.

Decision: <go or no-go>, because <one sentence comparing the numbers with the 150 MB and 300 ms limits>.

Consequences for later work: <how the CLI will be invoked without typing `php-cli artisan`, given that artisan already defines `list`; whether `DISKETTE_CWD` is still needed given the `getcwd()` result>.
```

- [x] **Step 2: Apply the gate.** Go when both platforms show a binary of at most 150 MB, a median `tickets` start of at most 300 ms (the after-`optimize` figure counts), `lists_fixture True` and `mcp_tool_call_ok True`. Otherwise stop, leave Phases 2 to 7 unstarted, and bring the page to the user to reopen the stack decision; the spec names Go as the alternative stack.
- [x] **Step 3: Commit:** `tracker build && git add -A && git commit -m "docs: record the static binary spike results"`.

### Task 6b: The same spike in Go, for comparison

The PHP binary passed the gate. This task builds the same three capabilities in Go (a `list` command that indexes into SQLite, and `ticket_search` over stdio MCP) so the user can compare both stacks on the same runners before Phase 2. The user switches stacks if the Go numbers are clearly better.

**Files:**
- Create: `go/go.mod`, `go/go.sum`, `go/tickets.go`, `go/mcp.go`, `go/main.go`
- Test: `go/tickets_test.go`
- Modify: `scripts/spike-measure.py`
- Create: `.github/workflows/spike-go-build.yml`, `docs/wiki/go-static-binary-spike.md`

**Interfaces:**
- Produces: `Scan(root string) ([]Ticket, error)`, the same rows and order as `TicketScan::scan`
- Produces: `WriteIndex(root string, tickets []Ticket) (string, error)`, the same `<root>/.diskette/state.sqlite` table as `TicketIndex::write`
- Produces: `diskette list`, a borderless table with headers `ID`, `P`, `STATUS`, `TITLE`; `diskette mcp`, a stdio MCP server named `Diskette` with the read-only `ticket_search` tool and its optional `status` filter
- Produces: `python3 scripts/spike-measure.py --go <binary>` prints `size_mb`, `first_run_ms`, `lists_fixture`, `warm_median_ms` and `mcp_tool_call_ok`; without `--go` the output is unchanged

- [x] **Step 1: Create the module**

```bash
mkdir go && cd go
go mod init diskette
go get github.com/modelcontextprotocol/go-sdk@v1.8.0 modernc.org/sqlite@v1.61.0
```

- [x] **Step 2: Write the failing tests** in `go/tickets_test.go`

```go
package main

import (
	"bytes"
	"context"
	"database/sql"
	"os"
	"path/filepath"
	"strings"
	"testing"

	"github.com/modelcontextprotocol/go-sdk/mcp"
)

func fixture(t *testing.T) string {
	root := t.TempDir()
	tickets := map[string]string{
		"todo/ABC-0001/ABC-0001-ticket-cache-the-config.md": "---\ntitle: Cache the config\npriority: High\n---\n\nBody.\n",
		"done/ABC-0002/ABC-0002-ticket-ship-it.md":           "---\ntitle: Ship it\n---\n\nBody.\n",
	}
	for name, body := range tickets {
		path := filepath.Join(root, "docs", "dev", filepath.FromSlash(name))
		if err := os.MkdirAll(filepath.Dir(path), 0o755); err != nil {
			t.Fatal(err)
		}
		if err := os.WriteFile(path, []byte(body), 0o644); err != nil {
			t.Fatal(err)
		}
	}
	return root
}

func TestListPrintsTheTicketsAndIndexesThem(t *testing.T) {
	root := fixture(t)
	var out bytes.Buffer

	if err := list(&out, root); err != nil {
		t.Fatal(err)
	}

	lines := strings.Split(strings.TrimSpace(out.String()), "\n")
	want := [][]string{{"ID", "P", "STATUS", "TITLE"}, {"ABC-0001", "2", "todo", "Cache", "the", "config"}, {"ABC-0002", "3", "done", "Ship", "it"}}
	if len(lines) != len(want) {
		t.Fatalf("got %d lines:\n%s", len(lines), out.String())
	}
	for i, fields := range want {
		if got := strings.Fields(lines[i]); strings.Join(got, " ") != strings.Join(fields, " ") {
			t.Errorf("line %d: got %q, want %q", i, got, fields)
		}
	}

	db, err := sql.Open("sqlite", filepath.Join(root, ".diskette", "state.sqlite"))
	if err != nil {
		t.Fatal(err)
	}
	defer db.Close()
	var title string
	if err := db.QueryRow("SELECT title FROM tickets WHERE code = 'ABC-0001'").Scan(&title); err != nil {
		t.Fatal(err)
	}
	if title != "Cache the config" {
		t.Errorf("indexed title %q", title)
	}
}

func TestTicketSearchFiltersByStatus(t *testing.T) {
	root := fixture(t)
	ctx := context.Background()
	serverTransport, clientTransport := mcp.NewInMemoryTransports()
	if _, err := newServer(root).Connect(ctx, serverTransport, nil); err != nil {
		t.Fatal(err)
	}
	session, err := mcp.NewClient(&mcp.Implementation{Name: "test", Version: "0"}, nil).Connect(ctx, clientTransport, nil)
	if err != nil {
		t.Fatal(err)
	}
	defer session.Close()

	result, err := session.CallTool(ctx, &mcp.CallToolParams{Name: "ticket_search", Arguments: map[string]any{"status": "todo"}})
	if err != nil {
		t.Fatal(err)
	}

	text := result.Content[0].(*mcp.TextContent).Text
	if !strings.Contains(text, "Cache the config") || strings.Contains(text, "Ship it") {
		t.Errorf("unexpected result: %s", text)
	}
}
```

- [x] **Step 3: Run them, watch them fail:** `cd go && go test ./...` FAILS to compile with `undefined: list` and `undefined: newServer`.
- [x] **Step 4: Minimal implementation**

`go/tickets.go`:

```go
package main

import (
	"database/sql"
	"os"
	"path/filepath"
	"regexp"
	"sort"
	"strings"

	_ "modernc.org/sqlite"
)

type Ticket struct {
	Code     string `json:"code"`
	Status   string `json:"status"`
	Priority int    `json:"priority"`
	Title    string `json:"title"`
}

var priorities = map[string]int{"Highest": 1, "High": 2, "Medium": 3, "Low": 4, "Lowest": 5}

var frontmatterPattern = regexp.MustCompile(`(?s)\A---\n(.*?)\n---\n`)

func Scan(root string) ([]Ticket, error) {
	files, err := filepath.Glob(filepath.Join(root, "docs", "dev", "*", "*", "*-ticket-*.md"))
	if err != nil {
		return nil, err
	}

	tickets := []Ticket{}
	for _, file := range files {
		text, err := os.ReadFile(file)
		if err != nil {
			return nil, err
		}
		fields := frontmatter(string(text))
		priority, ok := priorities[fields["priority"]]
		if !ok {
			priority = 3
		}
		dir := filepath.Dir(file)
		tickets = append(tickets, Ticket{Code: filepath.Base(dir), Status: filepath.Base(filepath.Dir(dir)), Priority: priority, Title: fields["title"]})
	}

	sort.Slice(tickets, func(i, j int) bool { return tickets[i].Code < tickets[j].Code })

	return tickets, nil
}

func frontmatter(text string) map[string]string {
	fields := map[string]string{}
	match := frontmatterPattern.FindStringSubmatch(text)
	if match == nil {
		return fields
	}
	for _, line := range strings.Split(match[1], "\n") {
		if key, value, ok := strings.Cut(line, ":"); ok {
			fields[strings.TrimSpace(key)] = strings.TrimSpace(value)
		}
	}
	return fields
}

func WriteIndex(root string, tickets []Ticket) (string, error) {
	dir := filepath.Join(root, ".diskette")
	if err := os.MkdirAll(dir, 0o755); err != nil {
		return "", err
	}
	path := filepath.Join(dir, "state.sqlite")

	db, err := sql.Open("sqlite", path)
	if err != nil {
		return "", err
	}
	defer db.Close()

	for _, statement := range []string{
		"PRAGMA journal_mode=WAL",
		"CREATE TABLE IF NOT EXISTS tickets (code TEXT PRIMARY KEY, status TEXT, priority INTEGER, title TEXT)",
	} {
		if _, err := db.Exec(statement); err != nil {
			return "", err
		}
	}

	tx, err := db.Begin()
	if err != nil {
		return "", err
	}
	defer tx.Rollback()
	if _, err := tx.Exec("DELETE FROM tickets"); err != nil {
		return "", err
	}
	for _, t := range tickets {
		if _, err := tx.Exec("INSERT INTO tickets (code, status, priority, title) VALUES (?, ?, ?, ?)", t.Code, t.Status, t.Priority, t.Title); err != nil {
			return "", err
		}
	}

	return path, tx.Commit()
}
```

`go/mcp.go`:

```go
package main

import (
	"context"
	"encoding/json"

	"github.com/modelcontextprotocol/go-sdk/mcp"
)

type searchInput struct {
	Status string `json:"status,omitempty" jsonschema:"Only return tickets in this column, for example todo."`
}

func newServer(root string) *mcp.Server {
	server := mcp.NewServer(&mcp.Implementation{Name: "Diskette", Version: "0.0.1"}, nil)

	mcp.AddTool(server, &mcp.Tool{
		Name:        "ticket_search",
		Description: "Lists the tickets under docs/dev in the current directory, optionally only those in one column.",
		Annotations: &mcp.ToolAnnotations{ReadOnlyHint: true},
	}, func(ctx context.Context, req *mcp.CallToolRequest, in searchInput) (*mcp.CallToolResult, any, error) {
		tickets, err := Scan(root)
		if err != nil {
			return nil, nil, err
		}
		matches := []Ticket{}
		for _, t := range tickets {
			if in.Status == "" || t.Status == in.Status {
				matches = append(matches, t)
			}
		}
		text, err := json.MarshalIndent(matches, "", "    ")
		if err != nil {
			return nil, nil, err
		}
		return &mcp.CallToolResult{Content: []mcp.Content{&mcp.TextContent{Text: string(text)}}}, nil, nil
	})

	return server
}
```

`go/main.go`:

```go
package main

import (
	"context"
	"fmt"
	"io"
	"os"
	"text/tabwriter"

	"github.com/modelcontextprotocol/go-sdk/mcp"
)

func main() {
	root, err := os.Getwd()
	if err == nil {
		switch command(os.Args) {
		case "list":
			err = list(os.Stdout, root)
		case "mcp":
			err = newServer(root).Run(context.Background(), &mcp.StdioTransport{})
		default:
			fmt.Fprintln(os.Stderr, "usage: diskette list|mcp")
			os.Exit(2)
		}
	}
	if err != nil {
		fmt.Fprintln(os.Stderr, err)
		os.Exit(1)
	}
}

func command(args []string) string {
	if len(args) < 2 {
		return ""
	}
	return args[1]
}

func list(w io.Writer, root string) error {
	tickets, err := Scan(root)
	if err != nil {
		return err
	}
	if _, err := WriteIndex(root, tickets); err != nil {
		return err
	}

	table := tabwriter.NewWriter(w, 0, 0, 2, ' ', 0)
	fmt.Fprintln(table, "ID\tP\tSTATUS\tTITLE")
	for _, t := range tickets {
		fmt.Fprintf(table, "%s\t%d\t%s\t%s\n", t.Code, t.Priority, t.Status, t.Title)
	}
	return table.Flush()
}
```

- [x] **Step 5: Run them, watch them pass:** `cd go && go mod tidy && go vet ./... && go test ./...` PASSES.
- [x] **Step 6: Teach the measurement script the Go commands.** In `scripts/spike-measure.py`, read a leading `--go` flag, take the binary from the last argument, run `list` and `mcp` in place of `php-cli artisan tickets` and `php-cli artisan mcp:start diskette`, and skip the `optimize` and `getcwd()` lines for Go (Go has no app to optimize, and `lists_fixture` already proves the working directory, since the Go binary ignores `DISKETTE_CWD`).
- [x] **Step 7: Build and measure locally:** `cd go && CGO_ENABLED=0 go build -trimpath -ldflags "-s -w" -o ../dist/diskette-go . && cd .. && python3 scripts/spike-measure.py --go dist/diskette-go` prints five lines including `lists_fixture True` and `mcp_tool_call_ok True`. Read the script's diff to confirm the PHP commands and output lines are unchanged without `--go`.
- [x] **Step 8: Write `.github/workflows/spike-go-build.yml`.** It runs on `push` to the files above and on `workflow_dispatch`, with a matrix of `ubuntu-latest` (`diskette-linux-x86_64`), `macos-14` (`diskette-macos-arm64`) and `windows-latest` (`diskette-windows-x86_64.exe`), `fail-fast: false`, bash as the default shell. Steps: checkout, `actions/setup-go@v5` with `go-version-file: go/go.mod` and `cache-dependency-path: go/go.sum`, `actions/setup-python@v5` with `3.x`, `go test ./...` in `go/`, `CGO_ENABLED=0 go build -trimpath -ldflags "-s -w" -o ../dist/<binary> .` in `go/`, `python scripts/spike-measure.py --go dist/<binary>`, then upload the binary.
- [x] **Step 9: Commit:** `git add go scripts/spike-measure.py .github/workflows/spike-go-build.yml && git commit -m "feat: build the ticket listing and MCP search as a Go binary"`.
- [x] **Step 10: Push and read the run.** Pushing the branch starts the workflow. Copy each platform's five `key value` lines from its **Measure** log.
- [x] **Step 11: Record the comparison** in `docs/wiki/go-static-binary-spike.md`: the Go results per platform beside the PHP numbers from `docs/wiki/frankenphp-static-binary-spike.md`, the run link, and what the Go binary leaves out that the PHP one has (the HTTP server and Laravel's framework code). The stack decision is the user's; the page states the numbers and stops there. Commit: `tracker build && git add -A && git commit -m "docs: record the Go spike results"`.

### Testing

- [x] **Unit** · N/A: the spike classes are exercised end to end by the two feature tests and are replaced by the core domain layer.
- [x] **Feature** · `tests/Feature/TicketsCommandTest.php`: `artisan tickets` in a temp repo prints `DEV-0001`, priority `2`, `todo`, `Cache the config`, and writes the row to `.diskette/state.sqlite`. `tests/Feature/TicketSearchToolTest.php`: `ticket_search` with `status=todo` returns `Cache the config` and leaves out the `done` ticket.
- [x] **Verification** · The spike gate from the spec's build order (step 0), a precondition for VP-7: on Linux and macOS the binary is at most 150 MB, the median `tickets` start is at most 300 ms, the fixture ticket is listed, and the MCP call returns it. Tick only after `docs/wiki/frankenphp-static-binary-spike.md` records those numbers.

##### Manual *(covers the spike gate)*
1. `cd /storage/development/lioneil/diskette`
2. `./vendor/bin/pest` and expect every test to pass.
3. `ls -l dist/diskette-linux-x86_64` and expect a size of at most 150,000,000 bytes.
4. `python3 scripts/spike-measure.py dist/diskette-linux-x86_64`
5. Expect `lists_fixture True`, `mcp_tool_call_ok True`, and `warm_median_ms` or `optimized_warm_median_ms` of at most 300.
6. `gh run list --workflow spike-static-build.yml --limit 1` and expect the latest run to be `completed` with `success`; open its **Measure** log and expect the same three conditions for macOS.
7. Cleanup: `rm -rf "${TMPDIR:-/tmp}"/diskette-repo-* "${TMPDIR:-/tmp}"/diskette-storage-*`.

---

## Phase 2: Core (DEV-0002)

Storage, index, lock and `doctor`; ticket CRUD, comments and links; the sprint and roster domain; CLI parity with `tracker`; `diskette import`. It ships on its own: after it, Diskette tracks this repo.

### Task 7: Design, plan and build DEV-0002

- [x] **Step 1:** `tracker move DEV-0002 in-progress`, then run the brainstorming skill on DEV-0002 in `/storage/development/lioneil/diskette`, starting from the On-disk model, Concurrency, Interfaces and Errors sections of `/storage/development/lioneil/diskette/docs/specs/DEV-0001-diskette.md` and its Code layout, and from `/storage/development/lioneil/diskette/docs/wiki/go-static-binary-spike.md`. Decide how the `yaml.v3` frontmatter parser handles unquoted titles containing `: `, which are not valid YAML but occur in existing tickets.
- [x] **Step 2:** Split DEV-0002 into DEV-0008 (foundation), DEV-0009 (content and roster), DEV-0010 (sprints) and DEV-0011 (health and import). Each gets its own spec under `docs/specs/` and plan under `docs/plan/`, built in that order with the delegating skill. DEV-0008 starts by deleting the Laravel app and its spike build files and replacing `go/` with the spec's code layout.
- [ ] **Step 3:** Import this repo with `diskette import`, then `diskette check` exits 0. From here on this repo is tracked with `diskette` in place of `tracker`.

### Testing

- [ ] **Unit** · Defined in DEV-0002's plan.
- [ ] **Feature** · Defined in DEV-0002's plan, including the concurrency test where twenty parallel `diskette new` calls yield twenty unique codes.
- [ ] **Verification** · Spec VP-1 (import), VP-2 (ticket lifecycle and unique codes), and the CLI side of VP-3 (sprint cycle).

##### Manual *(covers VP-1, VP-2)*
N/A: DEV-0002's plan carries the step-by-step procedure for these VPs.

---

## Phase 3: MCP server (DEV-0003)

The spec's MCP tool set and resources over stdio and HTTP, with `--as <handle>` identity and `expected_hash` checks.

### Task 8: Design, plan and build DEV-0003

- [ ] **Step 1:** `diskette move DEV-0003 in-progress`; run the brainstorming skill on DEV-0003 from the MCP paragraph of the Interfaces section in `/storage/development/lioneil/diskette/docs/specs/DEV-0001-diskette.md`.
- [ ] **Step 2:** Write `docs/specs/DEV-0003-mcp-server.md` and `docs/plan/DEV-0003-mcp-server.md`; build with the delegating skill.

### Testing

- [ ] **Unit** · Defined in DEV-0003's plan.
- [ ] **Feature** · Defined in DEV-0003's plan, including the contract test that CLI `--json`, MCP and HTTP return identical shapes.
- [ ] **Verification** · Spec VP-4 (MCP with identity and hash conflicts).

##### Manual *(covers VP-4)*
N/A: DEV-0003's plan carries the procedure, run from a real Claude Code session with `diskette mcp --as claude` registered.

---

## Phase 4: Web board (DEV-0004)

The Vue 3 SPA from `/home/lioneil/Code/lioneil/agent-kit/tools/docs/` ported onto the Go server's JSON API and embedded in the binary, with kanban, backlog, sprint planning, burndown, velocity, epic views, browser CRUD and settings.

### Task 9: Design, plan and build DEV-0004

- [ ] **Step 1:** `diskette move DEV-0004 in-progress`; run the brainstorming skill on DEV-0004, reading the existing viewer in `/home/lioneil/Code/lioneil/agent-kit/tools/docs/src/` and the HTTP paragraph of the spec's Interfaces section.
- [ ] **Step 2:** Write `docs/specs/DEV-0004-web-board.md` and `docs/plan/DEV-0004-web-board.md`; build with the delegating skill.

### Testing

- [ ] **Unit** · Defined in DEV-0004's plan.
- [ ] **Feature** · Defined in DEV-0004's plan, including browser tests for drag-and-drop moves and sprint completion.
- [ ] **Verification** · Spec VP-5 (board half) and VP-3 (burndown and velocity on the board).

##### Manual *(covers VP-3, VP-5)*
N/A: DEV-0004's plan carries the browser walkthrough.

---

## Phase 5: Wiki (DEV-0005)

GitHub-style pages under `docs/wiki/` with links, red links, history, backlinks, search and the wiki MCP tools.

### Task 10: Design, plan and build DEV-0005

- [ ] **Step 1:** `diskette move DEV-0005 in-progress`; run the brainstorming skill on DEV-0005 from the spec's Wiki section.
- [ ] **Step 2:** Write `docs/specs/DEV-0005-wiki.md` and `docs/plan/DEV-0005-wiki.md`; build with the delegating skill.

### Testing

- [ ] **Unit** · Defined in DEV-0005's plan.
- [ ] **Feature** · Defined in DEV-0005's plan.
- [ ] **Verification** · Spec VP-5 (wiki half).

##### Manual *(covers VP-5)*
N/A: DEV-0005's plan carries the browser walkthrough.

---

## Phase 6: Distribution and agent-kit cutover (DEV-0006)

Release builds for Linux, macOS and Windows, an install script, self-update with channels, then agent-kit's `track` skill and guidance rewritten against Diskette and `tracker.py` dropped from agent-kit's `install.sh`.

### Task 11: Design, plan and build DEV-0006

- [ ] **Step 1:** `diskette move DEV-0006 in-progress`; run the brainstorming skill on DEV-0006, reading `/storage/development/lioneil/diskette/docs/wiki/go-static-binary-spike.md` and agent-kit's `/home/lioneil/Code/lioneil/agent-kit/install.sh`, `/home/lioneil/Code/lioneil/agent-kit/setup.sh`, `/home/lioneil/Code/lioneil/agent-kit/hooks/ota-update.py` and `/home/lioneil/Code/lioneil/agent-kit/skills/track/SKILL.md`.
- [ ] **Step 2:** Write `docs/specs/DEV-0006-distribution.md` and `docs/plan/DEV-0006-distribution.md`; build with the delegating skill. The agent-kit changes are committed in the agent-kit repo with that repo's git identity.

### Testing

- [ ] **Unit** · Defined in DEV-0006's plan.
- [ ] **Feature** · Defined in DEV-0006's plan, including the CI smoke job per platform.
- [ ] **Verification** · Spec VP-7 (binaries run with no runtime installed) and VP-8 (agent-kit cutover).

##### Manual *(covers VP-7, VP-8)*
N/A: DEV-0006's plan carries the install and cutover procedure.

---

## Phase 7: AI chat with your own key (DEV-0007)

A chat panel that calls the MCP tool set through the Anthropic and OpenAI Go SDKs, with keys in the per-user SQLite.

### Task 12: Design, plan and build DEV-0007

- [ ] **Step 1:** `diskette move DEV-0007 in-progress`; run the brainstorming skill on DEV-0007 from the spec's Architecture and SQLite sections.
- [ ] **Step 2:** Write `docs/specs/DEV-0007-ai-chat.md` and `docs/plan/DEV-0007-ai-chat.md`; build with the delegating skill.

### Testing

- [ ] **Unit** · Defined in DEV-0007's plan.
- [ ] **Feature** · Defined in DEV-0007's plan, with the model provider faked at the HTTP boundary.
- [ ] **Verification** · Spec VP-6 (the chat files a ticket through the MCP tools).

##### Manual *(covers VP-6)*
N/A: DEV-0007's plan carries the procedure; it needs the user's own API key.

---

## User Testing Guide

*Not yet rehearsed: a subagent runs this guide end to end against the built binary before DEV-0001 moves to review, and records the rehearsal line here.*
*Needs you: Setup step 2 (an API key for the chat).*

### Setup
1. Install Diskette with the install script DEV-0006 publishes; `diskette --version` prints a version.
2. Have an Anthropic, OpenAI or Gemini API key ready for the chat step.

### Walkthrough *(covers VP-1 to VP-8)*
1. `mkdir -p "${TMPDIR:-/tmp}/dsk-trial" && cp -r /home/lioneil/Code/lioneil/agent-kit/docs "${TMPDIR:-/tmp}/dsk-trial/docs" && cd "${TMPDIR:-/tmp}/dsk-trial" && git init -q && git add -A && git commit -qm "import fixture"`
2. `diskette import`, then `diskette check`, and expect exit 0.
3. `diskette list` and expect the borderless table with agent-kit's tickets in their original columns, legacy codes included.
4. `diskette new "Try Diskette" --type task --points 2` and note the code it prints; `diskette move` that code to `in-progress`, and expect `git status` to show its folder under `docs/dev/in-progress/`.
5. `diskette comment` that code with `"first comment"` and expect a new file in its `comments/` folder.
6. `diskette sprint new "Trial"`, `diskette sprint add` that code, `diskette sprint start`, and expect `diskette sprint show` to list the ticket with 2 points committed.
7. `diskette serve` and open the printed URL; expect the board with the ticket in **in-progress** and the sprint's burndown.
8. Drag the ticket to **done** and expect `git status` to show it under `docs/dev/done/`.
9. Open the wiki, create a page `Trial` containing `[[Missing]]` and a `[[...]]` link to that ticket's code; expect `Missing` in red and the ticket link working.
10. In Settings, save your API key; in the chat, ask "file a bug titled Chat smoke test" and expect a new bug in the backlog with you as reporter.
11. `diskette sprint complete` and expect velocity 2 in the sprint list.

### Cleanup
1. `rm -rf "${TMPDIR:-/tmp}/dsk-trial"`
