import { bindings, defineConfig, triggers } from 'cf/config'
import * as entrypoint from './src/index.ts' with { type: 'cf-worker' }

export default defineConfig({
  worker: {
    name: 'upload-thing',
    compatibilityDate: '2026-12-10',
    entrypoint,
    triggers: [triggers.scheduled({ schedule: '* * * * *' })],
    env: {
      // Keep this ID in sync with the db:local script in package.json.
      DB: bindings.d1({ name: 'upload_thing', id: 'a52a14c5-6774-42ce-96ed-dce1de779d4f' }),
      LIMITER: bindings.rateLimit({ namespace: '1001', simple: { limit: 120, period: 60 } }),
      APP_PASSWORD: bindings.secret(),
      B2_ENDPOINT: bindings.secret(),
      B2_BUCKET: bindings.secret(),
      B2_KEY_ID: bindings.secret(),
      B2_APP_KEY: bindings.secret(),
    },
  },
})
