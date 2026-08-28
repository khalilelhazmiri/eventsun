<?php

namespace App\Tests\Functional;

use App\Entity\Event;
use App\Entity\TicketType;
use App\Entity\User;
use Doctrine\ORM\EntityManagerInterface;
use Doctrine\ORM\Tools\SchemaTool;
use Lexik\Bundle\JWTAuthenticationBundle\Services\JWTTokenManagerInterface;
use Symfony\Bundle\FrameworkBundle\KernelBrowser;
use Symfony\Bundle\FrameworkBundle\Test\WebTestCase;

abstract class ApiTestCase extends WebTestCase
{
    protected KernelBrowser $client;
    protected EntityManagerInterface $em;

    protected function setUp(): void
    {
        $this->client = static::createClient();
        $this->em = static::getContainer()->get(EntityManagerInterface::class);

        $tool = new SchemaTool($this->em);
        $metadata = $this->em->getMetadataFactory()->getAllMetadata();
        $tool->dropSchema($metadata);
        $tool->createSchema($metadata);
    }

    protected function createUser(string $email, bool $organizer = false): User
    {
        $user = (new User())
            ->setEmail($email)
            ->setFullName(ucfirst(strstr($email, '@', true)))
            ->setRoles($organizer ? ['ROLE_ORGANIZER'] : [])
            ->setPassword(static::getContainer()->get('security.user_password_hasher')->hashPassword(new User(), 'password123'));
        $this->em->persist($user);
        $this->em->flush();

        return $user;
    }

    protected function createEvent(User $organizer, string $start = '+7 days', int $capacity = 50, int $priceCents = 1500): Event
    {
        $event = (new Event())
            ->setTitle('Sunset Session')
            ->setDescription('Live music by the sea.')
            ->setLocation('Casablanca')
            ->setSlug('sunset-session-'.bin2hex(random_bytes(3)))
            ->setStartDate(new \DateTimeImmutable($start))
            ->setEndDate((new \DateTimeImmutable($start))->modify('+4 hours'))
            ->setOrganizer($organizer);
        $event->addTicketType((new TicketType())->setName('General')->setPriceCents($priceCents)->setQuantity($capacity));
        $this->em->persist($event);
        $this->em->flush();

        return $event;
    }

    protected function token(User $user): string
    {
        return static::getContainer()->get(JWTTokenManagerInterface::class)->create($user);
    }

    /**
     * @param array<string, mixed>|null $body
     *
     * @return array<string, mixed>
     */
    protected function request(string $method, string $uri, ?array $body = null, ?User $as = null, string $contentType = 'application/json'): array
    {
        $server = ['CONTENT_TYPE' => $contentType, 'HTTP_ACCEPT' => 'application/json'];
        if ($as) {
            $server['HTTP_AUTHORIZATION'] = 'Bearer '.$this->token($as);
        }
        $this->client->request($method, $uri, server: $server, content: null === $body ? null : json_encode($body));
        $content = $this->client->getResponse()->getContent();

        return $content ? (json_decode($content, true) ?? []) : [];
    }

    protected function assertStatus(int $expected): void
    {
        self::assertSame($expected, $this->client->getResponse()->getStatusCode(), (string) $this->client->getResponse()->getContent());
    }
}
