"""Original generic radial gate. Blender coordinates: X upstream/downstream, Y transverse hinge, Z up."""
import bpy, bmesh, math, json, sys, shutil, hashlib
from mathutils import Vector
from pathlib import Path
from math import sin,cos,radians
args=sys.argv[sys.argv.index("--")+1:]; reqpath=Path(args[0]).resolve(); out=Path(args[1]).resolve()
r=json.loads(reqpath.read_text()); p=r["parameters"]; W,R,H=p["width"],p["radius"],p["pivot_height"]; opening=radians(p["open_degrees"])
out.mkdir(parents=True,exist_ok=False); shutil.copyfile(reqpath,out/"request.json")
bpy.ops.wm.read_factory_settings(use_empty=True)
scene=bpy.context.scene
def write(name,data): (out/name).write_text(json.dumps(data,indent=2,allow_nan=False)+"\n")
palette={}
def mat(name,color,metal,rough):
    m=bpy.data.materials.new(name); m.use_nodes=True; b=m.node_tree.nodes.get("Principled BSDF"); b.inputs["Base Color"].default_value=(*color,1); b.inputs["Metallic"].default_value=metal; b.inputs["Roughness"].default_value=rough
    m.diffuse_color=(*color,1); palette[name]={"base_color_linear":color,"metallic":metal,"roughness":rough}; return m
gold=mat("MV industrial yellow",(0.69,0.43,0.075),.3,.58); steel=mat("MV dark teal steel",(.075,.19,.21),.45,.58); pinmat=mat("MV pin steel",(.48,.55,.56),.7,.45); concrete=mat("MV concrete",(.42,.46,.46),.02,.84)
def empty(name,loc,parent=None):
    o=bpy.data.objects.new(name,None); scene.collection.objects.link(o); o.parent=parent; o.location=loc; o.empty_display_size=.13; return o
root=empty("RADIAL_GATE_ROOT",(0,0,0)); pivot=empty("GATE_PIVOT",(0,0,H),root)
def finish(o,name,m,parent):
    o.name=name; o.data.materials.append(m); o.parent=parent; return o
def box(name,loc,dim,m,parent=root,bevel=.02,rot=None):
    bpy.ops.mesh.primitive_cube_add(size=1,location=loc); o=bpy.context.object; o.dimensions=dim
    bpy.ops.object.transform_apply(location=False,rotation=False,scale=True)
    if bevel:
        mod=o.modifiers.new("Edge radius","BEVEL"); mod.width=bevel; mod.segments=2
        bpy.ops.object.modifier_apply(modifier=mod.name)
    if rot is not None: o.rotation_mode="QUATERNION"; o.rotation_quaternion=rot
    return finish(o,name,m,parent)
def beam(name,a,b,thick,m,parent=pivot):
    a,b=Vector(a),Vector(b); d=b-a; return box(name,(a+b)/2,(thick,thick,d.length),m,parent,.012,d.to_track_quat("Z","Y"))
def cyl(name,loc,radius,depth,m,parent=root):
    bpy.ops.mesh.primitive_cylinder_add(vertices=48,radius=radius,depth=depth,location=loc,rotation=(math.pi/2,0,0)); o=bpy.context.object
    for f in o.data.polygons: f.use_smooth=len(f.vertices)==4
    return finish(o,name,m,parent)
# Curved solid plate (cylinder segment); closed lower edge lies at sill.
lo=-math.asin((H-.16)/R); hi=.38
def point(rad,t,y=0): return (-rad*cos(t),y,rad*sin(t))
def arc_shell(name,rad,thickness,y0,y1,m,steps=40):
    verts=[]
    for i in range(steps+1):
        t=lo+(hi-lo)*i/steps
        verts.extend([point(rad,t,y0),point(rad,t,y1),point(rad-thickness,t,y1),point(rad-thickness,t,y0)])
    faces=[(3,2,1,0)]
    for i in range(steps):
        for j in range(4): faces.append((4*i+j,4*i+(j+1)%4,4*(i+1)+(j+1)%4,4*(i+1)+j))
    faces.append(tuple(4*steps+j for j in range(4)))
    mesh=bpy.data.meshes.new(name); mesh.from_pydata(verts,[],faces); mesh.update()
    bm=bmesh.new(); bm.from_mesh(mesh); bmesh.ops.recalc_face_normals(bm,faces=bm.faces); bm.to_mesh(mesh); bm.free()
    o=bpy.data.objects.new(name,mesh); scene.collection.objects.link(o); return finish(o,name,m,pivot)
