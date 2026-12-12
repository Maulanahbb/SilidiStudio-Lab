"""Proof-only gate: no artistic auto-approval, no full-video render."""
import json
from pathlib import Path
from PIL import Image,ImageDraw
out=Path("s03-out")
def need(x,m):
    if not x: raise RuntimeError(m)
masters=[out/f"character_{i:03d}.png" for i in range(0,360,45)]+[out/f"expression_{m}.png" for m in ("neutral","smug","worried","shock")]
shots=[out/f"proof_{i:04d}.png" for i in (12,48,76,103,132,166)]
for p,size in [(p,(540,960)) for p in masters]+[(p,(720,1280)) for p in shots]:
    need(p.is_file(),str(p))
    with Image.open(p) as im:
        need(im.size==size and im.format=="PNG",str(p)); im.verify()
def sheet(paths,name):
    w,h=216,384; cols=min(4,len(paths)); rows=(len(paths)+cols-1)//cols
    s=Image.new("RGB",(w*cols,(h+25)*rows),(27,31,36)); d=ImageDraw.Draw(s)
    for i,p in enumerate(paths):
        xy=(i%cols*w,i//cols*(h+25))
        with Image.open(p) as im:s.paste(im.convert("RGB").resize((w,h),Image.Resampling.LANCZOS),xy)
        d.text((xy[0]+6,xy[1]+h+5),p.stem,fill="white")
    s.save(out/name,quality=93)
sheet(masters,"character-master-sheet.jpg"); sheet(shots,"story-proof-sheet.jpg")
geo=json.loads((out/"geometry.json").read_text()); motion=json.loads((out/"motion.json").read_text())
need(len(geo)==7,"Missing graphic geometry checks")
topology=json.loads((out/"head-topology.json").read_text())
need(topology["nonmanifold_edges"]==0 and topology["material_regions"]==3,"Head topology")
all_motion=json.loads((out/"motion-all.json").read_text())
need([r["frame"] for r in all_motion]==list(range(1,181)),"Incomplete all-frame pose evaluation")
all_contacts=[r["contact_m"] for r in all_motion if r["contact_m"] is not None]
visibility=[r["display_visible_fraction"] for r in all_motion if r["display_visible_fraction"] is not None]
need(len(all_contacts)>=100 and len(visibility)==42,"Insufficient contact/display coverage")
need([x["frame"] for x in motion]==[12,48,76,103,132,166],"Proof frame coverage")
focus=[]; contact=[]
for r in motion:
    for name,(x,y,z) in r["focus"].items():
        if not (.06<=x<=.94 and .08<=y<=.95 and z>0): focus.append(dict(frame=r["frame"],subject=name,x=x,y=y))
    if r["contact_m"] is not None: contact.append(r["contact_m"])
report=dict(status="proof_ready_creative_review_required",master_images=len(masters),scene_proofs=len(shots),
            max_graphic_surface_offset_m=max(x["max_offset_m"] for x in geo),
            min_graphic_surface_offset_m=min(x["min_offset_m"] for x in geo),
            max_sampled_card_contact_error_m=max(contact) if contact else None,focus_flags=focus,
            head_topology=topology,all_frame_pose_samples=len(all_motion),
            held_card_samples=len(all_contacts),max_all_frame_card_contact_error_m=max(all_contacts),
            display_visibility_samples=len(visibility),min_display_visible_fraction=min(visibility),
            contact_gate_pass=max(all_contacts)<=.04,display_gate_pass=min(visibility)>=8/9,
            limitations=["Six image proofs and 180 pose evaluations; no rendered video or image-based temporal QA.",
                         "Topology and ray/point tests are geometric, not proof of artistic quality or finger grip.",
                         "Compare actual S03 proofs with S02 and the original reference."])
(out/"proof-review.json").write_text(json.dumps(report,indent=2)); print(json.dumps(report,indent=2))
need(report["contact_gate_pass"],"Card hand contact exceeds four centimeters")
need(report["display_gate_pass"],"Display occluded or outside insert framing")
insert=json.loads((out/"insert-camera.json").read_text())
need(insert["gate_pass"] and insert["min_projected_width"]>=.35 and insert["min_projected_height"]>=.055,"Display readability gate failed")
