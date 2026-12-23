<?php

namespace App\Http;

/** Carries field => message pairs back to the browser as a 422 response. */
final class InvalidInput extends \RuntimeException
{
    /** @param array<string, string> $errors */
    public function __construct(public readonly array $errors)
    {
        parent::__construct('Invalid input.');
    }
}
