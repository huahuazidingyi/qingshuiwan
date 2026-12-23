import { createSSRApp } from 'vue'
import uviewPlus, { setConfig } from 'uview-plus'
import App from './App.vue'

export function createApp() {
  const app = createSSRApp(App)
  app.use(uviewPlus)
  const iconUrl = import.meta.env.VITE_UVIEW_ICON_FONT_URL?.trim()
  if (iconUrl) setConfig({ config: { iconUrl } })
  return { app }
}