<?php

namespace App\Tests\Reservation;

use App\Reservation\OpeningHours;
use PHPUnit\Framework\Attributes\DataProvider;
use PHPUnit\Framework\TestCase;

final class OpeningHoursTest extends TestCase
{
    #[DataProvider('requests')]
    public function testProblem(string $day, string $time, bool $accepted): void
    {
        $hours = new OpeningHours('UTC');
        self::assertSame($accepted, null === $hours->problem((new \DateTimeImmutable($day, new \DateTimeZone('UTC')))->format('Y-m-d'), $time));
    }

    public static function requests(): iterable
    {
        yield 'open evening' => ['next friday', '20:00', true];
        yield 'closed on mondays' => ['next monday', '20:00', false];
        yield 'kitchen closed' => ['next friday', '17:00', false];
        yield 'yesterday' => ['yesterday', '20:00', false];
        yield 'too far ahead' => ['+120 days', '20:00', false];
    }

    public function testImpossibleDate(): void
    {
        self::assertNotNull((new OpeningHours('UTC'))->problem('2027-02-31', '20:00'));
    }
}
