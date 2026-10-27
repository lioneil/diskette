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
