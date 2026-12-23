const API_BASE = (import.meta.env.VITE_API_BASE_URL || '/api/v1').replace(/\/$/, '')
function getApiUrl(path: string) {
  // #ifdef MP-WEIXIN
  if (!/^https?:\/\/[^/\s]+(?:\/|$)/i.test(API_BASE)) {
    throw new Error('小程序未配置 API 地址，请设置 VITE_API_BASE_URL 后重新编译')
  }
  // #endif
  return `${API_BASE}${path}`
}

const TOKEN_KEY = 'qsw.resident.token.v1'
const TOKEN_SOURCE = 'wechat-phone-login'
type StoredResidentToken = { token: string; source: typeof TOKEN_SOURCE }

function token() {
  try {
    const stored = uni.getStorageSync(TOKEN_KEY)
    let value: Partial<StoredResidentToken> | undefined
    if (stored && typeof stored === 'object') value = stored as Partial<StoredResidentToken>
    if (typeof stored === 'string' && stored.trim()) {
      try { value = JSON.parse(stored) as Partial<StoredResidentToken> } catch { value = undefined }
    }
    if (value?.source === TOKEN_SOURCE && typeof value.token === 'string' && value.token) {
      return value.token
    }
    // Older builds stored a token generated on launch. Ignore and remove it so
    // only sessions created by an explicit WeChat phone authorization are used.
    if (stored) uni.removeStorageSync(TOKEN_KEY)
    return ''
  } catch { return '' }
}
function saveToken(value: string) {
  const stored: StoredResidentToken = { token: value, source: TOKEN_SOURCE }
  try { uni.setStorageSync(TOKEN_KEY, JSON.stringify(stored)) } catch { /* surfaced by next request */ }
}
function key() { return `${Date.now()}-${Math.random().toString(36).slice(2)}` }

export class ResidentApiError extends Error {
  constructor(message: string, readonly status: number) { super(message) }
}

export type ResidentProfile = {
  id: string
  nickname: string
  avatarUrl: string | null
  phone: string | null
}

export type ResidentSession = { resident: ResidentProfile }
export type ResidentLoginResult = { token: string; expiresAt: string; resident: ResidentProfile }

export function hasResidentToken(): boolean {
  return Boolean(token())
}

export function request<T>(path: string, method: 'GET' | 'POST' | 'PATCH' = 'GET', data?: unknown): Promise<T> {
  return new Promise((resolve, reject) => {
    const headers: Record<string, string> = { Accept: 'application/json' }
    const accessToken = token()
    if (accessToken) headers.Authorization = `Bearer ${accessToken}`
    if (method !== 'GET') headers['Idempotency-Key'] = key()
    uni.request({
      url: getApiUrl(path),
      method,
      // Fastify rejects an empty request body advertised as JSON.
      data: method !== 'GET' && data === undefined ? {} : data,
      header: headers,
      success(response) {
        const body = response.data as any
        if (response.statusCode >= 200 && response.statusCode < 300) {
          resolve(body && typeof body === 'object' && 'data' in body ? body.data as T : body as T)
          return
        }
        const message = body?.error?.message || body?.message || `请求失败 (${response.statusCode})`
        if (response.statusCode === 401 && accessToken && token() === accessToken) {
          try { uni.removeStorageSync(TOKEN_KEY) } catch { /* ignore */ }
        }
        reject(new ResidentApiError(message, response.statusCode))
      },
      fail(error) { reject(new Error(error.errMsg || '无法连接社区服务，请检查网络')) },
    })
  })
}

let sessionRequest: { token: string; promise: Promise<ResidentSession> } | undefined

/** Restore an existing session only. It never creates a resident token implicitly. */
export function ensureResidentSession(): Promise<ResidentSession> {
  const accessToken = token()
  if (!accessToken) return Promise.reject(new ResidentApiError('请先授权手机号登录。', 401))
  if (!sessionRequest || sessionRequest.token !== accessToken) {
    let promise: Promise<ResidentSession>
    promise = request<ResidentSession>('/resident/auth/me').finally(() => {
      if (sessionRequest?.promise === promise) sessionRequest = undefined
    })
    sessionRequest = { token: accessToken, promise }
  }
  return sessionRequest.promise
}

