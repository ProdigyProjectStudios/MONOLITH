"""Run every v1 synthetic case including its existing integration regressions."""

import json
from pathlib import Path
import subprocess
import sys

api = Path(__file__).resolve().parents[1] / "apps/api"
manifest = json.loads((api / "tests/fixtures/interventions-v1.json").read_text())
targets = ["tests/" + row["test"] for row in manifest if "test" in row]
sys.exit(
    subprocess.call(
        [
            sys.executable,
            "-m",
            "pytest",
            "-q",
            "tests/test_decision_eval.py",
            "tests/test_solutions.py",
            *targets,
        ],
        cwd=api,
    )
)
