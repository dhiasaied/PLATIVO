<?php

namespace App\Tests\Controller;

use App\Storage\JsonLineStore;
use Symfony\Bundle\FrameworkBundle\KernelBrowser;
use Symfony\Bundle\FrameworkBundle\Test\WebTestCase;

final class ApiControllerTest extends WebTestCase
{
    private KernelBrowser $client;

    protected function setUp(): void
    {
        $this->client = static::createClient();
        $this->clean();
    }

    protected function tearDown(): void
    {
        $this->clean();
        parent::tearDown();
    }

    public function testMenuIsPublic(): void
    {
        $this->client->request('GET', '/api/menu');
        self::assertResponseIsSuccessful();
        self::assertSame('EUR', $this->body()['currency']);
    }

    public function testOrderIsPricedByTheServer(): void
    {
        $this->client->jsonRequest('POST', '/api/orders', [
            'name' => 'Selma', 'service' => 'table',
            'items' => [
                ['id' => 'marinara', 'size' => 'large', 'quantity' => 2, 'price' => 1],
                ['id' => 'tiramisu', 'size' => null, 'quantity' => 1],
            ],
        ]);
        self::assertResponseStatusCodeSame(201);
        self::assertSame(2 * (950 + 300) + 600, $this->body()['total']);
        self::assertCount(1, static::getContainer()->get(JsonLineStore::class)->all('orders'));
    }

    public function testUnknownDishIsRefused(): void
    {
        $this->client->jsonRequest('POST', '/api/orders', ['name' => 'Selma', 'service' => 'pickup', 'items' => [['id' => 'nope', 'quantity' => 1]]]);
        self::assertResponseStatusCodeSame(422);
        self::assertArrayHasKey('items', $this->body()['errors']);
        self::assertSame([], static::getContainer()->get(JsonLineStore::class)->all('orders'));
    }

    public function testFormEncodedPostIsRefused(): void
    {
        $this->client->request('POST', '/api/orders', ['name' => 'Selma']);
        self::assertResponseStatusCodeSame(422);
    }

    public function testReservationIsStored(): void
    {
        $day = new \DateTimeImmutable('next saturday');
        $this->client->jsonRequest('POST', '/api/reservations', ['name' => 'Karim', 'guests' => 4, 'date' => $day->format('Y-m-d'), 'time' => '21:00']);
        self::assertResponseStatusCodeSame(201);
        self::assertStringStartsWith('T-', $this->body()['reference']);
    }

    private function body(): array
    {
        return json_decode((string) $this->client->getResponse()->getContent(), true, 16, \JSON_THROW_ON_ERROR);
    }

    private function clean(): void
    {
        // The store is scoped to the environment, so this only ever touches test records.
        foreach (glob(\dirname(__DIR__, 2).'/var/storage/test/*.jsonl') ?: [] as $file) {
            unlink($file);
        }
    }
}
