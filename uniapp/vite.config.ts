import { defineConfig } from 'vite'
import uniPlugin from '@dcloudio/vite-plugin-uni'
import { miniProgramTextSizes } from './mini-program-text-sizes';

const uni = (uniPlugin as any).default || uniPlugin

export default defineConfig({
  plugins: [uni()],
  css: {
    postcss: { plugins: process.env.UNI_PLATFORM === 'mp-weixin' ? [miniProgramTextSizes] : [] },
  },
  server: {
    proxy: { '/api/v1': 'http://localhost:3000' },
  },
})
