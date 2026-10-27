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
