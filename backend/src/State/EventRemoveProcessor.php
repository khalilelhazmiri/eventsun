<?php

namespace App\State;

use ApiPlatform\Metadata\Operation;
use ApiPlatform\State\ProcessorInterface;
use App\Entity\Event;
use Symfony\Component\DependencyInjection\Attribute\Autowire;
use Symfony\Component\HttpKernel\Exception\ConflictHttpException;

/**
 * Refuses to delete an event once attendees hold tickets for it.
 *
 * @implements ProcessorInterface<Event, null>
 */
final readonly class EventRemoveProcessor implements ProcessorInterface
{
    public function __construct(
        #[Autowire(service: 'api_platform.doctrine.orm.state.remove_processor')]
        private ProcessorInterface $removeProcessor,
    ) {
    }

    public function process(mixed $data, Operation $operation, array $uriVariables = [], array $context = []): mixed
    {
        \assert($data instanceof Event);

        if ($data->getTicketsSold() > 0) {
            throw new ConflictHttpException('This event already has ticket holders and cannot be deleted.');
        }

        return $this->removeProcessor->process($data, $operation, $uriVariables, $context);
    }
}
