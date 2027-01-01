import Link from "next/link";

export default function NotFound() {
  return (
    <main className="track">
      <p className="error">Loja não encontrada.</p>
      <p><Link href="/">Voltar às lojas</Link></p>
    </main>
  );
}

