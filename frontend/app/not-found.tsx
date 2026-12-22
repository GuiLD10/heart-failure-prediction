import Link from "next/link";

export default function NotFound() {
  return (
    <div className="py-16 text-center">
      <h1 className="text-3xl font-semibold">Página não encontrada</h1>
      <p className="mt-2 text-ink-2">O endereço acessado não existe.</p>
      <Link
        href="/"
        className="mt-6 inline-block rounded-md bg-accent px-4 py-2 font-medium text-accent-ink"
      >
        Voltar para a predição
      </Link>
    </div>
  );
}
