"""Build the original dispatch-office master with two rigged actors.

Native preview and static GLB A/B are generated from identical geometry and
camera transforms. Static A/B export deliberately bakes the posed meshes;
separate actor .blend/.glb files retain their skeletons, actions and morphs.
"""
import bpy,sys,math,json,hashlib,random,struct
from pathlib import Path
from mathutils import Vector,Matrix
from bpy_extras.object_utils import world_to_camera_view
from math import pi
out=Path(sys.argv[sys.argv.index("--")+1]).resolve()
out.mkdir(parents=True,exist_ok=True)
bpy.ops.wm.read_factory_settings(use_empty=True)
s=bpy.context.scene
s.render.fps=30
s.render.resolution_x=720;s.render.resolution_y=1280;s.render.resolution_percentage=100
s.render.image_settings.file_format="PNG"
# Ubuntu Blender 4.0.2 is compiled without OpenImageDenoiser (run 48014598762).
# Keep native Cycles; use more real samples instead of unsupported denoising.
s.render.engine="CYCLES";s.cycles.device="CPU";s.cycles.samples=64;s.cycles.use_denoising=False
s.render.use_persistent_data=True
s.render.threads_mode="FIXED";s.render.threads=4
s.view_settings.view_transform="Standard"
s.world=bpy.data.worlds.new("Daylight bounce")
s.world.use_nodes=True;s.world.node_tree.nodes["Background"].inputs[0].default_value=(.66,.77,1,1);s.world.node_tree.nodes["Background"].inputs[1].default_value=.22
rng=random.Random(42)
def mat(name,h,rough=.86,metal=0):
    m=bpy.data.materials.new(name);m.use_nodes=True;p=m.node_tree.nodes.get("Principled BSDF")
    v=[int(h[i:i+2],16)/255 for i in (0,2,4)]
    v=[a/12.92 if a<=.04045 else ((a+.055)/1.055)**2.4 for a in v]
    p.inputs["Base Color"].default_value=(*v,1);p.inputs["Roughness"].default_value=rough;p.inputs["Metallic"].default_value=metal
    m.diffuse_color=(*v,1);return m
cream=mat("Painted plaster","E9DDC6");trim=mat("Cream trim","C9B99E");brickbase=mat("Mortar","C0AD98")
brick=[mat("Brick %d"%i,h) for i,h in enumerate(["A9664C","B77759","9A5945","BC8060","A46A54","B16F50"])]
wood=mat("Oiled oak","956743");woodlight=mat("Edge grain","BD9065");wooddark=mat("Oak grain","6C4A33")
steel=mat("Painted steel","485B62",.57,.14);ink=mat("Charcoal ink","29282B");gold=mat("Brass","C0A06A",.4,.5)
glass=mat("Window blue","8EABB8",.21,.25);dark=mat("Frame","35464D");light=mat("Paper","F8F1D9")
blue=mat("D-104 blue parcel","517EAA");brown=mat("D-207 brown parcel","B18A5C");tape=mat("Kraft tape","D9BD87")
tile=[mat("Floor tile %d"%i,h) for i,h in enumerate(["B7AE9E","BFB5A5","B3A998","C2B8A8","AEA393"])]
street=mat("Street asphalt","58636A");green=mat("Foliage","67864F");roadline=mat("Road paint","E7D2A5")
def box(n,p,dim,m,bevel=0):
    bpy.ops.mesh.primitive_cube_add(size=1,location=p);o=bpy.context.object;o.name=n;o.dimensions=dim
    bpy.ops.object.transform_apply(location=False,rotation=False,scale=True);o.data.materials.append(m)
    if bevel:
        b=o.modifiers.new("Edge bevel","BEVEL");b.width=bevel;b.segments=2
        if hasattr(o.data,"use_auto_smooth"):
            o.data.use_auto_smooth=True
            o.modifiers.new("Weighted normals","WEIGHTED_NORMAL")
    return o
