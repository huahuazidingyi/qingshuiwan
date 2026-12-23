import { ref } from 'vue'

const STORAGE_KEY = 'qswpoints.text-mode.v1'
function readPreference() {
  try { return uni.getStorageSync(STORAGE_KEY) === 'large' } catch { return false }
}
export const largeText = ref(readPreference())

export function toggleText() {
  largeText.value = !largeText.value
  try { uni.setStorageSync(STORAGE_KEY, largeText.value ? 'large' : 'normal') } catch {}
}
