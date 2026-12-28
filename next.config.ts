import type { NextConfig } from "next";

const config: NextConfig = {
  // Las fotos de productos viajan en el formulario del panel, ya achicadas.
  experimental: { serverActions: { bodySizeLimit: "3mb" } },
  images: {
    remotePatterns: [
      new URL(`${process.env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/public/fotos/**`),
    ],
  },
};

export default config;
