import { writeFile } from "node:fs/promises";
import { getPublicSeoVideos } from "./public-seo-videos.mjs";

const site = "https://zenof519-ops.github.io/zeno-video/";
const urls = [site, new URL("contact/", site).toString(), ...(await getPublicSeoVideos()).map(video => video.canonicalUrl)];
const uniqueUrls = [...new Set(urls)];
const outputPath = new URL("../public/sitemap.xml", import.meta.url);
const escapeXml = value => String(value).replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll('"', "&quot;");
const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${uniqueUrls.map(loc => `  <url>\n    <loc>${escapeXml(loc)}</loc>\n  </url>`).join("\n")}\n</urlset>\n`;
await writeFile(outputPath, xml, "utf8");
console.log(`Sitemap généré : ${uniqueUrls.length} URL(s), dont ${uniqueUrls.length - 2} pages vidéo (pages publiques et fiches protégées par PIN).`);
