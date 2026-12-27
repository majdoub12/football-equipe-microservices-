# Feuille d’équipe : clubs de football tunisiens

Application en microservices pour gérer les équipes, leurs effectifs par saison et les transferts de joueurs.
Projet de Développement avancé, ISSAT Sousse, 2026-2027. Réalisé par Wided Majdoub.

## Fonctionnalités
- Créer des équipes par club, catégorie et saison
- Ajouter et retirer des joueurs
- Transférer un joueur, avec compensation en cas d’échec
- Consulter l’historique des transferts

## Lancer l’application
Prérequis : Docker Desktop.

```
docker compose up --build
```

- Application : http://localhost:8090
- Eureka : http://localhost:8761

Des données de démonstration (joueurs fictifs) sont créées au démarrage.
`docker compose down` efface les données.

## Architecture
| Dossier | Rôle | Port |
|---|---|---|
| `discovery-server` | Annuaire des services (Eureka) | 8761 |
| `gateway` | Point d’entrée unique (Spring Cloud Gateway) | 8090 |
| `equipe-service` | Équipes, effectifs et interface compilée | 8080 |
| `transfert-service` | Demande et suivi des transferts | 8081 |
| `front` | Code source React de l’interface | |

Les services communiquent par Kafka. Avant un transfert, `transfert-service` interroge `equipe-service` avec WebClient.
Chaque service métier a sa propre base H2.

## Saga de transfert (chorégraphie)
- Succès : `TransfertDemande` → `JoueurRetire` → `JoueurAjoute` → **TERMINE**
- Ajout refusé : `AjoutRefuse` → `JoueurReintegre` (compensation) → **ANNULE**
- Retrait refusé : `RetraitRefuse` → **ANNULE**

## Règles métier
- Numéro de maillot unique dans un effectif (1 à 99)
- 30 joueurs maximum par effectif
- À l’ajout, un nom ne peut pas figurer dans deux effectifs de la même saison
- Une équipe par club, catégorie et saison
- Transfert entre deux équipes différentes de la même saison

## API
| Méthode | Route |
|---|---|
| GET, POST | `/api/equipes` (GET avec `?saison=`) |
| GET | `/api/equipes/{id}` |
| POST | `/api/equipes/{id}/membres?saison=` |
| DELETE | `/api/equipes/{id}/membres/{numero}` |
| GET, POST | `/api/transferts` |

## Modifier l’interface
Dans `front` : `npm install`, puis `npm run build`. Remplacer le contenu de
`equipe-service/src/main/resources/static` par celui de `dist`, puis relancer Docker.

## Limites actuelles
Pas encore d’authentification, d’Outbox, de réservation du numéro pendant un transfert, de PostgreSQL ni de tests automatisés.