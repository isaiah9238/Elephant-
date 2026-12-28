import React from 'react';

interface FirestoreErrorBoundaryProps {
  children: React.ReactNode;
}

interface FirestoreErrorBoundaryState {
  hasError: boolean;
  friendlyMessage: string;
}

export class FirestoreErrorBoundary extends React.Component<
  FirestoreErrorBoundaryProps,
  FirestoreErrorBoundaryState
> {
  constructor(props: FirestoreErrorBoundaryProps) {
    super(props);
    this.state = {
      hasError: false,
      friendlyMessage: '',
    };
  }

  static getDerivedStateFromError(error: unknown): FirestoreErrorBoundaryState {
    const raw = error instanceof Error ? error.message : String(error);
    let friendly =
      'Mandala Prism encountered an unexpected cloud sync error. Your local studio settings remain safe.';

    try {
      const parsed = JSON.parse(raw) as { error?: string; operationType?: string };
      if (parsed && typeof parsed.error === 'string') {
        if (parsed.error.toLowerCase().includes('quota exceeded')) {
          friendly =
            'Daily free-tier cloud sync quota has been reached and resets at midnight Pacific. Local studio controls remain available.';
        } else {
          friendly = `Cloud sync could not complete (${parsed.operationType ?? 'request'}): ${parsed.error}`;
        }
      }
    } catch {
      // Not a JSON FirestoreErrorInfo payload
    }

    return {
      hasError: true,
      friendlyMessage: friendly,
    };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#070B14] text-slate-100 flex items-center justify-center p-6">
          <div className="max-w-md w-full rounded-2xl bg-[#0C1322] border border-slate-800 p-6 space-y-4">
            <h1 className="font-display text-xl font-semibold text-slate-50">
              Studio Recovery Notice
            </h1>
            <p className="text-sm text-slate-300 leading-relaxed">
              {this.state.friendlyMessage}
            </p>
            <button
              type="button"
              onClick={() => this.setState({ hasError: false, friendlyMessage: '' })}
              className="px-4 py-2 rounded-lg text-xs font-semibold bg-sky-400 text-slate-950 hover:bg-sky-300 transition-colors"
            >
              Return to Mandala Studio
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