def batch_boxes(n,items,mats):
    v=[];f=[];ids=[]
    for p,d,k in items:
        x,y,z=p;a,b,c=[q/2 for q in d];start=len(v)
        v.extend([(x-a,y-b,z-c),(x+a,y-b,z-c),(x+a,y+b,z-c),(x-a,y+b,z-c),(x-a,y-b,z+c),(x+a,y-b,z+c),(x+a,y+b,z+c),(x-a,y+b,z+c)])
        for q in [(0,3,2,1),(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7),(4,5,6,7)]:
            f.append(tuple(start+j for j in q));ids.append(k)
    me=bpy.data.meshes.new(n);me.from_pydata(v,[],f);me.update();o=bpy.data.objects.new(n,me);s.collection.objects.link(o)
    for m in mats:me.materials.append(m)
    for p,k in zip(me.polygons,ids):p.material_index=k
    return o
def text_mesh(n,body,p,size,m,rot=(pi/2,0,0)):
    cu=bpy.data.curves.new(n,"FONT");cu.body=body;cu.align_x="CENTER";cu.align_y="CENTER";cu.size=size;cu.extrude=.0008
    o=bpy.data.objects.new(n,cu);s.collection.objects.link(o);o.location=p;o.rotation_euler=rot;o.data.materials.append(m)
    bpy.ops.object.select_all(action="DESELECT");o.select_set(True);bpy.context.view_layer.objects.active=o;bpy.ops.object.convert(target="MESH")
    return bpy.context.object
def look(o,q):o.rotation_euler=(Vector(q)-o.location).to_track_quat("-Z","Y").to_euler()
# Persistent three-sided room, real window openings, back wall with patterned masonry.
box("Room floor foundation",(0,0,-.08),(7.6,6.5,.16),trim)
tiles=[]
for i in range(19):
    for j in range(16):tiles.append(((-3.6+i*.4,-3.0+j*.4,.006),(.391,.391,.012),rng.randrange(len(tile))))
batch_boxes("Ceramic tiled floor",tiles,tile)
box("Back masonry", (0,3.05,1.65),(7.65,.20,3.30),brickbase)
bricks=[]
for row in range(24):
    for j in range(26):
        x=-3.66+j*.292+(row%2)*.146
        if abs(x)<3.74:bricks.append(((x,2.936,.071+row*.136),(.279,.045,.124),rng.randrange(6)))
batch_boxes("Hand laid rear wall bricks",bricks,brick)
# Left wall with open window, right wall with glazed loading entry.
for x in (-3.74,3.74):
    box("Side wall lower",(x,0,.45),(.18,6.2,.90),cream)
    box("Side wall upper",(x,0,2.97),(.18,6.2,.68),cream)
    for y in (-2.58,.06,2.57):
        box("Side wall pier",(x,y,1.75),(.18,.54,1.80),cream)
    for y in (-1.27,1.32):
        for z in (.94,2.59):box("Window sill/header",(x,y,z),(.31,2.17,.13),trim)
        for off in (-1.06,0,1.06):box("Window mullion",(x,y+off,1.77),(.13,.065,1.60),dark)
        box("Window crossbar",(x,y,1.76),(.13,2.10,.065),dark)
        box("Exterior window glazing",(x+(.055 if x<0 else -.055),y,1.76),(.018,2.06,1.58),glass)
# Front door opening and shop facade: framing does not block camera.
for x in (-3.42,3.42):box("Front entry pier",(x,-3.12,1.62),(.56,.23,3.24),cream)
box("Front header",(0,-3.12,3.15),(6.32,.23,.27),trim)
box("Header sign backing",(0,-3.245,3.16),(2.9,.035,.38),steel)
text_mesh("Dispatch name","WEST QUAY PARCELS",(0,-3.269,3.16),.20,light)
# Shelves, labeled bins, parcel silhouettes and ledger desk.
for x in (-2.53,0,2.53):
    for dx in (-1.04,1.04):box("Shelf upright",(x+dx,2.53,1.23),(.075,.57,2.43),steel,.008)
    for z in (.20,.75,1.32,1.88,2.43):
        box("Oak shelf",(x,2.53,z),(2.16,.66,.085),woodlight,.016)
        box("Shelf front lip",(x,2.19,z),(2.19,.065,.10),wooddark,.008)
    for k,z in enumerate((.24,.80,1.37,1.93)):
        for j in range(4):
            w=.36+rng.random()*.11;h=.22+rng.random()*.16;xx=x-.77+j*.51
            mm=[brown,blue,tape,trim][(k+j)%4]
            box("Inventory carton",(xx,2.54,z+h/2),(w,.44,h),mm,.012)
            box("Carton paper label",(xx,2.308,z+h*.55),(.18,.007,.071),light,.002)
            box("Carton seal",(xx,2.54,z+h+.003),(.056,.44,.007),tape)
