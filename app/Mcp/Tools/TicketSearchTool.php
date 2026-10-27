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
