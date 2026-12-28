import { defineConfig } from 'vite'
import uni from '@dcloudio/vite-plugin-uni'

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [uni()],
  server: {
    // 固定 5174：uniCloud 网页控制台的「跨域配置」白名单里加过 localhost:5174 / 127.0.0.1:5174，
    // 端口一变 H5 本地调试的云请求就会被 CORS 拦住。
    // host 绑所有地址：localhost 和 127.0.0.1 都能开（双开两个源 = 两个独立存储，方便双账号联调）。
    // VITE_PORT 环境变量可起第二个实例（如 5175）做双账号联调，需同时在 uniCloud 跨域配置加白
    host: true,
    port: Number(process.env.VITE_PORT) || 5174,
    strictPort: true
  }
})
