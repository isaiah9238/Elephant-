import React from 'react';
import { OpticalState } from '../types/mandala';
import { GEOMETRY_STAGES } from '../utils/kaleidoscopeMath';

interface GeometryStagesSectionProps {
  currentFolds: number;
  onApplyStage: (patch: Partial<OpticalState>) => void;
}

export const GeometryStagesSection: React.FC<GeometryStagesSectionProps> = ({
  currentFolds,
  onApplyStage,
}) => {
  return (
    <section
      id="geometry"
      aria-labelledby="geometry-heading"
      className="py-16 border-t border-slate-800/80"
    >
      <div className="max-w-2xl mb-10">
        <p className="text-xs font-medium text-sky-400 mb-2">
          Optical Mirror Mathematics
        </p>
        <h2
          id="geometry-heading"
          className="font-display text-2xl sm:text-3xl font-semibold text-slate-100 text-balance"
        >
          How Kaleidoscope Mirrors Build Sacred Geometry
        </h2>
        <p className="mt-2 text-sm text-slate-400 leading-relaxed">
          Inside a classic optical kaleidoscope tube, two inclined mirrors reflect a single illuminated crystal wedge into a closed dihedral star ring.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {GEOMETRY_STAGES.map((stage) => {
          const isMatched = stage.applyPatch.symmetryFolds === currentFolds;
          return (
            <div
              key={stage.id}
              className="flex flex-col justify-between rounded-xl bg-[#0C1322] border border-slate-800/90 p-6"
            >
              <div>
                <p className="text-xs font-medium text-sky-300 mb-2">
                  {stage.numberLabel}
                </p>
                <h3 className="font-display text-xl font-semibold text-slate-100 mb-2">
                  {stage.title}
                </h3>
                <p className="text-xs font-mono tabular-nums text-amber-300/90 mb-3">
                  {stage.formulaText}
                </p>
                <p className="text-sm text-slate-400 leading-relaxed mb-6">
                  {stage.summary}
                </p>
              </div>

              <button
                type="button"
                onClick={() => {
                  onApplyStage(stage.applyPatch);
                  document
                    .getElementById('studio')
                    ?.scrollIntoView({ behavior: 'smooth' });
                }}
                className={`w-full py-2.5 px-4 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-sky-400 ${
                  isMatched
                    ? 'bg-sky-500/20 text-sky-200 border border-sky-400/40'
                    : 'bg-[#070B14] text-slate-200 border border-slate-700 hover:border-slate-500'
                }`}
              >
                {isMatched
                  ? `Active Symmetry (${currentFolds} Folds)`
                  : `Inspect ${stage.applyPatch.symmetryFolds}-Fold Stage`}
              </button>
            </div>
          );
        })}
      </div>
    </section>
  );
};
