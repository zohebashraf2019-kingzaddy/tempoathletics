// GET /sitemap.xml (rewritten here by vercel.json). Built from the catalog so new products are listed automatically.
const catalog = require("../data/products.json");
const pages = ["", "shop.html", "shop.html?c=men", "shop.html?c=women", "collections.html", "about.html", "contact.html",
  "size-guide.html", "faq.html", "shipping-returns.html", "track.html", "privacy.html", "terms.html"];
module.exports = (req, res) => {
  const origin = process.env.SITE_URL || `https://${req.headers["x-forwarded-host"] || req.headers.host}`;
  const urls = pages.map((p) => `${origin}/${p}`)
    .concat(catalog.products.filter((p) => p.status === "available").map((p) => `${origin}/product.html?id=${p.id}`));
  const esc = (u) => u.replace(/&/g, "&amp;");
  res.setHeader("Content-Type", "application/xml; charset=utf-8");
  res.status(200).send(`<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.map((u) => `  <url><loc>${esc(u)}</loc></url>`).join("\n")}\n</urlset>\n`);
};
