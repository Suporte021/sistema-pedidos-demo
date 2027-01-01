import { Suspense } from "react";
import { StatusGate } from "@/components/status-gate";

export default function ReservePage() {
  return (
    <Suspense fallback={<main className="track"><p>Atualizando…</p></main>}>
      <StatusGate />
    </Suspense>
  );
}
