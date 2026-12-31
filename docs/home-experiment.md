# Dark Precision Engineering V2

The homepage adapts a project. MAPPO and IPPO each have two independently parameterized actors. The browser runs both actors in the selected pair locally. The inspected actor drives the cyan agent. Sampling a single episode cannot establish which training algorithm performs better.

## Running the experiment

Use Node 24 and `npm run dev` after the normal npm setup. Use localhost or HTTPS for Web Crypto. A desktop viewport at least 961 × 620 with a fine pointer, hover, WebGL 2 and motion enabled loads the scene. The rest of the portfolio works with a static illustration when these conditions are unavailable. An unavailable IPPO pair leaves MAPPO usable. A missing or invalid MAPPO pair at startup falls back to the static page. If a later environment fails to load, the previous one stays active.

Both views share one board and one environment selector. Each selection loads and caches the matching MAPPO and IPPO pairs on first use.

| Environment | Model directory | Rules |
| --- | --- | --- |
| 1 | `enemy-movement` | The agents and enemy spawn on distinct random cells of an open grid. |
| 2 | `walls` | Five sections of two to six cells block agents and the enemy. Each section may turn once. A flood fill keeps all open cells connected. |
| 3 | `pressure-plates` | One plate spawns within six orthogonal steps of each agent. Both plates must be occupied, with the presses starting at most three turns apart. The shield then stays down and hits deal two damage instead of one. |

The supplied plate environment sets the spawn distance to six. Its IPPO checkpoint records four and its MAPPO checkpoint omits the distance. Both algorithms play the supplied six-tile setting so they can replay the same scenario. Their training revisions may differ.

- `src/visualization/camera.ts` maps native scroll position to poses. `config.ts` also supplies the reading intervals for the HTML sections.
- `simulation/environment.ts` owns legal movement, observations, the action order and the transition function. `simulation/playback.ts` controls the 650 ms clock, restart and recorded draws. Switching the inspected agent keeps the game running. Switching algorithms resets the scenario with the same initial board and sequence of draws.
- `network/models.ts` checks the manifest, tensor sizes, expected bytes and SHA-256. `network/inference.ts` applies two dense tanh layers and a linear layer, followed by stable softmax and categorical sampling. The network has 109 inputs, 128 units in each hidden layer and seven outputs.
- `network/networkRenderer.ts` colours edges by weight sign. It uses `tanh(abs(input × weight) / p95(abs(layer weights)))` for visual strength and retains three incoming contributions per destination with 14% hysteresis. A quiet input can reveal a connecting weight on inspection. Inference always uses every original weight.
- Synaptic Glass uses a shared two-triangle surface for each spherical membrane. The shader in `network/materials.ts` computes its silhouette and reflections. `network/fibres.ts` fades in 16 curved strands per visible neuron between 15 and 27 pixels of projected radius. Two strands can meet displayed incoming and outgoing connections. The signed activation controls colour and brightness, and the current decision's playback phase drives a single traversal. Inspection and action selection highlight the shell separately.
- The canvas has a 3.32 megapixel limit. If frame intervals persistently exceed 25 ms, the scene drops to a 0.92 megapixel limit for the rest of that visit. This keeps the HTML, camera and simulation at their original dimensions and timing. The static SVG uses a simplified eight-strand illustration.
- `createScene.ts` owns the shared scene, playback and animation frame. Inspection moves the canvas into a native dialog. Pause to advance one step at a time. Restart replays the same scenario, while New scenario regenerates the layout, spawns and random draws. The optional pointer mode chooses among legal enemy moves and leaves attacks unchanged. Closing the dialog restores autonomous control and 1× speed.

## Rebuilding assets offline

The supplied three-folder bundle can be converted using Node 24 and the system `unzip` utility. Pass the parent of `standard/`, `walls/` and `pressure_plates/`, each containing one MAPPO and one IPPO checkpoint.

```sh
node scripts/export-environments.ts "$ENVIRONMENTS_DIR"
npm test -- tests/combat.test.ts
```

The converter verifies the standard tensors against the existing tested binaries. It compares the serialized actor layout and feature order, checks the module, byte order, tensor lengths and finite values, then exports the two additional environments. It reads the tensor storage directly without executing the checkpoint or shipping its training metadata. The extra fixture in `tests/fixtures/environment-logits.jsonl` uses a separate double-precision calculation on the archive tensors. These tests check the new browser actors and board rules without running the external training code.

### Original standard environment and Python fixtures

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

1. Give each new setting an identifier in `simulation/environment.ts`. Keep shared rules in the same reset, observation and transition functions and enable only the selected features.
2. Verify the combined source fingerprint, checkpoint module, feature names, action order, activation functions and tensor dimensions. Extend the converter and browser manifest checks together. For a different topology, update network layout, readouts and the static fallback as well.
3. Export each approved algorithm as an intact pair under `public/models/<environment-id>/`. Pass the matching environment and pair to playback. Keep one selected environment and one renderer active.
4. Generate separate reference fixtures and test both actors, shared-draw sampling, intermediate states, terminal flags and invalid assets. Localize the UI, descriptions and accessible labels in all three locales. Run the quality checks and both deployment-base browser suites before using the new assets.
