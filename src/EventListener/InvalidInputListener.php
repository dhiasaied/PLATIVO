<?php

namespace App\EventListener;

use App\Http\InvalidInput;
use Symfony\Component\EventDispatcher\Attribute\AsEventListener;
use Symfony\Component\HttpFoundation\JsonResponse;
use Symfony\Component\HttpKernel\Event\ExceptionEvent;

#[AsEventListener]
final class InvalidInputListener
{
    public function __invoke(ExceptionEvent $event): void
    {
        $error = $event->getThrowable();
        if ($error instanceof InvalidInput) {
            $event->setResponse(new JsonResponse(['errors' => $error->errors], 422));
            $event->allowCustomResponseCode();
        }
    }
}
