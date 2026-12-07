import { describe, it, expect } from 'vitest'
import { isLocalUrl, remoteDatabaseProblem } from '../localDatabase'

describe('isLocalUrl', () => {
    it('accepts the local stack hosts', () => {
        expect(isLocalUrl('http://127.0.0.1:54321')).toBe(true)
        expect(isLocalUrl('http://localhost:54321')).toBe(true)
        expect(isLocalUrl('http://[::1]:54321')).toBe(true)
    })

    it('rejects a hosted project, a lookalike host, garbage and a missing value', () => {
        expect(isLocalUrl('https://abcdefgh.supabase.co')).toBe(false)
        expect(isLocalUrl('http://localhost.evil.com')).toBe(false)
        expect(isLocalUrl('not a url')).toBe(false)
        expect(isLocalUrl(undefined)).toBe(false)
    })
})

describe('remoteDatabaseProblem', () => {
    it('allows the local stack', () => {
        expect(remoteDatabaseProblem({
            NEXT_PUBLIC_SUPABASE_URL: 'http://127.0.0.1:54321',
            SUPABASE_URL: 'http://localhost:54321',
        })).toBeNull()
    })

    it('allows an environment with no Supabase URL', () => {
        expect(remoteDatabaseProblem({})).toBeNull()
    })

    it('refuses a hosted project and names the key', () => {
        const problem = remoteDatabaseProblem({
            NEXT_PUBLIC_SUPABASE_URL: 'http://127.0.0.1:54321',
            SUPABASE_URL: 'https://abcdefgh.supabase.co',
        })
        expect(problem).toContain('SUPABASE_URL')
        expect(problem).not.toContain('NEXT_PUBLIC_SUPABASE_URL')
    })

    it('refuses a host that only starts like localhost', () => {
        expect(remoteDatabaseProblem({ SUPABASE_URL: 'http://localhost.evil.com' })).not.toBeNull()
    })

    it('refuses a value that is not a URL', () => {
        expect(remoteDatabaseProblem({ SUPABASE_URL: 'not a url' })).not.toBeNull()
    })

    it('lets ALLOW_REMOTE_DB=1 override', () => {
        expect(remoteDatabaseProblem({
            SUPABASE_URL: 'https://abcdefgh.supabase.co',
            ALLOW_REMOTE_DB: '1',
        })).toBeNull()
    })

    it('does not treat other ALLOW_REMOTE_DB values as an override', () => {
        expect(remoteDatabaseProblem({
            SUPABASE_URL: 'https://abcdefgh.supabase.co',
            ALLOW_REMOTE_DB: 'true',
        })).not.toBeNull()
    })
})
