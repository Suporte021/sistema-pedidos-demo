import { Suspense } from "react";
import { StatusGate } from "@/components/status-gate";

export default function OrderPage() {
  return (
    <Suspense fallback={<main className="track"><p>Atualizando…</p></main>}>
      <StatusGate />
    </Suspense>
  );
}
