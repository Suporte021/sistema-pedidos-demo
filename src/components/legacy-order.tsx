"use client";

import { useEffect } from "react";
import { useParams } from "next/navigation";

export function LegacyOrderRedirect() {
  const params = useParams<{ token: string }>();
  useEffect(() => {
    fetch(`/api/orders/${params.token}`)
      .then((res) => res.json())
      .then((payload: { storeSlug?: string }) => {
        if (payload.storeSlug) window.location.replace(`/loja/${payload.storeSlug}/pedido/${params.token}`);
        else window.location.replace("/");
      })
      .catch(() => window.location.replace("/"));
  }, [params.token]);
  return <main className="track"><p>Abrindo seu pedido…</p></main>;
}
