import tailwind from "@tailwindcss/vite";
export default {
  base: "./",
  build: {
    chunkSizeWarningLimit: 1600,
    rollupOptions: { output: { inlineDynamicImports: true } },
  },
  plugins: [tailwind()],
};
