import React from 'react';
import { AlertTriangle, RotateCcw } from 'lucide-react';

interface Props {
  children: React.ReactNode;
}

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<Props, State> {
  constructor(props: Props) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): State {
    return {
      hasError: true,
      message: error.message || 'An unexpected error occurred.',
    };
  }

  render() {
    if (this.state.hasError) {
      let friendlyMessage = this.state.message;
      try {
        const parsed = JSON.parse(this.state.message);
        if (parsed.operationType && parsed.error) {
          friendlyMessage = `Database ${parsed.operationType} permission check: ${parsed.error}`;
        }
      } catch {
        // non-JSON error
      }

      return (
        <div className="min-h-screen flex items-center justify-center bg-[#FAF8F5] dark:bg-[#0A0A0C] p-6">
          <div className="max-w-lg w-full bg-white dark:bg-[#121216] border border-[#E7E2D8] dark:border-[#272522] rounded-xl p-6 shadow-sm">
            <div className="flex items-center gap-3 text-amber-600 dark:text-[#E5C98B] mb-3">
              <AlertTriangle className="w-5 h-5 shrink-0" />
              <h2 className="text-lg font-semibold text-[#111114] dark:text-[#F5F2EB]">
                Action Required or Session Interrupted
              </h2>
            </div>
            <p className="text-sm text-stone-600 dark:text-stone-300 mb-5 leading-relaxed">
              {friendlyMessage}
            </p>
            <button
              type="button"
              onClick={() => {
                this.setState({ hasError: false, message: '' });
                window.location.reload();
              }}
              className="inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold bg-[#141418] text-[#E5C98B] hover:bg-[#232329] dark:bg-[#D4AF6A] dark:text-[#0A0A0C] dark:hover:bg-[#E2C282] rounded-lg transition-colors cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
              Reload Application
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
