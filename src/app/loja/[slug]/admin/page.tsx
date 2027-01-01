import { notFound } from "next/navigation";
import { AdminApp } from "@/components/admin-app";
import { getStoreBySlug } from "@/lib/store";

export const instant = false;

export default async function StoreAdminPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const store = await getStoreBySlug(slug);
  if (!store) notFound();
  return <AdminApp slug={slug} />;
}
