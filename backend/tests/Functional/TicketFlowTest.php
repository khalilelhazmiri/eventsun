<?php

namespace App\Tests\Functional;

final class TicketFlowTest extends ApiTestCase
{
    public function testBookingIssuesUniqueTicketsAndTracksCapacity(): void
    {
        $event = $this->createEvent($this->createUser('org@example.com', true), capacity: 3);
        $typeId = $event->getTicketTypes()->first()->getId();
        $fan = $this->createUser('fan@example.com');

        $body = $this->request('POST', "/api/ticket_types/$typeId/book", ['quantity' => 2], $fan);
        $this->assertStatus(201);
        self::assertCount(2, $body['tickets']);
        self::assertNotSame($body['tickets'][0]['code'], $body['tickets'][1]['code']);
        self::assertMatchesRegularExpression('/^[a-f0-9]{32}$/', $body['tickets'][0]['code']);

        $body = $this->request('POST', "/api/ticket_types/$typeId/book", ['quantity' => 2], $fan);
        $this->assertStatus(409);
        self::assertSame(1, $body['remaining']);

        $this->request('POST', "/api/ticket_types/$typeId/book", ['quantity' => 1], $fan);
        $this->assertStatus(201);
        $body = $this->request('POST', "/api/ticket_types/$typeId/book", ['quantity' => 1], $fan);
        self::assertSame('Sold out.', $body['message']);

        $mine = $this->request('GET', '/api/me/tickets', as: $fan);
        self::assertCount(3, $mine);
        self::assertSame('Sunset Session', $mine[0]['event']['title']);
    }

    public function testBookingRequiresAuthenticationAndValidQuantity(): void
    {
        $event = $this->createEvent($this->createUser('org@example.com', true));
        $typeId = $event->getTicketTypes()->first()->getId();

        $this->request('POST', "/api/ticket_types/$typeId/book", ['quantity' => 1]);
        $this->assertStatus(401);

        $this->request('POST', "/api/ticket_types/$typeId/book", ['quantity' => 11], $this->createUser('fan@example.com'));
        $this->assertStatus(422);
    }

    public function testCannotBookPastEvents(): void
    {
        $event = $this->createEvent($this->createUser('org@example.com', true), start: '-2 days');
        $typeId = $event->getTicketTypes()->first()->getId();

        $this->request('POST', "/api/ticket_types/$typeId/book", ['quantity' => 1], $this->createUser('fan@example.com'));
        $this->assertStatus(409);
    }

    public function testTicketsAreOnlyVisibleToHolderAndOrganizer(): void
    {
        $event = $this->createEvent($this->createUser('org@example.com', true));
        $typeId = $event->getTicketTypes()->first()->getId();
        $fan = $this->createUser('fan@example.com');
        $code = $this->request('POST', "/api/ticket_types/$typeId/book", ['quantity' => 1], $fan)['tickets'][0]['code'];

        $this->request('GET', "/api/tickets/$code", as: $fan);
        $this->assertStatus(200);
        $this->request('GET', "/api/tickets/$code", as: $event->getOrganizer());
        $this->assertStatus(200);
        $this->request('GET', "/api/tickets/$code", as: $this->createUser('stranger@example.com'));
        $this->assertStatus(404);
    }

    public function testCheckInAcceptsATicketExactlyOnce(): void
    {
        $event = $this->createEvent($this->createUser('org@example.com', true));
        $typeId = $event->getTicketTypes()->first()->getId();
        $code = $this->request('POST', "/api/ticket_types/$typeId/book", ['quantity' => 1], $this->createUser('fan@example.com'))['tickets'][0]['code'];
        $url = '/api/organizer/events/'.$event->getId().'/check-in';

        $first = $this->request('POST', $url, ['code' => $code], $event->getOrganizer());
        $this->assertStatus(200);
        self::assertSame('checked_in', $first['result']);
        self::assertSame('Fan', $first['ticket']['holder']['name']);

        $second = $this->request('POST', $url, ['code' => $code], $event->getOrganizer());
        $this->assertStatus(409);
        self::assertSame('already_checked_in', $second['result']);
        self::assertNotNull($second['ticket']['checkedInAt']);

        $stats = $this->request('GET', '/api/organizer/events/'.$event->getId().'/attendees', as: $event->getOrganizer())['stats'];
        self::assertSame(['sold' => 1, 'checkedIn' => 1, 'revenueCents' => 1500], $stats);
    }

    public function testCheckInRejectsUnknownAndForeignTickets(): void
    {
        $organizer = $this->createUser('org@example.com', true);
        $eventA = $this->createEvent($organizer);
        $eventB = $this->createEvent($organizer);
        $code = $this->request('POST', '/api/ticket_types/'.$eventB->getTicketTypes()->first()->getId().'/book', ['quantity' => 1], $this->createUser('fan@example.com'))['tickets'][0]['code'];
        $url = '/api/organizer/events/'.$eventA->getId().'/check-in';

        $this->request('POST', $url, ['code' => str_repeat('0', 32)], $organizer);
        $this->assertStatus(404);
        $body = $this->request('POST', $url, ['code' => $code], $organizer);
        $this->assertStatus(422);
        self::assertSame('wrong_event', $body['result']);
    }

    public function testOnlyTheEventOrganizerCanCheckIn(): void
    {
        $event = $this->createEvent($this->createUser('org@example.com', true));
        $url = '/api/organizer/events/'.$event->getId().'/check-in';

        $this->request('POST', $url, ['code' => str_repeat('a', 32)], $this->createUser('fan@example.com'));
        $this->assertStatus(403);
        $this->request('POST', $url, ['code' => str_repeat('a', 32)], $this->createUser('rival@example.com', true));
        $this->assertStatus(404);
    }

    public function testOrganizerDashboardTotals(): void
    {
        $organizer = $this->createUser('org@example.com', true);
        $event = $this->createEvent($organizer, priceCents: 2000);
        $this->request('POST', '/api/ticket_types/'.$event->getTicketTypes()->first()->getId().'/book', ['quantity' => 3], $this->createUser('fan@example.com'));

        $body = $this->request('GET', '/api/organizer/events', as: $organizer);
        $this->assertStatus(200);
        self::assertSame(['events' => 1, 'sold' => 3, 'checkedIn' => 0, 'revenueCents' => 6000], $body['totals']);
        self::assertSame(50, $body['events'][0]['capacity']);
    }
}
