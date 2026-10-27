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
