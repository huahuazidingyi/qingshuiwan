import { ref } from 'vue'

export const authPromptVisible = ref(false)
export const authPromptReason = ref('')

type LoginSuccessCallback = () => void | Promise<void>

let waiters: Array<(loggedIn: boolean) => void> = []
let successCallbacks: LoginSuccessCallback[] = []

export function promptLogin(options: { reason?: string; onSuccess?: LoginSuccessCallback } = {}): Promise<boolean> {
  if (options.onSuccess) successCallbacks.push(options.onSuccess)
  if (!authPromptVisible.value) {
    authPromptReason.value = options.reason || '登录后即可继续当前操作'
    authPromptVisible.value = true
  }
  return new Promise(resolve => waiters.push(resolve))
}

export function dismissAuthPrompt(): void {
  if (!authPromptVisible.value) return
  authPromptVisible.value = false
  authPromptReason.value = ''
  successCallbacks = []
  const pending = waiters
  waiters = []
  pending.forEach(resolve => resolve(false))
}

export async function completeAuthPrompt(): Promise<void> {
  const callbacks = successCallbacks
  const pending = waiters
  successCallbacks = []
  waiters = []
  authPromptVisible.value = false
  authPromptReason.value = ''
  pending.forEach(resolve => resolve(true))

  for (const callback of callbacks) {
    try {
      await callback()
    } catch {
      // The login itself has succeeded. A failed follow-up must not reopen or
      // roll back the session; the destination page can surface its own error.
    }
  }
}
