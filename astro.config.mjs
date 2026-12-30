import { defineConfig } from 'astro/config';

export default defineConfig({
  trailingSlash: 'ignore', // 'always' would answer store requests with a 404 while developing
  devToolbar: { enabled: false },
  // while developing, pass store requests to the real shop (the Worker does this once deployed)
  vite: { server: { proxy: { '/wp-json/wc/store/v1': { target: 'https://lorvett.com', changeOrigin: true } } } }
});
