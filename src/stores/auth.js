import { defineStore } from 'pinia'
import { session } from '@/api/http'
import { getMe, loginRequest } from '@/api/auth'
import { getUserInfo, editUserInfo, editUserProfile } from '@/api/userInfo'

export const useAuthStore = defineStore('auth', {
  state: () => ({
    token: session.token,
    user: null,
    profile: null
  }),

  getters: {
    isAuthenticated: (state) => Boolean(state.token)
  },

  actions: {
    async login(credentials) {
      const result = await loginRequest(credentials)
      session.save(result.data.token)
      this.token = session.token
      this.user = result.data.user
      this.profile = null
    },

    async loadMe() {
      const result = await getMe()
      this.user = result.data
    },

    setProfile(userInfo) {
      this.profile = userInfo
      return userInfo
    },

    async loadProfile() {
      if (!this.user) {
        await this.loadMe()
      }
      if (!this.user) {
        throw new Error('登录状态已失效，请重新登录')
      }
      const { data } = await getUserInfo(this.user.id)
      return this.setProfile(data)
    },

    async saveUserInfo(payload) {
      const { data } = await editUserInfo(payload)
      return this.setProfile(data)
    },

    async uploadProfile(image) {
      if (!this.user) {
        throw new Error('登录状态已失效，请重新登录')
      }
      const { data } = await editUserProfile({
        image,
        userId: this.user.id
      })
      return this.setProfile(data)
    },

    logout() {
      session.clearIfCurrent(this.token)
      this.token = ''
      this.user = null
      this.profile = null
    }
  }
})
