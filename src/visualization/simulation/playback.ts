import { clamp, sizes } from '../config'
import type { Algorithm, Models } from '../network/models'
import { combat, observe, spawn, step, type Environment, type Point } from './environment'

const duration = 0.65
// Store the draws separately from positions so restarts and algorithm changes
// share the same initial board and per-step random inputs.
function scenario(random: () => number, environment: Environment) {
  return {
    initial: spawn(random, environment),
    draws: Float64Array.from({ length: combat.steps * 3 }, random),
  }
}
export class Playback {
  algorithm: Algorithm = 'MAPPO'
  private environment: Environment = combat
  speed = 1
  selected = 0
  target?: Point
  private game: ReturnType<typeof scenario>
  state: ReturnType<typeof spawn>
  previous: ReturnType<typeof spawn>
  elapsed = 0
  private input = new Float32Array(sizes[0])
  constructor(
    private models: Models,
    private random = Math.random,
  ) {
    this.game = scenario(random, this.environment)
    this.previous = this.state = this.game.initial
    this.decide()
  }
  get pair() {
    const pair = this.models[this.algorithm]
    if (!pair) throw new Error('Algorithm unavailable')
    return pair
  }
  get actor() {
    return this.pair[this.selected]
  }
  get phase() {
    return clamp(this.elapsed / duration)
  }
  private decide() {
    const { draws } = this.game
    const i = this.state.steps * 3
    this.pair.forEach((actor, j) => actor.forward(observe(this.state, j, this.input), draws[i + j]))
  }
  restart(algorithm = this.algorithm) {
    if (!this.models[algorithm]) throw new Error('Algorithm unavailable')
    this.algorithm = algorithm
    this.elapsed = 0
    this.previous = this.state = this.game.initial
    this.decide()
  }
  setEnvironment(environment: Environment, models: Models) {
    this.environment = environment
    this.models = models
    if (!models[this.algorithm]) this.algorithm = 'MAPPO'
    this.newScenario()
  }
  newScenario() {
    this.game = scenario(this.random, this.environment)
    this.restart()
  }
  update(dt: number) {
    this.elapsed += clamp(dt, 0, 0.1) * this.speed
    if (this.state.result !== 'running') {
      if (this.elapsed > 2.4) this.newScenario()
      return
    }
    if (this.elapsed + 1e-9 < duration) return
    this.elapsed = Math.max(0, this.elapsed - duration)
    this.advance()
  }
  singleStep() {
    if (this.state.result !== 'running') return
    this.advance()
    // A paused frame must show the destination, even without a subsequent tween.
    this.previous = this.state
    this.elapsed = 0
  }
  private advance() {
    this.previous = this.state
    this.state = step(
      this.previous,
      this.pair.map((a) => a.action),
      this.game.draws[3 * this.previous.steps + 2],
      this.target,
    )
    if (this.state.result === 'running') this.decide()
  }
}
