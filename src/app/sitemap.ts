import type { MetadataRoute } from "next";
import { createClient } from "@/lib/supabase/server";
import { fetchAll } from "@/lib/supabase/fetch-all";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3002";
  const supabase = await createClient();

  const books = await fetchAll<{ id: string; created_at: string }>(
    (desde, hasta) =>
      supabase
        .from("books")
        .select("id, created_at")
        .eq("active", true)
        .order("id")
        .range(desde, hasta)
  );

  const bookEntries: MetadataRoute.Sitemap = books.map((book) => ({
    url: `${siteUrl}/libros/${book.id}`,
    lastModified: book.created_at,
  }));

  return [
    { url: siteUrl, priority: 1 },
    { url: `${siteUrl}/login` },
    { url: `${siteUrl}/registro` },
    ...bookEntries,
  ];
}
