// Offline converter for the supplied v2 PyTorch archives. Compare the serialized
// tensor layout with the verified standard pair without ever executing pickle.
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { environments } from '../src/visualization/simulation/environment.ts'

const root = process.argv[2]
assert(root, 'Usage: node scripts/export-environments.ts <environments-directory>')
const digest = (bytes: Buffer) => createHash('sha256').update(bytes).digest('hex')

function checkpoint(folder: string, algorithm: string, module: string) {
  const dir = resolve(root, folder)
  const names = readdirSync(dir).filter((name) => name.includes(algorithm) && name.endsWith('.pt'))
  assert.equal(names.length, 1, 'Expected one checkpoint per algorithm')
  const read = (entry: string) =>
    execFileSync('unzip', ['-p', resolve(dir, names[0]), '*/' + entry])
  assert.equal(read('byteorder').toString(), 'little')
  const meta = read('data.pkl')
  assert(
    meta.includes(
      'environment.training_environments.' + module + '.training_env_partial_observation',
    ),
  )
  assert(meta.includes(algorithm))
  const headerEnd = meta.indexOf('reward_profile')
  const start = meta.indexOf('observation_features')
  const end = meta.indexOf('state_features')
  assert(headerEnd > 0 && start > headerEnd && end > start)
  // Includes the agent order, tensor keys, storage IDs, shapes, offsets and strides.
  const layout = Buffer.concat([meta.subarray(0, headerEnd), meta.subarray(start, end)])
  const tensors = Array.from({ length: 12 }, (_, i) => {
    const bytes = read('data/' + i)
    assert.equal(bytes.length, 4 * [128 * 109, 128, 128 * 128, 128, 7 * 128, 7][i % 6])
    for (let j = 0; j < bytes.length; j += 4) assert(Number.isFinite(bytes.readFloatLE(j)))
    return bytes
  })
  return { layout, tensors, data: Buffer.concat(tensors) }
}

// Independent double-precision logits for a small test board, computed directly
// from the individual archive tensors before the browser packs or decodes them.
function logits(tensors: Buffer[], agent: number, walls: boolean) {
  let values = Array<number>(109).fill(0)
  const side = agent ? -1 : 1
  values.splice(
    0,
    9,
    Math.fround((5 - side) / 11),
    Math.fround(4 / 11),
    1,
    1,
    0.5,
    1 - agent,
    0,
    1,
    Number(!walls),
  )
  values[34 + 12 + 2 * side] = values[59 + 17 + side] = 1
  if (walls) values[9 + 12 + side] = 1
  else values[84 + 17] = values[84 + 17 + 2 * side] = 1
  for (const layer of [0, 2, 4]) {
    const weights = tensors[6 * agent + layer]
    const bias = tensors[6 * agent + layer + 1]
    values = Array.from({ length: bias.length / 4 }, (_, row) => {
      const dot = values.reduce(
        (sum, v, col) => sum + v * weights.readFloatLE(4 * (row * values.length + col)),
        bias.readFloatLE(4 * row),
      )
      return layer === 4 ? dot : Math.tanh(dot)
    })
  }
  return values
}

const fixtures = []
for (const algorithm of ['MAPPO', 'IPPO']) {
  const name = algorithm.toLowerCase()
  const base = 'public/models/enemy-movement/' + name
  const template = JSON.parse(readFileSync(base + '.json', 'utf8')) as Record<string, unknown>
  const reference = checkpoint('standard', algorithm, 'enemy_movement')
  assert.equal(
    digest(reference.data),
    template.sha256,
    'Standard weights differ from the tested export',
  )
  assert(reference.data.equals(readFileSync(base + '.bin')))
  for (const environment of environments.slice(1)) {
    const folder = environment.id.replace('-', '_')
    const pair = checkpoint(folder, algorithm, 'random_' + folder)
    assert(pair.layout.equals(reference.layout), 'Incompatible tensor layout or observations')
    const manifest = { ...template, environment, sha256: digest(pair.data) }
    const dir = 'public/models/' + environment.id
    mkdirSync(dir, { recursive: true })
    writeFileSync(dir + '/' + name + '.bin', pair.data)
    writeFileSync(dir + '/' + name + '.json', JSON.stringify(manifest) + '\n')
    fixtures.push({
      id: environment.id,
      algorithm,
      logits: [0, 1].map((i) => logits(pair.tensors, i, environment.walls)),
    })
    console.log(environment.id, algorithm, pair.data.length, manifest.sha256)
  }
}
writeFileSync(
  'tests/fixtures/environment-logits.jsonl',
  fixtures.map((f) => JSON.stringify(f) + '\n').join(''),
)
