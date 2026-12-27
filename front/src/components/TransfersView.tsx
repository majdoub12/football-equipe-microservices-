import { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  Clock3,
  RefreshCw,
  Search,
  Send,
  XCircle,
} from 'lucide-react';
import type { Equipe, StatutTransfert, Transfert } from '../types/domain';
import { findFreeJerseyNumber, formatTransferDate } from '../utils/domainRules';

interface ActionResult {
  ok: boolean;
  error?: string;
}

interface TransfersViewProps {
  equipes: Equipe[];
  transferts: Transfert[];
  activeSaison: string;
  isLoading: boolean;
  isRefreshing: boolean;
  loadError: string | null;
  isPolling: boolean;
  focusRequestToken: number;
  prefill: { sourceEquipeId: number; numero: number } | null;
  onClearPrefill: () => void;
  onRefresh: () => void;
  onSubmitTransfer: (
    source: number,
    destination: number,
    numero: number,
    nouveauNumero: number
  ) => Promise<ActionResult>;
}

function StatusCell({
  statut,
  motif,
}: {
  statut: StatutTransfert;
  motif: string | null;
}) {
  return (
    <div className="space-y-1">
      {statut === 'TERMINE' ? (
        <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#136139] whitespace-nowrap">
          <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
          TERMINE
        </span>
      ) : statut === 'ANNULE' ? (
        <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#C8102E] whitespace-nowrap">
          <XCircle className="w-3.5 h-3.5 shrink-0" />
          ANNULE
        </span>
      ) : (
        <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#B45309] whitespace-nowrap">
          <Clock3 className="w-3.5 h-3.5 shrink-0" />
          EN_ATTENTE
        </span>
      )}
      {statut === 'ANNULE' && motif && (
        <p className="text-xs text-[#8F0D22] leading-snug max-w-[260px]">
          {motif}
        </p>
      )}
    </div>
  );
}

