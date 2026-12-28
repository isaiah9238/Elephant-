import React, { useState } from 'react';
import { Trash2 } from 'lucide-react';
import { MandalaPreset } from '../types/mandala';
import { validatePresetName } from '../utils/kaleidoscopeMath';

interface VariationsSectionProps {
  presets: MandalaPreset[];
  activePresetId: string | null;
  onSelectPreset: (preset: MandalaPreset) => void;
  onSaveCustomPreset: (name: string) => void;
  onDeleteCustomPreset: (id: string) => void;
  cloudSyncSlot?: React.ReactNode;
}

export const VariationsSection: React.FC<VariationsSectionProps> = ({
  presets,
  activePresetId,
  onSelectPreset,
  onSaveCustomPreset,
  onDeleteCustomPreset,
  cloudSyncSlot,
}) => {
  const [nameInput, setNameInput] = useState('');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [savedFeedback, setSavedFeedback] = useState<string | null>(null);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const check = validatePresetName(nameInput);
    if (!check.valid) {
      setErrorMessage(check.error ?? 'Please enter a valid variation name.');
      setSavedFeedback(null);
      return;
    }
    setErrorMessage(null);
    onSaveCustomPreset(check.trimmed);
    setNameInput('');
    setSavedFeedback(`Saved "${check.trimmed}" to your variations.`);
  };

  return (
    <section
      id="variations"
      aria-labelledby="variations-heading"
      className="py-16 border-t border-slate-800/80"
    >
      {cloudSyncSlot}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-10">
        <div className="max-w-2xl">
          <p className="text-xs font-medium text-sky-400 mb-2">
            Curated &amp; Saved Configurations
          </p>
          <h2
            id="variations-heading"
            className="font-display text-2xl sm:text-3xl font-semibold text-slate-100 text-balance"
          >
            Crystalline Mandala Variations
          </h2>
          <p className="mt-2 text-sm text-slate-400 leading-relaxed">
            Switch between Gemini’s Twin-Star Prism, Dave’s Peridot &ldquo;Gem of the Sun&rdquo; solar olivine mandala, the 8-fold split cyan-and-amber elephant, the 12-petal lotus-crowned Bala Ganesha sanctuary, or save your own mirror-fold tuning.
          </p>
        </div>

        {/* Save Current Optical Tuning Form */}
        <form
          onSubmit={handleSubmit}
          noValidate
          className="w-full lg:w-auto flex flex-col gap-1.5"
        >
          <label
            htmlFor="custom-preset-name"
            className="text-xs font-medium text-slate-300"
          >
            Save current studio optics as a variation
          </label>
          <div className="flex items-center gap-2">
            <input
              id="custom-preset-name"
              type="text"
              value={nameInput}
              onChange={(e) => {
                setNameInput(e.target.value);
                if (errorMessage) setErrorMessage(null);
              }}
              placeholder="e.g. Midnight Lotus Prism"
              className="w-full sm:w-64 rounded-lg bg-[#0C1322] border border-slate-700 px-3.5 py-2 text-sm text-slate-100 placeholder:text-slate-500 focus-visible:outline-2 focus-visible:outline-sky-400"
            />
            <button
              type="submit"
              className="px-4 py-2 rounded-lg text-xs font-semibold bg-sky-500 text-slate-950 hover:bg-sky-400 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-300"
            >
              Save Variation
            </button>
          </div>
          {errorMessage && (
            <p role="alert" className="text-xs text-amber-300 mt-0.5">
              {errorMessage}
            </p>
          )}
          {savedFeedback && !errorMessage && (
            <p role="status" className="text-xs text-sky-300 mt-0.5">
              {savedFeedback}
            </p>
          )}
        </form>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {presets.map((preset) => {
          const isActive = activePresetId === preset.id;
          return (
            <div
              key={preset.id}
              className={`flex flex-col justify-between rounded-xl p-5 border transition-colors ${
                isActive
                  ? 'bg-[#101A2E] border-sky-400/60'
                  : 'bg-[#0C1322] border-slate-800/90 hover:border-slate-700'
              }`}
            >
              <div>
                <div className="flex items-center justify-between gap-2 text-xs text-slate-400 mb-2">
                  <span className="font-mono tabular-nums text-sky-300">
                    {preset.indexLabel}. Variation
                  </span>
                  {preset.isCustom && (
                    <button
                      type="button"
                      onClick={() => onDeleteCustomPreset(preset.id)}
                      aria-label={`Delete variation '${preset.name}'`}
                      className="p-1 rounded text-slate-400 hover:text-rose-300 focus-visible:outline-2 focus-visible:outline-sky-400"
                    >
                      <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                    </button>
                  )}
                </div>

                <h3 className="font-display text-lg font-semibold text-slate-100 mb-2">
                  {preset.name}
                </h3>

                <p className="text-xs text-slate-400 leading-relaxed mb-4">
                  {preset.description}
                </p>
              </div>

              <div className="pt-3 border-t border-slate-800/80 flex flex-col gap-3">
                <p className="text-xs text-slate-400 font-mono tabular-nums">
                  {preset.metadataLine}
                </p>
                <button
                  type="button"
                  onClick={() => onSelectPreset(preset)}
                  className={`w-full py-2 px-3 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-sky-400 ${
                    isActive
                      ? 'bg-sky-500/20 text-sky-200 border border-sky-400/40'
                      : 'bg-[#070B14] text-slate-200 border border-slate-700 hover:border-slate-500'
                  }`}
                >
                  {isActive ? 'Loaded in Studio' : `Load ${preset.name}`}
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
};
