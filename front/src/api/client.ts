import type {
  AddMembreInput,
  CreateEquipeInput,
  CreateTransfertInput,
  Equipe,
  Transfert,
} from '../types/domain';

export class ApiError extends Error {
  status: number;

  constructor(status: number, message: string) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
  }
}

async function parseErrorMessage(response: Response, fallback: string): Promise<string> {
  try {
    const contentType = response.headers.get('content-type') ?? '';
    if (contentType.includes('application/json')) {
      const data = (await response.json()) as { message?: unknown };
      if (typeof data?.message === 'string' && data.message.trim().length > 0) {
        return data.message.trim();
      }
    } else {
      const text = (await response.text()).trim();
      if (text.length > 0 && text.length < 300) {
        return text;
      }
    }
  } catch {
    // ignore body parsing failure and use fallback
  }
  return fallback;
}

async function requestJson<T>(
  url: string,
  init?: RequestInit,
  fallbackError = 'Erreur de communication avec le serveur.'
): Promise<T> {
  const response = await fetch(url, {
    headers: {
      Accept: 'application/json',
      ...(init?.body ? { 'Content-Type': 'application/json' } : {}),
      ...init?.headers,
    },
    ...init,
  });

  if (!response.ok) {
    const message = await parseErrorMessage(response, fallbackError);
    throw new ApiError(response.status, message);
  }

  return (await response.json()) as T;
}

export function fetchEquipes(saison: string, signal?: AbortSignal): Promise<Equipe[]> {
  return requestJson<Equipe[]>(
    `/api/equipes?saison=${encodeURIComponent(saison)}`,
    { method: 'GET', signal },
    'Impossible de charger les équipes.'
  );
}

export function createEquipe(input: CreateEquipeInput): Promise<Equipe> {
  return requestJson<Equipe>(
    '/api/equipes',
    {
      method: 'POST',
      body: JSON.stringify(input),
    },
    'Impossible de créer l’équipe.'
  );
}

export function addMembre(
  equipeId: number,
  saison: string,
  input: AddMembreInput
): Promise<Equipe> {
  return requestJson<Equipe>(
    `/api/equipes/${encodeURIComponent(String(equipeId))}/membres?saison=${encodeURIComponent(saison)}`,
    {
      method: 'POST',
      body: JSON.stringify(input),
    },
    'Impossible d’ajouter le joueur.'
  );
}

export function removeMembre(equipeId: number, numero: number): Promise<Equipe> {
  return requestJson<Equipe>(
    `/api/equipes/${encodeURIComponent(String(equipeId))}/membres/${encodeURIComponent(String(numero))}`,
    { method: 'DELETE' },
    'Impossible de retirer le joueur.'
  );
}

export function fetchTransferts(signal?: AbortSignal): Promise<Transfert[]> {
  return requestJson<Transfert[]>(
    '/api/transferts',
    { method: 'GET', signal },
    'Service de transfert indisponible.'
  );
}

export function createTransfert(input: CreateTransfertInput): Promise<Transfert> {
  return requestJson<Transfert>(
    '/api/transferts',
    {
      method: 'POST',
      body: JSON.stringify(input),
    },
    'Impossible de soumettre le transfert.'
  );
}
