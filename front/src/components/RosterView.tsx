import { useMemo, useState } from 'react';
import {
  AlertCircle,
  ArrowLeftRight,
  LayoutGrid,
  List,
  Plus,
  RefreshCw,
  Search,
  Trash2,
  UserPlus,
  X,
} from 'lucide-react';
import type { Categorie, Equipe, Membre, Poste } from '../types/domain';
import {
  CATEGORIES,
  countByPoste,
  deriveClubCode,
  deriveClubColor,
  findFreeJerseyNumber,
  JERSEY_DETAIL_URL,
  MAX_EFFECTIF,
  POSTES,
  sortMembresByPoste,
  STADIUM_HERO_URL,
} from '../utils/domainRules';
import { ClubCrest } from './ClubCrest';
import { TacticalPitch } from './TacticalPitch';

interface ActionResult {
  ok: boolean;
  error?: string;
}

interface RosterViewProps {
  equipes: Equipe[];
  selectedEquipe: Equipe | null;
  activeSaison: string;
  isLoading: boolean;
  loadError: string | null;
  onRetryLoad: () => void;
  onSelectEquipe: (id: number) => void;
  onCreateEquipe: (club: string, categorie: Categorie) => Promise<ActionResult>;
  onAddMembre: (equipeId: number, membre: Membre) => Promise<ActionResult>;
  onRemoveMembre: (equipeId: number, numero: number) => Promise<ActionResult>;
  onStartTransferForPlayer: (equipe: Equipe, membre: Membre) => void;
}

