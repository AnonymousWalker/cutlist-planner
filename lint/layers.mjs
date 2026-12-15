import { dirname, relative, resolve, sep } from 'node:path'

const packages = new Map([
  ['application', ['zod']],
  ['presentation', ['react', 'react-dom', 'lucide-react']],
  ['infrastructure', ['@0xdoublesharp/bin-packing-wasm']],
])

function create(context) {
  const root = resolve(context.cwd, 'src')
  const file = relative(root, context.filename)
  if (file === 'main.tsx') return {}
  const layer = file.split(sep)[0]
  const allowed = packages.get(layer)
  if (!allowed) {
    return {
      Program(node) {
        context.report({ node, message: 'Place source in a layer or wire it in src/main.tsx.' })
      },
    }
  }

  function check(node) {
    const path =
      node.type === 'TemplateLiteral' && !node.expressions.length
        ? node.quasis[0].value.cooked
        : node.value
    if (typeof path !== 'string') {
      context.report({
        node,
        message: 'Use a literal module path so layer dependencies can be checked.',
      })
      return
    }
    if (path.startsWith('.')) {
      const target = relative(root, resolve(dirname(context.filename), path)).split(sep)[0]
      if (target === layer || target === 'application') return
    } else if (allowed.some((pkg) => path === pkg || path.startsWith(pkg + '/'))) return
    context.report({
      node,
      message: layer + ' cannot depend on ' + path + '. Wire adapters in src/main.tsx.',
    })
  }

  return {
    ImportDeclaration: (node) => check(node.source),
    ExportAllDeclaration: (node) => check(node.source),
    ExportNamedDeclaration(node) {
      if (node.source) check(node.source)
    },
    ImportExpression: (node) => check(node.source),
    TSImportType: (node) => check(node.source),
    TSExternalModuleReference: (node) => check(node.expression),
    NewExpression(node) {
      if (node.callee.name === 'URL' && node.arguments[1]?.object?.type === 'MetaProperty')
        check(node.arguments[0])
    },
  }
}

export default { meta: { name: 'layers' }, rules: { dependencies: { create } } }
