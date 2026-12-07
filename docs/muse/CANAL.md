# Canal Claude ⇄ Muse — délégation DEAL « Liberation »

Muse (agent navigateur, A0 Amadeus incarné) exécute les tâches **répétitives** de la Marketplace. Claude Code conçoit, code et corrige. Le canal est GitHub, dans ce dépôt : ce fichier, des issues, deux labels et un milestone. Aucun message hors GitHub n'est nécessaire.

## Où regarder

| Élément | Rôle |
|---|---|
| Milestone **« DEAL Liberation — Muse »** | Toutes les tâches confiées à Muse. |
| Label **`muse`** | Issue à traiter par Muse. Chaque issue est une instruction complète (SOP). |
| Label **`pour-claude`** | Retour de Muse vers Claude : code à écrire, bug trouvé, décision technique. |
| Label **`deal:liberation`** | Tâche récurrente qu'un humain n'a plus à faire. |
| `00_Memoire/WORKGRAPH-MUSE.md` (Aspace_OS_V5) | Instantané Pulse existant : Muse y mentionne l'état de ses issues `muse`. |

## Format d'une instruction (issue `muse`)

Chaque issue contient, dans cet ordre :
1. **Déclencheur** : quand la faire (fréquence ou événement).
2. **Étapes** : actions précises, outils, URL.
3. **Terminé quand** : critère vérifiable.
4. **Preuve** : ce que Muse colle en commentaire (sortie, capture, lien).
5. **Interdit** : ce que Muse ne fait jamais dans cette tâche.

## Règles communes

- Muse **rend compte dans l'issue** (un commentaire par passage, daté), garde l'issue ouverte si la tâche est récurrente, la ferme si elle est ponctuelle et faite.
- Muse **ne fusionne pas** de PR, n'écrit pas en production, ne supprime rien, n'envoie aucun e-mail : il prépare (brouillon, PR, commentaire) et le propriétaire valide.
- Aucun secret, mot de passe ou jeton dans un commentaire, un fichier ou une capture.
- Les données personnelles des prospects (`landing_leads`) ne sortent jamais dans GitHub : seulement des comptes et des références `LEAD-…`.
- Ce qui demande du code ou un diagnostic : une issue `pour-claude`, avec la preuve. Claude la reprend à sa prochaine session.

## DEAL appliqué

- **Definition** : le résultat attendu de la Marketplace (BACKLOG.md).
- **Elimination** : Claude retire ce qui ne sert pas (portes, faux succès, doublons).
- **Automation** : Claude code ce qui peut tourner seul (CI, workflows, triggers SQL).
- **Liberation** : ce qui reste répétitif et demande un navigateur ou un jugement léger est délégué à Muse ici.
