import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { RouterProvider } from '@tanstack/react-router'
import './index.css'
import { Providers } from '@/app/providers'
import { router } from '@/app/router'
import { env } from '@/shared/config/env'

async function bootstrap() {
  // MSW must be up before any request goes out
  if (env.enableMsw) {
    const { startMocking } = await import('@/mocks/browser')
    await startMocking()
  }

  createRoot(document.getElementById('root')!).render(
    <StrictMode>
      <Providers>
        <RouterProvider router={router} />
      </Providers>
    </StrictMode>,
  )
}

void bootstrap()
