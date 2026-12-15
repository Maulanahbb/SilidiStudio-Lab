"""Original illustrative suspension tower. Not project CAD or a structural design."""
import bpy,sys,json,hashlib
from pathlib import Path
out=Path(sys.argv[sys.argv.index("--")+1]).resolve();out.mkdir(parents=True,exist_ok=True)
bpy.ops.wm.read_factory_settings(use_empty=True)
def mat(name,rgb,metal,rough):
 m=bpy.data.materials.new(name);m.use_nodes=True;p=m.node_tree.nodes.get("Principled BSDF");p.inputs["Base Color"].default_value=(*rgb,1);p.inputs["Metallic"].default_value=metal;p.inputs["Roughness"].default_value=rough;return m
concrete=mat("Warm concrete",(.48,.57,.58),.04,.78)
gold=mat("Industrial gold",(.68,.42,.095),.32,.62)
steel=mat("Dark structural steel",(.13,.24,.26),.34,.66)
def box(name,p,d,m,b=.035):
 bpy.ops.mesh.primitive_cube_add(size=1,location=p);o=bpy.context.object;o.name=name;o.dimensions=d;bpy.ops.object.transform_apply(location=False,rotation=False,scale=True);o.data.materials.append(m)
 mod=o.modifiers.new("Stable edge bevel","BEVEL");mod.width=b;mod.segments=3;bpy.ops.object.modifier_apply(modifier=mod.name)
 return o
# Blender z-up; glTF converts to Y-up. Tower x is longitudinal; +/- y becomes transverse.
for k in [-1,1]:
 y=k*1.8
 box("Foundation pier",(0,y,.28),(1.35,1.15,.78),concrete)
 box("Tower leg",(0,y,4.95),(.78,.86,9.1),concrete)
 box("Saddle seat",(0,y,9.54),(1.02,.98,.34),steel)
 box("Saddle cover",(0,y,9.75),(.88,.66,.22),gold)
 for j in range(5):
  box("Service band",(.405,y,1.2+j*1.55),(.065,.87,.09),steel,.012)
box("Upper crossbeam",(0,0,8.35),(.79,3.35,.64),concrete)
box("Lower crossbeam",(0,0,2.1),(.88,3.35,.65),concrete)
box("Upper maintenance deck",(0,0,8.75),(1.18,4.55,.13),steel)
bpy.ops.object.select_all(action="SELECT")
bpy.ops.export_scene.gltf(filepath=str(out/"tower.glb"),export_format="GLB",use_selection=True,export_yup=True)
p=out/"tower.glb";assert p.exists() and p.stat().st_size>10000
(out/"asset-audit.json").write_text(json.dumps({"asset":"suspension-tower","original":True,"illustrative_only":True,"generator":"Blender","version":bpy.app.version_string,"objects":len(bpy.context.scene.objects),"sha256":hashlib.sha256(p.read_bytes()).hexdigest()},indent=2))
