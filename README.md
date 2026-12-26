# Service Équipe : clubs de football tunisiens

Projet de Développement avancé (DDD et microservices), ISSAT Sousse.

## Fonctionnalités (version 0.1)
- Créer des équipes par club, catégorie et saison
- Ajouter et retirer des joueurs
- Règles métier : numéro unique (1 à 99), 30 joueurs maximum, un effectif par joueur et par saison

## Organisation
- `equipe-service` (port 8080) : clubs, effectifs et interface web
- `transfert-service` (port 8081) : demande et suivi des transferts
- `docker-compose.yml` : Kafka

## Lancer
Prérequis : Java 17 ou plus, Maven, Docker.

    docker compose up -d
    # puis, chacun dans son terminal, mvn spring-boot:run dans :
    # discovery-server (8761), equipe-service, transfert-service, gateway (8090)
    cd equipe-service
    mvn spring-boot:run

Dans un second terminal :

    cd transfert-service
    mvn spring-boot:run

Ouvrir http://localhost:8090 (Gateway). Eureka : http://localhost:8761

## Structure
- `domain` : agrégat `Equipe`, value object `Membre`, repository
- `application` : cas d'usage
- `api` : REST

## API
| Méthode | Route |
|---|---|
| GET | /api/equipes?saison= |
| POST | /api/equipes |
| POST | /api/equipes/{id}/membres?saison= |
| DELETE | /api/equipes/{id}/membres/{numero} |

## Saga de transfert
Lancer `docker compose up -d`, puis `mvn spring-boot:run` à la racine et dans `transfert-service`.

TransfertDemande, JoueurRetire, JoueurAjoute : TERMINE.
En cas de refus : AjoutRefuse, JoueurReintegre (compensation) : ANNULE.

## Limites actuelles
Pas encore d'Outbox, de réservation du numéro pendant le transfert, de Gateway, d'Eureka, de PostgreSQL ni de tests.
