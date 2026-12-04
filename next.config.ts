import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  // Permite ver la página en desarrollo desde esta PC por IP (192.168.56.1) y desde el celular en la misma red wifi (192.168.1.71).
  allowedDevOrigins: ["192.168.56.1", "192.168.1.71"],
  cacheComponents: true,
  images: { loaderFile: "./src/lib/image-loader.ts", remotePatterns: [{ protocol: "https", hostname: "*.supabase.co", pathname: "/storage/v1/object/public/**" }] },
  partialPrefetching: true,
  // Cabeceras de seguridad para todo el sitio; el panel además no se guarda en caché del navegador.
  async headers() {
    const base = [
      { key: "X-Content-Type-Options", value: "nosniff" },
      { key: "X-Frame-Options", value: "DENY" },
      { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
      { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), payment=()" },
      { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains" },
    ];
    return [
      { source: "/:path*", headers: base },
      { source: "/admin/:path*", headers: [{ key: "Cache-Control", value: "no-store" }, { key: "X-Robots-Tag", value: "noindex, nofollow" }] },
    ];
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
