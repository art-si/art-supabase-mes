import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs'
import path from 'node:path'

const root = process.cwd()
const sourceRoot = path.join(root, 'src')
const violations: string[] = []
const allowedSourceRoots = new Set(['api', 'domain', 'types', 'views'])

for (const entry of readdirSync(sourceRoot, { withFileTypes: true })) {
  if (entry.isDirectory() && !allowedSourceRoots.has(entry.name))
    violations.push(`不允许的公共源码目录: src/${entry.name}`)
}
for (const requiredPath of ['src/index.ts', 'src/main.ts', 'src/views/workbench']) {
  if (!existsSync(path.join(root, requiredPath)))
    violations.push(`缺少 MES 业务入口: ${requiredPath}`)
}
for (const entry of readdirSync(sourceRoot, { recursive: true, withFileTypes: true })) {
  if (!/\.(?:ts|tsx|vue)$/.test(entry.name)) continue
  const file = path.join(entry.parentPath, entry.name)
  if (!entry.isFile() && !statSync(file, { throwIfNoEntry: false })?.isFile()) continue
  const source = readFileSync(file, 'utf8')
  if (/@\/(?:views|api)\/(?:finance|fms|hr|mdm|smis|tms|vms|wms)(?:['"/])/.test(source)) {
    violations.push(`${path.relative(root, file)} 直接引用了其他业务仓前端源码`)
  }
}
if (violations.length) {
  console.error(['MES 模块边界审计失败：', ...violations.map((item) => `- ${item}`)].join('\n'))
  process.exitCode = 1
} else console.log('MES business-only boundary audit passed.')
