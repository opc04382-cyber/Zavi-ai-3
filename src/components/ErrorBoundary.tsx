import { Component, type ErrorInfo, type ReactNode } from "react";
import { OFFICIAL_LOGO_SRC } from "../config/brand";

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends Component<Props, State> {
  state: State = {
    hasError: false,
    message: "",
  };

  static getDerivedStateFromError(error: Error): State {
    let message = error.message || "Unexpected application error.";
    try {
      const parsed = JSON.parse(error.message) as {
        error?: string;
        operationType?: string;
        path?: string;
      };
      if (parsed.error && parsed.operationType) {
        message = `Database ${parsed.operationType} on ${parsed.path ?? "document"}: ${parsed.error}`;
      }
    } catch {
      // keep standard error message
    }
    return { hasError: true, message };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error("Faizan Service ErrorBoundary:", error, info);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-black text-white flex items-center justify-center p-6">
          <div className="max-w-md w-full rounded-3xl border border-[#8DC63F]/30 bg-[#080d0b] p-7 text-center space-y-4">
            <img
              src={OFFICIAL_LOGO_SRC}
              alt="Faizan Service logo"
              className="mx-auto size-14 rounded-2xl object-contain"
            />
            <h1 className="text-xl font-semibold">Faizan Service Recovery</h1>
            <p className="text-sm text-[#C0C0C0] break-words">
              {this.state.message}
            </p>
            <button
              type="button"
              onClick={() => {
                this.setState({ hasError: false, message: "" });
                window.location.hash = "#home";
              }}
              className="rounded-full bg-[#8DC63F] px-6 py-2.5 text-sm font-semibold text-black hover:bg-[#00A651] hover:text-white transition-colors"
            >
              Return Home
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
