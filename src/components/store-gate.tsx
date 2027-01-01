"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { BookingApp } from "@/components/booking-app";
import { StoreApp } from "@/components/store-app";

export function StoreGate() {
  const params = useParams<{ slug: string }>();
  const slug = params.slug;
  const [kind, setKind] = useState<string | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    fetch(`/api/loja/${slug}/catalog`)
      .then(async (res) => {
        if (!res.ok) throw new Error("Loja não encontrada.");
        return res.json() as Promise<{ store: { kind: string } }>;
      })
      .then((payload) => setKind(payload.store.kind))
      .catch((err: Error) => setError(err.message));
  }, [slug]);

  if (error) return <main className="track"><p className="error">{error}</p></main>;
  if (!kind) return <main className="track"><p>Abrindo a loja…</p></main>;
  if (kind === "delivery") return <StoreApp slug={slug} />;
  return <BookingApp slug={slug} />;
}
