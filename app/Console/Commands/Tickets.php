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
