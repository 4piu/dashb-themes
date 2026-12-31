import react from '@vitejs/plugin-react-swc'
import { defineConfig } from 'vite'

// `bun run dev` serves every theme at /themes/<id>/. Data comes from the SDK's fake server
// by default; point DASHB_SERVER at a real Dashb for live data.
const dashb = process.env.DASHB_SERVER ?? 'http://127.0.0.1:8090'

// scripts/build.ts reuses this for each theme.
export default defineConfig({
  base: './',
  // Old phones and tablets are a main use.
  build: { target: 'safari15', cssTarget: 'safari15' },
  server: { proxy: { '/ws': { target: dashb, ws: true } } },
  plugins: [react()],
})
