# Dark Precision Engineering V2

The homepage adapts a project. MAPPO and IPPO each have two independently parameterized actors. The browser runs both actors in the selected pair locally. The inspected actor drives the cyan agent. Sampling a single episode cannot establish which training algorithm performs better.

## Running the experiment

Use Node 24 and `npm run dev` after the normal npm setup. Use localhost or HTTPS for Web Crypto. A desktop viewport at least 961 × 620 with a fine pointer, hover, WebGL 2 and motion enabled loads the scene. The rest of the portfolio works with a static illustration when these conditions are unavailable. An unavailable IPPO pair leaves MAPPO usable. A missing or invalid MAPPO pair falls back to the static page.

- `src/visualization/camera.ts` maps native scroll position to poses. `config.ts` also supplies the reading intervals for the HTML sections.
- `simulation/environment.ts` owns legal movement, observations, the action order and the transition function. `simulation/playback.ts` controls the 650 ms clock, restart and recorded draws. Switching the inspected agent keeps the game running. Switching algorithms resets the scenario with the same initial board and sequence of draws.
- `network/models.ts` checks the manifest, tensor sizes, expected bytes and SHA-256. `network/inference.ts` applies two dense tanh layers and a linear layer, followed by stable softmax and categorical sampling. The network has 109 inputs, 128 units in each hidden layer and seven outputs.
- `network/networkRenderer.ts` colours edges by weight sign. It uses `tanh(abs(input × weight) / p95(abs(layer weights)))` for visual strength and retains three incoming contributions per destination with 14% hysteresis. A quiet input can reveal a connecting weight on inspection. Inference always uses every original weight.
- `createScene.ts` owns the shared scene, playback and animation frame. Inspection moves the canvas into a native dialog. The optional pointer mode chooses among legal enemy moves and leaves attacks unchanged. Closing the dialog restores autonomous control.

## Comparing neurons locally

On the Vite development server, press **N** from the live homepage to open the neuron controls. Use the close button or Escape inside the panel to hide it. The panel also works inside the expanded simulation. The shortcut leaves form inputs and editable text alone. Material settings persist separately for each design until reload. Reset material restores only the current design and leaves connection visibility alone.

Open `/?compare=1&neuron=graphite&connections=balanced` for a repeatable paused view. The supported values are `original`, `frosted`, `graphite`, `matte`, `cube` and `smoky` for `neuron` and `original`, `balanced` and `emphasized` for `connections`. Both default to `original`. Omit `compare` for ordinary random live playback. Production builds ignore these parameters and omit the panel and experimental materials.

Comparison mode supplies the same draws through the existing Playback constructor. It pauses 360 ms into the first MAPPO decision for Agent 1. Scroll or switch materials in place to keep the same state. Resume to run the scenario. The experimental shader uses the signed activity for colour and raises its absolute magnitude to 0.78 for brightness. Output colour uses softmax probability directly, with extra emphasis for the sampled action. The glass approximates light diffusion in one opaque pass. Travelling pulses illustrate propagation on a stretched timescale and do not measure inference latency.

## Rebuilding assets offline

Ordinary builds and regression tests use the existing files. Only regenerate from trusted local sources and checkpoints approved for public use. Keep the Python project and original checkpoints outside the site. Set `REFERENCE_ROOT` to the directory containing `environment/` and `MAPPO_PT` and `IPPO_PT` to the corresponding paired checkpoints.

```sh
uv run --locked --with 'torch>=2.6' --with numpy --with gymnasium --with pettingzoo \
  python -B scripts/export_actors.py "$REFERENCE_ROOT" "$MAPPO_PT" "$IPPO_PT" \
  --fixtures tests/fixtures/combat.jsonl
npm test -- tests/combat.test.ts
```

The temporary uv packages serve offline conversion and reference execution only. Conversion uses restricted CPU loading with `weights_only=True` and a narrow NumPy scalar allowlist. The optional `--fixtures` step imports and executes the trusted external environment. Omit that flag for conversion alone. Use `--output` to stage a public model directory elsewhere for comparison.

**Source discrepancy in the supplied pair exports.** Both checkpoints record the combined SHA-256 `2e3c599ee65c99b084a154b722bb07c28c5c3f781e2ea6ec884f05558e2682bb`. The supplied enemy-movement module followed by the reward profiles file hashes to `a5137ec52cabdd17396ef7e4e327207218fec769f8cc2a1307d948f98df2c5b8`. The command stops on that discrepancy by default. To reproduce this iteration with those reviewed files, append `--allow-source-mismatch` to the Python arguments. The tests establish agreement with this supplied reference. The historical training revision remains unverified.

Each file pair in `public/models/enemy-movement/` contains a manifest and the little-endian float32 tensors for `agent_0` followed by `agent_1`, in layer order with each weight matrix followed by its bias. Only approved model data belongs here. `tests/fixtures/combat.jsonl` records observations, PyTorch outputs, initial states, random draws and intermediate frames outside the public site.

## Extending the experiment

1. Give each new environment a separate identifier and implementation for its exact reset, observations, actions, transitions and termination rules. Reuse pure mechanics where the definitions agree.
2. Verify the combined source fingerprint, checkpoint module, feature names, action order, activation functions and tensor dimensions. Extend the converter and browser manifest checks together. For a different topology, update network layout, readouts and the static fallback as well.
3. Export each approved algorithm as an intact pair under `public/models/<environment-id>/`. Pass the matching environment and pair to playback. Keep one selected environment and one renderer active.
4. Generate separate reference fixtures and test both actors, shared-draw sampling, intermediate states, terminal flags and invalid assets. Localize the UI, descriptions and accessible labels in all three locales. Run the quality checks and both deployment-base browser suites before using the new assets.
