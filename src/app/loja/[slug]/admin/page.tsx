import { Suspense } from "react";
import { AdminGate } from "@/components/admin-gate";

export default function StoreAdminPage() {
  return (
    <Suspense fallback={<main className="admin"><p>Abrindo o painel…</p></main>}>
      <AdminGate />
    </Suspense>
  );
}
