<?php

namespace App\DataFixtures;

use App\Entity\Event;
use App\Entity\Ticket;
use App\Entity\TicketType;
use App\Entity\User;
use Doctrine\Bundle\FixturesBundle\Fixture;
use Doctrine\Persistence\ObjectManager;
use Symfony\Component\PasswordHasher\Hasher\UserPasswordHasherInterface;

/**
 * Demo data: log in as organizer@eventsun.test or attendee@eventsun.test
 * (password: password123).
 */
final class AppFixtures extends Fixture
{
    private const EVENTS = [
        ['Sunset Jazz on the Corniche', 'Casablanca, Ain Diab', '+5 days 19:00', 3, "An open-air evening of jazz as the sun drops into the Atlantic.\nFood trucks and a sea breeze included.", [['Standard', 2500, 200], ['Front row', 6000, 30]]],
        ['Atlas Tech Summit', 'Marrakech, Palais des Congrès', '+18 days 09:00', 9, 'Two tracks of talks on web, cloud and AI, followed by a founders mixer.', [['Early bird', 4900, 100], ['Regular', 7900, 300], ['Student', 0, 50]]],
        ['Symfony & React Meetup', 'Rabat, Technopark', '+9 days 18:30', 3, 'Lightning talks about API Platform, React 19 and shipping full-stack apps. Pizza provided.', [['Free entry', 0, 80]]],
        ['Medina Night Market', 'Fès, Bab Boujloud', '+30 days 20:00', 5, 'Artisans, street food and live gnawa music in the heart of the old medina.', [['Entry', 1000, 500]]],
        ['Surf & Yoga Weekend', 'Taghazout', '+45 days 08:00', 48, 'Morning yoga, afternoon surf lessons, evening bonfires.', [['Weekend pass', 15000, 40]]],
        ['Spring Photography Walk', 'Chefchaouen', '-20 days 10:00', 4, 'A guided walk through the blue streets for photographers of every level.', [['Walk', 1500, 25]]],
    ];

    public function __construct(private readonly UserPasswordHasherInterface $hasher)
    {
    }

    public function load(ObjectManager $manager): void
    {
        $organizer = $this->user('organizer@eventsun.test', 'Yasmine Organizer', ['ROLE_ORGANIZER']);
        $attendee = $this->user('attendee@eventsun.test', 'Adam Attendee', []);
        $manager->persist($organizer);
        $manager->persist($attendee);

        foreach (self::EVENTS as $i => [$title, $location, $start, $hours, $description, $types]) {
            $startDate = new \DateTimeImmutable($start);
            $event = (new Event())
                ->setTitle($title)
                ->setDescription($description)
                ->setLocation($location)
                ->setSlug(strtolower(trim((string) preg_replace('/[^a-z0-9]+/i', '-', $title), '-')).'-'.($i + 1))
                ->setStartDate($startDate)
                ->setEndDate($startDate->modify("+$hours hours"))
                ->setOrganizer($organizer);

            foreach ($types as [$name, $price, $quantity]) {
                $event->addTicketType((new TicketType())->setName($name)->setPriceCents($price)->setQuantity($quantity));
            }
            $manager->persist($event);

            // Give the attendee a couple of tickets so "My tickets" isn't empty.
            if ($i < 2 || $i === 5) {
                $type = $event->getTicketTypes()->first();
                $type->recordSale(1);
                $manager->persist(new Ticket($type, $attendee));
            }
        }

        $manager->flush();
    }

    /**
     * @param list<string> $roles
     */
    private function user(string $email, string $name, array $roles): User
    {
        $user = (new User())->setEmail($email)->setFullName($name)->setRoles($roles);

        return $user->setPassword($this->hasher->hashPassword($user, 'password123'));
    }
}
