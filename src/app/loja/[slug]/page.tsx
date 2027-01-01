import { Suspense } from "react";
import { StoreGate } from "@/components/store-gate";

export default function StorePage() {
  return (
    <Suspense fallback={<main className="track"><p>Abrindo a loja…</p></main>}>
      <StoreGate />
    </Suspense>
  );
}
