<?php

namespace App\State;

use ApiPlatform\Metadata\Operation;
use ApiPlatform\Metadata\Post;
use ApiPlatform\State\ProcessorInterface;
use App\Entity\Event;
use App\Entity\User;
use Symfony\Bundle\SecurityBundle\Security;
use Symfony\Component\DependencyInjection\Attribute\Autowire;
use Symfony\Component\String\Slugger\SluggerInterface;

/**
 * Assigns the authenticated organizer and a unique slug before persisting.
 *
 * @implements ProcessorInterface<Event, Event>
 */
final readonly class EventProcessor implements ProcessorInterface
{
    public function __construct(
        #[Autowire(service: 'api_platform.doctrine.orm.state.persist_processor')]
        private ProcessorInterface $persistProcessor,
        private Security $security,
        private SluggerInterface $slugger,
    ) {
    }

    public function process(mixed $data, Operation $operation, array $uriVariables = [], array $context = []): Event
    {
        \assert($data instanceof Event);

        if ($operation instanceof Post) {
            $user = $this->security->getUser();
            \assert($user instanceof User);
            $data->setOrganizer($user);
            $data->setSlug($this->slugger->slug((string) $data->getTitle())->lower()->truncate(60, '', false)->toString().'-'.bin2hex(random_bytes(3)));
        }

        return $this->persistProcessor->process($data, $operation, $uriVariables, $context);
    }
}
