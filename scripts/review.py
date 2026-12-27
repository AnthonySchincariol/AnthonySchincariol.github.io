"""Run optional local LLM reviews from the portfolio root."""

import argparse
import os
import subprocess
import sys
from datetime import datetime
from pathlib import Path
from tempfile import mkdtemp

ROOT = Path(__file__).resolve().parents[1]
OUTPUT = ROOT / ".ai-reviews"
PRESETS = {
    "code-full": ["code-full", "--exclude", "package-lock.json", "uv.lock"],
    "code-diff": ["code-diff"],
    "code-branch": ["code-diff", "--base", "origin/main"],
    "agentic-review": ["agentic-review"],
    "agentic-lego": ["agentic-review", "--model", "lego-review"],
    "security-full": ["security-full"],
    "security-diff": ["security-diff"],
    "security-deep": ["security-deep"],
}
CODE_SCOPE = (
    "package-lock.json and uv.lock are intentionally excluded from this review. "
    "Do not infer that they are missing from Git."
)


def validate(directory: Path) -> tuple[Path, int]:
    # Select the pinned Node if installed with nvm, without sourcing a shell profile.
    env = os.environ.copy()
    nvm = Path(env.get("NVM_DIR", Path.home() / ".nvm"))
    version = (ROOT / ".nvmrc").read_text().strip()
    node_bin = nvm / "versions" / "node" / f"v{version}" / "bin"
    if (node_bin / "node").is_file():
        env["PATH"] = os.pathsep.join([str(node_bin), env["PATH"]])

    log = directory / "validation.log"
    print(f"Running validate.sh → {log}", flush=True)
    with log.open("xb") as stream:
        result = subprocess.run(
            ["./scripts/validate.sh"],
            check=False,
            cwd=ROOT,
            env=env,
            stdout=stream,
            stderr=subprocess.STDOUT,
        )
    code = result.returncode
    (directory / "validation.exit").write_text(f"{code}\n")
    print(f"Validation exited with {code}. Passing evidence to security reviews.", flush=True)
    return log, code


def main() -> int:
    parser = argparse.ArgumentParser(
        description=__doc__,
        epilog="Security reviews run validate.sh (including npm ci, which replaces node_modules) "
        "unless previewing or reusing a validation directory.",
        allow_abbrev=False,
    )
    parser.add_argument(
        "presets", choices=PRESETS, nargs="+", help="Run in order, sharing validation"
    )
    parser.add_argument("--issue", help="Focus each selected review on a question")
    parser.add_argument(
        "--validation-dir",
        type=Path,
        help="Reuse validation.log and validation.exit from a matching run instead of validating",
    )
    parser.add_argument(
        "--dry-run", action="store_true", help="Preview scope without validation, models or reports"
    )
    args = parser.parse_args()
    presets = dict.fromkeys(args.presets)
    security = any(name.startswith("security-") for name in presets)
    if args.validation_dir and not security:
        parser.error("--validation-dir requires a security preset")

    # local_review is an interactive shell function. Use its uv invocation directly.
    default = ROOT.parent.parent / "local_LLM" / "local_LLM"
    reviewer = Path(os.environ.get("LOCAL_REVIEW_DIR", default)).expanduser().resolve()
    entry = reviewer / "review.py"
    if not entry.is_file() or entry == Path(__file__).resolve():
        parser.error("Set LOCAL_REVIEW_DIR to the local_LLM checkout containing review.py")
    command = ["uv", "run", "--project", str(reviewer), "--locked", "python", str(entry)]
    env = os.environ.copy()
    env.pop("VIRTUAL_ENV", None)

    directory = None
    log = None
    scan_status = 0
    if args.validation_dir:
        previous = args.validation_dir.expanduser().resolve()
        log = previous / "validation.log"
        code = previous / "validation.exit"
        if not log.is_file() or not log.stat().st_size or not code.is_file():
            parser.error("Expected a nonempty validation.log and validation.exit")
        try:
            scan_status = int(code.read_text().strip())
        except ValueError:
            parser.error("Expected an integer in validation.exit")
        if not -127 <= scan_status <= 255:
            parser.error("Invalid validation exit code")
        print(f"Reusing {log} (exit {scan_status}). Verify it matches this checkout.", flush=True)

    if not args.dry_run:
        if OUTPUT.is_symlink():
            parser.error(f"Expected a local directory at {OUTPUT}")
        OUTPUT.mkdir(mode=0o700, exist_ok=True)
        directory = Path(mkdtemp(prefix=datetime.now().strftime("%Y%m%d-%H%M%S-"), dir=OUTPUT))
        print(f"Review directory: {directory}", flush=True)
        if security and log is None:
            log, scan_status = validate(directory)

    status = 0 if args.dry_run else scan_status
    for name in presets:
        cmd = command + PRESETS[name]
        if name.startswith("security-") and log is not None:
            cmd.extend(["--scan", str(log), "--scan-exit-code", str(scan_status)])
        issue = args.issue or ""
        if name == "code-full":
            issue = f"{CODE_SCOPE} {issue}".strip()
        if issue:
            cmd.append(f"--issue={issue}")
        if directory is None:
            cmd.append("--dry-run")
        else:
            cmd.extend(["--output", str(directory / f"{name}.md")])
        print(f"Running {name}", flush=True)
        result = subprocess.run(cmd, check=False, cwd=ROOT, env=env)
        if result.returncode:
            print(f"{name} failed with exit code {result.returncode}", file=sys.stderr)
            status = status or result.returncode
    return status


if __name__ == "__main__":
    try:
        sys.exit(main())
    except OSError as exc:
        sys.exit(f"Review could not run: {exc}")
    except KeyboardInterrupt:
        sys.exit(130)