skin=arc_shell("Gate_curved_skin",R,.105,-W/2,W/2,gold,64)
for i in range(7):
    y=-W/2+.13+(W-.26)*i/6; arc_shell("Curved_rib_%02d"%i,R-.105,.18,y-.055,y+.055,steel)
for i,t in enumerate((lo+.10,(lo+hi)/2,hi-.10)):
    x,_,z=point(R-.36,t); box("Cross_girder_%d"%i,(x,0,z),(.28,W-.13,.25),steel,pivot)
    for side in (-1,1):
        y=side*(W/2-.23); beam("Radial_arm_%d_%d"%(side,i),(0,y,0),(x,y,z),.22,gold)
for side in (-1,1):
    y=side*(W/2-.23); a=point(R*.58,lo+.10,y); b=point(R*.65,hi-.10,y); beam("Arm_brace_%d"%side,a,b,.13,steel)
    cyl("Moving_hub_%d"%side,(0,y,0),.31,.28,steel,pivot)
    cyl("Fixed_trunnion_pin_%d"%side,(0,side*(W/2+.09),H),.17,.95,pinmat)
    box("Stationary_pier_%d"%side,(0,side*(W/2+.43),H/2),(1.0,.64,H+.62),concrete)
    box("Bearing_seat_%d"%side,(0,side*(W/2+.33),H),(.66,.42,.62),steel)
box("Stationary_sill",(point(R,lo)[0],0,.03),(.82,W+1.55,.24),concrete)
anchors={}
def anchor(name,parent,loc):
    node=empty("ANCHOR_"+name,loc,parent); anchors[name]={"node":node.name,"parent":parent.name,"local_gltf_m":[loc[0],loc[2],-loc[1]]}; return node
bottom=anchor("lower_edge",pivot,point(R,lo))
anchor("skin",pivot,point(R,(lo+hi)/2,-W*.23))
anchor("radial_arm",pivot,point(R*.48,hi-.10,-(W/2-.23)))
anchor("trunnion",root,(0,-(W/2+.22),H))
anchor("girder",pivot,point(R-.36,(lo+hi)/2,0))
bpy.context.view_layer.update()
meshes=[o for o in scene.objects if o.type=="MESH"]; model_nodes=list(scene.objects)
tri=0; bad=[]
for o in meshes:
    if o.data.validate(verbose=False): bad.append(o.name)
    o.data.calc_loop_triangles(); tri+=len(o.data.loop_triangles)
    if not all(math.isfinite(v) for vert in o.data.vertices for v in vert.co): bad.append(o.name)
assert not bad and 10<len(meshes)<100 and 0<tri<50000,(bad,tri)
closed=bottom.matrix_world.translation.z; pivot_before=pivot.matrix_world.translation.copy()
pivot.rotation_euler.y=opening; bpy.context.view_layer.update(); opened=bottom.matrix_world.translation.z
assert abs(closed-.16)<1e-4 and opened-closed>.7 and (pivot.matrix_world.translation-pivot_before).length<1e-7
pivot.rotation_euler.y=0; bpy.context.view_layer.update()
bpy.ops.object.select_all(action="DESELECT")
for o in model_nodes: o.select_set(True)
bpy.ops.export_scene.gltf(filepath=str(out/"model.glb"),export_format="GLB",use_selection=True,export_yup=True,export_extras=True,export_animations=False)
write("anchors.json",{"schema_version":1,"coordinate_system":"glTF Y up, metres; node-relative","anchors":anchors})
write("rig.json",{"schema_version":1,"node":"GATE_PIVOT","axis_gltf":[0,0,-1],"pivot_gltf_m":[0,H,0],"closed_degrees":0,"open_degrees":p["open_degrees"],"semantics":"positive rotation about -Z raises leaf; generic illustrative travel; no actuator/flow/collision certification"})
write("materials.json",palette)
write("geometry-qa.json",{"mesh_objects":len(meshes),"source_triangles":tri,"invalid_meshes":bad,"closed_edge_z_blender_m":closed,"open_edge_z_blender_m":opened,"lift_m":opened-closed,"fixed_pivot_pass":True})
write("metadata.json",{"asset_id":r["asset_id"],"version":r["version"],"status":"candidate_awaiting_editorial_and_adapter_review","original_procedural_geometry":True,"knowledge_commit":r["knowledge_commit"],"idea_ids":r["idea_ids"],"sources":r["sources"],"generator":"asset-factory/build.py","blender_version":bpy.app.version_string,"units":"metres illustrative not project dimensions","engine_baseline":"MADEVERSE Hybrid 1.0.0 unchanged","not_engineering_simulation":True,"not_approved":True})
# Studio-only floor, camera and lights excluded from GLB.
floor=mat("Preview floor",(.10,.16,.18),.05,.9); box("Preview_ground",(-1,0,-.14),(22,22,.14),floor,None,0)
def aim(o,target): o.rotation_euler=(Vector(target)-o.location).to_track_quat("-Z","Y").to_euler()
def light(name,loc,energy,size):
    d=bpy.data.lights.new(name,"AREA"); d.energy=energy; d.shape="DISK"; d.size=size; o=bpy.data.objects.new(name,d); scene.collection.objects.link(o); o.location=loc; aim(o,(-1,0,2))
