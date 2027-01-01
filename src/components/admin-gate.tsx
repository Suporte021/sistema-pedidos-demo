"use client";

import { useParams } from "next/navigation";
import { AdminApp } from "@/components/admin-app";

export function AdminGate() {
  const params = useParams<{ slug: string }>();
  return <AdminApp slug={params.slug} />;
}
