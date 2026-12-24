import test from 'node:test'
import assert from 'node:assert/strict'
import path from 'node:path'
import { checkLinks, checkPolicy, discover, inventory } from '../scripts/workspace.mjs'

const pkg = { version: '1.2.3-rc.4-v2.0.1', engines: { dsh: '>=1.2.3-rc.4' } }

test('常驻区按字节计，边界允许，超过一字节拒绝', () => {
  const bytes = Buffer.byteLength('汉'.repeat(8192))
  assert.deepEqual(checkPolicy(bytes, pkg), [])
  assert.equal(checkPolicy(bytes + 1, pkg).length, 1)
})

test('版本下限随宿主版本线变化，实验后缀不影响解析', () => {
  assert.deepEqual(checkPolicy(0, { ...pkg, version: pkg.version + '-exp1' }), [])
  assert.equal(checkPolicy(0, { ...pkg, engines: {} }).length, 1)
  assert.equal(checkPolicy(0, { ...pkg, version: '1.2.3' }).length, 1)
})

test('自动纳入嵌套代码，诊断脚本只查语法，空测试集失败', () => {
  const base = ['client.js', 'src/index.mjs', 'test/inspect.mjs', 'scripts/sub/new.cjs']
  assert.throws(() => discover(base), /缺少/)
  const file = 'test/sub/new.test.js'
  const { code, tests } = discover([...base, file, 'docs/demo.test.js'])
  assert.deepEqual(code, [...base, file].sort())
  assert.deepEqual(tests, [file])
})

// 用内存目录模拟联接，无需创建真实链接、临时目录或执行清理。
const entry = (name, type = 'dir') => ({ name, isDirectory: () => type === 'dir',
  isFile: () => type === 'file', isSymbolicLink: () => type === 'link' })

test('只列正式目录，不进入私有区、回收站、依赖与旧实例', () => {
  const visited = []
  const { files } = inventory('.', dir => {
    visited.push(dir)
    return dir === '.' ? ['src', 'trash', '.runtime', '.local', '.rc3-test', 'unknown'].map(n => entry(n))
      : [entry('node_modules'), entry('profiles'), entry('a.mjs', 'file')]
  })
  assert.deepEqual(visited, ['.', path.normalize('src')])
  assert.deepEqual([...files], ['src/a.mjs'])
})

test('正式树出现目录联接时拒绝，不递归到目标', () => {
  assert.throws(() => inventory('.', dir => dir === '.' ? [entry('src')] : [entry('outside', 'link')]), /链接/)
})

test('按文档所在目录解析相对路径和标题，忽略外链与代码块', () => {
  const docs = new Map([['AGENTS.md', '# 中文 标题'], ['docs/guide.md', [
    '[正确](../AGENTS.md#中文-标题)', '[外部](https://example.org)', '```', '[样例](missing)', '```',
    '[错目录](AGENTS.md)', '[错标题](../AGENTS.md#错)', '[越界](../../outside)',
  ].join('\n')]])
  assert.deepEqual(checkLinks(docs, new Set(docs.keys())), [6, 7, 8].map(n => `失效链接：docs/guide.md:${n}`))
})