box("Desk carcass",(2.25,.75,.46),(1.67,.72,.87),wood,.025)
box("Desk top",(2.25,.75,.94),(1.85,.90,.11),woodlight,.022)
for z in (.26,.54,.79):
    box("Drawer front",(2.64,.377,z),(.60,.06,.22),woodlight,.010);box("Drawer pull",(2.64,.328,z),(.19,.065,.035),gold,.010)
box("Order ledger cover",(2.15,.65,1.018),(.47,.34,.047),steel,.013)
box("Ledger pages",(2.15,.65,1.048),(.44,.31,.027),light,.004)
for y in (.54,.59,.64,.69,.74):box("Ledger ruled line",(2.15,y,1.062),(.36,.004,.001),trim)
text_mesh("Ledger ID","ORDER LOG",(2.15,.65,1.064),.07,ink,(0,0,0))
box("Desktop mail tray",(2.68,.92,1.04),(.35,.45,.07),steel,.012)
# Separate original hero packages with fixed IDs and detachable label geometry.
def parcel(n,p,dim,m,serial,address):
    x,y,z=p;w,d,h=dim
    box(n+"__body",p,dim,m,.012)
    box(n+"__tape",(x,y,z+h/2+.004),(.075,d,.009),tape,.002)
    box(n+"__destination_label",(x+w*.22,y-.025,z+h/2+.012),(.22,.16,.007),light,.002)
    text_mesh(n+"__destination_text",address,(x+w*.22,y-.025,z+h/2+.017),.055,ink,(0,0,0))
    box(n+"__serial_plate",(x,y-d/2-.005,z-h*.23),(.23,.009,.075),light,.001)
    text_mesh(n+"__serial_text",serial,(x,y-d/2-.011,z-h*.23),.052,ink)
# Low inspection stand allows the inherited reach pose to address actual props.
box("Inspection table top",(-.11,-.63,.39),(1.28,.72,.092),woodlight,.022)
for x in (-.66,.44):
    for y in (-.90,-.36):box("Table steel foot",(x,y,.17),(.066,.066,.34),steel,.010)
parcel("parcel_D104",(-.40,-.70,.54),(.38,.37,.22),blue,"D-104","NORTH")
parcel("parcel_D207",(.11,-.62,.56),(.43,.40,.26),brown,"D-207","SOUTH")
# Floor-mounted trolley and the exterior context outside room.
box("Trolley platform",(-2.45,-.24,.21),(.83,.54,.09),steel,.016)
for x in (-2.80,-2.10):
    for y in (-.43,-.05):
        bpy.ops.mesh.primitive_cylinder_add(vertices=24,radius=.085,depth=.050,location=(x,y,.09),rotation=(pi/2,0,0));bpy.context.object.data.materials.append(ink)
for x in (-2.81,-2.09):box("Trolley handle leg",(x,.04,.53),(.047,.047,.67),steel,.007)
box("Trolley handle",(-2.45,.04,.87),(.79,.048,.048),steel,.010)
box("Sidewalk",(0,-4.32,-.025),(15,2.25,.05),trim)
box("Road",(0,-7.85,-.06),(23,4.8,.06),street)
for x in range(-10,11,2):box("Road dash",(x,-7.85,-.025),(1.05,.09,.006),roadline)
for x in (-7.4,-4.7,4.7,7.4):
    box("Neighbor building",(x,-11.5,2.3),(2.5,2.0,4.6),cream,.03)
    for z in (1.05,3.05):
        for off in (-.7,.7):
            box("Street facade window",(x+off,-10.475,z),(.67,.04,1.07),glass,.008)
            box("Facade sill",(x+off,-10.42,z-.58),(.79,.16,.10),trim,.006)
