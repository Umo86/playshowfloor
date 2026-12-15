import tailwind from "@tailwindcss/vite";
export default {
  base: "./",
  build: {
    // Keep the offline HTML self-contained, including the interface font.
    assetsInlineLimit: (file) => (file.endsWith(".woff2") ? true : undefined),
    chunkSizeWarningLimit: 1600,
    rollupOptions: { output: { inlineDynamicImports: true } },
  },
  plugins: [tailwind()],
};
