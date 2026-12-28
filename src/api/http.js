import axios from 'axios'
import { createSession } from '@/utils/session'

export const session = createSession(localStorage)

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
      if (session.changed()) {
        window.location.reload()
        return Promise.reject(new axios.CanceledError('登录账号已变更'))
      }
      const token = session.token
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

      const sent = error.config?.headers?.Authorization
      if (withAuth && response?.status === 401 && sent === 'Bearer ' + session.token &&
          session.clearIfCurrent(session.token)) {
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
