import React from "react";
import {
  AlertTriangle,
  ChevronDown,
  ChevronUp,
  Home,
  RefreshCw,
  RotateCcw,
} from "lucide-react";

class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = {
      hasError: false,
      error: null,
      errorInfo: null,
      showDetails: false,
    };
  }

  static getDerivedStateFromError(error) {
    return {
      hasError: true,
      error,
    };
  }

  componentDidCatch(error, errorInfo) {
    console.error("ErrorBoundary caught an error:", error, errorInfo);
    this.setState({ errorInfo });
    if (typeof this.props.onError === "function") {
      this.props.onError(error, errorInfo);
    }
  }

  componentDidUpdate(prevProps) {
    if (
      this.state.hasError &&
      this.props.resetKey !== undefined &&
      prevProps.resetKey !== this.props.resetKey
    ) {
      this.handleReset();
    }
  }

  handleReset = () => {
    this.setState({
      hasError: false,
      error: null,
      errorInfo: null,
      showDetails: false,
    });
    if (typeof this.props.onReset === "function") {
      this.props.onReset();
    }
  };

  handleReload = () => {
    window.location.reload();
  };

  handleGoHome = () => {
    this.handleReset();
    window.location.assign("/");
  };

  toggleDetails = () => {
    this.setState((prev) => ({ showDetails: !prev.showDetails }));
  };

  render() {
    if (!this.state.hasError) {
      return this.props.children;
    }

    const { fallback, fullScreen = false, compact = false, title, message } =
      this.props;
    const { error, errorInfo, showDetails } = this.state;

    if (fallback) {
      return typeof fallback === "function"
        ? fallback({ error, resetError: this.handleReset })
        : fallback;
    }

    const errorMessage = error?.message || String(error || "");
    const isChunkError =
      error?.name === "ChunkLoadError" ||
      /loading chunk|dynamically imported module|failed to fetch/i.test(
        errorMessage,
      );

    const displayTitle =
      title ||
      (isChunkError
        ? "New version available"
        : "Something went wrong");

    const displayMessage =
      message ||
      (isChunkError
        ? "A newer version of SwaGrama was deployed or a module failed to load. Please reload the page to continue smoothly."
        : "An unexpected runtime error occurred while rendering this section. You can try again, return home, or reload the page.");

    if (compact) {
      return (
        <div
          role="alert"
          className="w-full bg-[#fbf8f1] border-b border-[#e5decb] px-4 py-3 flex flex-wrap items-center justify-between gap-3"
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="w-8 h-8 rounded-full bg-amber-100 text-amber-700 flex items-center justify-center shrink-0">
              <AlertTriangle className="w-4 h-4" />
            </span>
            <p className="text-xs sm:text-sm font-semibold text-[#153922] truncate">
              {displayTitle} — click retry to recover.
            </p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={this.handleReset}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#1a4326] hover:bg-[#12311b] text-white text-xs font-semibold transition-colors"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Try Again</span>
            </button>
            <button
              type="button"
              onClick={this.handleReload}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white hover:bg-[#f2ece0] border border-[#dcd4c2] text-[#153922] text-xs font-semibold transition-colors"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>Reload</span>
            </button>
          </div>
        </div>
      );
    }

    const isDev = process.env.NODE_ENV === "development";

    return (
      <div
        role="alert"
        className={`w-full flex items-center justify-center px-4 py-10 sm:py-16 ${
          fullScreen
            ? "min-h-screen bg-gradient-to-br from-[#fbf8f1] via-[#f2f9f1] to-[#fbf8f1]"
            : "min-h-[60vh]"
        }`}
      >
        <div className="w-full max-w-lg rounded-2xl bg-white border border-[#e3ecd9] shadow-[0_20px_50px_-15px_rgba(21,57,34,0.16)] overflow-hidden">
          <div className="bg-gradient-to-r from-[#074d2c] via-[#0c5b34] to-[#146c3d] px-6 py-4 flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-white/15 border border-white/25 text-[#d9f99d] flex items-center justify-center shrink-0">
              <AlertTriangle className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <p className="text-[10px] font-bold uppercase tracking-[0.22em] text-[#bef264]">
                SwaGrama Recovery
              </p>
              <h2 className="text-base sm:text-lg font-bold text-white leading-tight truncate">
                {displayTitle}
              </h2>
            </div>
          </div>

          <div className="p-5 sm:p-6 space-y-5">
            <p className="text-xs sm:text-sm text-[#4a5a4e] leading-relaxed">
              {displayMessage}
            </p>

            <div className="flex flex-col sm:flex-row flex-wrap items-stretch sm:items-center gap-2.5">
              <button
                type="button"
                onClick={this.handleReset}
                className="inline-flex items-center justify-center gap-2 h-10 px-5 rounded-lg bg-gradient-to-b from-[#0b682e] to-[#064d21] hover:from-[#0a5d29] hover:to-[#043f1a] active:scale-[0.98] text-white text-xs sm:text-sm font-semibold shadow-sm transition-all"
              >
                <RotateCcw className="w-4 h-4" />
                <span>Try Again</span>
              </button>

              <button
                type="button"
                onClick={this.handleReload}
                className="inline-flex items-center justify-center gap-2 h-10 px-5 rounded-lg bg-[#edf6ea] hover:bg-[#dfeedb] border border-[#cde3c6] active:scale-[0.98] text-[#153922] text-xs sm:text-sm font-semibold transition-all"
              >
                <RefreshCw className="w-4 h-4" />
                <span>Reload Page</span>
              </button>

              <button
                type="button"
                onClick={this.handleGoHome}
                className="inline-flex items-center justify-center gap-2 h-10 px-4 rounded-lg bg-white hover:bg-[#f7f4ec] border border-[#dcd6c8] active:scale-[0.98] text-[#3a4b3e] text-xs sm:text-sm font-semibold transition-all"
              >
                <Home className="w-4 h-4" />
                <span>Go Home</span>
              </button>
            </div>

            {isDev && (errorMessage || errorInfo?.componentStack) && (
              <div className="border-t border-[#ebf0e8] pt-3">
                <button
                  type="button"
                  onClick={this.toggleDetails}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#2d6234] hover:text-[#153922] transition-colors"
                >
                  {showDetails ? (
                    <ChevronUp className="w-4 h-4" />
                  ) : (
                    <ChevronDown className="w-4 h-4" />
                  )}
                  <span>
                    {showDetails
                      ? "Hide technical details"
                      : "Show technical details"}
                  </span>
                </button>

                {showDetails && (
                  <div className="mt-2.5 rounded-xl bg-[#0f1f14] text-[#d9f99d] p-3.5 text-[11px] font-mono overflow-x-auto max-h-52 overflow-y-auto no-scrollbar space-y-2">
                    {errorMessage && (
                      <p className="text-red-300 font-semibold break-words">
                        {error?.name ? `${error.name}: ` : ""}
                        {errorMessage}
                      </p>
                    )}
                    {errorInfo?.componentStack && (
                      <pre className="whitespace-pre-wrap text-[10.5px] text-emerald-100/80 leading-relaxed">
                        {errorInfo.componentStack.trim()}
                      </pre>
                    )}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    );
  }
}

export default ErrorBoundary;
