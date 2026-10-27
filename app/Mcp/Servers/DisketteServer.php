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
