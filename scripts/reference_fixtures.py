"""Offline regression data from the supplied Python environment and PyTorch CPU."""
import importlib
import json
from pathlib import Path

import numpy as np
import torch
from torch import nn


class RecordedChoice:
    def integers(self, low, high):
        return int(self.u * (high - low)) + low


def snapshot(env):
    return dict(
        agents=[dict(x=env.positions[a][0], y=env.positions[a][1], hp=env.health[a],
                     heals=env.heals_left[a], facing=env.facing[a], damage=env.damage_dealt[a])
                for a in env.possible_agents],
        enemy=dict(x=env.enemy_pos[0], y=env.enemy_pos[1], hp=env.enemy_hp),
        steps=env.steps,
        result=("victory" if not env.enemy_hp else "defeat" if not all(env.health.values())
                else "timeout" if env.steps == 250 else "running"),
    )


def sample(logits, u):
    p = torch.distributions.Categorical(logits=logits).probs.numpy().astype(np.float64)
    return p.tolist(), min(int((u >= (p / p.sum()).cumsum()).sum()), 6)


@torch.inference_mode()
def generate(module, algorithms, features, actions, output: Path):
    env = importlib.import_module(module).TrainingCombatEnv()
    assert list(env.OBSERVATION_FEATURES) == features and list(env.ACTION_NAMES) == actions
    assert not env.walls_enabled and not env.pressure_plates_enabled
    assert (env.max_hp, env.max_heals, env.enemy_max_hp, env.max_steps) == (8, 2, 20, 250)
    rng = np.random.default_rng(73)
    models = {}
    for algo, states in algorithms.items():
        models[algo] = []
        for a in env.possible_agents:
            model = nn.Sequential(nn.Linear(109, 128), nn.Tanh(), nn.Linear(128, 128),
                                  nn.Tanh(), nn.Linear(128, 7))
            model.load_state_dict(states[a])
            models[algo].append(model.eval())

    records = []
    # Include all four corners, overlap in independent occupancy channels,
    # disabled map features, visible and invisible enemies and changing facings.
    for i, (p, q, enemy) in enumerate([
        ((0, 0), (11, 11), (2, 2)), ((11, 0), (0, 11), (5, 6)),
        ((3, 4), (2, 4), (2, 4)), ((7, 7), (6, 6), (5, 8)),
    ]):
        env.reset()
        env.enemy_pos = enemy
        env.enemy_hp = 16
        for j, a in enumerate(env.possible_agents):
            env.positions[a] = [p, q][j]
            env.facing[a] = (i + j) % 4
            env.heals_left[a] = (i + j) % 3
            env.health[a] -= i + j
            env.damage_dealt[a] = [i, 4-i][j]
        for j, a in enumerate(env.possible_agents):
            obs = env._observation(a)
            row = dict(initial=snapshot(env), index=j, observation=obs.tolist(), actors={})
            for algo, pair in models.items():
                model = pair[j]
                first = model[:2](torch.from_numpy(obs))
                second = model[2:4](first)
                logits = model[4](second)
                u = rng.random()
                probs, action = sample(logits, u)
                row["actors"][algo] = dict(first=first.tolist(), second=second.tolist(),
                                           logits=logits.tolist(), probs=probs, u=u, action=action)
            records.append(row)

    def replay(moves, algo=None):
        record = dict(initial=snapshot(env), algorithm=algo, frames=[])
        env.spawn_rng = choice = RecordedChoice()
        for actions in moves:
            uniforms = rng.random(2).tolist()
            if algo:
                actions = [sample(models[algo][j](torch.from_numpy(env._observation(a))), uniforms[j])[1]
                           for j, a in enumerate(env.possible_agents)]
            choice.u = rng.random()
            _, _, term, trunc, _ = env.step(dict(zip(env.possible_agents, actions)))
            record["frames"].append(dict(actions=actions, draws=uniforms, enemy=choice.u,
                                         after=snapshot(env), terminated=term["agent_0"],
                                         truncated=trunc["agent_0"]))
            if not env.agents:
                break
        records.append(record)

    def start(p, q, enemy):
        env.spawn_rng = rng
        env.reset()
        env.positions = dict(zip(env.possible_agents, [p, q]))
        env.enemy_pos = enemy

    start((0, 0), (2, 0), (11, 11))
    replay([(0, 0), (1, 2), (1, 4), (1, 2), (4, 1), (6, 5), (3, 3)])
    start((1, 1), (1, 2), (2, 2))
    env.health["agent_0"] = 6
    replay([(5, 5), (1, 1), (5, 6), (5, 6)] + [(6, 6)] * 12)
    start((1, 1), (10, 10), (2, 2))
    replay([(4, 4)] * 8)
    start((0, 0), (11, 11), (6, 5))
    env.steps = 247
    replay([(4, 4)] * 3)
    start((0, 0), (1, 0), (1, 1))
    env.steps, env.enemy_hp = 249, 1
    replay([(6, 6)])
    for algo in models:
        for _ in range(3):
            env.spawn_rng = rng
            env.reset()
            replay([None] * 250, algo)

    output.parent.mkdir(parents=True, exist_ok=True)
    output.write_text("".join(json.dumps(r, separators=(",", ":")) + "\n" for r in records))
    print(len(records), "reference cases", sum(len(r.get("frames", [])) for r in records), "steps")
