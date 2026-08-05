<?php

namespace App\Controller;

use App\Entity\User;
use App\Repository\UserRepository;
use Doctrine\ORM\EntityManagerInterface;
use Symfony\Component\HttpFoundation\JsonResponse;
use Symfony\Component\HttpFoundation\Request;
use Symfony\Component\HttpFoundation\Response;
use Symfony\Component\PasswordHasher\Hasher\UserPasswordHasherInterface;
use Symfony\Component\Routing\Attribute\Route;
use Symfony\Component\Security\Http\Attribute\CurrentUser;
use Symfony\Component\Validator\Constraints as Assert;
use Symfony\Component\Validator\Validator\ValidatorInterface;

final class AuthController extends ApiController
{
    #[Route('/api/register', name: 'user_register', methods: ['POST'])]
    public function register(
        Request $request,
        UserRepository $users,
        EntityManagerInterface $em,
        UserPasswordHasherInterface $passwordHasher,
        ValidatorInterface $validator,
    ): JsonResponse {
        $data = $this->payload($request);
        $input = [
            'email' => mb_strtolower(trim((string) ($data['email'] ?? ''))),
            'password' => (string) ($data['password'] ?? ''),
            'fullName' => trim((string) ($data['fullName'] ?? '')),
        ];

        $violations = $validator->validate($input, new Assert\Collection([
            'email' => [new Assert\NotBlank(), new Assert\Email(), new Assert\Length(max: 180)],
            'password' => [new Assert\NotBlank(), new Assert\Length(min: 8, max: 4096, minMessage: 'Use at least {{ limit }} characters.')],
            'fullName' => [new Assert\NotBlank(), new Assert\Length(max: 120)],
        ]));
        if (\count($violations) > 0) {
            return $this->violations($violations);
        }

        if ($users->findOneBy(['email' => $input['email']])) {
            return $this->error('An account with this email already exists.', Response::HTTP_CONFLICT);
        }

        $user = (new User())
            ->setEmail($input['email'])
            ->setFullName($input['fullName'])
            ->setRoles(!empty($data['organizer']) ? ['ROLE_ORGANIZER'] : []);
        $user->setPassword($passwordHasher->hashPassword($user, $input['password']));

        $em->persist($user);
        $em->flush();

        return $this->json($user->toArray(), Response::HTTP_CREATED);
    }

    #[Route('/api/me', name: 'user_me', methods: ['GET'])]
    public function me(#[CurrentUser] User $user): JsonResponse
    {
        return $this->json($user->toArray());
    }
}
