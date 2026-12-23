<?php

namespace App\Http;

use Symfony\Component\HttpFoundation\Request;

final class JsonBody
{
    private const MAX_BYTES = 16_384;

    /**
     * Requiring a JSON content type forces a CORS preflight on cross-site calls,
     * so another website cannot post orders or bookings through a visitor's browser.
     */
    public static function decode(Request $request): array
    {
        if ('json' !== $request->getContentTypeFormat()) {
            throw new InvalidInput(['request' => 'Send the request as JSON.']);
        }
        $raw = $request->getContent();
        if (\strlen($raw) > self::MAX_BYTES) {
            throw new InvalidInput(['request' => 'The request is too large.']);
        }
        $data = json_decode($raw, true, 8);
        if (!\is_array($data)) {
            throw new InvalidInput(['request' => 'The request is not valid JSON.']);
        }

        return $data;
    }

    public static function text(array $data, string $key, int $max): string
    {
        $value = $data[$key] ?? '';
        if (!\is_string($value) || !mb_check_encoding($value, 'UTF-8')) {
            return '';
        }

        return mb_substr(trim((string) preg_replace('/[\p{C}\s]+/u', ' ', $value)), 0, $max);
    }
}
