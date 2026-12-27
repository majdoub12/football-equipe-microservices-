import type { Categorie, Equipe, Membre, Poste } from '../types/domain';

export const STADIUM_HERO_URL = '/src/assets/images/stadium_dusk_hero_1798300820949.jpg';
export const JERSEY_DETAIL_URL = '/src/assets/images/jersey_editorial_detail_1798300821069.jpg';

export const POSTES: Poste[] = ['Gardien', 'Défenseur', 'Milieu', 'Attaquant'];
export const CATEGORIES: Categorie[] = ['Seniors', 'Juniors', 'Cadets'];
export const SAISONS = ['2026-2027', '2025-2026', '2024-2025'];
export const MAX_EFFECTIF = 30;

const CLUB_PALETTE = ['#0D4A2B', '#B91C1C', '#A16207', '#1E3A8A', '#1F2937', '#0F766E'];

export function deriveClubCode(clubName: string): string {
  const cleaned = clubName
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim();
  const words = cleaned.split(/\s+/).filter(Boolean);
  if (words.length === 0) return 'CLB';
  if (words.length === 1) return words[0].slice(0, 3).toUpperCase();
  const initials = words
    .filter((w) => !['de', 'du', 'des', 'la', 'le', 'et', 'd', 'l'].includes(w.toLowerCase()))
    .map((w) => w[0])
    .join('');
  return (initials || words.map((w) => w[0]).join('')).slice(0, 3).toUpperCase();
}

export function deriveClubColor(clubName: string): string {
  let hash = 0;
  for (let i = 0; i < clubName.length; i += 1) {
    hash = (hash * 31 + clubName.charCodeAt(i)) | 0;
  }
  return CLUB_PALETTE[Math.abs(hash) % CLUB_PALETTE.length];
}

export function sortMembresByPoste(membres: Membre[]): Membre[] {
  const order: Record<Poste, number> = {
    Gardien: 0,
    Défenseur: 1,
    Milieu: 2,
    Attaquant: 3,
  };
  return [...membres].sort((a, b) => {
    const pDiff = order[a.poste] - order[b.poste];
    if (pDiff !== 0) return pDiff;
    return a.numero - b.numero;
  });
}

export function countByPoste(membres: Membre[]): Record<Poste, number> {
  return membres.reduce<Record<Poste, number>>(
    (acc, m) => {
      acc[m.poste] += 1;
      return acc;
    },
    { Gardien: 0, Défenseur: 0, Milieu: 0, Attaquant: 0 }
  );
}

export function findFreeJerseyNumber(equipe: Equipe, preferred?: number): number {
  const taken = new Set(equipe.membres.map((m) => m.numero));
  if (preferred && preferred >= 1 && preferred <= 99 && !taken.has(preferred)) {
    return preferred;
  }
  for (let n = 1; n <= 99; n += 1) {
    if (!taken.has(n)) return n;
  }
  return 99;
}

export function formatTransferDate(iso: string | null | undefined): string {
  if (!iso) return '—';
  const parsed = new Date(iso);
  if (Number.isNaN(parsed.getTime())) return '—';
  return parsed.toLocaleDateString('fr-FR', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}
