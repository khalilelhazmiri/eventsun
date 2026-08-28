<?php

namespace App\Tests\Functional;

final class AuthTest extends ApiTestCase
{
    public function testRegisterThenLoginReturnsTokenWithProfile(): void
    {
        $user = $this->request('POST', '/api/register', ['email' => 'Sara@Example.com', 'password' => 'password123', 'fullName' => 'Sara', 'organizer' => true]);
        $this->assertStatus(201);
        self::assertSame('sara@example.com', $user['email']);
        self::assertContains('ROLE_ORGANIZER', $user['roles']);

        $login = $this->request('POST', '/api/login', ['email' => 'sara@example.com', 'password' => 'password123']);
        $this->assertStatus(200);
        $payload = json_decode(base64_decode(strtr(explode('.', $login['token'])[1], '-_', '+/')), true);
        self::assertSame('Sara', $payload['fullName']);
        self::assertContains('ROLE_ORGANIZER', $payload['roles']);
    }

    public function testRegisterValidatesInput(): void
    {
        $body = $this->request('POST', '/api/register', ['email' => 'not-an-email', 'password' => 'short', 'fullName' => '']);
        $this->assertStatus(422);
        self::assertArrayHasKey('[email]', $body['errors']);
        self::assertArrayHasKey('[password]', $body['errors']);
        self::assertArrayHasKey('[fullName]', $body['errors']);
    }

    public function testDuplicateEmailIsRejected(): void
    {
        $this->createUser('taken@example.com');
        $this->request('POST', '/api/register', ['email' => 'taken@example.com', 'password' => 'password123', 'fullName' => 'X']);
        $this->assertStatus(409);
    }

    public function testWrongPasswordIsRejected(): void
    {
        $this->createUser('amine@example.com');
        $this->request('POST', '/api/login', ['email' => 'amine@example.com', 'password' => 'nope']);
        $this->assertStatus(401);
    }

    public function testMeRequiresAuthentication(): void
    {
        $this->request('GET', '/api/me');
        $this->assertStatus(401);

        $me = $this->request('GET', '/api/me', as: $this->createUser('amine@example.com'));
        $this->assertStatus(200);
        self::assertSame('amine@example.com', $me['email']);
    }
}
