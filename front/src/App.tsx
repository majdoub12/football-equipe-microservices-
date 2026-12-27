import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeftRight,
  Calendar,
  CheckCircle2,
  Menu,
  X,
} from 'lucide-react';
import {
  addMembre,
  ApiError,
  createEquipe,
  createTransfert,
  fetchEquipes,
  fetchTransferts,
  removeMembre,
} from './api/client';
import type {
  ActiveTab,
  Categorie,
  Equipe,
  Membre,
  ToastMessage,
  Transfert,
} from './types/domain';
import { SAISONS } from './utils/domainRules';
import { RosterView } from './components/RosterView';
import { TransfersView } from './components/TransfersView';

const NAV_ITEMS: Array<{ id: ActiveTab; label: string }> = [
  { id: 'effectifs', label: 'Effectifs' },
  { id: 'transferts', label: 'Transferts' },
];

const POLL_INTERVAL_MS = 1500;

export default function App() {
  const [activeTab, setActiveTab] = useState<ActiveTab>('effectifs');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [activeSaison, setActiveSaison] = useState<string>(SAISONS[0]);
  const [equipes, setEquipes] = useState<Equipe[]>([]);
  const [isLoadingEquipes, setIsLoadingEquipes] = useState(true);
  const [equipesError, setEquipesError] = useState<string | null>(null);

  const [transferts, setTransferts] = useState<Transfert[]>([]);
  const [isLoadingTransferts, setIsLoadingTransferts] = useState(true);
  const [isRefreshingTransferts, setIsRefreshingTransferts] = useState(false);
  const [transfertsError, setTransfertsError] = useState<string | null>(null);

  const [selectedEquipeId, setSelectedEquipeId] = useState<number | null>(null);
  const [transferPrefill, setTransferPrefill] = useState<{
    sourceEquipeId: number;
    numero: number;
  } | null>(null);
  const [focusTransferFormToken, setFocusTransferFormToken] = useState(0);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const [pollTrigger, setPollTrigger] = useState(0);

  const activeSaisonRef = useRef(activeSaison);
  activeSaisonRef.current = activeSaison;

  const pushToast = useCallback(
    (tone: ToastMessage['tone'], title: string, description?: string) => {
      const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      setToasts((prev) => [...prev.slice(-2), { id, tone, title, description }]);
      window.setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
      }, 4500);
    },
    []
  );

  const loadEquipes = useCallback(async (saison: string, silent = false) => {
    if (!silent) {
      setIsLoadingEquipes(true);
    }
    try {
      const data = await fetchEquipes(saison);
      if (activeSaisonRef.current === saison) {
        setEquipes(Array.isArray(data) ? data : []);
        setEquipesError(null);
      }
    } catch (err) {
      if (activeSaisonRef.current === saison) {
        const msg =
          err instanceof ApiError
            ? err.message
            : 'Service des équipes indisponible.';
        setEquipesError(msg);
      }
    } finally {
      if (!silent && activeSaisonRef.current === saison) {
        setIsLoadingEquipes(false);
      }
    }
  }, []);

  const loadTransferts = useCallback(async (silent = false) => {
    if (!silent) {
      setIsLoadingTransferts(true);
    }
    try {
      const data = await fetchTransferts();
      setTransferts(Array.isArray(data) ? data : []);
      setTransfertsError(null);
    } catch (err) {
      const msg =
        err instanceof ApiError && err.status !== 503
          ? err.message
          : 'Service de transfert indisponible.';
      setTransfertsError(msg);
    } finally {
      if (!silent) {
        setIsLoadingTransferts(false);
      }
    }
  }, []);

  const handleManualRefreshTransfers = useCallback(async () => {
    setIsRefreshingTransferts(true);
    try {
      await Promise.all([
        loadTransferts(false),
        loadEquipes(activeSaisonRef.current, true),
      ]);
    } finally {
      setIsRefreshingTransferts(false);
    }
  }, [loadTransferts, loadEquipes]);

  useEffect(() => {
    void loadEquipes(activeSaison, false);
  }, [activeSaison, loadEquipes]);

  useEffect(() => {
    void loadTransferts(false);
  }, [loadTransferts]);

  const hasPendingTransfer = useMemo(
    () => transferts.some((t) => t.statut === 'EN_ATTENTE'),
    [transferts]
  );

  const shouldPoll = hasPendingTransfer || pollTrigger > 0;

  useEffect(() => {
    if (!shouldPoll) return;
    let remainingGraceTicks = pollTrigger > 0 ? 4 : 0;

    const timer = window.setInterval(() => {
      void loadTransferts(true);
      void loadEquipes(activeSaisonRef.current, true);
      if (remainingGraceTicks > 0) {
        remainingGraceTicks -= 1;
        if (remainingGraceTicks === 0 && pollTrigger > 0) {
          setPollTrigger(0);
        }
      }
    }, POLL_INTERVAL_MS);

    return () => {
      window.clearInterval(timer);
    };
  }, [shouldPoll, pollTrigger, loadTransferts, loadEquipes]);

  const selectedEquipe = useMemo(
    () => equipes.find((e) => e.id === selectedEquipeId) ?? equipes[0] ?? null,
    [equipes, selectedEquipeId]
  );

  const totalJoueurs = useMemo(
    () => equipes.reduce((sum, eq) => sum + eq.membres.length, 0),
    [equipes]
  );

  const handleCreateEquipe = async (
    club: string,
    categorie: Categorie
  ): Promise<{ ok: boolean; error?: string }> => {
    try {
      const created = await createEquipe({
        club,
        categorie,
        saison: activeSaison,
      });
      setEquipes((prev) => {
        const exists = prev.some((e) => e.id === created.id);
        return exists
          ? prev.map((e) => (e.id === created.id ? created : e))
          : [...prev, created];
      });
      setEquipesError(null);
      setSelectedEquipeId(created.id);
      pushToast('success', 'Équipe créée', `${created.club} (${created.categorie}).`);
      return { ok: true };
    } catch (err) {
      const message =
        err instanceof ApiError
          ? err.message
          : 'Impossible de contacter le service des équipes.';
      return { ok: false, error: message };
    }
  };

  const handleAddMembre = async (
    equipeId: number,
    membre: Membre
  ): Promise<{ ok: boolean; error?: string }> => {
    try {
      const updated = await addMembre(equipeId, activeSaison, membre);
      setEquipes((prev) =>
        prev.map((eq) => (eq.id === updated.id ? updated : eq))
      );
      pushToast(
        'success',
        'Joueur ajouté',
        `N°${membre.numero} ${membre.nom} (${membre.poste}).`
      );
      return { ok: true };
    } catch (err) {
      const message =
        err instanceof ApiError
          ? err.message
          : 'Impossible de contacter le service des équipes.';
      return { ok: false, error: message };
    }
  };

  const handleRemoveMembre = async (
    equipeId: number,
    numero: number
  ): Promise<{ ok: boolean; error?: string }> => {
    try {
      const updated = await removeMembre(equipeId, numero);
      setEquipes((prev) =>
        prev.map((eq) => (eq.id === updated.id ? updated : eq))
      );
      pushToast('info', 'Joueur retiré', `Le numéro ${numero} a été retiré de l’effectif.`);
      return { ok: true };
    } catch (err) {
      const message =
        err instanceof ApiError
          ? err.message
          : 'Impossible de contacter le service des équipes.';
      pushToast('error', 'Retrait impossible', message);
      return { ok: false, error: message };
    }
  };

  const handleOpenNewTransfer = () => {
    setActiveTab('transferts');
    setFocusTransferFormToken((n) => n + 1);
  };

  const handleStartTransferForPlayer = (equipe: Equipe, membre: Membre) => {
    setTransferPrefill({ sourceEquipeId: equipe.id, numero: membre.numero });
    setActiveTab('transferts');
    setFocusTransferFormToken((n) => n + 1);
  };

  const handleSubmitTransfer = async (
    source: number,
    destination: number,
    numero: number,
    nouveauNumero: number
  ): Promise<{ ok: boolean; error?: string }> => {
    try {
      const created = await createTransfert({
        source,
        destination,
        numero,
        nouveauNumero,
      });
      setTransferts((prev) => {
        const filtered = prev.filter((t) => t.id !== created.id);
        return [created, ...filtered];
      });
      setTransfertsError(null);
      setPollTrigger((n) => n + 1);
      pushToast(
        'success',
        'Transfert envoyé',
        `Statut actuel : ${created.statut}.`
      );
      return { ok: true };
    } catch (err) {
      if (err instanceof ApiError) {
        if (err.status === 503) {
          return {
            ok: false,
            error: err.message || 'Service de vérification indisponible.',
          };
        }
        if (err.status === 409) {
          return {
            ok: false,
            error: err.message || 'Transfert invalide.',
          };
        }
        return { ok: false, error: err.message };
      }
      return { ok: false, error: 'Service de transfert indisponible.' };
    }
  };

  const pageHeading: Record<ActiveTab, string> = {
    effectifs: 'Équipes et effectifs',
    transferts: 'Transferts',
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#F4F6F5] text-[#111916]">
      <div className="h-[3px] w-full bg-[#C8102E]" aria-hidden="true" />

      <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-sm border-b border-[#DFE4E1]">
        <div className="max-w-[1320px] mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-8">
          <button
            type="button"
            onClick={() => setActiveTab('effectifs')}
            className="font-display text-lg font-bold tracking-tight text-[#0D4A2B] whitespace-nowrap shrink-0"
          >
            Feuille d’équipe
          </button>

          <nav className="hidden md:flex items-center gap-7" aria-label="Navigation principale">
            {NAV_ITEMS.map((item) => {
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id)}
                  className={`relative py-5 text-sm font-medium transition-colors whitespace-nowrap shrink-0 ${
                    active
                      ? 'text-[#0D4A2B]'
                      : 'text-[#55635D] hover:text-[#111916]'
                  }`}
                >
                  {item.label}
                  {active && (
                    <span
                      className="absolute inset-x-0 bottom-0 h-[2px] bg-[#0D4A2B]"
                      aria-hidden="true"
                    />
                  )}
                </button>
              );
            })}
          </nav>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handleOpenNewTransfer}
              className="hidden sm:inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-semibold bg-[#0D4A2B] text-white hover:bg-[#0A3B22] transition-colors whitespace-nowrap shrink-0"
            >
              <ArrowLeftRight className="w-3.5 h-3.5" />
              Nouveau transfert
            </button>
            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              className="md:hidden p-2 rounded-lg text-[#111916] hover:bg-[#F4F6F5] transition-colors"
              aria-label="Ouvrir le menu"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {mobileMenuOpen && (
          <nav
            className="md:hidden border-t border-[#DFE4E1] bg-white px-4 py-2 space-y-1"
            aria-label="Navigation mobile"
          >
            {NAV_ITEMS.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setActiveTab(item.id);
                  setMobileMenuOpen(false);
                }}
                className={`w-full text-left px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                  activeTab === item.id
                    ? 'bg-[#F1F7F3] text-[#0D4A2B]'
                    : 'text-[#55635D] hover:bg-[#F4F6F5]'
                }`}
              >
                {item.label}
              </button>
            ))}
          </nav>
        )}
      </header>

      <div className="bg-white border-b border-[#DFE4E1]">
        <div className="max-w-[1320px] mx-auto px-4 sm:px-6 lg:px-8 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h1 className="font-display text-2xl font-bold text-[#111916] leading-tight">
              {pageHeading[activeTab]}
            </h1>
            <p className="text-xs text-[#55635D] mt-0.5 tabular-nums">
              {equipes.length} équipe{equipes.length > 1 ? 's' : ''} · {totalJoueurs} joueur{totalJoueurs > 1 ? 's' : ''} · {transferts.length} transfert{transferts.length > 1 ? 's' : ''}
            </p>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <label
              htmlFor="saison-select"
              className="inline-flex items-center gap-1.5 text-xs font-medium text-[#55635D]"
            >
              <Calendar className="w-3.5 h-3.5" />
              Saison
            </label>
            <select
              id="saison-select"
              value={activeSaison}
              onChange={(e) => setActiveSaison(e.target.value)}
              className="px-3 py-1.5 text-sm font-mono font-medium tabular-nums bg-[#F4F6F5] border border-[#D4DCD7] rounded-lg text-[#111916] focus:bg-white focus:border-[#0D4A2B] focus:outline-none transition-colors"
            >
              {SAISONS.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      <main className="flex-1 w-full max-w-[1320px] mx-auto px-4 sm:px-6 lg:px-8 py-6">
        {activeTab === 'effectifs' && (
          <RosterView
            equipes={equipes}
            selectedEquipe={selectedEquipe}
            activeSaison={activeSaison}
            isLoading={isLoadingEquipes}
            loadError={equipesError}
            onRetryLoad={() => void loadEquipes(activeSaison, false)}
            onSelectEquipe={setSelectedEquipeId}
            onCreateEquipe={handleCreateEquipe}
            onAddMembre={handleAddMembre}
            onRemoveMembre={handleRemoveMembre}
            onStartTransferForPlayer={handleStartTransferForPlayer}
          />
        )}

        {activeTab === 'transferts' && (
          <TransfersView
            equipes={equipes}
            transferts={transferts}
            activeSaison={activeSaison}
            isLoading={isLoadingTransferts}
            isRefreshing={isRefreshingTransferts}
            loadError={transfertsError}
            isPolling={shouldPoll}
            focusRequestToken={focusTransferFormToken}
            prefill={transferPrefill}
            onClearPrefill={() => setTransferPrefill(null)}
            onRefresh={() => void handleManualRefreshTransfers()}
            onSubmitTransfer={handleSubmitTransfer}
          />
        )}
      </main>

      <footer className="border-t border-[#DFE4E1] bg-white mt-auto">
        <div className="max-w-[1320px] mx-auto px-4 sm:px-6 lg:px-8 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs text-[#55635D]">
          <span>Feuille d’équipe · Football tunisien</span>
          <span>Saison {activeSaison}</span>
        </div>
      </footer>

      {toasts.length > 0 && (
        <div
          className="fixed bottom-4 right-4 z-50 flex flex-col gap-2 max-w-sm w-[calc(100vw-2rem)]"
          aria-live="polite"
        >
          {toasts.map((toast) => (
            <div
              key={toast.id}
              className="flex items-start gap-3 px-4 py-3 rounded-xl bg-[#111916] text-white shadow-lg border border-white/10 animate-saga-in"
            >
              {toast.tone === 'warning' || toast.tone === 'error' ? (
                <AlertTriangle className="w-4 h-4 text-[#F87171] shrink-0 mt-0.5" />
              ) : (
                <CheckCircle2 className="w-4 h-4 text-[#4ADE80] shrink-0 mt-0.5" />
              )}
              <div className="min-w-0 flex-1">
                <p className="text-xs font-semibold">{toast.title}</p>
                {toast.description && (
                  <p className="text-xs text-white/75 mt-0.5 leading-snug">
                    {toast.description}
                  </p>
                )}
              </div>
              <button
                type="button"
                onClick={() => setToasts((prev) => prev.filter((t) => t.id !== toast.id))}
                className="text-white/60 hover:text-white transition-colors"
                aria-label="Fermer la notification"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
