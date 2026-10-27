<?php

use App\Mcp\Servers\DisketteServer;
use App\Mcp\Tools\TicketSearchTool;
use Illuminate\Support\Facades\File;

beforeEach(function () {
    $this->root = sys_get_temp_dir().'/diskette-mcp-'.uniqid();
    File::ensureDirectoryExists($this->root.'/docs/dev/todo/ABC-0001');
    File::ensureDirectoryExists($this->root.'/docs/dev/done/ABC-0002');
    File::put($this->root.'/docs/dev/todo/ABC-0001/ABC-0001-ticket-cache-the-config.md', "---\ntitle: Cache the config\n---\n");
    File::put($this->root.'/docs/dev/done/ABC-0002/ABC-0002-ticket-ship-it.md', "---\ntitle: Ship it\n---\n");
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
