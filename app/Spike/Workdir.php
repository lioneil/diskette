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
