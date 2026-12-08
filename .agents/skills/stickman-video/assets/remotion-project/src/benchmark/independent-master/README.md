# Independent Animation Master 0.1.0-candidate

This is a reusable original master candidate, separate from PlotRoam and locked baselines. Build from the already successful Blender pipeline at 08e75e9fc61b14a6b633406d30d9ab66f0c8a630. Character code adapts the verified 16-bone rig and 14 morph targets into a single continuous head mesh with material-separated front/hair surface, two costumes, and distinct hair/accessories. A new original office set includes shelf inventory, masonry, flooring, door/window frames, ledger, trolley and serial-controlled parcels. The original actor animation is retained as a technical gate; the full episode action library and physical contacts are not yet implemented.

## G1 output contract
- clerk/MasterActor.blend and .glb, supervisor/MasterActor.blend and .glb
- Dispatch_Master.blend, two native rigged actors and world
- Dispatch_Art_Comparison.glb, **static evaluated snapshot** for exact same four named cameras, no claim of preserved skin in this comparison file; separate actor GLBs retain skins/actions/morphs.
- four native Cycles previews and four Three.js previews, 720x1280; A/B images left native right web. Different shading/ambient algorithms mean not pixel-identical.
- QA reports and source, no finished MP4 for G1; full 1080x1920/30 episode after art and motion gate.
- Only standard Actions runner, no publication or paid purchase. No reference imagery, audio or copyrighted character source in this repo.

Run GitHub workflow or from repo project: blender -b --factory-startup --python-use-system-env --python-exit-code 1 --python src/benchmark/independent-master/build_actor.py -- absolute/out/clerk clerk (repeat supervisor), then build_scene.py -- absolute/out. Blender 4.0.2 and distro NumPy were verified in the prior run. Browser dependencies via npm ci. See master-contract.json. Preview artistic approval is required; do not equate technical success with reference equivalence.
