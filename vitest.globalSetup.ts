import { loadEnv } from 'vite'
import { remoteDatabaseProblem } from './shared/utils/localDatabase'

export default function setup() {
    const env = loadEnv('development', process.cwd(), '')
    const problem = remoteDatabaseProblem(env)
    if (problem) throw new Error(problem)
    Object.assign(process.env, env)
}