# Actor assets: preserve their authored armature and morph keys; freeze selected pose
# for the master art comparison, not an animation-library or grip approval.
def load_actor(role,poseframe,position,yaw,scale):
    path=out/role/"MasterActor.blend"
    with bpy.data.libraries.load(str(path),link=False) as (src,dst):dst.objects=src.objects
    obs=[o for o in dst.objects if o]
    for o in obs:
        s.collection.objects.link(o);o.name=role+"__"+o.name
    rig=next(o for o in obs if o.type=="ARMATURE")
    s.frame_set(poseframe);bpy.context.view_layer.update()
    poses={p.name:p.matrix_basis.copy() for p in rig.pose.bones}
    rig.animation_data_clear()
    for p in rig.pose.bones:p.matrix_basis=poses[p.name]
    bpy.context.view_layer.update()
    root=rig.pose.bones["root"];delta=root.matrix@root.bone.matrix_local.inverted()
    rig.matrix_world=Matrix.Translation(Vector(position))@Matrix.Rotation(yaw,4,"Z")@Matrix.Scale(scale,4)@delta.inverted()
    for o in obs:
        if o.type=="MESH" and o.data.shape_keys:
            for k in o.data.shape_keys.key_blocks:
                if k.name=="Concern":k.value=.52 if role=="clerk" else .15
                elif k.name=="Widen":k.value=.37 if role=="clerk" else 0
                elif k.name=="Frown":k.value=.30 if role=="clerk" else 0
                elif k.name=="Smile":k.value=.25 if role=="supervisor" else 0
                elif k.name=="LookRight":k.value=.42 if role=="clerk" else 0
                elif k.name=="LookLeft":k.value=.38 if role=="supervisor" else 0
                elif k.name=="Uneasy":k.value=.28 if role=="clerk" else 0
    bpy.context.view_layer.update()
    return rig,obs
clerk,co=load_actor("clerk",130,(-.72,-.10,.016),.13,1.0)
supervisor,so=load_actor("supervisor",1,(.79,.42,.016),-.45,1.04)
s.frame_set(1);bpy.context.view_layer.update()
# Shared lights; environment bounce differs slightly between renderers.
def lamp(name,kind,p,q,power,color):
    data=bpy.data.lights.new(name,kind);data.energy=power;data.color=color
    if kind=="SUN":data.angle=math.radians(1.4)
    if kind=="POINT":data.shadow_soft_size=.55
    o=bpy.data.objects.new(name,data);s.collection.objects.link(o);o.location=p;look(o,q);return o
lamp("Warm key sun","SUN",(-4,-6,7),(0,0,.8),1.65,(1,.94,.84))
lamp("Interior fill","POINT",(0,-1.6,3.05),(0,0,1),105,(.82,.91,1))
lamp("Shelf bounce","POINT",(1.6,1.4,2.8),(0,0,1),85,(1,.79,.60))
def cam(name,p,q,lens):
    data=bpy.data.cameras.new(name);data.lens=lens;data.sensor_fit="VERTICAL";data.sensor_height=32;data.clip_start=.05;data.clip_end=80
    o=bpy.data.objects.new(name,data);s.collection.objects.link(o);o.location=p;look(o,q);return o
cameras=[
 cam("G1_01_face",(-.76,-2.43,1.48),(-.71,-.10,1.28),39),
 cam("G1_02_profile",(-3.01,-.53,1.41),(-.70,-.25,1.00),31),
 cam("G1_03_reverse",(-1.58,2.09,1.60),(-.72,-.14,1.16),31),
 cam("G1_04_twoshot",(.04,-3.64,1.76),(.05,.18,1.02),24)]
