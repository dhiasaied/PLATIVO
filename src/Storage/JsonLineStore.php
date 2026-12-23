<?php

namespace App\Storage;

use Symfony\Component\DependencyInjection\Attribute\Autowire;

/** Appends records, one JSON document per line, to private files outside the web root. */
final class JsonLineStore
{
    public function __construct(
        #[Autowire('%kernel.project_dir%/var/storage/%kernel.environment%')]
        private readonly string $directory,
    ) {
    }

    public function append(string $collection, array $record): void
    {
        if (!is_dir($this->directory) && !@mkdir($this->directory, 0o770, true) && !is_dir($this->directory)) {
            throw new \RuntimeException('The storage directory cannot be created.');
        }
        $line = json_encode($record, \JSON_THROW_ON_ERROR | \JSON_UNESCAPED_UNICODE)."\n";
        if (false === file_put_contents($this->path($collection), $line, \FILE_APPEND | \LOCK_EX)) {
            throw new \RuntimeException('The record cannot be saved.');
        }
    }

    /** @return list<array> */
    public function all(string $collection): array
    {
        if (!is_file($this->path($collection))) {
            return [];
        }
        $lines = file($this->path($collection), \FILE_IGNORE_NEW_LINES | \FILE_SKIP_EMPTY_LINES) ?: [];

        return array_map(static fn (string $line): array => json_decode($line, true, 16, \JSON_THROW_ON_ERROR), $lines);
    }

    private function path(string $collection): string
    {
        return $this->directory.'/'.$collection.'.jsonl';
    }
}
