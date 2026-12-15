"""Original generic hopper dredger. Illustrative proportions, no vessel CAD."""
import bpy,sys,json,hashlib,math
from pathlib import Path
out=Path(sys.argv[sys.argv.index("--")+1]).resolve();out.mkdir(parents=True,exist_ok=True)
bpy.ops.wm.read_factory_settings(use_empty=True)
def mat(name,rgb,m=0):
 a=bpy.data.materials.new(name);a.diffuse_color=(*rgb,1);a.use_nodes=True;p=a.node_tree.nodes.get("Principled BSDF");p.inputs["Base Color"].default_value=(*rgb,1);p.inputs["Metallic"].default_value=m;p.inputs["Roughness"].default_value=.72;return a
teal=mat("deep teal hull",(.045,.19,.21),.25);gold=mat("deck machinery",(.83,.49,.075),.32);pale=mat("wheelhouse",(.74,.79,.75));dark=mat("glass and pump",(.035,.09,.11),.25)
def box(name,p,d,m,b=.025):
 bpy.ops.mesh.primitive_cube_add(size=1,location=p);o=bpy.context.object;o.name=name;o.dimensions=d;bpy.ops.object.transform_apply(location=False,rotation=False,scale=True);o.data.materials.append(m)
 if b:
  v=o.modifiers.new("bevel","BEVEL");v.width=b;v.segments=2;bpy.ops.object.modifier_apply(modifier=v.name)
 return o
def rod(name,a,b,r,m):
 from mathutils import Vector
 a,b=Vector(a),Vector(b);v=b-a;bpy.ops.mesh.primitive_cylinder_add(vertices=20,radius=r,depth=v.length,location=(a+b)/2);o=bpy.context.object;o.name=name;o.rotation_euler=v.to_track_quat("Z","Y").to_euler();o.data.materials.append(m)
outline=[(-2.25,-.66),(1.75,-.66),(2.4,-.25),(2.4,.25),(1.75,.66),(-2.25,.66)]
verts=[(x,y,z) for z in [-.45,.24] for x,y in outline];n=len(outline);faces=[tuple(reversed(range(n))),tuple(range(n,2*n))]+[(i,(i+1)%n,(i+1)%n+n,i+n) for i in range(n)]
mesh=bpy.data.meshes.new("hull");mesh.from_pydata(verts,[],faces);mesh.update();o=bpy.data.objects.new("HULL",mesh);bpy.context.collection.objects.link(o);o.data.materials.append(teal)
box("deck",(-.2,0,.25),(3.8,1.23,.13),pale)
for y in [-.55,.55]:box("hopper side",(.08,y,.51),(2.35,.10,.51),gold)
for x in [-1.1,1.25]:box("hopper end",(x,0,.51),(.12,1.1,.51),gold)
box("bridge",(-1.70,0,.70),(1.03,1.10,.80),pale)
box("bridge glazing",(-1.7,-.557,.86),(.84,.035,.23),dark)
box("bridge glazing starboard",(-1.7,.557,.86),(.84,.035,.23),dark)
box("pump room",(1.58,0,.46),(.54,.78,.44),gold)
rod("rainbow pipe",(1.4,0,.55),(2.15,0,.88),.13,dark)
rod("mast",(-1.75,0,1.1),(-1.75,0,1.72),.043,gold)
rod("side boom",(.0,.64,.39),(1.4,.64,.9),.06,gold)
for y in [-.61,.61]:
 for i in range(9):rod("rail stanchion",(-2+i*.43,y,.3),(-2+i*.43,y,.52),.018,pale)
 rod("rail",(-2,y,.52),(1.45,y,.52),.021,pale)
bpy.ops.object.select_all(action="SELECT")
bpy.ops.export_scene.gltf(filepath=str(out/"dredger.glb"),export_format="GLB",use_selection=True,export_yup=True)
bpy.ops.wm.save_as_mainfile(filepath=str(out/"dredger.blend"))
p=out/"dredger.glb";assert p.exists() and p.stat().st_size>10000
(out/"asset-audit.json").write_text(json.dumps({"asset":"generic-hopper-dredger","illustrative_only":True,"objects":len(bpy.context.scene.objects),"sha256":hashlib.sha256(p.read_bytes()).hexdigest(),"blender":bpy.app.version_string},indent=2))
