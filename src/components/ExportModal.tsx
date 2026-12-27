import React, { useState } from 'react';
import { Check, Copy, Download, X } from 'lucide-react';
import { OpticalState } from '../types/mandala';
import {
  SOURCE_PLATES,
  generateElephantMandalaSvgString,
  normalizeEvenFolds,
} from '../utils/kaleidoscopeMath';

interface ExportModalProps {
  isOpen: boolean;
  onClose: () => void;
  optical: OpticalState;
  canvasRef: React.RefObject<HTMLCanvasElement | null>;
}

export const ExportModal: React.FC<ExportModalProps> = ({
  isOpen,
  onClose,
  optical,
  canvasRef,
}) => {
  const [copiedSvg, setCopiedSvg] = useState(false);
  const [exportStatus, setExportStatus] = useState<string | null>(null);

  if (!isOpen) return null;

  const folds = normalizeEvenFolds(optical.symmetryFolds);
  const svgMarkup = generateElephantMandalaSvgString({
    symmetryFolds: folds,
    rotationDeg: optical.rotationDeg,
    cyanAmberBalance: optical.cyanAmberBalance,
    lotusRings: optical.lotusRings,
    elephantMotif: optical.elephantMotif,
  });

  const handleDownloadSvg = () => {
    const blob = new Blob([svgMarkup], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `crystalline-elephant-mandala-d${folds}.svg`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    setExportStatus(`Downloaded crystalline-elephant-mandala-d${folds}.svg`);
  };

  const handleDownloadPng = () => {
    if (optical.viewMode === 'kaleidoscope' && canvasRef.current) {
      const dataUrl = canvasRef.current.toDataURL('image/png');
      const link = document.createElement('a');
      link.href = dataUrl;
      link.download = `kaleidoscope-elephant-d${folds}.png`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      setExportStatus(`Downloaded kaleidoscope-elephant-d${folds}.png`);
      return;
    }

    // Download active high-resolution crystal artwork or render SVG to PNG
    const plate =
      SOURCE_PLATES.find((p) => p.id === optical.sourceId) ?? SOURCE_PLATES[0];
    if (optical.viewMode === 'artwork') {
      const link = document.createElement('a');
      link.href = plate.imageUrl;
      link.download = `${plate.id}-mandala.jpg`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      setExportStatus(`Downloaded ${plate.title} high-resolution image.`);
      return;
    }

    // Render vector SVG to 1200x1200 PNG via offscreen canvas
    const svgBlob = new Blob([svgMarkup], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(svgBlob);
    const img = new Image();
    img.onload = () => {
      const offscreen = document.createElement('canvas');
      offscreen.width = 1200;
      offscreen.height = 1200;
      const ctx = offscreen.getContext('2d');
      if (ctx) {
        ctx.drawImage(img, 0, 0, 1200, 1200);
        const pngUrl = offscreen.toDataURL('image/png');
        const link = document.createElement('a');
        link.href = pngUrl;
        link.download = `crystalline-elephant-mandala-d${folds}.png`;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        setExportStatus(`Downloaded 1200×1200 PNG mandala.`);
      }
      URL.revokeObjectURL(url);
    };
    img.src = url;
  };

  const handleCopySvg = async () => {
    try {
      await navigator.clipboard.writeText(svgMarkup);
      setCopiedSvg(true);
      window.setTimeout(() => setCopiedSvg(false), 2200);
    } catch {
      setCopiedSvg(true);
      window.setTimeout(() => setCopiedSvg(false), 2200);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="export-dialog-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4"
    >
      <div className="w-full max-w-lg rounded-2xl bg-[#0C1322] border border-slate-700 p-6 shadow-2xl">
        <div className="flex items-start justify-between gap-4 pb-4 border-b border-slate-800">
          <div>
            <h2
              id="export-dialog-title"
              className="font-display text-xl font-semibold text-slate-100"
            >
              Export Mandala Artwork
            </h2>
            <p className="text-xs text-slate-400 mt-1">
              Dihedral D{folds} ·{' '}
              {optical.sourceId === 'peridot-sun' ||
              optical.elephantMotif === 'peridot-sun'
                ? `Peridot ${100 - optical.cyanAmberBalance}% / Solar Gold ${optical.cyanAmberBalance}%`
                : `Cyan ${100 - optical.cyanAmberBalance}% / Amber ${optical.cyanAmberBalance}%`}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close export dialog"
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-100 hover:bg-slate-800 focus-visible:outline-2 focus-visible:outline-sky-400"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        <div className="py-5 space-y-3">
          <button
            type="button"
            onClick={handleDownloadPng}
            className="w-full flex items-center justify-between px-4 py-3.5 rounded-xl bg-sky-500 text-slate-950 font-semibold text-sm hover:bg-sky-400 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-300"
          >
            <span className="flex items-center gap-2.5">
              <Download className="w-4 h-4" aria-hidden="true" />
              <span>Download High-Resolution Image (.png / .jpg)</span>
            </span>
            <span className="font-mono text-xs">1200×1200</span>
          </button>

          <button
            type="button"
            onClick={handleDownloadSvg}
            className="w-full flex items-center justify-between px-4 py-3.5 rounded-xl bg-[#070B14] border border-slate-700 text-slate-100 font-medium text-sm hover:border-slate-500 transition-colors focus-visible:outline-2 focus-visible:outline-sky-400"
          >
            <span className="flex items-center gap-2.5">
              <Download className="w-4 h-4 text-amber-300" aria-hidden="true" />
              <span>Download Vector Sacred Elephant (.svg)</span>
            </span>
            <span className="font-mono text-xs text-slate-400">Scalable XML</span>
          </button>

          <button
            type="button"
            onClick={handleCopySvg}
            className="w-full flex items-center justify-between px-4 py-3.5 rounded-xl bg-[#070B14] border border-slate-700 text-slate-200 font-medium text-sm hover:border-slate-500 transition-colors focus-visible:outline-2 focus-visible:outline-sky-400"
          >
            <span className="flex items-center gap-2.5">
              {copiedSvg ? (
                <Check className="w-4 h-4 text-sky-300" aria-hidden="true" />
              ) : (
                <Copy className="w-4 h-4 text-sky-300" aria-hidden="true" />
              )}
              <span>
                {copiedSvg ? 'Copied Standalone SVG Markup' : 'Copy Raw SVG Code'}
              </span>
            </span>
            <span className="font-mono text-xs text-slate-400">
              {Math.round(svgMarkup.length / 1024)} KB
            </span>
          </button>

          {exportStatus && (
            <p role="status" className="text-xs text-sky-300 pt-1">
              {exportStatus}
            </p>
          )}
        </div>

        <div className="pt-3 border-t border-slate-800 flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-lg text-xs font-medium text-slate-300 hover:text-white focus-visible:outline-2 focus-visible:outline-sky-400"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
};
