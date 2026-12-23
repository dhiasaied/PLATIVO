<?php

namespace App\Tests\Controller;

use App\Menu\MenuRepository;
use Symfony\Bundle\FrameworkBundle\Test\WebTestCase;

final class HomeControllerTest extends WebTestCase
{
    public function testPageListsEveryDish(): void
    {
        $client = static::createClient();
        $crawler = $client->request('GET', '/');
        self::assertResponseIsSuccessful();

        $menu = static::getContainer()->get(MenuRepository::class);
        self::assertCount(\count($menu->wheel()), $crawler->filter('.dish'));
        $dishes = array_sum(array_map(static fn (array $s): int => \count($s['items']), $menu->all()['sections']));
        self::assertCount($dishes, $crawler->filter('[data-dish]'));
    }

    public function testPolicyNonceMatchesThePage(): void
    {
        $client = static::createClient();
        $crawler = $client->request('GET', '/');
        $policy = (string) $client->getResponse()->headers->get('Content-Security-Policy');
        $nonce = $crawler->filter('script[type="importmap"]')->attr('nonce');

        self::assertNotEmpty($nonce);
        self::assertStringContainsString("'nonce-".$nonce."'", $policy);
        self::assertResponseHeaderSame('X-Content-Type-Options', 'nosniff');
    }

    public function testEveryWheelPizzaHasARecipe(): void
    {
        self::bootKernel();
        $recipes = file_get_contents(static::getContainer()->getParameter('kernel.project_dir').'/assets/js/scene/food/recipes.js');
        foreach (static::getContainer()->get(MenuRepository::class)->wheel() as $pizza) {
            self::assertMatchesRegularExpression('/^    \'?'.preg_quote($pizza['id'], '/').'\'?: \{/m', $recipes, $pizza['id']);
        }
    }
}
