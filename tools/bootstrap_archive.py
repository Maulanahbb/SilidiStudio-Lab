#!/usr/bin/env python3
"""One-time preservation of the approved MADEVERSE inputs into this branch."""
from pathlib import Path
import json, shutil, subprocess, tempfile
from verify_workspace import ROOT, verify_workspace

EP = ROOT / "episodes" / "EP001-crane"
ARTIFACTS = [
    (47495057446, "crane-hybrid-assets", 15921918459, "assets"),
    (47495057446, "crane-aligned-input", 15922935246, "input"),
    (48200544148, "madeverse-crane-varied-C-preview", 16239752406, "final"),
    (48055188481, "crane-connected-prepare", 16164513883, "connected"),
]
def main():
    with tempfile.TemporaryDirectory(prefix="madeverse-preserve-") as tmp:
        tmp = Path(tmp)
        for run, name, ident, folder in ARTIFACTS:
            data = json.loads(subprocess.check_output(["gh","api",f"repos/Maulanahbb/SilidiStudio-Lab/actions/artifacts/{ident}"],text=True))
            assert data["name"] == name and data["workflow_run"]["id"] == run and not data["expired"], name
            subprocess.run(["gh","run","download",str(run),"--repo","Maulanahbb/SilidiStudio-Lab","--name",name,"--dir",str(tmp/folder)],check=True,stdin=subprocess.DEVNULL)
        shutil.copytree(tmp/"assets",EP/"assets",dirs_exist_ok=True)
        shutil.copytree(tmp/"input"/"C",EP/"input",dirs_exist_ok=True)
        shutil.copyfile(tmp/"input"/"matrix.json",EP/"matrix-original.json")
        matrix=json.loads((tmp/"input"/"matrix.json").read_text())
        matrix["include"]=[x for x in matrix["include"] if x["variant"]=="C"]
        (EP/"matrix.json").write_text(json.dumps(matrix,indent=2)+"\n")
        plan={"detail-callouts.json","detail-callout-audit.json","detail-props.json","geometry-C.json","benchmark.json","detail.sha256"}
        for p in (tmp/"final").iterdir():
            if not p.is_file() or p.suffix==".mp4" or p.name=="concat.txt": continue
            out=EP/("plan" if p.name in plan else "qa-approved")/p.name
            out.parent.mkdir(parents=True,exist_ok=True)
            shutil.copyfile(p,out)
        for name in sorted(plan):
            out=EP/"authoring-reference"/"connected"/name
            out.parent.mkdir(parents=True,exist_ok=True)
            shutil.copyfile(tmp/"connected"/name,out)
        result=verify_workspace()
        print(json.dumps(result,indent=2))
    template=ROOT/"bootstrap"/"templates"/"madeverse-validate.yml"
    target=ROOT/".github"/"workflows"/"madeverse-validate.yml"
    shutil.copyfile(template,target)
    status_path=ROOT/"production"/"STATUS.json"
    status=json.loads(status_path.read_text())
    status["durable_inputs"]="preserved_in_git_and_verified"
    status["migration_status"]="archived_pending_video_validation"
    status_path.write_text(json.dumps(status,indent=2)+"\n")

if __name__=="__main__":
    main()