export function TransfersView({
  equipes,
  transferts,
  activeSaison,
  isLoading,
  isRefreshing,
  loadError,
  isPolling,
  focusRequestToken,
  prefill,
  onClearPrefill,
  onRefresh,
  onSubmitTransfer,
}: TransfersViewProps) {
  const [sourceId, setSourceId] = useState<string>(
    equipes[0] ? String(equipes[0].id) : ''
  );
  const [destId, setDestId] = useState<string>(
    equipes[1] ? String(equipes[1].id) : ''
  );
  const [numero, setNumero] = useState<string>(
    equipes[0]?.membres[0] ? String(equipes[0].membres[0].numero) : ''
  );
  const [nouveauNumero, setNouveauNumero] = useState<string>('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const [statusFilter, setStatusFilter] = useState<'TOUS' | StatutTransfert>('TOUS');
  const [searchQuery, setSearchQuery] = useState('');

  const formSectionRef = useRef<HTMLElement | null>(null);
  const firstFieldRef = useRef<HTMLSelectElement | null>(null);

  // Scroll to transfer form and focus first control when requested
  useEffect(() => {
    if (focusRequestToken === 0) return;
    const frameId = window.requestAnimationFrame(() => {
      formSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      window.setTimeout(() => {
        if (firstFieldRef.current && !firstFieldRef.current.disabled) {
          firstFieldRef.current.focus({ preventScroll: true });
        } else {
          formSectionRef.current?.focus({ preventScroll: true });
        }
      }, 150);
    });
    return () => window.cancelAnimationFrame(frameId);
  }, [focusRequestToken]);

  // Keep selections aligned with loaded teams
  useEffect(() => {
    if (equipes.length === 0) {
      setSourceId('');
      setDestId('');
      setNumero('');
      return;
    }
    const hasSource = equipes.some((e) => String(e.id) === sourceId);
    const currentSource = hasSource
      ? equipes.find((e) => String(e.id) === sourceId)!
      : equipes[0];
    if (!hasSource) {
      setSourceId(String(currentSource.id));
    }
    const hasMember = currentSource.membres.some((m) => String(m.numero) === numero);
    if (!hasMember) {
      setNumero(currentSource.membres[0] ? String(currentSource.membres[0].numero) : '');
    }
    const hasDest = equipes.some((e) => String(e.id) === destId);
    if (!hasDest) {
      const other = equipes.find((e) => e.id !== currentSource.id) ?? equipes[0];
      setDestId(String(other.id));
    }
  }, [equipes, sourceId, destId, numero]);

  // Apply prefill from Roster / TacticalPitch
  useEffect(() => {
    if (!prefill) return;
    setSourceId(String(prefill.sourceEquipeId));
    setNumero(String(prefill.numero));
    const dest = equipes.find((e) => e.id !== prefill.sourceEquipeId);
    if (dest) {
      setDestId(String(dest.id));
      setNouveauNumero(String(findFreeJerseyNumber(dest, prefill.numero)));
    }
    setFormError(null);
    onClearPrefill();
  }, [prefill, equipes, onClearPrefill]);

  const equipeById = useMemo(() => {
    const map = new Map<number, Equipe>();
    for (const eq of equipes) map.set(eq.id, eq);
    return map;
  }, [equipes]);

  const formatEquipeLabel = (id: number) => {
    const eq = equipeById.get(id);
    return eq ? `${eq.club} · ${eq.categorie}` : `Équipe #${id}`;
  };

  const sourceEquipe = sourceId ? equipeById.get(Number(sourceId)) ?? null : null;
  const sourceMembers = sourceEquipe
    ? [...sourceEquipe.membres].sort((a, b) => a.numero - b.numero)
    : [];

  const counts = useMemo(
    () => ({
      tous: transferts.length,
      attente: transferts.filter((t) => t.statut === 'EN_ATTENTE').length,
      termine: transferts.filter((t) => t.statut === 'TERMINE').length,
      annule: transferts.filter((t) => t.statut === 'ANNULE').length,
    }),
    [transferts]
  );

  // Sort strictly by date descending (invalid/missing dates last)
  const sortedAndFilteredTransferts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const filtered = transferts.filter((t) => {
      if (statusFilter !== 'TOUS' && t.statut !== statusFilter) return false;
      if (!q) return true;
      const srcLabel = formatEquipeLabel(t.source).toLowerCase();
      const dstLabel = formatEquipeLabel(t.destination).toLowerCase();
      return (
        t.id.toLowerCase().includes(q) ||
        (t.joueur ?? '').toLowerCase().includes(q) ||
        (t.poste ?? '').toLowerCase().includes(q) ||
        srcLabel.includes(q) ||
        dstLabel.includes(q) ||
        (t.motif ?? '').toLowerCase().includes(q) ||
        String(t.numero).includes(q) ||
        String(t.nouveauNumero).includes(q)
      );
    });

    return [...filtered].sort((a, b) => {
      const ta = a.date ? Date.parse(a.date) : NaN;
      const tb = b.date ? Date.parse(b.date) : NaN;
      const va = Number.isNaN(ta) ? -Infinity : ta;
      const vb = Number.isNaN(tb) ? -Infinity : tb;
      return vb - va;
    });
  }, [transferts, statusFilter, searchQuery, equipeById]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const src = Number(sourceId);
    const dst = Number(destId);
    const num = Number(numero);
    const newNum = Number(nouveauNumero);

    if (!sourceId || !destId || !numero || !nouveauNumero) {
      setFormError('Veuillez renseigner les équipes, le joueur et le nouveau numéro.');
      return;
    }
    if (!Number.isInteger(num) || !Number.isInteger(newNum)) {
      setFormError('Les numéros de maillot doivent être des entiers.');
      return;
    }

    setIsSubmitting(true);
    setFormError(null);
    const result = await onSubmitTransfer(src, dst, num, newNum);
    setIsSubmitting(false);

    if (!result.ok) {
      setFormError(result.error ?? 'Impossible de soumettre le transfert.');
      return;
    }
    setNouveauNumero('');
  };

  const showSpinner = isLoading || isRefreshing;

  return (
    <div className="space-y-6">
      {loadError && (
        <div
          className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-5 py-4 rounded-xl bg-[#FDF2F4] border border-[#F4C7CE] text-[#8F0D22]"
          role="alert"
        >
          <div className="flex items-center gap-2.5 text-sm font-medium">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{loadError}</span>
          </div>
          <button
            type="button"
            disabled={showSpinner}
            onClick={onRefresh}
            className="inline-flex items-center gap-1.5 self-start sm:self-auto px-3 py-1.5 rounded-lg text-xs font-semibold bg-white text-[#8F0D22] border border-[#F4C7CE] hover:bg-[#FCE8EC] disabled:opacity-60 transition-colors whitespace-nowrap shrink-0"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${showSpinner ? 'animate-spin' : ''}`} />
            {showSpinner ? 'Actualisation…' : 'Réessayer'}
          </button>
        </div>
      )}

      {/* Top Section: Full-width Transfer Form */}
      <section
        ref={formSectionRef}
        tabIndex={-1}
        id="formulaire-transfert"
        className="scroll-mt-24 bg-white border border-[#DFE4E1] rounded-xl p-6 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#0D4A2B]/30"
      >
        <div className="flex flex-wrap items-baseline justify-between gap-2 pb-4 border-b border-[#EEF1EF]">
          <div>
            <h2 className="font-display text-lg font-bold text-[#111916]">
              Demander un transfert
            </h2>
            <p className="text-xs text-[#55635D] mt-0.5">
              Saison {activeSaison}
            </p>
          </div>
        </div>

        {equipes.length < 2 ? (
          <div className="mt-5 p-4 rounded-lg bg-[#F9FBFA] border border-[#DFE4E1] text-sm text-[#55635D]">
            Il faut au moins deux équipes chargées pour la saison {activeSaison} afin de
            soumettre une demande de transfert.
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="mt-5 space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-[1fr_1fr_1fr_120px_auto] gap-3.5 items-end">
              <div>
                <label
                  htmlFor="transfer-source"
                  className="block text-xs font-semibold text-[#111916] mb-1.5"
                >
                  Équipe source
                </label>
                <select
                  id="transfer-source"
                  ref={firstFieldRef}
                  value={sourceId}
                  onChange={(e) => {
                    const nextId = e.target.value;
                    setSourceId(nextId);
                    const nextTeam = equipeById.get(Number(nextId));
                    setNumero(
                      nextTeam?.membres[0] ? String(nextTeam.membres[0].numero) : ''
                    );
                    setFormError(null);
                  }}
                  disabled={isSubmitting}
                  className="w-full px-3 py-2.5 text-sm bg-white border border-[#D4DCD7] rounded-lg focus:outline-none focus:border-[#0D4A2B] focus:ring-2 focus:ring-[#0D4A2B]/15 disabled:opacity-60"
                >
                  {equipes.map((eq) => (
                    <option key={eq.id} value={eq.id}>
                      {eq.club} — {eq.categorie} ({eq.membres.length})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label
                  htmlFor="transfer-player"
                  className="block text-xs font-semibold text-[#111916] mb-1.5"
                >
                  Joueur
                </label>
                <select
                  id="transfer-player"
                  value={numero}
                  onChange={(e) => {
                    setNumero(e.target.value);
                    setFormError(null);
                  }}
                  disabled={isSubmitting}
                  className="w-full px-3 py-2.5 text-sm bg-white border border-[#D4DCD7] rounded-lg focus:outline-none focus:border-[#0D4A2B] focus:ring-2 focus:ring-[#0D4A2B]/15 disabled:opacity-60"
                >
                  {sourceMembers.length === 0 ? (
                    <option value="">Aucun joueur dans cette équipe</option>
                  ) : (
                    sourceMembers.map((m) => (
                      <option key={m.numero} value={m.numero}>
                        N°{m.numero} — {m.nom} ({m.poste})
                      </option>
                    ))
                  )}
                </select>
              </div>

              <div>
                <label
                  htmlFor="transfer-dest"
                  className="block text-xs font-semibold text-[#111916] mb-1.5"
                >
                  Équipe destination
                </label>
                <select
                  id="transfer-dest"
                  value={destId}
                  onChange={(e) => {
                    setDestId(e.target.value);
                    setFormError(null);
                  }}
                  disabled={isSubmitting}
                  className="w-full px-3 py-2.5 text-sm bg-white border border-[#D4DCD7] rounded-lg focus:outline-none focus:border-[#0D4A2B] focus:ring-2 focus:ring-[#0D4A2B]/15 disabled:opacity-60"
                >
                  {equipes.map((eq) => (
                    <option key={eq.id} value={eq.id}>
                      {eq.club} — {eq.categorie}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label
                  htmlFor="transfer-new-num"
                  className="block text-xs font-semibold text-[#111916] mb-1.5"
                >
                  Nouveau N°
                </label>
                <input
                  id="transfer-new-num"
                  type="number"
                  min={1}
                  max={99}
                  value={nouveauNumero}
                  onChange={(e) => {
                    setNouveauNumero(e.target.value);
                    setFormError(null);
                  }}
                  placeholder="1–99"
                  disabled={isSubmitting}
                  className="w-full px-3 py-2.5 text-sm font-mono tabular-nums bg-white border border-[#D4DCD7] rounded-lg focus:outline-none focus:border-[#0D4A2B] focus:ring-2 focus:ring-[#0D4A2B]/15 disabled:opacity-60"
                />
              </div>

              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full xl:w-auto inline-flex items-center justify-center gap-2 py-2.5 px-5 rounded-lg text-sm font-semibold bg-[#0D4A2B] text-white hover:bg-[#0A3B22] disabled:opacity-60 transition-colors whitespace-nowrap shrink-0"
              >
                <Send className="w-4 h-4" />
                {isSubmitting ? 'Envoi…' : 'Transférer'}
              </button>
            </div>

            {formError && (
              <div
                className="flex items-start gap-2 px-3.5 py-2.5 rounded-lg bg-[#FDF2F4] border border-[#F4C7CE] text-xs font-medium text-[#8F0D22]"
                role="alert"
              >
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{formError}</span>
              </div>
            )}
          </form>
        )}
      </section>

      {/* Bottom Section: Full-width Transfer History Table */}
      <section className="bg-white border border-[#DFE4E1] rounded-xl overflow-hidden">
        <div className="px-6 py-4 border-b border-[#DFE4E1] space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-display text-lg font-bold text-[#111916]">
                Historique des transferts
              </h2>
              <p className="text-xs text-[#55635D] tabular-nums">
                {transferts.length} demande{transferts.length > 1 ? 's' : ''}
                {isPolling ? ' · actualisation automatique toutes les 1,5 s' : ''}
              </p>
            </div>
            <button
              type="button"
              disabled={showSpinner}
              onClick={onRefresh}
              aria-busy={showSpinner}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold text-[#111916] border border-[#DFE4E1] bg-white hover:bg-[#F9FBFA] disabled:opacity-60 transition-colors whitespace-nowrap shrink-0"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${showSpinner ? 'animate-spin' : ''}`} />
              {showSpinner ? 'Actualisation…' : 'Actualiser'}
            </button>
          </div>

          <div className="flex flex-col md:flex-row md:items-center justify-between gap-2.5">
            <div className="flex flex-wrap items-center gap-1 p-1 rounded-lg bg-[#F1F4F2]">
              {(
                [
                  { id: 'TOUS', label: `Tous (${counts.tous})` },
                  { id: 'EN_ATTENTE', label: `En attente (${counts.attente})` },
                  { id: 'TERMINE', label: `Terminés (${counts.termine})` },
                  { id: 'ANNULE', label: `Annulés (${counts.annule})` },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setStatusFilter(tab.id)}
                  className={`px-2.5 py-1 rounded-md text-xs font-medium transition-colors whitespace-nowrap shrink-0 tabular-nums ${
                    statusFilter === tab.id
                      ? 'bg-white text-[#111916] shadow-xs'
                      : 'text-[#55635D] hover:text-[#111916]'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <div className="relative w-full md:w-64">
              <Search className="w-3.5 h-3.5 text-[#55635D] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Rechercher…"
                className="w-full pl-8 pr-3 py-1.5 text-xs bg-[#F4F6F5] border border-transparent rounded-lg focus:bg-white focus:border-[#0D4A2B] focus:outline-none transition-colors"
              />
            </div>
          </div>
        </div>

        <div className={`overflow-x-auto transition-opacity ${isRefreshing ? 'opacity-65' : 'opacity-100'}`}>
          {isLoading && transferts.length === 0 ? (
            <div className="p-6 space-y-3">
              {[0, 1, 2, 3].map((i) => (
                <div key={i} className="h-11 rounded-lg bg-[#F4F6F5] animate-pulse" />
              ))}
            </div>
          ) : sortedAndFilteredTransferts.length === 0 ? (
            <div className="p-12 text-center text-sm text-[#55635D]">
              {loadError
                ? 'Impossible d’afficher les transferts pour le moment.'
                : transferts.length === 0
                  ? 'Aucun transfert enregistré.'
                  : 'Aucun transfert ne correspond à ce filtre.'}
            </div>
          ) : (
            <table className="w-full border-collapse text-left min-w-[820px]">
              <thead>
                <tr className="border-b border-[#DFE4E1] text-[11px] font-semibold text-[#55635D] uppercase tracking-wider bg-[#F9FBFA]">
                  <th className="py-3 pl-6 pr-3 w-28">ID</th>
                  <th className="py-3 px-3">Joueur et poste</th>
                  <th className="py-3 px-3">Trajet</th>
                  <th className="py-3 px-3 w-28">Numéros</th>
                  <th className="py-3 px-3 w-64">Statut</th>
                  <th className="py-3 pl-3 pr-6 text-right w-44">Date</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EEF1EF]">
                {sortedAndFilteredTransferts.map((t) => {
                  const hasJoueur = Boolean(t.joueur && t.joueur.trim());
                  const hasPoste = Boolean(t.poste && t.poste.trim());
                  return (
                    <tr
                      key={t.id}
                      className="align-top hover:bg-[#F9FBFA] transition-colors"
                    >
                      <td
                        className="py-3.5 pl-6 pr-3 font-mono text-xs font-semibold text-[#111916] whitespace-nowrap"
                        title={t.id}
                      >
                        {t.id.slice(0, 8)}
                      </td>
                      <td className="py-3.5 px-3 text-sm">
                        {!hasJoueur && !hasPoste ? (
                          <span className="text-[#55635D]">—</span>
                        ) : (
                          <div>
                            <p className="font-medium text-[#111916]">
                              {hasJoueur ? t.joueur : '—'}
                            </p>
                            <p className="text-xs text-[#55635D] mt-0.5">
                              {hasPoste ? t.poste : '—'}
                            </p>
                          </div>
                        )}
                      </td>
                      <td className="py-3.5 px-3 text-sm">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="text-[#55635D]">{formatEquipeLabel(t.source)}</span>
                          <ArrowRight className="w-3.5 h-3.5 text-[#9AA6A0] shrink-0" />
                          <span className="font-medium text-[#111916]">
                            {formatEquipeLabel(t.destination)}
                          </span>
                        </div>
                      </td>
                      <td className="py-3.5 px-3 font-mono text-xs text-[#111916] tabular-nums whitespace-nowrap">
                        #{t.numero} → #{t.nouveauNumero}
                      </td>
                      <td className="py-3.5 px-3">
                        <StatusCell statut={t.statut} motif={t.motif} />
                      </td>
                      <td className="py-3.5 pl-3 pr-6 text-right text-xs text-[#55635D] tabular-nums whitespace-nowrap">
                        {formatTransferDate(t.date)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>
      </section>
    </div>
  );
}
