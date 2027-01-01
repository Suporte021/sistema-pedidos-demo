import { notFound } from "next/navigation";
import { BookingApp } from "@/components/booking-app";
import { StoreApp } from "@/components/store-app";
import { getStoreBySlug } from "@/lib/store";

export const instant = false;

export default async function StorePage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const store = await getStoreBySlug(slug);
  if (!store) notFound();
  if (store.kind === "delivery") return <StoreApp slug={slug} />;
  return <BookingApp slug={slug} />;
}
