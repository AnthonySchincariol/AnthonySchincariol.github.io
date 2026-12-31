# Dark Precision Engineering Style 3D Scrolling Background

The homepage adapts a project. MAPPO and IPPO each have two independently parameterized actors. The browser runs both actors in the selected pair locally. The inspected actor drives the cyan agent. Sampling a single episode cannot establish which training algorithm performs better.

## Running the experiment

Use Node 24 and `npm run dev` after the normal npm setup. Use localhost or HTTPS for Web Crypto. A desktop viewport at least 961 × 620 with a fine pointer, hover, WebGL 2 and motion enabled loads the scene. The rest of the portfolio works with a static illustration when these conditions are unavailable. An unavailable IPPO pair leaves MAPPO usable. A missing or invalid MAPPO pair at startup falls back to the static page. If a later environment fails to load, the previous one stays active.

Both views share one board and one environment selector. Each selection loads and caches the matching MAPPO and IPPO pairs on first use.

| Environment | Model directory | Rules |
| --- | --- | --- |
| 1 | `enemy-movement` | The agents and enemy spawn on distinct random cells of an open grid. |
| 2 | `walls` | Five sections of two to six cells block agents and the enemy. Each section may turn once. A flood fill keeps all open cells connected. |
| 3 | `pressure-plates` | One plate spawns within six orthogonal steps of each agent. An agent can wait on a plate for any number of turns. As soon as the agents occupy both plates at once, the shield drops permanently and each hit deals double damage. |

The supplied plate environment sets the spawn distance to six. Its IPPO checkpoint records four and its MAPPO checkpoint omits the distance. Both algorithms play the supplied six-tile setting so they can replay the same scenario. Their training revisions may differ.

- `src/visualization/camera.ts` maps native scroll position to poses. `config.ts` also supplies the reading intervals for the HTML sections.
- `simulation/environment.ts` owns legal movement, observations, the action order and the transition function. `simulation/playback.ts` controls the 650 ms clock, restart and recorded draws. Switching the inspected agent keeps the game running. Switching algorithms resets the scenario with the same initial board and sequence of draws.
- `network/models.ts` checks the manifest, tensor sizes, expected bytes and SHA-256. `network/inference.ts` applies two dense tanh layers and a linear layer, followed by stable softmax and categorical sampling. The network has 109 inputs, 128 units in each hidden layer and seven outputs.
- `network/networkRenderer.ts` colours edges by weight sign. It uses `tanh(abs(input × weight) / p95(abs(layer weights)))` for visual strength and retains three incoming contributions per destination with 14% hysteresis. A quiet input can reveal a connecting weight on inspection. Inference always uses every original weight.
- Synaptic Glass uses a shared two-triangle surface for each spherical membrane. The shader in `network/materials.ts` computes its silhouette and reflections. `network/fibres.ts` fades in 16 curved strands per visible neuron between 15 and 27 pixels of projected radius. Two strands can meet displayed incoming and outgoing connections. The signed activation controls colour and brightness, and the current decision's playback phase drives a single traversal. Inspection and action selection highlight the shell separately.
- The canvas has a 3.32 megapixel limit. If frame intervals persistently exceed 25 ms, the scene drops to a 0.92 megapixel limit for the rest of that visit. This keeps the HTML, camera and simulation at their original dimensions and timing. The static SVG uses a simplified eight-strand illustration.
- `createScene.ts` owns the shared scene, playback and animation frame. Inspection moves the canvas into a native dialog. Pause to advance one step at a time. Restart replays the same scenario, while New scenario regenerates the layout, spawns and random draws. The optional pointer mode chooses among legal enemy moves and leaves attacks unchanged. Closing the dialog restores autonomous control and 1× speed.

## Extending the experiment

1. Give each new setting an identifier in `simulation/environment.ts`. Keep shared rules in the same reset, observation and transition functions and enable only the selected features.
2. Verify the combined source fingerprint, checkpoint module, feature names, action order, activation functions and tensor dimensions. Update the browser manifest checks for the new setting. For a different topology, update network layout, readouts and the static fallback as well.
3. Store the two trained actors for each approved algorithm as a pair under `public/models/<environment-id>/`. Pass the matching environment and pair to playback. Keep one selected environment and one renderer active.
4. Generate separate reference fixtures and test both actors, shared-draw sampling, intermediate states, terminal flags and invalid assets. Localize the UI, descriptions and accessible labels in all three locales. Run the quality checks and both deployment-base browser suites before using the new assets.
