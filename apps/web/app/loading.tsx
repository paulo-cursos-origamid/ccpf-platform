/**
 * Responsabilidade: apresentar um feedback visual durante o carregamento das rotas.
 * A animação é independente dos estados de carregamento internos de cada módulo.
 */
export default function Loading() {
  return (
    <main className="ccpf-loading" role="status" aria-label="Carregando CCPF">
      <section className="ccpf-loading-content">
        <div className="ccpf-loading-symbol">
          <div className="ccpf-loading-orbit" />
          <div className="ccpf-loading-core">C</div>
        </div>
        <h1>CCPF</h1>
        <p>Preparando seu ambiente financeiro</p>
        <div className="ccpf-loading-track">
          <span />
        </div>
        <small>Carregando sua experiência...</small>
      </section>
      <style>{`
        .ccpf-loading {
          position: fixed;
          inset: 0;
          z-index: 9999;
          display: grid;
          place-items: center;
          background: var(--surface-primary, #f8fafc);
          color: var(--text-primary, #172033);
          font-family: inherit;
        }
        .ccpf-loading-content {
          display: flex;
          width: min(340px, calc(100% - 40px));
          flex-direction: column;
          align-items: center;
          text-align: center;
          animation: ccpf-appear .5s ease both;
        }
        .ccpf-loading-symbol {
          position: relative;
          display: grid;
          width: 76px;
          height: 76px;
          place-items: center;
          margin-bottom: 20px;
        }
        .ccpf-loading-orbit {
          position: absolute;
          inset: 0;
          border: 3px solid transparent;
          border-top-color: var(--accent-primary, #047857);
          border-right-color: var(--accent-primary, #047857);
          border-radius: 50%;
          animation: ccpf-spin .9s linear infinite;
        }
        .ccpf-loading-core {
          display: grid;
          width: 54px;
          height: 54px;
          place-items: center;
          border-radius: 17px;
          background: var(--accent-primary, #047857);
          color: var(--text-on-accent, #ffffff);
          font-size: 27px;
          font-weight: 800;
          box-shadow: 0 8px 24px rgba(var(--accent-primary-rgb), .22);
          animation: ccpf-pulse 1.8s ease-in-out infinite;
        }
        .ccpf-loading-content h1 {
          margin: 0;
          font-size: 25px;
          font-weight: 800;
          letter-spacing: 3px;
        }
        .ccpf-loading-content p {
          margin: 9px 0 25px;
          color: var(--text-secondary, #64748b);
          font-size: 13px;
        }
        .ccpf-loading-track {
          width: 100%;
          height: 4px;
          overflow: hidden;
          border-radius: 10px;
          background: var(--border-secondary, #e2e8f0);
        }
        .ccpf-loading-track span {
          display: block;
          width: 38%;
          height: 100%;
          border-radius: inherit;
          background: var(--accent-primary, #047857);
          animation: ccpf-progress 1.5s ease-in-out infinite;
        }
        .ccpf-loading-content small {
          margin-top: 13px;
          color: var(--text-secondary, #64748b);
          font-size: 11px;
        }
        @keyframes ccpf-spin { to { transform: rotate(360deg); } }
        @keyframes ccpf-pulse {
          50% { transform: scale(.94); opacity: .85; }
        }
        @keyframes ccpf-progress {
          0% { transform: translateX(-110%); }
          100% { transform: translateX(280%); }
        }
        @keyframes ccpf-appear {
          from { opacity: 0; transform: translateY(8px); }
          to { opacity: 1; transform: translateY(0); }
        }
        @media (prefers-reduced-motion: reduce) {
          .ccpf-loading * { animation-duration: 0.01ms !important; }
        }
      `}</style>
    </main>
  );
}
