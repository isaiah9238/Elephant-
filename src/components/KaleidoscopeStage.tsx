import React, { useEffect, useRef, useState } from 'react';
import {
  OpticalState,
  SourcePlateId,
  ViewMode,
} from '../types/mandala';
import {
  SOURCE_PLATES,
  buildSectorAngles,
  computeSectorAngleDeg,
  computeSplitGradientMidpoints,
  normalizeEvenFolds,
} from '../utils/kaleidoscopeMath';

interface KaleidoscopeStageProps {
  optical: OpticalState;
  activeNoteLabel: string | null;
  onUpdateOptical: (patch: Partial<OpticalState>) => void;
  canvasRef: React.RefObject<HTMLCanvasElement | null>;
  isWarmEveningLight?: boolean;
  breathCueText?: string | null;
}

const VIEW_MODES: { id: ViewMode; label: string }[] = [
  { id: 'artwork', label: 'Elephant Mandala' },
  { id: 'kaleidoscope', label: 'Kaleidoscope Tube' },
  { id: 'vector', label: 'Sacred Vector' },
  { id: 'compare', label: 'Compare Original' },
];

export const KaleidoscopeStage: React.FC<KaleidoscopeStageProps> = ({
  optical,
  activeNoteLabel,
  onUpdateOptical,
  canvasRef,
  isWarmEveningLight = false,
  breathCueText = null,
}) => {
  const [failedImages, setFailedImages] = useState<Record<string, boolean>>({});
  const [loadedBitmaps, setLoadedBitmaps] = useState<Record<string, HTMLImageElement>>({});
  const dragStateRef = useRef<{
    dragging: boolean;
    startX: number;
    startY: number;
    baseOffsetX: number;
    baseOffsetY: number;
  }>({
    dragging: false,
    startX: 0,
    startY: 0,
    baseOffsetX: 0,
    baseOffsetY: 0,
  });

  const folds = normalizeEvenFolds(optical.symmetryFolds);
  const sectorAngles = buildSectorAngles(folds);
  const halfStep = Number((180 / folds).toFixed(2));
  const sectorDeg = computeSectorAngleDeg(folds);
  const { cyanStopPct, amberStopPct } = computeSplitGradientMidpoints(
    optical.cyanAmberBalance
  );
  const isGanesha = optical.elephantMotif === 'ganesha-lotus';
  const isGemini = optical.elephantMotif === 'gemini-prism';
  const isPeridot = optical.elephantMotif === 'peridot-sun';
  const isPeridotPalette =
    optical.viewMode === 'vector'
      ? isPeridot
      : optical.sourceId === 'peridot-sun' || isPeridot;

  const activePlate =
    SOURCE_PLATES.find((p) => p.id === optical.sourceId) ?? SOURCE_PLATES[0];
  const referencePlate =
    SOURCE_PLATES.find((p) => p.id === 'diamond-reference') ??
    SOURCE_PLATES[SOURCE_PLATES.length - 1];
  const elephantPlate =
    optical.sourceId === 'diamond-reference' ? SOURCE_PLATES[0] : activePlate;

  // Preload images for the Canvas 2D kaleidoscope mirror renderer
  useEffect(() => {
    SOURCE_PLATES.forEach((plate) => {
      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.referrerPolicy = 'no-referrer';
      img.onload = () => {
        setLoadedBitmaps((prev) => ({ ...prev, [plate.id]: img }));
      };
      img.onerror = () => {
        setFailedImages((prev) => ({ ...prev, [plate.id]: true }));
      };
      img.src = plate.imageUrl;
    });
  }, []);

  // Draw the dihedral mirror kaleidoscope on Canvas 2D whenever parameters or loaded image change
  useEffect(() => {
    if (optical.viewMode !== 'kaleidoscope') return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const size = canvas.width;
    const cx = size / 2;
    const cy = size / 2;
    const radius = size * 0.465;

    ctx.clearRect(0, 0, size, size);

    // Deep obsidian or emerald-forest starfield background
    const bgGrad = ctx.createRadialGradient(cx, cy, size * 0.05, cx, cy, size * 0.65);
    bgGrad.addColorStop(0, isPeridotPalette ? '#132a17' : '#101d35');
    bgGrad.addColorStop(0.55, isPeridotPalette ? '#07120a' : '#070c18');
    bgGrad.addColorStop(1, isPeridotPalette ? '#020503' : '#03050b');
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, size, size);

    const img =
      loadedBitmaps[optical.sourceId] ??
      loadedBitmaps['gemini-twin-star'] ??
      loadedBitmaps['elephant-crystal'];
    const numWedges = folds * 2;
    const wedgeAngle = (Math.PI * 2) / numWedges;
    const baseRotRad = (optical.rotationDeg * Math.PI) / 180;

    for (let i = 0; i < numWedges; i++) {
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(baseRotRad + i * wedgeAngle);

      // Clip a single optical mirror wedge
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.arc(0, 0, radius, -0.004, wedgeAngle + 0.004);
      ctx.closePath();
      ctx.clip();

      // Mirror every odd wedge across the radial axis for true dihedral reflection
      if (i % 2 === 1) {
        ctx.rotate(wedgeAngle);
        ctx.scale(1, -1);
      }

      if (img && img.complete && img.naturalWidth > 0) {
        ctx.save();
        // Sample across the top vertical (-90 deg) crystal split centerline by default
        ctx.rotate(-Math.PI / 2 - wedgeAngle / 2);
        const drawSpan = size * optical.zoomScale;
        const offsetX = optical.prismOffsetX * size * 0.45;
        const offsetY = optical.prismOffsetY * size * 0.45;
        ctx.drawImage(
          img,
          -drawSpan / 2 + offsetX,
          -drawSpan / 2 + offsetY,
          drawSpan,
          drawSpan
        );
        ctx.restore();
      } else {
        // Procedural crystalline fallback shards if bitmap is still decoding
        const shardGrad = ctx.createLinearGradient(0, 0, radius, radius * 0.4);
        shardGrad.addColorStop(0, '#ffffff');
        shardGrad.addColorStop(cyanStopPct / 100, isPeridotPalette ? '#84cc16' : '#38bdf8');
        shardGrad.addColorStop(amberStopPct / 100, '#f59e0b');
        shardGrad.addColorStop(1, isPeridotPalette ? '#07120a' : '#091224');
        ctx.fillStyle = shardGrad;
        ctx.fillRect(0, -20, radius, radius);
      }

      // Subtle refraction tint overlay based on user's balance slider
      const tintDelta = (optical.cyanAmberBalance - 50) / 100;
      if (Math.abs(tintDelta) > 0.03) {
        ctx.globalCompositeOperation = 'screen';
        ctx.fillStyle =
          tintDelta > 0
            ? `rgba(245, 158, 11, ${(tintDelta * 0.34).toFixed(3)})`
            : isPeridotPalette
              ? `rgba(132, 204, 22, ${(-tintDelta * 0.36).toFixed(3)})`
              : `rgba(56, 189, 248, ${(-tintDelta * 0.34).toFixed(3)})`;
        ctx.fillRect(0, 0, radius, radius);
        ctx.globalCompositeOperation = 'source-over';
      }

      // Hairline mirror seam highlight
      ctx.strokeStyle =
        i % 2 === 0
          ? isPeridotPalette
            ? 'rgba(163, 230, 53, 0.28)'
            : 'rgba(125, 211, 252, 0.24)'
          : 'rgba(251, 191, 36, 0.24)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(radius, 0);
      ctx.stroke();

      ctx.restore();
    }

    // Outer optical brass & crystal barrel rim
    ctx.save();
    ctx.strokeStyle = 'rgba(251, 191, 36, 0.52)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(cx, cy, radius, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = isPeridotPalette
      ? 'rgba(163, 230, 53, 0.42)'
      : 'rgba(56, 189, 248, 0.35)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.arc(cx, cy, radius + 9, 0, Math.PI * 2);
    ctx.stroke();

    // Center crystal starlight pinpoint
    const coreGrad = ctx.createRadialGradient(cx, cy, 0, cx, cy, 38);
    coreGrad.addColorStop(0, 'rgba(255, 255, 255, 0.92)');
    coreGrad.addColorStop(
      0.35,
      isPeridotPalette ? 'rgba(163, 230, 53, 0.42)' : 'rgba(125, 211, 252, 0.38)'
    );
    coreGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = coreGrad;
    ctx.beginPath();
    ctx.arc(cx, cy, 38, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }, [
    optical.viewMode,
    optical.sourceId,
    optical.rotationDeg,
    optical.zoomScale,
    optical.prismOffsetX,
    optical.prismOffsetY,
    optical.cyanAmberBalance,
    folds,
    cyanStopPct,
    amberStopPct,
    isPeridotPalette,
    loadedBitmaps,
    canvasRef,
  ]);

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    dragStateRef.current = {
      dragging: true,
      startX: e.clientX,
      startY: e.clientY,
      baseOffsetX: optical.prismOffsetX,
      baseOffsetY: optical.prismOffsetY,
    };
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!dragStateRef.current.dragging) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const dx = (e.clientX - dragStateRef.current.startX) / Math.max(200, rect.width);
    const dy = (e.clientY - dragStateRef.current.startY) / Math.max(200, rect.height);
    const nextX = Math.min(0.35, Math.max(-0.35, Number((dragStateRef.current.baseOffsetX + dx).toFixed(3))));
    const nextY = Math.min(0.35, Math.max(-0.35, Number((dragStateRef.current.baseOffsetY + dy).toFixed(3))));
    onUpdateOptical({ prismOffsetX: nextX, prismOffsetY: nextY });
  };

  const handlePointerUp = () => {
    dragStateRef.current.dragging = false;
  };

  const renderVectorSvg = (compact = false) => {
    const rightTuskPoints = isGanesha
      ? '560,572 535,578 554,616 579,606 568,596'
      : '560,572 535,578 568,650 615,625 585,615';
    const ringRadii = [265, 360, 448].slice(0, optical.lotusRings);
    const pulseRadius = activeNoteLabel ? 295 : 260;

    return (
      <svg
        viewBox="0 0 1000 1000"
        role="img"
        aria-label={`Sacred geometry crystalline ${
          isPeridot
            ? 'Peridot Gem of the Sun solar'
            : isGemini
              ? 'Gemini twin-star prism'
              : isGanesha
                ? 'lotus-crowned Ganesha'
                : 'elephant'
        } vector mandala with ${folds} symmetry folds`}
        className={`w-full h-full select-none ${compact ? 'max-h-[420px]' : 'max-h-[620px]'}`}
      >
        <defs>
          <radialGradient id="stageBgGrad" cx="50%" cy="50%" r="70%">
            <stop offset="0%" stopColor={isPeridot ? '#132a17' : '#101c33'} />
            <stop offset="48%" stopColor={isPeridot ? '#07120a' : '#070c18'} />
            <stop offset="100%" stopColor={isPeridot ? '#020503' : '#03050b'} />
          </radialGradient>
          <linearGradient id="stageSplitGlow" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor={isPeridot ? '#a3e635' : '#38e8ff'} />
            <stop offset={`${cyanStopPct}%`} stopColor={isPeridot ? '#d9f99d' : '#a8f0ff'} />
            <stop offset={`${amberStopPct}%`} stopColor={isPeridot ? '#fde047' : '#ffd27d'} />
            <stop offset="100%" stopColor={isPeridot ? '#eab308' : '#ff6a00'} />
          </linearGradient>
          <linearGradient id="stageCyanFacet" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor={isPeridot ? '#f7fee7' : '#ffffff'} stopOpacity="0.93" />
            <stop offset="40%" stopColor={isPeridot ? '#84cc16' : '#38e8ff'} stopOpacity="0.82" />
            <stop offset="100%" stopColor={isPeridot ? '#1a3d16' : '#0b4f6c'} stopOpacity="0.56" />
          </linearGradient>
          <linearGradient id="stageAmberFacet" x1="100%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor={isPeridot ? '#fefce8' : '#ffffff'} stopOpacity="0.93" />
            <stop offset="40%" stopColor={isPeridot ? '#eab308' : '#ffa62b'} stopOpacity="0.84" />
            <stop offset="100%" stopColor={isPeridot ? '#4d3800' : '#7a2600'} stopOpacity="0.58" />
          </linearGradient>
          <radialGradient id="stageCoreBurst" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor={isPeridot ? '#fef9c3' : '#ffffff'} stopOpacity="0.95" />
            <stop offset="26%" stopColor={isPeridot ? '#a3e635' : '#8ceeff'} stopOpacity="0.54" />
            <stop offset="58%" stopColor={isPeridot ? '#eab308' : '#ff8811'} stopOpacity="0.25" />
            <stop offset="100%" stopColor="#000000" stopOpacity="0" />
          </radialGradient>
          <filter id="stageCrystalGlow" x="-25%" y="-25%" width="150%" height="150%">
            <feGaussianBlur stdDeviation="4" result="blur1" />
            <feGaussianBlur stdDeviation="9" result="blur2" />
            <feMerge>
              <feMergeNode in="blur2" />
              <feMergeNode in="blur1" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>

        <rect width="1000" height="1000" fill="url(#stageBgGrad)" />

        <g
          filter="url(#stageCrystalGlow)"
          transform={`rotate(${Number(optical.rotationDeg.toFixed(1))} 500 500)`}
        >
          {ringRadii.map((r, idx) => (
            <circle
              key={r}
              cx="500"
              cy="500"
              r={r}
              fill="none"
              stroke="url(#stageSplitGlow)"
              strokeWidth={1.6 - idx * 0.25}
              opacity={0.76 - idx * 0.14}
            />
          ))}

          {sectorAngles.map((deg) => (
            <React.Fragment key={deg}>
              <g transform={`rotate(${deg} 500 500)`}>
                <polygon
                  points="500,48 566,208 500,318 434,208"
                  fill="none"
                  stroke="url(#stageSplitGlow)"
                  strokeWidth="1.5"
                  opacity="0.86"
                />
                <polygon
                  points="500,82 544,204 500,282 456,204"
                  fill="none"
                  stroke="#ffb347"
                  strokeWidth="1"
                  opacity="0.62"
                />
                <line
                  x1="466"
                  y1="145"
                  x2="534"
                  y2="212"
                  stroke={isPeridot ? '#facc15' : '#ff9e2c'}
                  strokeWidth="0.9"
                  opacity="0.65"
                />
                <line
                  x1="534"
                  y1="145"
                  x2="466"
                  y2="212"
                  stroke={isPeridot ? '#a3e635' : '#5ce1e6'}
                  strokeWidth="0.9"
                  opacity="0.65"
                />
                <circle cx="500" cy="142" r="3.2" fill="#ffffff" />
                <circle cx="500" cy="182" r="2.6" fill="#ffb703" />
              </g>

              <g transform={`rotate(${Number((deg + halfStep).toFixed(2))} 500 500)`}>
                <circle
                  cx="500"
                  cy="196"
                  r="44"
                  fill="none"
                  stroke={isPeridot ? '#84cc16' : '#38bdf8'}
                  strokeWidth="1.2"
                  opacity="0.72"
                />
                <circle
                  cx="500"
                  cy="196"
                  r="30"
                  fill="none"
                  stroke="#f59e0b"
                  strokeWidth="1.2"
                  opacity="0.82"
                />
                <circle
                  cx="500"
                  cy="196"
                  r="15"
                  fill="none"
                  stroke="#ffffff"
                  strokeWidth="1"
                  opacity="0.85"
                />
                <circle cx="500" cy="196" r="3.8" fill="#fbbf24" />
                <line
                  x1="500"
                  y1="36"
                  x2="500"
                  y2="355"
                  stroke="url(#stageSplitGlow)"
                  strokeWidth="0.8"
                  opacity="0.45"
                />
              </g>
            </React.Fragment>
          ))}
        </g>

        <circle cx="500" cy="500" r={pulseRadius} fill="url(#stageCoreBurst)" />

        <g stroke="url(#stageSplitGlow)" strokeWidth="1.2" opacity="0.55" filter="url(#stageCrystalGlow)">
          <line x1="500" y1="75" x2="500" y2="925" />
          <line x1="75" y1="500" x2="925" y2="500" />
          <line x1="195" y1="195" x2="805" y2="805" />
          <line x1="805" y1="195" x2="195" y2="805" />
        </g>

        <g filter="url(#stageCrystalGlow)" stroke="#ffffff" strokeLinejoin="round">
          {isPeridot && (
            <g stroke="#fef08a" strokeWidth="1.35">
              <line x1="500" y1="168" x2="500" y2="212" stroke="#fde047" strokeWidth="1.8" />
              <line x1="436" y1="192" x2="462" y2="226" stroke="#a3e635" strokeWidth="1.5" />
              <line x1="564" y1="192" x2="538" y2="226" stroke="#fde047" strokeWidth="1.5" />
              <line x1="398" y1="258" x2="438" y2="264" stroke="#a3e635" strokeWidth="1.5" />
              <line x1="602" y1="258" x2="562" y2="264" stroke="#fde047" strokeWidth="1.5" />
              <polygon
                points="474,216 526,216 558,248 558,294 526,326 474,326 442,294 442,248"
                fill="url(#stageCyanFacet)"
                stroke="#fde047"
                strokeWidth="2"
              />
              <polygon
                points="484,234 516,234 538,256 538,286 516,308 484,308 462,286 462,256"
                fill="#bef264"
                fillOpacity="0.88"
                stroke="#ffffff"
                strokeWidth="1.3"
              />
              <line x1="474" y1="216" x2="484" y2="234" stroke="#ffffff" strokeWidth="1" />
              <line x1="526" y1="216" x2="516" y2="234" stroke="#ffffff" strokeWidth="1" />
              <line x1="558" y1="248" x2="538" y2="256" stroke="#ffffff" strokeWidth="1" />
              <line x1="558" y1="294" x2="538" y2="286" stroke="#ffffff" strokeWidth="1" />
              <line x1="526" y1="326" x2="516" y2="308" stroke="#ffffff" strokeWidth="1" />
              <line x1="474" y1="326" x2="484" y2="308" stroke="#ffffff" strokeWidth="1" />
              <line x1="442" y1="294" x2="462" y2="286" stroke="#ffffff" strokeWidth="1" />
              <line x1="442" y1="248" x2="462" y2="256" stroke="#ffffff" strokeWidth="1" />
              <circle cx="500" cy="271" r="6" fill="#fef9c3" />
            </g>
          )}
          {isGemini && (
            <g stroke="#ffffff" strokeWidth="1.3">
              <line
                x1="336"
                y1="252"
                x2="500"
                y2="274"
                stroke="#38e8ff"
                strokeWidth="1.1"
                opacity="0.82"
              />
              <line
                x1="664"
                y1="252"
                x2="500"
                y2="274"
                stroke="#ffb347"
                strokeWidth="1.1"
                opacity="0.82"
              />
              <polygon
                points="356,314 386,242 412,286 432,246 442,308 402,332"
                fill="url(#stageCyanFacet)"
              />
              <polygon
                points="644,314 614,242 588,286 568,246 558,308 598,332"
                fill="url(#stageAmberFacet)"
              />
              <path
                d="M500,192 Q507,266 556,274 Q507,282 500,346 Q493,282 444,274 Q493,266 500,192 Z"
                fill="url(#stageSplitGlow)"
                stroke="#ffffff"
                strokeWidth="1.6"
              />
              <circle cx="336" cy="252" r="5.5" fill="#7ef9ff" />
              <circle cx="664" cy="252" r="5.5" fill="#ffd27d" />
              <circle cx="500" cy="274" r="4.8" fill="#ffffff" />
            </g>
          )}
          {isGanesha && (
            <g stroke="#ffffff" strokeWidth="1.3">
              <polygon points="500,248 474,306 500,338 526,306" fill="#e0f7ff" />
              <polygon points="452,272 444,324 484,344 474,306" fill="url(#stageCyanFacet)" />
              <polygon points="548,272 556,324 516,344 526,306" fill="url(#stageAmberFacet)" />
              <polygon points="418,302 426,352 468,356 444,324" fill="url(#stageCyanFacet)" />
              <polygon points="582,302 574,352 532,356 556,324" fill="url(#stageAmberFacet)" />
              <circle cx="500" cy="242" r="4.5" fill="#ffffff" />
            </g>
          )}

          {/* Left Ear (Primary Crystal Facets) */}
          <g fill="url(#stageCyanFacet)" strokeWidth="1.4">
            <polygon points="430,410 300,340 245,445 340,480" />
            <polygon points="340,480 245,445 265,565 365,545" />
            <polygon points="365,545 265,565 335,630 415,580" />
            <polygon points="430,410 340,480 415,510" />
            <polygon points="415,510 340,480 365,545 425,550" />
            <line
              x1="300"
              y1="340"
              x2="340"
              y2="480"
              stroke={isPeridot ? '#d9f99d' : '#7ef9ff'}
              strokeWidth="1"
            />
            <line
              x1="245"
              y1="445"
              x2="365"
              y2="545"
              stroke={isPeridot ? '#d9f99d' : '#7ef9ff'}
              strokeWidth="1"
            />
          </g>

          {/* Right Ear (Solar Crystal Facets) */}
          <g fill="url(#stageAmberFacet)" strokeWidth="1.4">
            <polygon points="570,410 700,340 755,445 660,480" />
            <polygon points="660,480 755,445 735,565 635,545" />
            <polygon points="635,545 735,565 665,630 585,580" />
            <polygon points="570,410 660,480 585,510" />
            <polygon points="585,510 660,480 635,545 575,550" />
            <line
              x1="700"
              y1="340"
              x2="660"
              y2="480"
              stroke={isPeridot ? '#fde047' : '#ffcc66'}
              strokeWidth="1"
            />
            <line
              x1="755"
              y1="445"
              x2="635"
              y2="545"
              stroke={isPeridot ? '#fde047' : '#ffcc66'}
              strokeWidth="1"
            />
          </g>

          <polygon points="500,335 430,410 500,445" fill="url(#stageCyanFacet)" strokeWidth="1.6" />
          <polygon points="500,335 570,410 500,445" fill="url(#stageAmberFacet)" strokeWidth="1.6" />
          <polygon points="430,410 415,510 465,515 500,445" fill="url(#stageCyanFacet)" strokeWidth="1.5" />
          <polygon points="570,410 585,510 535,515 500,445" fill="url(#stageAmberFacet)" strokeWidth="1.5" />

          <polygon
            points="500,385 528,430 500,475 472,430"
            fill="#ffffff"
            fillOpacity="0.88"
            stroke="url(#stageSplitGlow)"
            strokeWidth="2"
          />
          {isPeridot ? (
            <g stroke="#1a2e05" strokeWidth="1.8">
              <polygon points="500,406 516,430 500,454 484,430" fill="#84cc16" />
              <circle cx="500" cy="430" r="4.2" fill="#fef08a" stroke="none" />
            </g>
          ) : isGemini ? (
            <g stroke="#0f172a" strokeWidth="2" strokeLinecap="round">
              <line x1="488" y1="416" x2="512" y2="416" />
              <line x1="488" y1="444" x2="512" y2="444" />
              <line x1="494" y1="416" x2="494" y2="444" />
              <line x1="506" y1="416" x2="506" y2="444" />
            </g>
          ) : (
            <circle cx="500" cy="430" r="5" fill="#ffffff" />
          )}

          <polygon
            points="430,492 458,485 466,502 440,508"
            fill={isPeridot ? '#d9f99d' : '#a8f9ff'}
            stroke="#ffffff"
            strokeWidth="1.5"
          />
          <polygon points="570,492 542,485 534,502 560,508" fill="#ffe08a" stroke="#ffffff" strokeWidth="1.5" />

          <polygon points="415,510 425,575 468,565 465,515" fill="url(#stageCyanFacet)" strokeWidth="1.4" />
          <polygon points="585,510 575,575 532,565 535,515" fill="url(#stageAmberFacet)" strokeWidth="1.4" />

          <polygon
            points="440,572 465,578 432,650 385,625 415,615"
            fill={isPeridot ? '#f7fee7' : '#e0fbff'}
            stroke={isPeridot ? '#a3e635' : '#5ce1e6'}
            strokeWidth="1.6"
          />
          <polygon points={rightTuskPoints} fill="#fff3d1" stroke="#ffa62b" strokeWidth="1.6" />

          <polygon points="500,475 465,515 468,565 500,555" fill="url(#stageCyanFacet)" strokeWidth="1.5" />
          <polygon points="500,475 535,515 532,565 500,555" fill="url(#stageAmberFacet)" strokeWidth="1.5" />
          <polygon points="500,555 468,565 474,620 500,612" fill="url(#stageCyanFacet)" strokeWidth="1.5" />
          <polygon points="500,555 532,565 526,620 500,612" fill="url(#stageAmberFacet)" strokeWidth="1.5" />
          <polygon points="500,612 474,620 482,675 500,668" fill="url(#stageCyanFacet)" strokeWidth="1.5" />
          <polygon points="500,612 526,620 518,675 500,668" fill="url(#stageAmberFacet)" strokeWidth="1.5" />
          <polygon
            points="500,668 482,675 500,725 518,675"
            fill="url(#stageSplitGlow)"
            stroke="#ffffff"
            strokeWidth="1.6"
          />
        </g>
      </svg>
    );
  };

  const renderArtworkWithSacredRing = (plateId: SourcePlateId) => {
    const plate = SOURCE_PLATES.find((p) => p.id === plateId) ?? SOURCE_PLATES[0];
    const hasError = failedImages[plate.id];
    const isPeridotArt = plate.id === 'peridot-sun';

    return (
      <div className="relative w-full max-w-[500px] aspect-square mx-auto rounded-xl overflow-hidden bg-[#050914] border border-slate-800/90">
        {!hasError ? (
          <img
            src={plate.imageUrl}
            alt={`${plate.title} — ${plate.subtitle}`}
            referrerPolicy="no-referrer"
            onError={() =>
              setFailedImages((prev) => ({ ...prev, [plate.id]: true }))
            }
            className="w-full h-full object-cover"
          />
        ) : (
          renderVectorSvg()
        )}

        {/* Interactive Rotating Dihedral Sacred-Geometry Ring Overlay */}
        <svg
          viewBox="0 0 1000 1000"
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 w-full h-full"
        >
          <defs>
            <linearGradient id="overlayRingGrad" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor={isPeridotArt ? '#a3e635' : '#38bdf8'} />
              <stop
                offset={`${cyanStopPct}%`}
                stopColor={isPeridotArt ? '#d9f99d' : '#7dd3fc'}
              />
              <stop offset={`${amberStopPct}%`} stopColor="#fcd34d" />
              <stop offset="100%" stopColor="#f59e0b" />
            </linearGradient>
          </defs>
          <g
            transform={`rotate(${Number(optical.rotationDeg.toFixed(1))} 500 500)`}
            opacity="0.55"
          >
            {[462, 434, 396].slice(0, optical.lotusRings).map((r, i) => (
              <circle
                key={r}
                cx="500"
                cy="500"
                r={r}
                fill="none"
                stroke="url(#overlayRingGrad)"
                strokeWidth={1.6 - i * 0.3}
                strokeDasharray={i === 1 ? '8 6' : undefined}
              />
            ))}
            {sectorAngles.map((deg) => (
              <g key={deg} transform={`rotate(${deg} 500 500)`}>
                <line
                  x1="500"
                  y1="26"
                  x2="500"
                  y2="78"
                  stroke="url(#overlayRingGrad)"
                  strokeWidth="1.8"
                />
                <circle cx="500" cy="38" r="3.5" fill="#fde68a" />
              </g>
            ))}
          </g>
          {activeNoteLabel && (
            <circle
              cx="500"
              cy="500"
              r="474"
              fill="none"
              stroke="#7dd3fc"
              strokeWidth="2.5"
              opacity="0.7"
            />
          )}
        </svg>

        <div className="pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/80 via-black/35 to-transparent px-5 py-3.5 flex items-center justify-between gap-4">
          <div className="text-xs text-slate-200 truncate">
            <span className="font-semibold text-white">{plate.title}</span>
            <span className="text-slate-400" aria-hidden="true">{' · '}</span>
            <span className="text-slate-300">{plate.subtitle}</span>
          </div>
          <span className="text-xs font-mono tabular-nums text-sky-300 shrink-0">
            D{folds} · {sectorDeg}°
          </span>
        </div>
      </div>
    );
  };

  return (
    <div
      className="flex flex-col justify-between rounded-2xl bg-[#0C1322] border border-slate-800/90 p-5 sm:p-6"
      data-view-mode={optical.viewMode}
      data-folds={folds}
      data-source={optical.sourceId}
    >
      {/* Top Toolbar: View Switcher + Artwork Plate Selector */}
      <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-800/80">
        <div
          role="tablist"
          aria-label="Mandala display mode"
          className="flex flex-wrap items-center gap-1 p-1 rounded-lg bg-[#070B14] border border-slate-800"
        >
          {VIEW_MODES.map((mode) => {
            const active = optical.viewMode === mode.id;
            return (
              <button
                key={mode.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => onUpdateOptical({ viewMode: mode.id })}
                className={`px-2.5 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-400 ${
                  active
                    ? 'bg-sky-500/20 text-sky-200 border border-sky-400/40'
                    : 'text-slate-400 hover:text-slate-100 border border-transparent'
                }`}
              >
                {mode.label}
              </button>
            );
          })}
        </div>

        {/* Source Plate Selector when in Artwork or Kaleidoscope mode */}
        {(optical.viewMode === 'artwork' || optical.viewMode === 'kaleidoscope') && (
          <div className="flex items-center gap-2">
            <label
              htmlFor="source-plate-select"
              className="text-xs text-slate-400 whitespace-nowrap shrink-0"
            >
              Crystal Plate
            </label>
            <select
              id="source-plate-select"
              value={optical.sourceId}
              onChange={(e) => {
                const nextSource = e.target.value as SourcePlateId;
                const matchedPlate = SOURCE_PLATES.find((p) => p.id === nextSource);
                onUpdateOptical({
                  sourceId: nextSource,
                  elephantMotif: matchedPlate ? matchedPlate.motif : optical.elephantMotif,
                });
              }}
              className="rounded-lg bg-[#070B14] border border-slate-700 px-3 py-1.5 text-xs font-medium text-slate-100 focus-visible:outline-2 focus-visible:outline-sky-400"
            >
              {SOURCE_PLATES.map((plate) => (
                <option key={plate.id} value={plate.id}>
                  {plate.title}
                </option>
              ))}
            </select>
          </div>
        )}

        {/* Motif Toggle when in Sacred Vector mode */}
        {optical.viewMode === 'vector' && (
          <div className="flex flex-wrap items-center gap-1 p-1 rounded-lg bg-[#070B14] border border-slate-800">
            <button
              type="button"
              onClick={() => onUpdateOptical({ elephantMotif: 'gemini-prism' })}
              className={`px-2 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                isGemini
                  ? 'bg-sky-500/20 text-sky-200 border border-sky-400/40'
                  : 'text-slate-400 hover:text-slate-200 border border-transparent'
              }`}
            >
              Twin-Star
            </button>
            <button
              type="button"
              onClick={() => onUpdateOptical({ elephantMotif: 'peridot-sun' })}
              className={`px-2 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                isPeridot
                  ? 'bg-lime-500/20 text-lime-200 border border-lime-400/40'
                  : 'text-slate-400 hover:text-slate-200 border border-transparent'
              }`}
            >
              Peridot Sun
            </button>
            <button
              type="button"
              onClick={() => onUpdateOptical({ elephantMotif: 'ganesha-lotus' })}
              className={`px-2 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                isGanesha
                  ? 'bg-amber-500/20 text-amber-200 border border-amber-400/40'
                  : 'text-slate-400 hover:text-slate-200 border border-transparent'
              }`}
            >
              Lotus Crown
            </button>
            <button
              type="button"
              onClick={() => onUpdateOptical({ elephantMotif: 'classic-twin' })}
              className={`px-2 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                !isGanesha && !isGemini && !isPeridot
                  ? 'bg-sky-500/20 text-sky-200 border border-sky-400/40'
                  : 'text-slate-400 hover:text-slate-200 border border-transparent'
              }`}
            >
              Classic Twin
            </button>
          </div>
        )}
      </div>

      {/* Main Optical Viewport */}
      <div
        className={`relative my-3.5 flex items-center justify-center min-h-0 lg:min-h-[490px] transition-[filter] duration-200 ${
          isWarmEveningLight ? 'sepia-[0.18] brightness-95' : ''
        }`}
      >
        {optical.viewMode === 'artwork' && renderArtworkWithSacredRing(optical.sourceId)}

        {optical.viewMode === 'kaleidoscope' && (
          <div className="relative w-full max-w-[500px] aspect-square mx-auto rounded-xl overflow-hidden bg-[#03050b] border border-slate-800/90">
            <canvas
              ref={canvasRef}
              width={900}
              height={900}
              data-testid="kaleidoscope-canvas"
              aria-label={`Interactive ${folds}-fold optical mirror kaleidoscope canvas. Drag across the lens to shift the crystalline prism focal point.`}
              onPointerDown={handlePointerDown}
              onPointerMove={handlePointerMove}
              onPointerUp={handlePointerUp}
              onPointerCancel={handlePointerUp}
              className="w-full h-full cursor-grab active:cursor-grabbing touch-none"
            />
            <div className="pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/80 via-black/35 to-transparent px-5 py-3 flex items-center justify-between gap-4 text-xs text-slate-300">
              <span>Drag across the mirror lens to shift crystal refraction</span>
              <span className="font-mono tabular-nums text-amber-300 shrink-0">
                Offset {Math.round(optical.prismOffsetX * 100)}%,{' '}
                {Math.round(optical.prismOffsetY * 100)}%
              </span>
            </div>
          </div>
        )}

        {optical.viewMode === 'vector' && (
          <div className="relative w-full max-w-[500px] aspect-square mx-auto rounded-xl overflow-hidden bg-[#040711] border border-slate-800/90">
            {renderVectorSvg()}
            <div className="pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/80 via-black/35 to-transparent px-5 py-3 flex items-center justify-between gap-4 text-xs text-slate-300">
              <span>
                {isPeridot
                  ? 'Peridot Gem of the Sun · Octagonal Solar Olivine Crown'
                  : isGemini
                    ? 'Gemini Twin-Star Crest · Castor & Pollux Constellation'
                    : isGanesha
                      ? 'Bala Ganesha Lotus Crown · Traditional Broken Right Tusk'
                      : 'Crystalline Faceted Elephant · Symmetrical Twin Tusks'}
              </span>
              <span
                className={`font-mono tabular-nums shrink-0 ${
                  isPeridot ? 'text-lime-300' : 'text-sky-300'
                }`}
              >
                SVG 1000×1000
              </span>
            </div>
          </div>
        )}

        {optical.viewMode === 'compare' && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5 w-full items-stretch">
            <div className="flex flex-col gap-2.5">
              <div className="aspect-square rounded-xl overflow-hidden bg-[#050914] border border-slate-800">
                {!failedImages[referencePlate.id] ? (
                  <img
                    src={referencePlate.imageUrl}
                    alt="Original octagonal diamond kaleidoscope mandala"
                    referrerPolicy="no-referrer"
                    onError={() =>
                      setFailedImages((prev) => ({
                        ...prev,
                        [referencePlate.id]: true,
                      }))
                    }
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center p-6 text-center text-xs text-slate-400">
                    Original 8-Fold Diamond Reference Plate
                  </div>
                )}
              </div>
              <div className="flex items-center justify-between text-xs text-slate-400 px-1">
                <span className="font-medium text-slate-200">Original Diamond Prism</span>
                <span className="font-mono tabular-nums">Reference · D8</span>
              </div>
            </div>

            <div className="flex flex-col gap-2.5">
              <div
                className={`aspect-square rounded-xl overflow-hidden bg-[#050914] border ${
                  elephantPlate.id === 'peridot-sun'
                    ? 'border-lime-400/45'
                    : 'border-sky-500/40'
                }`}
              >
                {!failedImages[elephantPlate.id] ? (
                  <img
                    src={elephantPlate.imageUrl}
                    alt={`${elephantPlate.title} custom elephant adaptation`}
                    referrerPolicy="no-referrer"
                    onError={() =>
                      setFailedImages((prev) => ({
                        ...prev,
                        [elephantPlate.id]: true,
                      }))
                    }
                    className="w-full h-full object-cover"
                  />
                ) : (
                  renderVectorSvg(true)
                )}
              </div>
              <div className="flex items-center justify-between text-xs text-slate-400 px-1">
                <span
                  className={`font-medium ${
                    elephantPlate.id === 'peridot-sun' ? 'text-lime-200' : 'text-sky-200'
                  }`}
                >
                  {elephantPlate.title}
                </span>
                <span className="font-mono tabular-nums text-amber-300">
                  Custom Elephant · D{folds}
                </span>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Bottom Unboxed Metadata Line (Zero-Pill Discipline) */}
      <div className="pt-4 border-t border-slate-800/80 flex flex-wrap items-center justify-between gap-3 text-xs text-slate-400">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-slate-200 font-medium">Dihedral Group D{folds}</span>
          <span aria-hidden="true">·</span>
          <span className="font-mono tabular-nums">{folds} Radial Sectors ({sectorDeg}°)</span>
          <span aria-hidden="true">·</span>
          <span className="font-mono tabular-nums">
            {isPeridotPalette
              ? `Peridot ${100 - optical.cyanAmberBalance}% / Solar Gold ${optical.cyanAmberBalance}%`
              : `Cyan ${100 - optical.cyanAmberBalance}% / Amber ${optical.cyanAmberBalance}%`}
          </span>
        </div>
        <div className="font-mono tabular-nums text-slate-300">
          {breathCueText
            ? `Breath: ${breathCueText}`
            : activeNoteLabel
              ? `Chime Resonance: ${activeNoteLabel}`
              : `Angle: ${Math.round(optical.rotationDeg)}°`}
        </div>
      </div>
    </div>
  );
};
