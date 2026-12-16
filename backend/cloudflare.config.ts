import { bindings, defineConfig, triggers } from 'cf/config'
import * as entrypoint from './src/index.ts' with { type: 'cf-worker' }

export default defineConfig({
  worker: {
    name: 'tagbin-api',
    compatibilityDate: '2026-12-10',
    entrypoint,
    triggers: [triggers.scheduled({ schedule: '* * * * *' })],
    env: {
      // Local placeholder ID: replace it with the output of `npx cf d1 create` before deploying.
      DB: bindings.d1({ name: 'tagbin', id: '9b679ab2-459e-4e9b-9ae0-58f34c8e231b' }),
      LIMITER: bindings.rateLimit({ namespace: '1001', simple: { limit: 120, period: 60 } }),
      APP_PASSWORD: bindings.secret(),
      B2_ENDPOINT: bindings.secret(),
      B2_BUCKET: bindings.secret(),
      B2_KEY_ID: bindings.secret(),
      B2_APP_KEY: bindings.secret(),
    },
  },
})
