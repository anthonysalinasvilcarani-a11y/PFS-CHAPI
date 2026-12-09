import { Component, type ReactNode } from 'react';

/** Evita la pantalla en blanco: muestra un mensaje y permite recargar si algo falla. */
export class ErrorBoundary extends Component<{ children: ReactNode }, { error: Error | null }> {
  state = { error: null as Error | null };
  static getDerivedStateFromError(error: Error) {
    return { error };
  }
  componentDidCatch(error: Error) {
    // Tras una nueva publicación, una pestaña abierta puede pedir archivos que ya no existen: recargar lo resuelve.
    if (/dynamically imported module|Failed to fetch|Importing a module script failed/i.test(error.message) && !sessionStorage.getItem('chapi-recargado')) {
      sessionStorage.setItem('chapi-recargado', '1');
      window.location.reload();
    }
  }
  render() {
    if (!this.state.error) return this.props.children;
    return (
      <div className="mx-auto mt-16 max-w-md rounded-lg border border-linea bg-white p-6 text-center">
        <h1 className="text-lg font-semibold text-navy-800">Algo salió mal</h1>
        <p className="mt-2 text-sm text-gris">Ocurrió un error al mostrar esta página.</p>
        <pre className="mt-3 overflow-x-auto rounded bg-arena p-2 text-left text-xs text-gris">{this.state.error.message}</pre>
        <button className="btn-primario mt-4" onClick={() => { sessionStorage.removeItem('chapi-recargado'); window.location.href = '/'; }}>Volver al inicio</button>
      </div>
    );
  }
}
