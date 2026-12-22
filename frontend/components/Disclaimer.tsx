export function Disclaimer() {
  return (
    <div role="note" className="border-b border-warning-border bg-warning-bg">
      <p className="mx-auto flex max-w-6xl items-center gap-2 px-4 py-2 text-sm">
        <svg aria-hidden viewBox="0 0 20 20" className="h-4 w-4 shrink-0 fill-current">
          <path d="M10 1.5 19 17.5H1L10 1.5zm-1 6v5h2v-5H9zm0 6.5v2h2v-2H9z" />
        </svg>
        <span>
          <strong>Projeto educacional.</strong> Não substitui avaliação médica.
        </span>
      </p>
    </div>
  );
}
