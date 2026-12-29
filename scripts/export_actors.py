"""Export a version-2 paired checkpoint. No training code runs during conversion."""
import argparse
import hashlib
import json
import sys
from pathlib import Path

import numpy as np
import torch

MODULE = "environment.training_environments.enemy_movement.training_env_partial_observation"
AGENTS = ["agent_0", "agent_1"]
ACTIONS = ["move up", "move right", "move left", "move down", "wait", "heal", "attack"]
SCALARS = ["own_x", "own_y", "own_hp", "own_heals", "own_facing_x", "own_facing_y",
           "own_damage_dealt", "visible_enemy_hp", "enemy_shield_on"]
FEATURES = SCALARS + [
    f"local_{plane}_dy{y:+d}_dx{x:+d}"
    for plane in ("wall_or_boundary", "teammate", "enemy", "pressure_plate")
    for y in range(-2, 3) for x in range(-2, 3)
]
TENSORS = {
    "0.weight": [128, 109], "0.bias": [128],
    "2.weight": [128, 128], "2.bias": [128],
    "4.weight": [7, 128], "4.bias": [7],
}
ENVIRONMENT = dict(id="enemy-movement", size=12, steps=250, health=8, heals=2,
                   enemyHealth=20, walls=False, plates=False, observation="local")


def require(condition, message):
    if not condition:
        raise ValueError(message)


def read_pair(path, source_hash, allow_mismatch):
    # The Gymnasium action count was saved as np.int64. Permit that scalar
    # representation only, never fall back to unrestricted pickle loading.
    with torch.serialization.safe_globals([np._core.multiarray.scalar, np.dtype,
                                            np.dtypes.Int64DType]):
        pair = torch.load(path, map_location="cpu", weights_only=True)
    meta = pair["evaluation"]
    config = pair["model_config"]
    algo = pair["algorithm"]
    require(pair["format_version"] == 2 and pair["kind"] == "actor_pair"
            and algo in ("IPPO", "MAPPO") and meta["algorithm"] == algo
            and pair["agents"] == AGENTS and meta["evaluation_policy"] == "sampled",
            "Expected a sampled IPPO or MAPPO actor pair")
    require([config[k] for k in ("n_agents", "obs_dim", "hidden", "n_actions")] == [2, 109, 128, 7]
            and pair["observation_features"] == FEATURES, "Incompatible local observations")
    env = pair["environment"]
    require(meta["environment_module"] == MODULE and meta["environment"] == env
            and env["grid_size"] == 12 and env["max_steps"] == 250, "Wrong environment")
    print(algo, "training source", meta["environment_sha256"], "reference", source_hash)
    if meta["environment_sha256"] != source_hash:
        require(allow_mismatch, "Source mismatch. Review before using --allow-source-mismatch")
        print("WARNING: parity is limited to the provided reference revision", file=sys.stderr)
    actors = pair["actor_state_dicts"]
    require(set(actors) == set(AGENTS), "Missing paired actor")
    data = bytearray()
    for agent in AGENTS:
        state = actors[agent]
        require(state.keys() == TENSORS.keys(), "Unexpected actor tensors")
        for name, shape in TENSORS.items():
            tensor = state[name]
            require(list(tensor.shape) == shape and tensor.dtype == torch.float32
                    and torch.isfinite(tensor).all(), f"Invalid {agent} {name}")
            data.extend(tensor.detach().contiguous().numpy().astype("<f4", copy=False).tobytes())
    return algo, actors, data


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("source", type=Path, help="Reference project root")
    parser.add_argument("checkpoints", type=Path, nargs="+")
    parser.add_argument("--output", type=Path, default=Path("public/models"))
    parser.add_argument("--allow-source-mismatch", action="store_true")
    parser.add_argument("--fixtures", type=Path, help="Also execute the trusted reference environment")
    args = parser.parse_args()
    root = args.source.resolve()
    source_hash = hashlib.sha256(
        (root / (MODULE.replace(".", "/") + ".py")).read_bytes()
        + (root / "environment/reward_profiles.py").read_bytes()
    ).hexdigest()
    algorithms = {}
    for path in args.checkpoints:
        algo, actors, data = read_pair(path, source_hash, args.allow_source_mismatch)
        require(algo not in algorithms, "Duplicate algorithm")
        algorithms[algo] = actors
        manifest = dict(version=1, algorithm=algo, environment=ENVIRONMENT,
                        actors=AGENTS, tensors=list(TENSORS.items()), format="float32-le",
                        activations=["tanh", "tanh", "softmax"], features=FEATURES, actions=ACTIONS,
                        sha256=hashlib.sha256(data).hexdigest())
        dest = args.output / ENVIRONMENT["id"] / algo.lower()
        dest.parent.mkdir(parents=True, exist_ok=True)
        dest.with_suffix(".json").write_text(json.dumps(manifest, separators=(",", ":")) + "\n")
        dest.with_suffix(".bin").write_bytes(data)
        print(algo, len(data), "bytes")
    if args.fixtures:
        from reference_fixtures import generate
        sys.path.insert(0, str(root))
        generate(MODULE, algorithms, FEATURES, ACTIONS, args.fixtures)


if __name__ == "__main__":
    main()
