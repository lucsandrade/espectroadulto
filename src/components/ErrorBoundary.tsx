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
        <div className="flex min-h-[100dvh] items-center justify-center bg-[#181A1F] p-6 text-[#E6E8EC]">
          <div className="w-full max-w-md rounded-2xl border border-[#2E333E] bg-[#20232A] p-6 text-center">
            <h1 className="text-lg font-semibold">Algo inesperado aconteceu</h1>
            <p className="mt-2 text-sm leading-relaxed text-[#9CA3AF]">
              Seus cartões e histórico continuam salvos com segurança no navegador. Recarregue a
              página para continuar.
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="mt-5 min-h-[44px] w-full rounded-xl bg-[#6B9080] px-4 py-2.5 text-sm font-semibold text-[#111417] transition-colors hover:bg-[#5E8272]"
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
