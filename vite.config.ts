import { defineConfig, loadEnv, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

function socialMetaPlugin(siteUrl: string): Plugin {
  const normalizedBase = siteUrl.trim().replace(/\/+$/, '');
  const ogImageUrl = normalizedBase ? `${normalizedBase}/og-image.png` : '/og-image.png';

  return {
    name: 'tokenmargin-social-meta',
    transformIndexHtml(html) {
      let transformed = html.replace(/__OG_IMAGE_URL__/g, ogImageUrl);
      if (normalizedBase) {
        transformed = transformed.replace(
          '<meta property="og:type" content="website" />',
          `<meta property="og:type" content="website" />\n    <meta property="og:url" content="${normalizedBase}/" />\n    <link rel="canonical" href="${normalizedBase}/" />`
        );
      }
      return transformed;
    },
  };
}

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, '.', '');
  const siteUrl = env.VITE_SITE_URL || '';

  return {
    plugins: [react(), tailwindcss(), socialMetaPlugin(siteUrl)],
  };
});
