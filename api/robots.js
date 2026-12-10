// GET /robots.txt (rewritten here by vercel.json)
module.exports = (req, res) => {
  const origin = process.env.SITE_URL || `https://${req.headers["x-forwarded-host"] || req.headers.host}`;
  res.setHeader("Content-Type", "text/plain; charset=utf-8");
  res.status(200).send(`User-agent: *\nAllow: /\nDisallow: /checkout.html\nDisallow: /success.html\nDisallow: /account.html\n\nSitemap: ${origin}/sitemap.xml\n`);
};
