import fs from 'node:fs'
import { spawnSync } from 'node:child_process'
import { checkLinks, checkPolicy, discover, inventory } from './workspace.mjs'

// 仅使用退出码，不输出私有路径，也不创建中间文件。
function git(...args) {
  const { status } = spawnSync('git', args, { stdio: 'ignore' })
  if (status !== 0 && status !== 1) throw Error('无法核对 Git 索引与忽略规则')
  return status === 0
}

const errors = []
const warnings = []
const stats = {}
try {
  const { files, dirs } = inventory('.')
  const { code, tests } = discover(files)
  stats.syntaxFiles = code.length
  stats.testFiles = tests.length
  if (!files.has('AGENTS.md') || !files.has('package.json')) throw Error('缺少公共指令或包清单')
  const local = fs.lstatSync('AGENTS.local.md', { throwIfNoEntry: false })
  if (local && !local.isFile()) throw Error('本机指令必须是普通文件')
  stats.instructionBytes = fs.statSync('AGENTS.md').size + (local?.size ?? 0)
  const pkg = JSON.parse(fs.readFileSync('package.json', 'utf8'))
  errors.push(...checkPolicy(stats.instructionBytes, pkg))
  const docs = new Map()
  for (const file of files) {
    if (/^(?:[^/]+|docs\/(?!VERIFY-|PLAN-|SPIKE-|research\/).+)\.md$/.test(file)) {
      docs.set(file, fs.readFileSync(file, 'utf8'))
    }
  }
  stats.documents = docs.size
  errors.push(...checkLinks(docs, new Set([...files, ...dirs])))

  const rules = fs.readFileSync('.gitignore', 'utf8').split(/\r?\n/)
  for (const pattern of ['AGENTS.local.md', '.local/', '.runtime/', 'trash/', '.dsh/', '.rc3-test/', 'HANDOFF*.md', 'node_modules/', '*.log', '*.tmp', '*.bak-*', '.env', '.env.*', '.credentials.yaml']) {
    const probe = pattern.replaceAll('*', 'probe').replace(/\/$/, '/probe')
    const rooted = rules.includes('/' + pattern)
    if ((!rooted && !rules.includes(pattern)) || !git('check-ignore', '--no-index', '-q', '--', probe)) errors.push(`缺少忽略规则：${pattern}`)
    const spec = `:(icase,glob)${rooted ? '' : '**/'}${pattern}${pattern.endsWith('/') ? '**' : ''}`
    if (git('ls-files', '--error-unmatch', '--', spec)) errors.push(`索引混入本地产物：${pattern}`)
  }
  const runtime = fs.lstatSync('.runtime', { throwIfNoEntry: false })
  if (runtime && !runtime.isDirectory()) throw Error('临时区不是普通目录，已拒绝进入')
  stats.runtimeEntries = runtime ? fs.readdirSync('.runtime').length : 0
  if (stats.runtimeEntries) warnings.push('临时区非空，核对任务归属和退出条件')
  const root = fs.readdirSync('.')
  if (root.some(name => /^(?:HANDOFF.*\.md|\.rc\d+-test|.*\.(?:tmp|log|bak-.*))$/i.test(name))) {
    warnings.push('根目录存在旧交接或临时资料，仅提示，不自动迁移')
  }
} catch (error) {
  errors.push(error.code || error instanceof SyntaxError ? '无法读取或解析工作区，请核对文件与权限' : error.message)
}
if (process.argv.includes('--json')) console.log(JSON.stringify({ stats, errors, warnings }))
else {
  console.log('工作区检查', stats)
  for (const note of warnings) console.warn('提示：', note)
  for (const error of errors) console.error('错误：', error)
}
if (errors.length) process.exitCode = 1
