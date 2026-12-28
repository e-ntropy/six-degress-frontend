import axios from 'axios'

export const TOKEN_KEY = 'six-degrees-token-v2'
export const LEGACY_TOKEN_KEY = 'six-degrees-token'

// 旧版本的 Token 可能对应已不存在的旧用户，启动时直接清理
if (typeof localStorage !== 'undefined') {
  localStorage.removeItem(LEGACY_TOKEN_KEY)
}

const baseURL = import.meta.env.VITE_API_BASE_URL || '/api'

const PUBLIC_PATHS = ['/login', '/register']

const FALLBACK_MESSAGES = {
  400: '请求参数错误',
  401: '登录状态已失效，请重新登录',
  403: '权限不足',
  404: '请求的资源不存在',
  409: '数据冲突，请检查后重试'
}

function resolveMessage(result, status) {
  if (typeof result?.message === 'string' && result.message && result.code === status) {
    return result.message
  }
  if (!status) {
    return '无法连接服务器，请稍后重试'
  }
  return FALLBACK_MESSAGES[status] ?? `请求失败（HTTP ${status}）`
}

function createClient(withAuth) {
  const client = axios.create({
    baseURL,
    timeout: 10000,
    headers: { Accept: 'application/json' }
  })

  if (withAuth) {
    client.interceptors.request.use((config) => {
      const token = localStorage.getItem(TOKEN_KEY)
      if (token) {
        config.headers = config.headers ?? {}
        config.headers.Authorization = `Bearer ${token}`
      }
      return config
    })
  }

  client.interceptors.response.use(
    (response) => {
      const result = response.data
      if (response.status === 200 && result?.code === 200) {
        return result
      }
      return Promise.reject({
        status: response.status,
        code: result?.code ?? response.status,
        message: resolveMessage(result, response.status),
        data: result?.data ?? null
      })
    },
    (error) => {
      const response = error.response
      const result = response?.data

      if (withAuth && response?.status === 401) {
        localStorage.removeItem(TOKEN_KEY)
        localStorage.removeItem(LEGACY_TOKEN_KEY)
        if (!PUBLIC_PATHS.includes(window.location.pathname)) {
          const current = encodeURIComponent(window.location.pathname + window.location.search)
          window.location.href = `/login?redirect=${current}`
        }
      }

      return Promise.reject({
        status: response?.status,
        code: result?.code ?? response?.status,
        message: resolveMessage(result, response?.status),
        data: result?.data ?? null
      })
    }
  )

  return client
}

/** 公开接口：注册、登录，不携带旧 Token */
export const publicHttp = createClient(false)

/** 需要登录的接口：自动携带 Authorization 请求头 */
export const authHttp = createClient(true)
