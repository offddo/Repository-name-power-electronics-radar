from pathlib import Path
import subprocess
import unittest


class AISessionTest(unittest.TestCase):
    def test_worker_and_client(self):
        subprocess.run(['node', 'tests/ai-session.mjs'], cwd=Path(__file__).resolve().parents[1], check=True)
