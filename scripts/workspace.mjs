import fs from 'node:fs'
import path from 'node:path'

// 只进入明确归属的源码、测试和文档树；不走链接，不探测其他目录的内容。
export function inventory(root, readDir = fs.readdirSync) {
  const files = new Set()
  const dirs = new Set()
  function visit(dir) {
    for (const entry of readDir(path.join(root, dir), { withFileTypes: true })) {
      const name = entry.name
      if (name.startsWith('.') || /^(node_modules|trash|profiles|sessions|logs|AGENTS\.local\.md|HANDOFF.*\.md)$/i.test(name)) continue
      const file = dir ? `${dir}/${name}` : name
      if (!dir && !/^(src|scripts|test|docs|locale|client\.js|README\.md|GLOSSARY\.md|AGENTS\.md|LICENSE|package\.json|cordis\.patch\.yml)$/.test(name)) continue
      if (entry.isSymbolicLink()) throw Error(`正式目录含链接：${file}`)
      if (entry.isDirectory()) {
        dirs.add(file)
        visit(file)
      } else if (entry.isFile()) files.add(file)
    }
  }
  visit('')
  return { files, dirs }
}

export function discover(files) {
  const code = [...files].filter(f => /^(client\.js$|(?:src|scripts|test)\/.*\.[cm]?js$)/.test(f)).sort()
  const tests = code.filter(f => f.startsWith('test/') && /\.test\.[cm]?js$/.test(f))
  if (!code.includes('client.js') || !code.includes('src/index.mjs') || !tests.length) throw Error('缺少入口文件或离线测试')
  return { code, tests }
}

export function checkLinks(documents, targets) {
  const errors = []
  for (const [file, text] of documents) {
    const lines = text.replace(/^```[^\n]*\n[\s\S]*?^```/gm, block => block.replace(/[^\n]/g, '')).split('\n')
    lines.forEach((line, i) => {
      for (const [, href] of line.matchAll(/\]\(<?([^\s)>]+)>?\)/g)) {
        if (/^(?:[a-z]+:|\/\/)/i.test(href)) continue
        const [url, fragment] = decodeURIComponent(href).split('#')
        const target = url ? path.posix.join(path.posix.dirname(file), url.split('?')[0]).replace(/\/$/, '') : file
        // 当前文档使用普通 Markdown 标题；不把历史验收报告当现行规范。
        const body = documents.get(target)
        const found = !fragment || body == null || [...body.matchAll(/^#+\s+(.+)$/gm)].some(([, title]) =>
          title.trim().toLowerCase().replace(/[^\p{L}\p{N}_ -]/gu, '').replace(/ /g, '-') === fragment)
        if (!targets.has(target) || !found) errors.push(`失效链接：${file}:${i + 1}`)
      }
    })
  }
  return errors
}

export function checkPolicy(bytes, pkg) {
  const errors = []
  if (bytes > 24 * 1024) errors.push('常驻指令合计超过 24 KiB，请将专题和历史移出常驻区')
  const version = /^(\d+\.\d+\.\d+(?:-[\w.]+)?)-v\d+\.\d+\.\d+(?:-exp\d+)?$/.exec(pkg.version)
  if (!version || pkg.engines?.dsh !== `>=${version[1]}`) errors.push('版本格式或宿主下限不一致')
  return errors
}
