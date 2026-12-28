import { createRouter, createWebHistory } from 'vue-router'
import { useAuthStore } from '@/stores/auth'

const router = createRouter({
  history: createWebHistory(),
  routes: [
    {
      path: '/login',
      name: 'login',
      component: () => import('@/views/LoginView.vue'),
      meta: { public: true }
    },
    {
      path: '/register',
      name: 'register',
      component: () => import('@/views/RegisterView.vue'),
      meta: { public: true }
    },
    {
      path: '/files',
      name: 'files',
      component: () => import('@/views/FilesView.vue')
    },
    {
      path: '/profile',
      name: 'profile',
      component: () => import('@/views/ProfileView.vue')
    },
    {
      path: '/',
      redirect: '/profile'
    },
    {
      path: '/:pathMatch(.*)*',
      redirect: '/'
    }
  ]
})

router.beforeEach(async (to) => {
  const auth = useAuthStore()

  if (!auth.token) {
    return to.meta.public ? true : {
      name: 'login',
      query: { redirect: to.fullPath }
    }
  }

  if (!auth.user) {
    try {
      await auth.loadMe()
    } catch (error) {
      auth.logout()
      return to.meta.public ? true : {
        name: 'login',
        query: { redirect: to.fullPath }
      }
    }
  }

  if (to.meta.public) {
    return { name: 'profile' }
  }

  return true
})

export default router
