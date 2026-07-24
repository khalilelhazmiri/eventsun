<?php

declare(strict_types=1);

namespace DoctrineMigrations;

use Doctrine\DBAL\Schema\Schema;
use Doctrine\Migrations\AbstractMigration;

/**
 * Auto-generated Migration: Please modify to your needs!
 */
final class Version20261206135418 extends AbstractMigration
{
    public function getDescription(): string
    {
        return 'Add tickets, organizer ownership, cents pricing and capacity tracking';
    }

    public function up(Schema $schema): void
    {
        // Tickets issued to attendees, each with a unique QR code.
        $this->addSql('CREATE TABLE ticket (id INT AUTO_INCREMENT NOT NULL, ticket_type_id INT NOT NULL, owner_id INT NOT NULL, code VARCHAR(64) NOT NULL, status VARCHAR(20) NOT NULL, purchased_at DATETIME NOT NULL COMMENT \'(DC2Type:datetime_immutable)\', checked_in_at DATETIME DEFAULT NULL COMMENT \'(DC2Type:datetime_immutable)\', UNIQUE INDEX UNIQ_TICKET_CODE (code), INDEX IDX_97A0ADA3C980D5C1 (ticket_type_id), INDEX IDX_97A0ADA37E3C61F9 (owner_id), PRIMARY KEY(id)) DEFAULT CHARACTER SET utf8mb4 COLLATE `utf8mb4_unicode_ci` ENGINE = InnoDB');
        $this->addSql('ALTER TABLE ticket ADD CONSTRAINT FK_97A0ADA3C980D5C1 FOREIGN KEY (ticket_type_id) REFERENCES ticket_type (id) ON DELETE CASCADE');
        $this->addSql('ALTER TABLE ticket ADD CONSTRAINT FK_97A0ADA37E3C61F9 FOREIGN KEY (owner_id) REFERENCES user (id) ON DELETE CASCADE');

        // Users: display name + creation date, backfilled for existing rows.
        $this->addSql('ALTER TABLE user ADD full_name VARCHAR(120) DEFAULT NULL, ADD created_at DATETIME DEFAULT NULL COMMENT \'(DC2Type:datetime_immutable)\'');
        $this->addSql('UPDATE user SET full_name = SUBSTRING_INDEX(email, \'@\', 1), created_at = NOW()');
        $this->addSql('ALTER TABLE user CHANGE full_name full_name VARCHAR(120) NOT NULL, CHANGE created_at created_at DATETIME NOT NULL COMMENT \'(DC2Type:datetime_immutable)\'');

        // Events now always belong to an organizer; orphans cannot be managed by anyone.
        $this->addSql('DELETE tt FROM ticket_type tt INNER JOIN event e ON tt.event_id = e.id WHERE e.organizer_id IS NULL');
        $this->addSql('DELETE FROM event WHERE organizer_id IS NULL');
        $this->addSql('ALTER TABLE event ADD created_at DATETIME DEFAULT NULL COMMENT \'(DC2Type:datetime_immutable)\'');
        $this->addSql('UPDATE event SET created_at = NOW(), slug = CONCAT(slug, \'-\', id)');
        $this->addSql('ALTER TABLE event CHANGE created_at created_at DATETIME NOT NULL COMMENT \'(DC2Type:datetime_immutable)\', CHANGE organizer_id organizer_id INT NOT NULL, CHANGE start_date start_date DATETIME NOT NULL COMMENT \'(DC2Type:datetime_immutable)\', CHANGE end_date end_date DATETIME NOT NULL COMMENT \'(DC2Type:datetime_immutable)\'');
        $this->addSql('CREATE UNIQUE INDEX UNIQ_EVENT_SLUG ON event (slug)');

        // Ticket types: float price -> integer cents, plus a sold counter for capacity checks.
        $this->addSql('DELETE FROM ticket_type WHERE event_id IS NULL');
        $this->addSql('ALTER TABLE ticket_type DROP FOREIGN KEY FK_BE05421171F7E88B');
        $this->addSql('ALTER TABLE ticket_type ADD price_cents INT NOT NULL DEFAULT 0, ADD sold INT DEFAULT 0 NOT NULL, CHANGE event_id event_id INT NOT NULL');
        $this->addSql('UPDATE ticket_type SET price_cents = ROUND(price * 100)');
        $this->addSql('ALTER TABLE ticket_type DROP price, ALTER price_cents DROP DEFAULT');
        $this->addSql('ALTER TABLE ticket_type ADD CONSTRAINT FK_BE05421171F7E88B FOREIGN KEY (event_id) REFERENCES event (id) ON DELETE CASCADE');
    }

    public function down(Schema $schema): void
    {
        // this down() migration is auto-generated, please modify it to your needs
        $this->addSql('ALTER TABLE ticket DROP FOREIGN KEY FK_97A0ADA3C980D5C1');
        $this->addSql('ALTER TABLE ticket DROP FOREIGN KEY FK_97A0ADA37E3C61F9');
        $this->addSql('DROP TABLE ticket');
        $this->addSql('DROP INDEX UNIQ_EVENT_SLUG ON event');
        $this->addSql('ALTER TABLE event DROP created_at, CHANGE organizer_id organizer_id INT DEFAULT NULL, CHANGE start_date start_date DATETIME NOT NULL, CHANGE end_date end_date DATETIME NOT NULL');
        $this->addSql('ALTER TABLE user DROP full_name, DROP created_at');
        $this->addSql('ALTER TABLE ticket_type DROP FOREIGN KEY FK_BE05421171F7E88B');
        $this->addSql('ALTER TABLE ticket_type ADD price DOUBLE PRECISION DEFAULT 0 NOT NULL, DROP price_cents, DROP sold, CHANGE event_id event_id INT DEFAULT NULL');
        $this->addSql('ALTER TABLE ticket_type ADD CONSTRAINT FK_BE05421171F7E88B FOREIGN KEY (event_id) REFERENCES event (id) ON UPDATE NO ACTION ON DELETE NO ACTION');
    }
}