function getWechatLoginCode(): Promise<string> {
  return new Promise((resolve, reject) => {
    // #ifdef MP-WEIXIN
    uni.login({
      provider: 'weixin',
      success: result => result.code ? resolve(result.code) : reject(new Error('微信登录未返回凭证')),
      fail: () => reject(new Error('微信登录失败，请重试')),
    });
    return;
    // #endif
    reject(new Error('请在微信小程序内授权登录'));
  })
}

/** The only entry point that may create a resident session. Call from an explicit getPhoneNumber gesture. */
export async function loginResidentWithPhone(input: { phoneCode: string; nickname?: string }): Promise<ResidentLoginResult> {
  const code = await getWechatLoginCode()
  const result = await request<ResidentLoginResult>('/resident/auth/wechat-phone', 'POST', {
    code,
    phoneCode: input.phoneCode,
    nickname: input.nickname?.trim() || undefined,
  })
  saveToken(result.token)
  return result
}

export async function updateResidentProfile(input: { nickname?: string; avatarUrl?: string }): Promise<ResidentProfile> {
  const result = await request<{ resident: ResidentProfile }>('/resident/auth/me', 'PATCH', input)
  return result.resident
}

const MAX_IMAGE_BYTES = 10 * 1024 * 1024

async function readImage(path: string): Promise<ArrayBuffer> {
  // #ifdef MP-WEIXIN
  return new Promise((resolve, reject) => {
    const fs = uni.getFileSystemManager()
    fs.getFileInfo({ filePath: path, success(info) {
      if (!info.size || info.size > MAX_IMAGE_BYTES) { reject(new Error('图片大小不能超过 10MB')); return }
      fs.readFile({ filePath: path, success(result) {
        if (typeof result.data === 'string') reject(new Error('无法读取图片'))
        else resolve(result.data)
      }, fail: () => reject(new Error('无法读取图片，请重新选择')) })
    }, fail: () => reject(new Error('无法读取图片，请重新选择')) })
  })
  // #endif
  // #ifdef H5
  const response = await fetch(path)
  if (!response.ok) throw new Error('无法读取图片，请重新选择')
  const blob = await response.blob()
  if (!blob.size || blob.size > MAX_IMAGE_BYTES) throw new Error('图片大小不能超过 10MB')
  return blob.arrayBuffer()
  // #endif
  throw new Error('当前平台不支持图片上传')
}

function imageFormat(buffer: ArrayBuffer) {
  const bytes = new Uint8Array(buffer)
  const match = (offset: number, ...signature: number[]) => signature.every((value, index) => bytes[offset + index] === value)
  if (match(0, 0xff, 0xd8, 0xff)) return { mimeType: 'image/jpeg', fileName: 'image.jpg' }
  if (match(0, 137, 80, 78, 71, 13, 10, 26, 10)) return { mimeType: 'image/png', fileName: 'image.png' }
  if (match(0, 71, 73, 70, 56) && (match(4, 55, 97) || match(4, 57, 97))) return { mimeType: 'image/gif', fileName: 'image.gif' }
  if (match(0, 82, 73, 70, 70) && match(8, 87, 69, 66, 80)) return { mimeType: 'image/webp', fileName: 'image.webp' }
  throw new Error('请选择 JPG、PNG、GIF 或 WebP 图片')
}

/** Call with an established resident session; only the API, never storage, receives its token. */
export async function uploadResidentImage(path: string): Promise<string> {
  const data = await readImage(path)
  const format = imageFormat(data)
  const { uploadId, uploadUrl } = await request<{ uploadId: string; uploadUrl: string }>('/uploads/presign', 'POST', {
    ...format, size: data.byteLength,
  })
  await new Promise<void>((resolve, reject) => {
    uni.request({ url: uploadUrl, method: 'PUT', data, header: { 'Content-Type': format.mimeType },
      success(response) {
        if (response.statusCode >= 200 && response.statusCode < 300) resolve()
        else reject(new Error(`上传图片失败 (${response.statusCode})`))
      }, fail: () => reject(new Error('无法连接图片存储服务，请稍后重试')),
    })
  })
  const confirmed = await request<{ publicUrl: string }>(`/uploads/${encodeURIComponent(uploadId)}/confirm`, 'POST', {})
  return confirmed.publicUrl
}