light("Key",(-5,-7,10),2400,7); light("Fill",(5,6,8),1800,6); light("Rim",(3,-2,12),1800,5)
scene.world=bpy.data.worlds.new("Studio"); scene.world.use_nodes=True; scene.world.node_tree.nodes["Background"].inputs[0].default_value=(.22,.28,.32,1); scene.world.node_tree.nodes["Background"].inputs[1].default_value=.65
d=bpy.data.cameras.new("Preview_camera"); cam=bpy.data.objects.new("Preview_camera",d); scene.collection.objects.link(cam); scene.camera=cam; d.type="ORTHO"; d.ortho_scale=13.8
cam.location=(10,-13,8.5); aim(cam,(-1.1,0,2.25))
# Ubuntu distro Blender lacks OpenImageDenoiser. Use CPU sampling for isolated asset previews.
# No change to geometry, rig, or the MADEVERSE episode renderer.
scene.render.engine="CYCLES"; scene.cycles.device="CPU"; scene.cycles.samples=16; scene.cycles.use_denoising=False
scene.render.resolution_x=360; scene.render.resolution_y=640; scene.render.resolution_percentage=100; scene.render.fps=60; scene.render.fps_base=1
scene.render.image_settings.file_format="PNG"; scene.frame_start=1; scene.frame_end=72
for f,a in ((1,0),(10,0),(60,opening),(72,opening)):
    pivot.rotation_euler.y=a; pivot.keyframe_insert(data_path="rotation_euler",index=1,frame=f)
scene.frame_set(1); bpy.ops.wm.save_as_mainfile(filepath=str(out/"source.blend"))
scene.render.resolution_x=540; scene.render.resolution_y=960; scene.cycles.samples=64
scene.render.filepath=str(out/"preview-closed.png"); bpy.ops.render.render(write_still=True)
scene.frame_set(72); cam.location=(-10,-13,8.5); aim(cam,(-1.1,0,2.25)); scene.render.filepath=str(out/"preview-open.png"); bpy.ops.render.render(write_still=True)
cam.location=(10,-13,8.5); aim(cam,(-1.1,0,2.25)); scene.render.resolution_x=360; scene.render.resolution_y=640; scene.cycles.samples=16
frames=out/"frames"; frames.mkdir(); scene.render.filepath=str(frames/"frame-"); bpy.ops.render.render(animation=True)
# Independent round trip of exported model (no scene dressing).
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=str(out/"model.glb"))
imported={o.name:o for o in bpy.context.scene.objects}
required={"GATE_PIVOT","RADIAL_GATE_ROOT","Gate_curved_skin"}|{x["node"] for x in anchors.values()}
assert required<=set(imported),required-set(imported)
assert imported["Gate_curved_skin"].parent.name=="GATE_PIVOT"
assert all(imported[x["node"]].parent.name==x["parent"] for x in anchors.values())
assert sum(o.type=="MESH" for o in imported.values())>=len(meshes)
g=json.loads((out/"geometry-qa.json").read_text()); g.update({"blender_glb_reimport_pass":True,"reimport_mesh_objects":sum(o.type=="MESH" for o in imported.values()),"anchor_parents_verified":True}); write("geometry-qa.json",g)
