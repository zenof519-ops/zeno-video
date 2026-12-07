import { writeFile } from "node:fs/promises";

// Seules les pages HTML statiques réellement générées par Astro sont listées.
// Le lecteur watch.html est une coquille JavaScript partagée, pas une page vidéo
// HTML distincte ; ses anciens identifiants ne doivent pas rester dans le sitemap.
const site = "https://zenof519-ops.github.io/zeno-video/";
const urls = [site, new URL("contact/", site).toString()];
const outputPath = new URL("../public/sitemap.xml", import.meta.url);
const escapeXml = value => String(value)
  .replaceAll("&", "&amp;")
  .replaceAll("<", "&lt;")
  .replaceAll(">", "&gt;")
  .replaceAll('"', "&quot;");

const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.map(loc => `  <url>\n    <loc>${escapeXml(loc)}</loc>\n  </url>`).join("\n")}\n</urlset>\n`;
await writeFile(outputPath, xml, "utf8");
console.log(`Sitemap généré : ${urls.length} URL(s) statiques valides.`);