# Explicit head framing check in normalized image coordinates.
bpy.context.view_layer.update()
dep=bpy.context.evaluated_depsgraph_get()
framing={}
for c,roles in zip(cameras,[(co,),(co,),(co,),(co,so)]):
    framing[c.name]=[]
    for objects in roles:
        o=next(o for o in objects if "Unified_Head_Surface" in o.name)
        ev=o.evaluated_get(dep);me=ev.to_mesh()
        pts=[world_to_camera_view(s,c,ev.matrix_world@v.co) for v in me.vertices]
        ev.to_mesh_clear()
        bounds=[min(v.x for v in pts),min(v.y for v in pts),max(v.x for v in pts),max(v.y for v in pts)]
        framing[c.name].append({"actor":o.name.split("__")[0],"head_bounds":bounds,"fully_visible":min(bounds[:2])>=.025 and max(bounds[2:])<=.975 and min(v.z for v in pts)>0})
        if not framing[c.name][-1]["fully_visible"]:
            print("FRAMING_WARNING",c.name,framing[c.name][-1])
s.camera=cameras[0]
s["master_status"]="candidate G1; still review required"
s["episode_id"]="dispatch-labels-01"
s["asset_policy"]="original geometry; no reference footage or voice"
bpy.ops.wm.save_as_mainfile(filepath=str(out/"Dispatch_Master.blend"))
# Export identical evaluated static scene for web renderer, retaining all original
# rigged .blend and animated GLBs separately. Export lights and named cameras.
deps=bpy.context.evaluated_depsgraph_get()
actor_objs=co+so
baked=[]
outline_glb=mat("Contour_Baked_GLTF","282128",1.)
outline_glb.use_backface_culling=True
for o in actor_objs:
    if o.type!="MESH":continue
    ev=o.evaluated_get(deps);me=bpy.data.meshes.new_from_object(ev,preserve_all_data_layers=True,depsgraph=deps)
    if "Head_Contour_InvertedHull" in o.name:me.materials[0]=outline_glb
    n=bpy.data.objects.new("Baked__"+o.name,me);s.collection.objects.link(n);n.matrix_world=ev.matrix_world.copy();baked.append(n)
bpy.ops.object.select_all(action="DESELECT")
for o in list(s.objects):
    if o not in actor_objs and o.type in ("MESH","CAMERA","LIGHT"):o.select_set(True)
opts=dict(filepath=str(out/"Dispatch_Art_Comparison.glb"),export_format="GLB",use_selection=True,export_animations=False,export_cameras=True,export_lights=True,export_yup=True)
supported=set(bpy.ops.export_scene.gltf.get_rna_type().properties.keys())
assert set(opts)<=supported,set(opts)-supported
bpy.ops.export_scene.gltf(**opts)
raw=(out/"Dispatch_Art_Comparison.glb").read_bytes();n,tag=struct.unpack_from("<I4s",raw,12);assert tag==b"JSON"
g=json.loads(raw[20:20+n]);names=[c.get("name","") for c in g.get("cameras",[])]
assert len(g.get("cameras",[]))==4,names
assert len(g.get("meshes",[]))>30
for o in baked:bpy.data.objects.remove(o,do_unlink=True)
report={"status":"candidate","blender":bpy.app.version_string,"actor_count":2,"cameras":[c.name for c in cameras],"scene_meshes":len(g["meshes"]),"native_preview_dimensions":[720,1280],"native_cycles_samples":64,"head_framing":framing,"native_denoising":False,"glb_sha256":hashlib.sha256(raw).hexdigest(),"native_and_glb_note":"same baked geometry and camera transforms; color management and world bounce may differ","motion_note":"frozen inherited motion pose; contacts and artistic quality not yet approved","hero_props":["D-104","D-207"]}
(out/"scene-qa.json").write_text(json.dumps(report,indent=2))
native=out/"native";native.mkdir(exist_ok=True)
for c in cameras:
    s.camera=c;s.render.filepath=str(native/(c.name+".png"));bpy.ops.render.render(write_still=True)
print("NATIVE_MASTER_STILLS_OK",json.dumps(report))
