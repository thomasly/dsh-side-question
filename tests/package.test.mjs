import test from 'node:test'
import assert from 'node:assert/strict'
import { readFile, access } from 'node:fs/promises'
import vm from 'node:vm'
const root = new URL('../', import.meta.url)

test('manifest resources exist and client artifact is one dependency-free lazy module', async () => {
  const pkg = JSON.parse(await readFile(new URL('package.json', root), 'utf8'))
  for (const path of ['index.js', 'lib/client.js', 'cordis.patch.yml', 'locale/zh.json', 'locale/en.json', 'icon.svg', 'README.md', 'LICENSE']) await access(new URL(path, root))
  assert.equal(pkg.name, 'dsh-side-question')
  assert.equal(pkg.exports['./client'], './lib/client.js')
  assert.ok(!pkg.dependencies && !pkg.scripts.install && !pkg.scripts.postinstall)
  const artifact = await readFile(new URL('lib/client.js', root), 'utf8')
  let definition
  new vm.Script(artifact).runInNewContext({ window: { __ModuleLoader__: { load: d => { definition = d } } } })
  assert.equal(definition.id, pkg.name)
  assert.equal(typeof definition.factory, 'function')
  assert.deepEqual([...artifact.matchAll(/require\(['"]([^'"]+)/g)].map(m => m[1]), ['react'])
  assert.doesNotMatch(artifact, /document\.(body|head)|\.fork\(|\.prompt\(|\.send\(|\.submit\(|openResourceIn|uiConversation\.input|selectModel\(/)
})

test('both locale metadata documents and original SVG are distributable', async () => {
  for (const language of ['zh', 'en']) {
    const { meta } = JSON.parse(await readFile(new URL(`locale/${language}.json`, root), 'utf8'))
    assert.ok(meta.title && meta.description)
  }
  const svg = await readFile(new URL('icon.svg', root), 'utf8')
  assert.match(svg, /<svg[^>]+viewBox="0 0 36 36"/)
  assert.doesNotMatch(svg, /<script|<image|<foreignObject|\bon\w+=|https?:\/\/(?!www.w3.org\/2000\/svg)/)
  assert.ok(Buffer.byteLength(svg) < 262144)
})

test('client source extends only quote surface and uses dedicated child session slot', async () => {
  const source = await readFile(new URL('src/client-factory.js', root), 'utf8')
  assert.match(source, /key: 'quote', priority: -10/)
  assert.match(source, /children: \{ \[CHAT_SLOT\]: \{ kind: 'single', scope: 'session' \} \}/)
  assert.match(source, /h\(props.SessionProvider, \{ session: resource.value.reference \}, props.renderSlot\(CHAT_SLOT, \{\}\)\)/)
  assert.match(source, /renderFactorySlot\('conversation.content'/)
  assert.match(source, /view: 'chat'/)
  assert.match(source, /ctx\.effect\(\(\) => ctx\.resources\.register/)
  assert.match(source, /settings\.section/)
  assert.match(source, /inject: \[[^\n]*'remote'/)
  assert.match(source, /inject: \[[^\n]*'remote\.session'/)
  assert.match(source, /const remote = ctx\.remote/)
  assert.match(source, /fetch\(hostRouteUrl\('dsh-side-question\/model'\)/)
  assert.doesNotMatch(source, /remote\.session\.selectModel/)
  assert.match(source, /remote\.session\.modelCatalog/)
  const host = await readFile(new URL('index.js', root), 'utf8')
  assert.match(host, /\/dsh-side-question\/model/)
  assert.match(host, /requestRejection/)
  assert.match(host, /agent\.model\.select/)
  assert.doesNotMatch(host, /agentDefaultModel|saveSelection/)
  assert.match(source, /settingsModelLabel/)
  assert.match(source, /settingsEffortLabel/)
  const body = source.slice(source.indexOf('const CSS = `'), source.indexOf('return {', source.indexOf('const CSS = `')))
  assert.doesNotMatch(body, /#[0-9a-f]{3,8}\b|rgba?\(|hsla?\(/i)
})
