import { useState } from 'react';
import { ArrowLeftRight, Trash2, X } from 'lucide-react';
import type { Equipe, Membre, Poste } from '../types/domain';
import { deriveClubCode } from '../utils/domainRules';

interface TacticalPitchProps {
  equipe: Equipe;
  onTransferPlayer: (equipe: Equipe, membre: Membre) => void;
  onRemovePlayer: (equipe: Equipe, numero: number) => void;
}

const POSTE_ORDER: Poste[] = ['Attaquant', 'Milieu', 'Défenseur', 'Gardien'];

const LINE_POSITIONS: Record<Poste, string> = {
  Attaquant: 'top-[14%]',
  Milieu: 'top-[39%]',
  Défenseur: 'top-[64%]',
  Gardien: 'top-[86%]',
};

export function TacticalPitch({ equipe, onTransferPlayer, onRemovePlayer }: TacticalPitchProps) {
  const [selected, setSelected] = useState<Membre | null>(null);
  const [confirmRemove, setConfirmRemove] = useState(false);

  const byPoste: Record<Poste, Membre[]> = {
    Gardien: equipe.membres.filter((m) => m.poste === 'Gardien').sort((a, b) => a.numero - b.numero),
    Défenseur: equipe.membres.filter((m) => m.poste === 'Défenseur').sort((a, b) => a.numero - b.numero),
    Milieu: equipe.membres.filter((m) => m.poste === 'Milieu').sort((a, b) => a.numero - b.numero),
    Attaquant: equipe.membres.filter((m) => m.poste === 'Attaquant').sort((a, b) => a.numero - b.numero),
  };

  const clubCode = deriveClubCode(equipe.club);

  return (
    <div className="space-y-4">
      <div className="relative w-full aspect-[16/10] sm:aspect-[16/9] min-h-[420px] rounded-xl overflow-hidden bg-[#0D4A2B] pitch-stripes border border-[#0A3B22]">
        <svg
          viewBox="0 0 1000 620"
          preserveAspectRatio="none"
          className="absolute inset-0 w-full h-full pointer-events-none"
          aria-hidden="true"
        >
          <rect x="28" y="24" width="944" height="572" fill="none" stroke="rgba(255,255,255,0.34)" strokeWidth="2.5" />
          <line x1="28" y1="310" x2="972" y2="310" stroke="rgba(255,255,255,0.34)" strokeWidth="2.5" />
          <circle cx="500" cy="310" r="68" fill="none" stroke="rgba(255,255,255,0.34)" strokeWidth="2.5" />
          <circle cx="500" cy="310" r="4" fill="rgba(255,255,255,0.55)" />
          <rect x="275" y="24" width="450" height="106" fill="none" stroke="rgba(255,255,255,0.3)" strokeWidth="2" />
          <rect x="385" y="24" width="230" height="44" fill="none" stroke="rgba(255,255,255,0.3)" strokeWidth="2" />
          <path d="M 435 130 A 70 70 0 0 0 565 130" fill="none" stroke="rgba(255,255,255,0.28)" strokeWidth="2" />
          <rect x="275" y="490" width="450" height="106" fill="none" stroke="rgba(255,255,255,0.3)" strokeWidth="2" />
          <rect x="385" y="552" width="230" height="44" fill="none" stroke="rgba(255,255,255,0.3)" strokeWidth="2" />
          <path d="M 435 490 A 70 70 0 0 1 565 490" fill="none" stroke="rgba(255,255,255,0.28)" strokeWidth="2" />
        </svg>

        {equipe.membres.length === 0 ? (
          <div className="absolute inset-0 flex items-center justify-center p-6 text-center">
            <div className="bg-[#062817]/80 backdrop-blur-sm border border-white/15 rounded-lg px-6 py-4 text-white">
              <p className="font-display text-lg font-semibold">Aucun joueur inscrit</p>
              <p className="text-sm text-white/75 mt-1">
                Ajoutez des membres à cet effectif pour les placer sur le terrain.
              </p>
            </div>
          </div>
        ) : (
          POSTE_ORDER.map((poste) => {
            const players = byPoste[poste];
            if (players.length === 0) return null;
            return (
              <div
                key={poste}
                className={`absolute inset-x-4 sm:inset-x-10 -translate-y-1/2 flex flex-wrap items-center justify-center gap-3 sm:gap-6 ${LINE_POSITIONS[poste]}`}
              >
                {players.map((m) => {
                  const isSelected = selected?.numero === m.numero;
                  const shortName = m.nom.split(' ').slice(-1)[0];
                  return (
                    <button
                      key={m.numero}
                      type="button"
                      onClick={() => {
                        setSelected(isSelected ? null : m);
                        setConfirmRemove(false);
                      }}
                      className={`group flex flex-col items-center gap-1 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white transition-transform duration-150 ${
                        isSelected ? 'scale-110' : 'hover:scale-105'
                      }`}
                    >
                      <span
                        className={`w-10 h-10 sm:w-11 sm:h-11 rounded-full flex items-center justify-center font-mono text-sm font-semibold tabular-nums border-2 transition-colors ${
                          isSelected
                            ? 'bg-[#C8102E] text-white border-white shadow-md'
                            : poste === 'Gardien'
                              ? 'bg-[#F5F5F4] text-[#111916] border-[#0A3B22] shadow-sm'
                              : 'bg-white text-[#0D4A2B] border-white/80 shadow-sm'
                        }`}
                      >
                        {m.numero}
                      </span>
                      <span className="max-w-[96px] truncate text-[11px] sm:text-xs font-medium text-white bg-[#062817]/75 px-2 py-0.5 rounded">
                        {shortName}
                      </span>
                    </button>
                  );
                })}
              </div>
            );
          })
        )}

        <div className="absolute top-3.5 left-4 text-[11px] font-medium text-white/75 tracking-wide">
          {clubCode} · {equipe.categorie} · {equipe.saison}
        </div>
        <div className="absolute top-3.5 right-4 font-mono text-[11px] text-white/75 tabular-nums">
          {equipe.membres.length} joueur{equipe.membres.length > 1 ? 's' : ''}
        </div>
      </div>

      {selected ? (
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 px-5 py-4 bg-white border border-[#DFE4E1] rounded-xl animate-saga-in">
          <div className="flex items-center gap-3.5">
            <span className="w-10 h-10 rounded-lg bg-[#0D4A2B] text-white font-mono text-sm font-semibold tabular-nums flex items-center justify-center shrink-0">
              {selected.numero}
            </span>
            <div>
              <p className="font-display font-semibold text-[#111916] leading-tight">
                {selected.nom}
              </p>
              <p className="text-xs text-[#55635D] mt-0.5">
                {selected.poste} · {equipe.club} ({equipe.categorie})
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => onTransferPlayer(equipe, selected)}
              className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-semibold bg-[#0D4A2B] text-white hover:bg-[#0A3B22] transition-colors whitespace-nowrap shrink-0"
            >
              <ArrowLeftRight className="w-3.5 h-3.5" />
              Transférer
            </button>

            {confirmRemove ? (
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    onRemovePlayer(equipe, selected.numero);
                    setSelected(null);
                    setConfirmRemove(false);
                  }}
                  className="px-3 py-2 rounded-lg text-xs font-semibold bg-[#C8102E] text-white hover:bg-[#A50D26] transition-colors whitespace-nowrap shrink-0"
                >
                  Confirmer le retrait
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmRemove(false)}
                  className="px-2.5 py-2 rounded-lg text-xs font-medium text-[#55635D] hover:bg-[#F4F6F5] transition-colors whitespace-nowrap shrink-0"
                >
                  Annuler
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setConfirmRemove(true)}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium text-[#C8102E] border border-[#DFE4E1] hover:bg-[#FDF2F4] transition-colors whitespace-nowrap shrink-0"
              >
                <Trash2 className="w-3.5 h-3.5" />
                Retirer
              </button>
            )}

            <button
              type="button"
              onClick={() => {
                setSelected(null);
                setConfirmRemove(false);
              }}
              className="p-2 rounded-lg text-[#55635D] hover:bg-[#F4F6F5] transition-colors"
              aria-label="Fermer la fiche joueur"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      ) : (
        <p className="text-xs text-[#55635D]">
          Cliquez sur un numéro sur le terrain pour transférer ou retirer un joueur de l’effectif.
        </p>
      )}
    </div>
  );
}
