<?php

namespace App\Tests\Functional;

final class EventApiTest extends ApiTestCase
{
    private const LD = 'application/ld+json';
    private const MERGE = 'application/merge-patch+json';

    public function testEventsArePubliclyListed(): void
    {
        $this->createEvent($this->createUser('org@example.com', true));

        $this->client->request('GET', '/api/events', server: ['HTTP_ACCEPT' => self::LD]);
        $this->assertStatus(200);
        $body = json_decode($this->client->getResponse()->getContent(), true);
        self::assertSame(1, $body['totalItems']);
        self::assertSame('Org', $body['member'][0]['organizerName']);
        self::assertSame(50, $body['member'][0]['ticketTypes'][0]['remaining']);
    }

    public function testOnlyOrganizersCanCreateEvents(): void
    {
        $payload = ['title' => 'Jazz Night', 'description' => 'Smooth.', 'location' => 'Rabat', 'startDate' => '2030-05-01T20:00:00+00:00', 'endDate' => '2030-05-01T23:00:00+00:00'];

        $this->request('POST', '/api/events', $payload, $this->createUser('fan@example.com'), self::LD);
        $this->assertStatus(403);

        $organizer = $this->createUser('org@example.com', true);
        $event = $this->request('POST', '/api/events', $payload, $organizer, self::LD);
        $this->assertStatus(201);
        self::assertStringStartsWith('jazz-night-', $event['slug']);
        self::assertSame($organizer->getId(), $event['organizerId']);
    }

    public function testDatesRoundTripAsTheSameInstant(): void
    {
        $organizer = $this->createUser('org@example.com', true);
        $created = $this->request('POST', '/api/events', ['title' => 'T', 'description' => 'D', 'location' => 'L', 'startDate' => '2030-05-01T20:00:00+02:00', 'endDate' => '2030-05-01T23:00:00+02:00'], $organizer, self::LD);
        $this->em->clear();

        $read = $this->request('GET', '/api/events/'.$created['id']);
        self::assertEquals(new \DateTimeImmutable('2030-05-01T18:00:00Z'), new \DateTimeImmutable($read['startDate']));
    }

    public function testEventMustEndAfterItStarts(): void
    {
        $this->request('POST', '/api/events', ['title' => 'T', 'description' => 'D', 'location' => 'L', 'startDate' => '2030-05-01T20:00:00+00:00', 'endDate' => '2030-05-01T19:00:00+00:00'], $this->createUser('org@example.com', true), self::LD);
        $this->assertStatus(422);
    }

    public function testOrganizersCanOnlyEditTheirOwnEvents(): void
    {
        $event = $this->createEvent($this->createUser('owner@example.com', true));

        $this->request('PATCH', '/api/events/'.$event->getId(), ['title' => 'Hijacked'], $this->createUser('rival@example.com', true), self::MERGE);
        $this->assertStatus(403);

        $body = $this->request('PATCH', '/api/events/'.$event->getId(), ['title' => 'Renamed'], $event->getOrganizer(), self::MERGE);
        $this->assertStatus(200);
        self::assertSame('Renamed', $body['title']);
    }

    public function testTicketTypesCanOnlyBeAddedToOwnEvents(): void
    {
        $event = $this->createEvent($this->createUser('owner@example.com', true));
        $payload = ['name' => 'VIP', 'priceCents' => 5000, 'quantity' => 20, 'event' => '/api/events/'.$event->getId()];

        $this->request('POST', '/api/ticket_types', $payload, $this->createUser('rival@example.com', true), self::LD);
        $this->assertStatus(403);

        $type = $this->request('POST', '/api/ticket_types', $payload, $event->getOrganizer(), self::LD);
        $this->assertStatus(201);
        self::assertSame(20, $type['remaining']);
    }

    public function testCannotDeleteEventOrTicketTypeWithSoldTickets(): void
    {
        $event = $this->createEvent($this->createUser('owner@example.com', true));
        $typeId = $event->getTicketTypes()->first()->getId();
        $this->request('POST', "/api/ticket_types/$typeId/book", ['quantity' => 1], $this->createUser('fan@example.com'));
        $this->assertStatus(201);

        $this->request('DELETE', "/api/ticket_types/$typeId", as: $event->getOrganizer());
        $this->assertStatus(409);
        $this->request('DELETE', '/api/events/'.$event->getId(), as: $event->getOrganizer());
        $this->assertStatus(409);
    }

    public function testCapacityCannotDropBelowSoldTickets(): void
    {
        $event = $this->createEvent($this->createUser('owner@example.com', true), capacity: 5);
        $typeId = $event->getTicketTypes()->first()->getId();
        $this->request('POST', "/api/ticket_types/$typeId/book", ['quantity' => 3], $this->createUser('fan@example.com'));

        $this->request('PATCH', "/api/ticket_types/$typeId", ['quantity' => 2], $event->getOrganizer(), self::MERGE);
        $this->assertStatus(422);
    }
}
