"use client";

import { useEffect } from "react";

export default function ModelsError({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <div role="alert" className="rounded-xl border border-critical bg-danger-bg p-6">
      <h2 className="text-lg font-semibold">Não foi possível carregar as métricas</h2>
      <p className="mt-1 text-sm">
        A API de predição não respondeu. Se estiver rodando localmente, confira se o backend está no
        ar (<code>uvicorn app.main:app</code>) e se <code>API_URL</code> aponta para ele.
      </p>
      <button
        type="button"
        onClick={() => retry()}
        className="mt-4 rounded-md bg-accent px-4 py-2 text-sm font-medium text-accent-ink hover:opacity-90"
      >
        Tentar novamente
      </button>
    </div>
  );
}
