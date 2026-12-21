export default function robots() {
  return {
    rules: {
      userAgent: "*",
      disallow: ["/admin", "/profile", "/api", "/track"],
    },
    sitemap: process.env.SITE_URL + "/sitemap.xml",
  };
}
