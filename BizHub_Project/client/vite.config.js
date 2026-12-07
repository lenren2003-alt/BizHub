import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
     //npm i -D -vitest @testing-library/react @testing-library/jest-dom @testing-library/user-event
  test:{
    environment: "jsdom",
    globals: true,
    setupFiles: "./src/setup.js" //path
  }
})
