"use client";

import { useParams } from "next/navigation";
import { StatusApp } from "@/components/status-app";

export function StatusGate() {
  const params = useParams<{ slug: string; token: string }>();
  return <StatusApp slug={params.slug} token={params.token} />;
}
