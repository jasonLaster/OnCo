"""Install or remove one per-user launchd timer for an enduring OnCo checkout."""
import os
from pathlib import Path
import plistlib
import shutil
import subprocess
import sys

label = "io.jlast.onco-ops-sync"
domain = f"gui/{os.getuid()}"
plist = Path.home() / "Library/LaunchAgents" / (label + ".plist")
root = Path(__file__).resolve().parents[1]

if sys.argv[1:] == ["remove"]:
    if subprocess.run(["launchctl", "print", f"{domain}/{label}"],
                      stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL).returncode == 0:
        subprocess.run(["launchctl", "bootout", f"{domain}/{label}"], check=True)
    plist.unlink(missing_ok=True)
elif sys.argv[1:] == ["install"]:
    bun = shutil.which("bun")
    if not bun or not (root / "packages/convex-mirror/node_modules/convex").is_dir():
        sys.exit("Install Bun and the convex-mirror dependencies first.")
    plist.parent.mkdir(parents=True, exist_ok=True)
    if plist.exists():
        sys.exit("Remove the existing OnCo sync agent before installing.")
    # No environment credentials in launchd. Use the machine's registered ops store.
    with plist.open("xb") as out:
        plistlib.dump(dict(Label=label, WorkingDirectory=str(root), StartInterval=300,
                           RunAtLoad=True, ProcessType="Background",
                           ProgramArguments=[bun, "run", "packages/convex-mirror/src/ops.ts",
                                             "sync-telemetry", "--auto"]), out)
    subprocess.run(["launchctl", "bootstrap", domain, str(plist)], check=True)
else:
    sys.exit("usage: python3 scripts/ops-sync-agent.py install|remove")
