import { describe, it, expect } from 'vitest'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { DEV_ACCOUNTS, devSignInEnabled } from '../devAccounts'

describe('devSignInEnabled', () => {
    it('is on only in development against the local stack', () => {
        expect(devSignInEnabled('development', 'http://127.0.0.1:54321')).toBe(true)
    })

    it('is off in a production build, even against the local stack', () => {
        expect(devSignInEnabled('production', 'http://127.0.0.1:54321')).toBe(false)
    })

    it('is off in development against a hosted project', () => {
        expect(devSignInEnabled('development', 'https://abcdefgh.supabase.co')).toBe(false)
    })

    it('is off when the URL is missing', () => {
        expect(devSignInEnabled('development', undefined)).toBe(false)
    })
})

describe('DEV_ACCOUNTS', () => {
    it('matches the accounts seeded by supabase/seed-users.sql', () => {
        const seed = readFileSync(join(process.cwd(), 'supabase', 'seed-users.sql'), 'utf8')
        for (const account of DEV_ACCOUNTS) {
            expect(seed, account.email).toContain(`'${account.key}'`)
            expect(account.email).toBe(`${account.key}@cvrn.test`)
        }
    })
})
