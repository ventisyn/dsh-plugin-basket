import { spawnSync } from 'node:child_process'
import { discover, inventory } from './workspace.mjs'

function run(args) {
  const result = spawnSync(process.execPath, args, { stdio: 'inherit' })
  if (result.error) throw result.error
  if (result.status !== 0) process.exit(result.status ?? 1)
}

const { code, tests } = discover(inventory('.').files)
console.log(`语法检查 ${code.length} 个文件，离线测试 ${tests.length} 个文件`)
for (const file of code) run(['--check', file])
run(['--test', ...tests])
