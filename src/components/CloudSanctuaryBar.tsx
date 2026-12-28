import React, { useMemo, useState } from 'react';
import {
  Check,
  CheckCircle2,
  Cloud,
  Copy,
  Eye,
  EyeOff,
  LogIn,
  LogOut,
  RefreshCw,
} from 'lucide-react';
import type { User } from 'firebase/auth';
import {
  DavePeridotTribute,
  MandalaPreset,
  MotherDedication,
} from '../types/mandala';
import {
  SANCTUARY_SCHEMA_FIELDS,
  VARIATION_SCHEMA_FIELDS,
  buildViewableCloudPreview,
} from '../utils/cloudSyncValidation';

interface CloudSanctuaryBarProps {
  authReady: boolean;
  user: User | null;
  isSyncing: boolean;
  syncError: string | null;
  syncNotice: string | null;
  lastSyncedLabel: string | null;
  motherDedication: MotherDedication;
  daveTribute: DavePeridotTribute;
  customPresets: MandalaPreset[];
  onSignIn: () => void;
  onSignOut: () => void;
  onSyncNow: () => void;
}

type InspectorTab = 'sanctuary-doc' | 'variations-docs' | 'field-rules';

export const CloudSanctuaryBar: React.FC<CloudSanctuaryBarProps> = ({
  authReady,
  user,
  isSyncing,
  syncError,
  syncNotice,
  lastSyncedLabel,
  motherDedication,
  daveTribute,
  customPresets,
  onSignIn,
  onSignOut,
  onSyncNow,
}) => {
  const [isInspectorOpen, setIsInspectorOpen] = useState(true);
  const [activeTab, setActiveTab] = useState<InspectorTab>('sanctuary-doc');
  const [copiedTarget, setCopiedTarget] = useState<'json' | 'uid' | null>(null);

  const preview = useMemo(
    () =>
      buildViewableCloudPreview({
        uid: user?.uid ?? null,
        mother: motherDedication,
        dave: daveTribute,
        customPresets,
        timestampLabel: lastSyncedLabel ?? undefined,
      }),
    [user?.uid, motherDedication, daveTribute, customPresets, lastSyncedLabel]
  );

  const handleCopyText = async (text: string, target: 'json' | 'uid') => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedTarget(target);
      window.setTimeout(() => {
        setCopiedTarget((curr) => (curr === target ? null : curr));
      }, 2000);
    } catch {
      // Clipboard unavailable in restricted contexts
    }
  };

  const jsonToDisplay = useMemo(() => {
    if (activeTab === 'variations-docs') {
      return JSON.stringify(
        {
          collectionPath: preview.variationsCollectionPath,
          count: preview.variationsPreviewDocs.length,
          documents: preview.variationsPreviewDocs,
        },
        null,
        2
      );
    }
    return JSON.stringify(
      {
        documentPath: preview.sanctuaryPath,
        data: preview.sanctuaryPreviewDoc,
      },
      null,
      2
    );
  }, [activeTab, preview]);

  return (
    <div
      id="cloud-sync"
      className="scroll-mt-24 mb-12 rounded-2xl bg-[#0C1322] border border-slate-800/90 p-6 sm:p-8 space-y-6"
    >
      {/* Top Header & Primary Auth / Sync Controls */}
      <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-5">
        <div className="flex items-start gap-3.5 max-w-3xl">
          <Cloud
            className={`w-5 h-5 mt-1 shrink-0 ${
              user ? 'text-emerald-300' : 'text-sky-400'
            }`}
            aria-hidden="true"
          />
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2.5 text-xs">
              <span className="font-medium text-sky-400">
                Firestore Automatic Schema &amp; Private Backup
              </span>
              <span aria-hidden="true" className="text-slate-600">
                ·
              </span>
              <span className="font-mono tabular-nums text-slate-400">
                {preview.isLiveUid
                  ? `UID: ${preview.resolvedUid}`
                  : 'sanctuaries/{your-Firebase-Auth-UID}'}
              </span>
              {user && (
                <>
                  <span aria-hidden="true" className="text-slate-600">
                    ·
                  </span>
                  <span className="inline-flex items-center gap-1 text-emerald-300">
                    <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>{user.displayName || 'Google Account Verified'}</span>
                  </span>
                </>
              )}
            </div>

            <h3 className="font-display text-xl sm:text-2xl font-semibold text-slate-100 text-balance">
              {user
                ? 'Private Cloud Sanctuary Connected'
                : 'Automatic Cloud Sanctuary & Viewable Firestore Schema'}
            </h3>

            <p className="text-xs sm:text-sm text-slate-400 leading-relaxed">
              You don’t need to create tables or paste fields manually in the Firebase Console—Firestore creates collections and fields automatically as soon as the app saves your sanctuary and variations.
            </p>

            {syncError && (
              <p role="alert" className="text-xs text-rose-300 pt-1">
                {syncError}
              </p>
            )}
            {syncNotice && !syncError && (
              <p role="status" className="text-xs text-sky-300 pt-1">
                {syncNotice}
              </p>
            )}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={() => setIsInspectorOpen((prev) => !prev)}
            aria-expanded={isInspectorOpen}
            className="flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-medium bg-[#070B14] text-slate-200 border border-slate-700 hover:border-slate-500 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-sky-400"
          >
            {isInspectorOpen ? (
              <>
                <EyeOff className="w-3.5 h-3.5 text-sky-300" aria-hidden="true" />
                <span>Hide Schema Viewer</span>
              </>
            ) : (
              <>
                <Eye className="w-3.5 h-3.5 text-sky-300" aria-hidden="true" />
                <span>View Cloud Schema</span>
              </>
            )}
          </button>

          {!authReady ? (
            <span className="text-xs text-slate-500 px-2">Checking sync…</span>
          ) : user ? (
            <>
              <button
                type="button"
                disabled={isSyncing}
                onClick={onSyncNow}
                className="flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold bg-sky-400 text-slate-950 hover:bg-sky-300 disabled:opacity-60 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-300"
              >
                <RefreshCw
                  className={`w-3.5 h-3.5 ${isSyncing ? 'animate-spin' : ''}`}
                  aria-hidden="true"
                />
                <span>{isSyncing ? 'Syncing…' : 'Sync Sanctuary Now'}</span>
              </button>
              <button
                type="button"
                disabled={isSyncing}
                onClick={onSignOut}
                className="flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-medium bg-[#070B14] text-slate-200 border border-slate-700 hover:border-slate-500 disabled:opacity-60 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-sky-400"
              >
                <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Sign Out</span>
              </button>
            </>
          ) : (
            <button
              type="button"
              disabled={isSyncing}
              onClick={onSignIn}
              className="flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-semibold bg-sky-400 text-slate-950 hover:bg-sky-300 disabled:opacity-60 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-300"
            >
              <LogIn className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{isSyncing ? 'Connecting…' : 'Sign in with Google'}</span>
            </button>
          )}
        </div>
      </div>

      {/* Viewable 3-Step Automatic Setup Guide + Live Document & Schema Inspector */}
      {isInspectorOpen && (
        <div className="pt-6 border-t border-slate-800/80 space-y-6">
          {/* 3-Step Plain-Language Guide */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="space-y-1.5">
              <p className="font-mono text-xs tabular-nums text-sky-300">
                01. Automatic Schema Creation
              </p>
              <h4 className="font-display text-base font-semibold text-slate-100">
                No Manual Console Tables Needed
              </h4>
              <p className="text-xs text-slate-400 leading-relaxed">
                Firestore is schemaless at the console level—collections and validated fields are created automatically by the app the first time your data is saved.
              </p>
            </div>

            <div className="space-y-1.5">
              <p className="font-mono text-xs tabular-nums text-sky-300">
                02. Sign In Initializes Your Record
              </p>
              <h4 className="font-display text-base font-semibold text-slate-100">
                One Click Populates All Fields
              </h4>
              <p className="text-xs text-slate-400 leading-relaxed">
                Clicking <strong className="text-slate-200 font-medium">Sign in with Google</strong> automatically writes your <span className="font-mono text-slate-300">sanctuaries/&#123;UID&#125;</span> document and <span className="font-mono text-slate-300">variations</span> subcollection with server timestamps.
              </p>
            </div>

            <div className="space-y-1.5">
              <p className="font-mono text-xs tabular-nums text-sky-300">
                03. Strictly Keyed to Auth UID
              </p>
              <h4 className="font-display text-base font-semibold text-slate-100">
                Avoid Random or Email-Prefix IDs
              </h4>
              <p className="text-xs text-slate-400 leading-relaxed">
                Avoid manually naming Console documents with auto-generated IDs or an email prefix—security rules match the document ID strictly to your <strong className="text-slate-200 font-medium">Firebase Authentication User UID</strong> (<span className="text-slate-300">Authentication → Users</span>).
              </p>
              {preview.isLiveUid && (
                <button
                  type="button"
                  onClick={() => handleCopyText(preview.resolvedUid, 'uid')}
                  className="inline-flex items-center gap-1.5 pt-1 text-xs font-medium text-emerald-300 hover:text-emerald-200 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-emerald-300"
                >
                  {copiedTarget === 'uid' ? (
                    <>
                      <Check className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Copied Firebase Auth UID</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Copy Your Auth UID</span>
                    </>
                  )}
                </button>
              )}
            </div>
          </div>

          {/* Live Viewable Document & Blueprint Schema Tabs */}
          <div className="pt-5 border-t border-slate-800/80 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div
                role="tablist"
                aria-label="Firestore schema and live document viewer"
                className="flex flex-wrap items-center gap-1 p-1 rounded-lg bg-[#070B14] w-fit"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={activeTab === 'sanctuary-doc'}
                  onClick={() => setActiveTab('sanctuary-doc')}
                  className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-sky-400 ${
                    activeTab === 'sanctuary-doc'
                      ? 'bg-sky-500/20 text-sky-200'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  Sanctuary Document (15 Fields)
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={activeTab === 'variations-docs'}
                  onClick={() => setActiveTab('variations-docs')}
                  className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-sky-400 ${
                    activeTab === 'variations-docs'
                      ? 'bg-sky-500/20 text-sky-200'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  Variations Subcollection ({preview.variationsPreviewDocs.length})
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={activeTab === 'field-rules'}
                  onClick={() => setActiveTab('field-rules')}
                  className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-sky-400 ${
                    activeTab === 'field-rules'
                      ? 'bg-sky-500/20 text-sky-200'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  Blueprint Schema &amp; Rules
                </button>
              </div>

              <div className="flex items-center justify-between sm:justify-end gap-3 w-full sm:w-auto min-w-0 text-xs text-slate-400">
                <span className="font-mono tabular-nums truncate min-w-0">
                  {activeTab === 'variations-docs'
                    ? preview.variationsCollectionPath
                    : preview.sanctuaryPath}
                </span>
                {activeTab !== 'field-rules' && (
                  <button
                    type="button"
                    onClick={() => handleCopyText(jsonToDisplay, 'json')}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-[#070B14] text-slate-200 hover:text-white transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-sky-400"
                  >
                    {copiedTarget === 'json' ? (
                      <>
                        <Check className="w-3.5 h-3.5 text-emerald-300" aria-hidden="true" />
                        <span>Copied JSON</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5 text-sky-300" aria-hidden="true" />
                        <span>Copy Record JSON</span>
                      </>
                    )}
                  </button>
                )}
              </div>
            </div>

            {activeTab !== 'field-rules' ? (
              <div className="rounded-xl bg-[#070B14] p-4 overflow-x-auto">
                {activeTab === 'variations-docs' &&
                preview.variationsPreviewDocs.length === 0 ? (
                  <div className="py-3 text-xs text-slate-400 space-y-1">
                    <p className="text-slate-200 font-medium">
                      No custom variations saved yet in <span className="font-mono">{preview.variationsCollectionPath}</span>.
                    </p>
                    <p>
                      Enter a title in <strong className="text-slate-200 font-medium">Save current studio optics as a variation</strong> right below to create a live 18-field variation document and view its exact structure here.
                    </p>
                  </div>
                ) : (
                  <pre
                    data-testid="cloud-record-json-preview"
                    className="font-mono text-xs text-slate-200 leading-relaxed whitespace-pre-wrap break-words max-h-72 overflow-y-auto"
                  >
                    {jsonToDisplay}
                  </pre>
                )}
              </div>
            ) : (
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <div>
                  <p className="text-xs font-semibold text-slate-200 mb-2">
                    UserSanctuary · <span className="font-mono font-normal text-sky-300">/sanctuaries/&#123;userId&#125;</span> (15 fields)
                  </p>
                  <div className="rounded-xl bg-[#070B14] p-3.5 max-h-72 overflow-y-auto">
                    <table className="w-full text-left text-xs">
                      <thead>
                        <tr className="text-slate-400 border-b border-slate-800/90">
                          <th className="pb-2 pr-3 font-medium">Field</th>
                          <th className="pb-2 pr-3 font-medium">Type</th>
                          <th className="pb-2 font-medium">Security Rule</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-800/60">
                        {SANCTUARY_SCHEMA_FIELDS.map((row) => (
                          <tr key={row.field}>
                            <td className="py-1.5 pr-3 font-mono text-slate-200 whitespace-nowrap">
                              {row.field}
                            </td>
                            <td className="py-1.5 pr-3 font-mono text-sky-300 whitespace-nowrap">
                              {row.type}
                            </td>
                            <td className="py-1.5 text-slate-400">{row.rule}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>

                <div>
                  <p className="text-xs font-semibold text-slate-200 mb-2">
                    SavedVariation · <span className="font-mono font-normal text-sky-300">/sanctuaries/&#123;userId&#125;/variations/&#123;variationId&#125;</span> (18 fields)
                  </p>
                  <div className="rounded-xl bg-[#070B14] p-3.5 max-h-72 overflow-y-auto">
                    <table className="w-full text-left text-xs">
                      <thead>
                        <tr className="text-slate-400 border-b border-slate-800/90">
                          <th className="pb-2 pr-3 font-medium">Field</th>
                          <th className="pb-2 pr-3 font-medium">Type</th>
                          <th className="pb-2 font-medium">Security Rule</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-800/60">
                        {VARIATION_SCHEMA_FIELDS.map((row) => (
                          <tr key={row.field}>
                            <td className="py-1.5 pr-3 font-mono text-slate-200 whitespace-nowrap">
                              {row.field}
                            </td>
                            <td className="py-1.5 pr-3 font-mono text-sky-300 whitespace-nowrap">
                              {row.type}
                            </td>
                            <td className="py-1.5 text-slate-400">{row.rule}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
