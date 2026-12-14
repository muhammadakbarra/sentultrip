import type { MetadataRoute } from "next";
import { getAllSlugs } from "@/data/packageDetails";
import blogPosts, { getAllTags, getPostsByTagSlug } from "@/data/blogPosts";

// Tanggal tetap untuk halaman statis & paket. Perbarui saat konten halaman tersebut diubah.
const SITE_UPDATED = new Date("2026-12-14");

const latest = (dates: string[]) =>
  new Date(Math.max(...dates.map((d) => new Date(d).getTime())));

export default function sitemap(): MetadataRoute.Sitemap {
  const packagePages: MetadataRoute.Sitemap = getAllSlugs().map((slug) => ({
    url: `https://sentultrip.id/paket/${slug}`,
    lastModified: SITE_UPDATED,
    changeFrequency: "weekly",
    priority: 0.8,
  }));

  const blogPages: MetadataRoute.Sitemap = blogPosts.map((post) => ({
    url: `https://sentultrip.id/blog/${post.slug}`,
    lastModified: new Date(post.date),
    changeFrequency: "monthly",
    priority: 0.6,
  }));

  const tagPages: MetadataRoute.Sitemap = getAllTags().map((t) => ({
    url: `https://sentultrip.id/blog/tag/${t.slug}`,
    lastModified: latest(getPostsByTagSlug(t.slug).map((p) => p.date)),
    changeFrequency: "monthly",
    priority: 0.4,
  }));

  return [
    {
      url: "https://sentultrip.id",
      lastModified: SITE_UPDATED,
      changeFrequency: "weekly",
      priority: 1,
    },
    {
      url: "https://sentultrip.id/kambing-guling",
      lastModified: SITE_UPDATED,
      changeFrequency: "weekly",
      priority: 0.9,
    },
    {
      url: "https://sentultrip.id/blog",
      lastModified: latest(blogPosts.map((p) => p.date)),
      changeFrequency: "weekly",
      priority: 0.7,
    },
    {
      url: "https://sentultrip.id/tentang-kami",
      lastModified: SITE_UPDATED,
      changeFrequency: "yearly",
      priority: 0.5,
    },
    {
      url: "https://sentultrip.id/kebijakan-privasi",
      lastModified: SITE_UPDATED,
      changeFrequency: "yearly",
      priority: 0.3,
    },
    {
      url: "https://sentultrip.id/syarat-ketentuan",
      lastModified: SITE_UPDATED,
      changeFrequency: "yearly",
      priority: 0.3,
    },
    ...packagePages,
    ...blogPages,
    ...tagPages,
  ];
}
