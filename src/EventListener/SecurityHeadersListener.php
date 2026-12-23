<?php

namespace App\EventListener;

use App\Http\CspNonce;
use Symfony\Component\DependencyInjection\Attribute\Autowire;
use Symfony\Component\EventDispatcher\Attribute\AsEventListener;
use Symfony\Component\HttpKernel\Event\RequestEvent;
use Symfony\Component\HttpKernel\Event\ResponseEvent;

final class SecurityHeadersListener
{
    public function __construct(
        private readonly CspNonce $nonce,
        #[Autowire('%kernel.debug%')]
        private readonly bool $debug,
    ) {
    }

    #[AsEventListener]
    public function onRequest(RequestEvent $event): void
    {
        if ($event->isMainRequest()) {
            $this->nonce->reset();
        }
    }

    #[AsEventListener]
    public function onResponse(ResponseEvent $event): void
    {
        if (!$event->isMainRequest()) {
            return;
        }
        $response = $event->getResponse();
        $headers = $response->headers;
        $headers->set('X-Content-Type-Options', 'nosniff');
        $headers->set('X-Frame-Options', 'DENY');
        $headers->set('Referrer-Policy', 'strict-origin-when-cross-origin');
        $headers->set('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');

        // Symfony's debug error pages need inline styles and scripts.
        if ($this->debug && $response->isServerError()) {
            return;
        }
        $headers->set('Content-Security-Policy', implode('; ', [
            "default-src 'self'",
            \sprintf("script-src 'self' 'nonce-%s'", $this->nonce->get()),
            "style-src 'self'",
            "img-src 'self' data: blob:",
            "font-src 'self'",
            "connect-src 'self'",
            "object-src 'none'",
            "base-uri 'none'",
            "form-action 'self'",
            "frame-ancestors 'none'",
        ]));
    }
}
