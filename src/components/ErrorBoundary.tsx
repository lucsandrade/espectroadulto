import React from 'react';

interface ErrorBoundaryProps {
  children: React.ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
}

export class ErrorBoundary extends React.Component<ErrorBoundaryProps, ErrorBoundaryState> {
  constructor(props: ErrorBoundaryProps) {
    super(props);
    this.state = {hasError: false};
  }

  static getDerivedStateFromError(): ErrorBoundaryState {
    return {hasError: true};
  }

  componentDidCatch(error: Error): void {
    console.error('Application error caught by ErrorBoundary:', error);
  }

  render(): React.ReactNode {
    if (this.state.hasError) {
      return (
        <div className="flex min-h-[100dvh] items-center justify-center bg-[#FAF8F5] p-6 text-[#3F414E] dark:bg-[#161822] dark:text-[#F1F2F7]">
          <div className="w-full max-w-md rounded-3xl border border-[#EAE4DC] bg-[#FFFDFB] p-6 text-center shadow-sm dark:border-[#2E3348] dark:bg-[#1E2130]">
            <h1 className="font-display text-lg font-bold">Algo inesperado aconteceu</h1>
            <p className="mt-2 text-sm leading-relaxed text-[#75788A] dark:text-[#969CB5]">
              Seus cartões e histórico continuam salvos com segurança no navegador. Recarregue a
              página para continuar.
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="mt-5 min-h-[44px] w-full rounded-2xl bg-[#7C86E8] px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#6B75DC]"
            >
              Recarregar aplicativo
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
