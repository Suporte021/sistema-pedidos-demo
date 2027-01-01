import { Suspense } from "react";
import { LegacyOrderRedirect } from "@/components/legacy-order";

export default function LegacyOrderPage() {
  return (
    <Suspense fallback={<main className="track"><p>Abrindo seu pedido…</p></main>}>
      <LegacyOrderRedirect />
    </Suspense>
  );
}
