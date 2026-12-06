# Backlog — A'Space Business Marketplace

Depuis le 2026-12-06, il n'y a plus de portes Day 1/2/3 : décision du propriétaire, Day 1 fermé. Le travail suit cette liste, par ordre de valeur. Une ligne se ferme quand elle est faite, sans cérémonie.

## Clients
1. **Marketplace** (client 1, ENT-001) : elle s'exploite elle-même et paie ses outils.
2. **The OMK Office** (client 2) : contrat 001 signé le 2026-08-24.
3. **Liberty Ride** (client 3).

## À faire
| # | Sujet | Note |
|---|---|---|
| 1 | Sauvegarde quotidienne + test de restauration | Script prêt sur le PC du propriétaire (`Aspace-Ops\marketplace\day1-close.ps1`) ; reste à saisir une fois le mot de passe de la base |
| 2 | Compte de test `day1-tenant-a` sans connexion utilisable | Le même script le réinitialise ; mot de passe gardé chiffré sur le PC |
| 3 | Mettre OMK en service sur la plateforme | Client 2 |
| 4 | Installer Liberty Ride comme organisation | Client 3 |
| 5 | Anomalies d'interface | Barre latérale Tenant, écart projection/structure, persona « AK » codée en dur, ResizeObserver, panneau Cerritos |
| 6 | E-mail : SMTP, confirmation, mot de passe oublié | Avant toute ouverture publique |
| 7 | OAuth : remplacer le secret Vault à la reconnexion ; jeton dédié `ADAPTER_WORKER_TOKEN` pour le worker | Suivis de la revue sécurité du 2026-12-04 |
| 8 | Premier adaptateur réel (Google Drive) | |
| 9 | Paiements (Stripe) et journal comptable réel | |
| 10 | Protection contre les mots de passe divulgués | Demande le plan Supabase Pro |