export function RosterView({
  equipes,
  selectedEquipe,
  activeSaison,
  isLoading,
  loadError,
  onRetryLoad,
  onSelectEquipe,
  onCreateEquipe,
  onAddMembre,
  onRemoveMembre,
  onStartTransferForPlayer,
}: RosterViewProps) {
  const [teamQuery, setTeamQuery] = useState('');
  const [playerQuery, setPlayerQuery] = useState('');
  const [posteFilter, setPosteFilter] = useState<Poste | 'Tous'>('Tous');
  const [displayMode, setDisplayMode] = useState<'liste' | 'terrain'>('liste');
  const [showCreateForm, setShowCreateForm] = useState(false);

  // Create team form state
  const [newClub, setNewClub] = useState('');
  const [newCategorie, setNewCategorie] = useState<Categorie>('Seniors');
  const [isCreating, setIsCreating] = useState(false);
  const [createError, setCreateError] = useState<string | null>(null);

  // Add player form state
  const [numInput, setNumInput] = useState('');
  const [nomInput, setNomInput] = useState('');
  const [posteInput, setPosteInput] = useState<Poste>('Milieu');
  const [isAdding, setIsAdding] = useState(false);
  const [addError, setAddError] = useState<string | null>(null);

  // Inline confirm delete state
  const [pendingDeleteNum, setPendingDeleteNum] = useState<number | null>(null);
  const [isDeletingNum, setIsDeletingNum] = useState<number | null>(null);
  const [heroImgFailed, setHeroImgFailed] = useState(false);
  const [emptyImgFailed, setEmptyImgFailed] = useState(false);

  const filteredTeams = useMemo(() => {
    const q = teamQuery.trim().toLowerCase();
    if (!q) return equipes;
    return equipes.filter(
      (e) =>
        e.club.toLowerCase().includes(q) ||
        e.categorie.toLowerCase().includes(q) ||
        deriveClubCode(e.club).toLowerCase().includes(q)
    );
  }, [equipes, teamQuery]);

  const sortedMembers = useMemo(() => {
    if (!selectedEquipe) return [];
    const base = sortMembresByPoste(selectedEquipe.membres);
    const q = playerQuery.trim().toLowerCase();
    return base.filter((m) => {
      if (posteFilter !== 'Tous' && m.poste !== posteFilter) return false;
      if (!q) return true;
      return (
        m.nom.toLowerCase().includes(q) ||
        String(m.numero).includes(q) ||
        m.poste.toLowerCase().includes(q)
      );
    });
  }, [selectedEquipe, playerQuery, posteFilter]);

  const posteCounts = useMemo(
    () => (selectedEquipe ? countByPoste(selectedEquipe.membres) : null),
    [selectedEquipe]
  );

  const handleCreateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newClub.trim()) {
      setCreateError('Le nom du club est obligatoire.');
      return;
    }
    setIsCreating(true);
    setCreateError(null);
    const result = await onCreateEquipe(newClub.trim(), newCategorie);
    setIsCreating(false);
    if (!result.ok) {
      setCreateError(result.error ?? 'Impossible de créer l’équipe.');
      return;
    }
    setNewClub('');
    setNewCategorie('Seniors');
    setShowCreateForm(false);
  };

  const handleAddSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedEquipe) return;
    const parsedNum = Number(numInput);
    if (!numInput || !Number.isInteger(parsedNum)) {
      setAddError('Veuillez saisir un numéro de maillot valide.');
      return;
    }
    if (!nomInput.trim()) {
      setAddError('Le nom du joueur est obligatoire.');
      return;
    }
    setIsAdding(true);
    setAddError(null);
    const result = await onAddMembre(selectedEquipe.id, {
      numero: parsedNum,
      nom: nomInput.trim(),
      poste: posteInput,
    });
    setIsAdding(false);
    if (!result.ok) {
      setAddError(result.error ?? 'Impossible d’ajouter le joueur.');
      return;
    }
    setNumInput('');
    setNomInput('');
  };

  const handleConfirmDelete = async (equipeId: number, numero: number) => {
    setIsDeletingNum(numero);
    await onRemoveMembre(equipeId, numero);
    setIsDeletingNum(null);
    setPendingDeleteNum(null);
  };

  const fillSuggestedNumber = () => {
    if (!selectedEquipe) return;
    setNumInput(String(findFreeJerseyNumber(selectedEquipe)));
    setAddError(null);
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-[296px_minmax(0,1fr)] gap-6 items-start">
      {/* Left Directory: Équipes */}
      <aside className="bg-white border border-[#DFE4E1] rounded-xl overflow-hidden">
        <div className="p-4 border-b border-[#DFE4E1] flex items-center justify-between gap-2">
          <div>
            <h2 className="font-display text-base font-semibold text-[#111916]">Équipes</h2>
            <p className="text-xs text-[#55635D] tabular-nums">
              {equipes.length} inscrite{equipes.length > 1 ? 's' : ''} · {activeSaison}
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              setShowCreateForm((v) => !v);
              setCreateError(null);
            }}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-[#F1F7F3] text-[#0D4A2B] hover:bg-[#E3EFE8] transition-colors whitespace-nowrap shrink-0"
          >
            {showCreateForm ? <X className="w-3.5 h-3.5" /> : <Plus className="w-3.5 h-3.5" />}
            {showCreateForm ? 'Fermer' : 'Ajouter'}
          </button>
        </div>

        {/* Inline Create Team Form */}
        {showCreateForm && (
          <form
            onSubmit={handleCreateSubmit}
            className="p-4 bg-[#F9FBFA] border-b border-[#DFE4E1] space-y-3 animate-saga-in"
          >
            <p className="text-xs font-semibold text-[#111916]">Créer une équipe ({activeSaison})</p>
            <div className="space-y-2.5">
              <input
                type="text"
                value={newClub}
                onChange={(e) => {
                  setNewClub(e.target.value);
                  setCreateError(null);
                }}
                placeholder="Nom du club"
                disabled={isCreating}
                className="w-full px-3 py-2 text-sm bg-white border border-[#D4DCD7] rounded-lg focus:outline-none focus:border-[#0D4A2B] focus:ring-2 focus:ring-[#0D4A2B]/15 disabled:opacity-60"
              />
              <select
                value={newCategorie}
                onChange={(e) => {
                  setNewCategorie(e.target.value as Categorie);
                  setCreateError(null);
                }}
                disabled={isCreating}
                aria-label="Catégorie"
                className="w-full px-2.5 py-2 text-sm bg-white border border-[#D4DCD7] rounded-lg focus:outline-none focus:border-[#0D4A2B] focus:ring-2 focus:ring-[#0D4A2B]/15 disabled:opacity-60"
              >
                {CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>
            {createError && (
              <p className="text-xs font-medium text-[#C8102E] leading-relaxed" role="alert">
                {createError}
              </p>
            )}
            <button
              type="submit"
              disabled={isCreating}
              className="w-full py-2 px-4 rounded-lg text-xs font-semibold bg-[#0D4A2B] text-white hover:bg-[#0A3B22] disabled:opacity-60 transition-colors"
            >
              {isCreating ? 'Création…' : 'Créer l’équipe'}
            </button>
          </form>
        )}

        {/* Team Search */}
        <div className="p-3 border-b border-[#DFE4E1]">
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-[#55635D] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={teamQuery}
              onChange={(e) => setTeamQuery(e.target.value)}
              placeholder="Filtrer un club…"
              className="w-full pl-8 pr-3 py-1.5 text-xs bg-[#F4F6F5] border border-transparent rounded-lg focus:bg-white focus:border-[#0D4A2B] focus:outline-none transition-colors"
            />
          </div>
        </div>

        {/* Team List */}
        <div className="divide-y divide-[#EEF1EF] max-h-[540px] overflow-y-auto">
          {isLoading ? (
            <div className="p-4 space-y-3">
              {[0, 1, 2].map((i) => (
                <div key={i} className="flex items-center gap-3 animate-pulse">
                  <div className="w-8 h-8 rounded bg-[#E6EBE8] shrink-0" />
                  <div className="flex-1 space-y-1.5">
                    <div className="h-3.5 w-3/4 bg-[#E6EBE8] rounded" />
                    <div className="h-2.5 w-1/2 bg-[#EEF1EF] rounded" />
                  </div>
                </div>
              ))}
            </div>
          ) : loadError ? (
            <div className="p-5 space-y-3 text-center">
              <AlertCircle className="w-5 h-5 text-[#C8102E] mx-auto" />
              <p className="text-xs text-[#C8102E] leading-relaxed">{loadError}</p>
              <button
                type="button"
                onClick={onRetryLoad}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold text-[#0D4A2B] bg-[#F1F7F3] hover:bg-[#E3EFE8] transition-colors"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                Réessayer
              </button>
            </div>
          ) : filteredTeams.length === 0 ? (
            <div className="p-6 text-center">
              <p className="text-xs text-[#55635D]">
                {equipes.length === 0
                  ? `Aucune équipe pour la saison ${activeSaison}.`
                  : 'Aucune équipe trouvée pour cette recherche.'}
              </p>
            </div>
          ) : (
            filteredTeams.map((eq) => {
              const active = selectedEquipe?.id === eq.id;
              const pct = Math.min(100, Math.round((eq.membres.length / MAX_EFFECTIF) * 100));
              const code = deriveClubCode(eq.club);
              const color = deriveClubColor(eq.club);
              return (
                <button
                  key={eq.id}
                  type="button"
                  onClick={() => {
                    onSelectEquipe(eq.id);
                    setAddError(null);
                    setPendingDeleteNum(null);
                  }}
                  className={`w-full text-left px-4 py-3.5 flex items-center gap-3 transition-colors ${
                    active ? 'bg-[#F1F7F3]' : 'hover:bg-[#F8FAF9]'
                  }`}
                >
                  <ClubCrest code={code} color={color} size="sm" />
                  <div className="min-w-0 flex-1">
                    <p
                      className={`text-sm font-semibold truncate ${
                        active ? 'text-[#0D4A2B]' : 'text-[#111916]'
                      }`}
                    >
                      {eq.club}
                    </p>
                    <div className="flex items-center justify-between gap-2 mt-0.5">
                      <span className="text-xs text-[#55635D] truncate">
                        {eq.categorie}
                      </span>
                      <span className="font-mono text-[11px] text-[#55635D] tabular-nums shrink-0">
                        {eq.membres.length}/{MAX_EFFECTIF}
                      </span>
                    </div>
                    <div className="mt-1.5 h-1 w-full bg-[#E6EBE8] rounded-full overflow-hidden">
                      <div
                        className={`h-full transition-transform origin-left duration-200 ${
                          eq.membres.length >= MAX_EFFECTIF
                            ? 'bg-[#C8102E]'
                            : active
                              ? 'bg-[#0D4A2B]'
                              : 'bg-[#7A8D84]'
                        }`}
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                </button>
              );
            })
          )}
        </div>
      </aside>

      {/* Main Column: Selected Team Workspace */}
      <section className="space-y-5 min-w-0">
        {loadError && equipes.length === 0 ? (
          <div className="bg-white border border-[#DFE4E1] rounded-xl p-10 text-center space-y-3">
            <AlertCircle className="w-7 h-7 text-[#C8102E] mx-auto" />
            <h2 className="font-display text-lg font-bold text-[#111916]">
              Service équipes inaccessible
            </h2>
            <p className="text-sm text-[#55635D] max-w-md mx-auto">{loadError}</p>
            <button
              type="button"
              onClick={onRetryLoad}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-semibold bg-[#0D4A2B] text-white hover:bg-[#0A3B22] transition-colors"
            >
              <RefreshCw className="w-4 h-4" />
              Réessayer
            </button>
          </div>
        ) : !selectedEquipe ? (
          <div className="bg-white border border-[#DFE4E1] rounded-xl overflow-hidden grid grid-cols-1 md:grid-cols-2 items-stretch">
            <div className="relative min-h-[260px] bg-gradient-to-br from-[#0D4A2B] to-[#062817]">
              {!emptyImgFailed && (
                <img
                  src={JERSEY_DETAIL_URL}
                  alt="Maillot vert et écharpe rouge sur pierre claire"
                  referrerPolicy="no-referrer"
                  onError={() => setEmptyImgFailed(true)}
                  className="w-full h-full object-cover"
                />
              )}
            </div>
            <div className="p-8 flex flex-col justify-center">
              <h2 className="font-display text-2xl font-bold text-[#111916]">
                {isLoading ? 'Chargement des équipes…' : 'Choisissez ou créez une équipe'}
              </h2>
              <p className="text-sm text-[#55635D] mt-2 leading-relaxed">
                {isLoading
                  ? `Récupération des effectifs pour la saison ${activeSaison}.`
                  : 'Sélectionnez un club dans la liste pour consulter sa feuille d’équipe, ajouter des joueurs ou demander un transfert.'}
              </p>
              {!isLoading && (
                <button
                  type="button"
                  onClick={() => setShowCreateForm(true)}
                  className="mt-6 self-start inline-flex items-center gap-2 px-4 py-2.5 rounded-lg text-sm font-semibold bg-[#0D4A2B] text-white hover:bg-[#0A3B22] transition-colors"
                >
                  <Plus className="w-4 h-4" />
                  Créer la première équipe
                </button>
              )}
            </div>
          </div>
        ) : (
          <>
            {/* Editorial Stadium Hero Banner */}
            <div className="relative rounded-xl overflow-hidden border border-[#0A3B22] bg-[#0A3B22] min-h-[168px] flex items-end">
              {!heroImgFailed && (
                <img
                  src={STADIUM_HERO_URL}
                  alt="Stade de football tunisien au crépuscule"
                  referrerPolicy="no-referrer"
                  onError={() => setHeroImgFailed(true)}
                  className="absolute inset-0 w-full h-full object-cover object-center"
                />
              )}
              <div
                className="absolute inset-0 bg-gradient-to-t from-[#062817]/95 via-[#062817]/65 to-[#062817]/30"
                aria-hidden="true"
              />
              <div className="relative z-10 w-full p-6 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
                <div className="flex items-center gap-4">
                  <ClubCrest
                    code={deriveClubCode(selectedEquipe.club)}
                    color={deriveClubColor(selectedEquipe.club)}
                    size="lg"
                  />
                  <div>
                    <p className="text-xs text-white/80 tracking-wide">
                      {selectedEquipe.categorie} · Saison {selectedEquipe.saison}
                    </p>
                    <h2 className="font-display text-2xl sm:text-3xl font-bold text-white leading-tight text-balance mt-0.5">
                      {selectedEquipe.club}
                    </h2>
                  </div>
                </div>

                <div className="flex items-baseline gap-2 text-white shrink-0">
                  <span className="font-display text-3xl font-bold tabular-nums leading-none">
                    {selectedEquipe.membres.length}
                  </span>
                  <span className="font-mono text-sm text-white/75 tabular-nums">
                    / {MAX_EFFECTIF} joueurs
                  </span>
                </div>
              </div>
            </div>

            {/* Position Summary Strip + Display Toggle */}
            <div className="bg-white border border-[#DFE4E1] rounded-xl overflow-hidden">
              <div className="px-5 py-3.5 border-b border-[#DFE4E1] flex flex-wrap items-center justify-between gap-4">
                <div className="flex flex-wrap items-center gap-x-5 gap-y-1 text-xs text-[#55635D]">
                  {POSTES.map((p) => (
                    <span key={p} className="inline-flex items-center gap-1.5">
                      <span>{p}s</span>
                      <span className="font-mono font-semibold text-[#111916] tabular-nums">
                        {posteCounts ? posteCounts[p] : 0}
                      </span>
                    </span>
                  ))}
                </div>

                <div
                  className="inline-flex items-center p-1 rounded-lg bg-[#F1F4F2]"
                  role="tablist"
                  aria-label="Mode d'affichage de l'effectif"
                >
                  <button
                    type="button"
                    role="tab"
                    aria-selected={displayMode === 'liste'}
                    onClick={() => setDisplayMode('liste')}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                      displayMode === 'liste'
                        ? 'bg-white text-[#111916] shadow-xs'
                        : 'text-[#55635D] hover:text-[#111916]'
                    }`}
                  >
                    <List className="w-3.5 h-3.5" />
                    Liste
                  </button>
                  <button
                    type="button"
                    role="tab"
                    aria-selected={displayMode === 'terrain'}
                    onClick={() => setDisplayMode('terrain')}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                      displayMode === 'terrain'
                        ? 'bg-white text-[#111916] shadow-xs'
                        : 'text-[#55635D] hover:text-[#111916]'
                    }`}
                  >
                    <LayoutGrid className="w-3.5 h-3.5" />
                    Terrain
                  </button>
                </div>
              </div>

              {/* Add Player Form Bar */}
              <form
                onSubmit={handleAddSubmit}
                className="px-5 py-4 bg-[#F9FBFA] border-b border-[#DFE4E1]"
              >
                <div className="flex flex-col sm:flex-row sm:items-center gap-2.5">
                  <div className="relative w-full sm:w-24 shrink-0">
                    <input
                      type="number"
                      min={1}
                      max={99}
                      value={numInput}
                      onChange={(e) => {
                        setNumInput(e.target.value);
                        setAddError(null);
                      }}
                      placeholder="N°"
                      disabled={isAdding}
                      aria-label="Numéro de maillot"
                      className="w-full px-3 py-2 text-sm font-mono tabular-nums bg-white border border-[#D4DCD7] rounded-lg focus:outline-none focus:border-[#0D4A2B] focus:ring-2 focus:ring-[#0D4A2B]/15 disabled:opacity-60"
                    />
                  </div>
                  <input
                    type="text"
                    value={nomInput}
                    onChange={(e) => {
                      setNomInput(e.target.value);
                      setAddError(null);
                    }}
                    placeholder="Nom du joueur"
                    disabled={isAdding}
                    aria-label="Nom du joueur"
                    className="flex-1 min-w-0 px-3 py-2 text-sm bg-white border border-[#D4DCD7] rounded-lg focus:outline-none focus:border-[#0D4A2B] focus:ring-2 focus:ring-[#0D4A2B]/15 disabled:opacity-60"
                  />
                  <select
                    value={posteInput}
                    onChange={(e) => setPosteInput(e.target.value as Poste)}
                    disabled={isAdding}
                    aria-label="Poste"
                    className="w-full sm:w-36 px-3 py-2 text-sm bg-white border border-[#D4DCD7] rounded-lg focus:outline-none focus:border-[#0D4A2B] focus:ring-2 focus:ring-[#0D4A2B]/15 disabled:opacity-60"
                  >
                    {POSTES.map((p) => (
                      <option key={p} value={p}>
                        {p}
                      </option>
                    ))}
                  </select>
                  <button
                    type="submit"
                    disabled={isAdding}
                    className="inline-flex items-center justify-center gap-2 px-4 py-2 rounded-lg text-sm font-semibold bg-[#0D4A2B] text-white hover:bg-[#0A3B22] disabled:opacity-60 transition-colors whitespace-nowrap shrink-0"
                  >
                    <UserPlus className="w-4 h-4" />
                    {isAdding ? 'Ajout…' : 'Ajouter le joueur'}
                  </button>
                </div>

                <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
                  {addError ? (
                    <p className="text-xs font-medium text-[#C8102E]" role="alert">
                      {addError}
                    </p>
                  ) : (
                    <span className="text-xs text-[#55635D]">
                      Numéro de maillot entre 1 et 99 · max {MAX_EFFECTIF} joueurs par effectif.
                    </span>
                  )}
                  <button
                    type="button"
                    onClick={fillSuggestedNumber}
                    className="text-xs font-medium text-[#0D4A2B] hover:underline whitespace-nowrap shrink-0"
                  >
                    Suggérer un N° libre
                  </button>
                </div>
              </form>

              {/* Roster Body */}
              <div className="p-5">
                {displayMode === 'terrain' ? (
                  <TacticalPitch
                    equipe={selectedEquipe}
                    onTransferPlayer={onStartTransferForPlayer}
                    onRemovePlayer={(eq, num) => {
                      void onRemoveMembre(eq.id, num);
                    }}
                  />
                ) : (
                  <div className="space-y-4">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div className="flex flex-wrap items-center gap-1 p-1 rounded-lg bg-[#F1F4F2]">
                        {(['Tous', ...POSTES] as const).map((p) => (
                          <button
                            key={p}
                            type="button"
                            onClick={() => setPosteFilter(p)}
                            className={`px-2.5 py-1 rounded-md text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                              posteFilter === p
                                ? 'bg-white text-[#111916] shadow-xs'
                                : 'text-[#55635D] hover:text-[#111916]'
                            }`}
                          >
                            {p === 'Tous' ? 'Tous' : `${p}s`}
                          </button>
                        ))}
                      </div>
                      <div className="relative w-full sm:w-56">
                        <Search className="w-3.5 h-3.5 text-[#55635D] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                        <input
                          type="text"
                          value={playerQuery}
                          onChange={(e) => setPlayerQuery(e.target.value)}
                          placeholder="Rechercher un joueur…"
                          className="w-full pl-8 pr-3 py-1.5 text-xs bg-[#F4F6F5] border border-transparent rounded-lg focus:bg-white focus:border-[#0D4A2B] focus:outline-none transition-colors"
                        />
                      </div>
                    </div>

                    {sortedMembers.length === 0 ? (
                      <div className="py-12 text-center border border-dashed border-[#D4DCD7] rounded-xl">
                        <p className="font-display text-base font-semibold text-[#111916]">
                          Aucun joueur affiché
                        </p>
                        <p className="text-xs text-[#55635D] mt-1">
                          {selectedEquipe.membres.length === 0
                            ? 'Ajoutez un premier joueur via le formulaire ci-dessus.'
                            : 'Modifiez votre recherche ou le filtre de poste.'}
                        </p>
                      </div>
                    ) : (
                      <div className="overflow-x-auto -mx-5 px-5">
                        <table className="w-full border-collapse text-left">
                          <thead>
                            <tr className="border-b border-[#DFE4E1] text-[11px] font-semibold text-[#55635D] uppercase tracking-wider">
                              <th className="py-2.5 pr-3 w-16">N°</th>
                              <th className="py-2.5 px-3">Joueur</th>
                              <th className="py-2.5 px-3 w-36">Poste</th>
                              <th className="py-2.5 pl-3 text-right w-52">Actions</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-[#EEF1EF]">
                            {sortedMembers.map((membre) => {
                              const confirming = pendingDeleteNum === membre.numero;
                              const deleting = isDeletingNum === membre.numero;
                              return (
                                <tr
                                  key={membre.numero}
                                  className="hover:bg-[#F7FAF8] transition-colors"
                                >
                                  <td className="py-2.5 pr-3">
                                    <span className="inline-flex items-center justify-center w-8 h-8 rounded-md bg-[#F1F7F3] text-[#0D4A2B] font-mono text-xs font-semibold tabular-nums">
                                      {String(membre.numero).padStart(2, '0')}
                                    </span>
                                  </td>
                                  <td className="py-2.5 px-3 text-sm font-medium text-[#111916]">
                                    {membre.nom}
                                  </td>
                                  <td className="py-2.5 px-3 text-sm text-[#55635D]">
                                    {membre.poste}
                                  </td>
                                  <td className="py-2.5 pl-3 text-right">
                                    {confirming ? (
                                      <div className="inline-flex items-center justify-end gap-1.5">
                                        <button
                                          type="button"
                                          disabled={deleting}
                                          onClick={() =>
                                            void handleConfirmDelete(
                                              selectedEquipe.id,
                                              membre.numero
                                            )
                                          }
                                          className="px-2.5 py-1 rounded-md text-xs font-semibold bg-[#C8102E] text-white hover:bg-[#A50D26] disabled:opacity-60 transition-colors whitespace-nowrap shrink-0"
                                        >
                                          {deleting ? 'Retrait…' : 'Confirmer'}
                                        </button>
                                        <button
                                          type="button"
                                          disabled={deleting}
                                          onClick={() => setPendingDeleteNum(null)}
                                          className="px-2 py-1 rounded-md text-xs font-medium text-[#55635D] hover:bg-[#EDF1EE] transition-colors whitespace-nowrap shrink-0"
                                        >
                                          Annuler
                                        </button>
                                      </div>
                                    ) : (
                                      <div className="inline-flex items-center justify-end gap-1">
                                        <button
                                          type="button"
                                          onClick={() =>
                                            onStartTransferForPlayer(selectedEquipe, membre)
                                          }
                                          className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md text-xs font-medium text-[#0D4A2B] hover:bg-[#E3EFE8] transition-colors whitespace-nowrap shrink-0"
                                        >
                                          <ArrowLeftRight className="w-3.5 h-3.5" />
                                          Transférer
                                        </button>
                                        <button
                                          type="button"
                                          onClick={() => setPendingDeleteNum(membre.numero)}
                                          className="inline-flex items-center justify-center p-1.5 rounded-md text-[#55635D] hover:text-[#C8102E] hover:bg-[#FDF2F4] transition-colors"
                                          aria-label={`Retirer ${membre.nom}`}
                                        >
                                          <Trash2 className="w-3.5 h-3.5" />
                                        </button>
                                      </div>
                                    )}
                                  </td>
                                </tr>
                              );
                            })}
                          </tbody>
                        </table>
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>
          </>
        )}
      </section>
    </div>
  );
}
