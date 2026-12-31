import { Suspense } from "react";
import { OrderTrack } from "@/components/order-track";

export default function OrderPage({ params }: { params: Promise<{ token: string }> }) {
  return (
    <Suspense fallback={<main className="track"><p>Buscando seu pedido…</p></main>}>
      <OrderToken params={params} />
    </Suspense>
  );
}

async function OrderToken({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  return <OrderTrack token={token} />;
}
