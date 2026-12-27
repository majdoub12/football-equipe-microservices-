export type Poste = 'Gardien' | 'Défenseur' | 'Milieu' | 'Attaquant';

export type Categorie = 'Seniors' | 'Juniors' | 'Cadets';

export type StatutTransfert = 'EN_ATTENTE' | 'TERMINE' | 'ANNULE';

export interface Membre {
  nom: string;
  poste: Poste;
  numero: number;
}

export interface Equipe {
  id: number;
  club: string;
  categorie: Categorie;
  saison: string;
  membres: Membre[];
}

export interface Transfert {
  id: string;
  source: number;
  destination: number;
  numero: number;
  nouveauNumero: number;
  joueur: string | null;
  poste: Poste | null;
  date: string | null;
  statut: StatutTransfert;
  motif: string | null;
}

export interface CreateEquipeInput {
  club: string;
  categorie: Categorie;
  saison: string;
}

export interface AddMembreInput {
  nom: string;
  poste: Poste;
  numero: number;
}

export interface CreateTransfertInput {
  source: number;
  destination: number;
  numero: number;
  nouveauNumero: number;
}

export type ActiveTab = 'effectifs' | 'transferts';

export interface ToastMessage {
  id: string;
  tone: 'success' | 'error' | 'info' | 'warning';
  title: string;
  description?: string;
}
