"""Original illustrative marine construction assets. Blender exports GLB in Y-up coordinates.
A clamshell shell is hollow and articulated about separate local pivots. No certified machine design."""
import bpy,sys,json,math
from mathutils import Vector
from pathlib import Path
out=Path(sys.argv[sys.argv.index("--")+1]);out.mkdir(parents=True,exist_ok=True)
def B(v):return (v[0],-v[2],v[1])
def mat(name,c,metal,rough):
    m=bpy.data.materials.new(name);m.diffuse_color=(*c,1);m.use_nodes=True
    bs=m.node_tree.nodes.get("Principled BSDF");bs.inputs["Base Color"].default_value=(*c,1);bs.inputs["Metallic"].default_value=metal;bs.inputs["Roughness"].default_value=rough
    return m
paint=mat("ochre painted steel",(.74,.36,.055),.46,.43)
brace=mat("dark ochre steel",(.45,.19,.035),.54,.48)
guide=mat("blue-green climbing frame",(.07,.29,.33),.55,.38)
steel=mat("steel fasteners",(.24,.27,.29),.78,.34)
dark=mat("dark machine housing",(.07,.095,.11),.48,.49)
glass=mat("cabin glazing stylized",(.16,.38,.45),.30,.21)
ballast=mat("counterweight",(.31,.33,.32),.08,.88)
def clear():
    bpy.ops.object.select_all(action="SELECT");bpy.ops.object.delete(use_global=False)
def box(name,p,s,m,bevel=.008):
    bpy.ops.mesh.primitive_cube_add(size=1,location=B(p));o=bpy.context.object;o.name=name;o.dimensions=(s[0],s[2],s[1]);bpy.ops.object.transform_apply(location=False,rotation=False,scale=True);o.data.materials.append(m)
    if bevel>0:
        mod=o.modifiers.new("rounded steel edges","BEVEL");mod.width=min(bevel,min(s)*.17);mod.segments=2
        bpy.ops.object.modifier_apply(modifier=mod.name)
        if hasattr(o.data,"use_auto_smooth"):o.data.use_auto_smooth=True
        n=o.modifiers.new("weighted normals","WEIGHTED_NORMAL");n.keep_sharp=True;bpy.ops.object.modifier_apply(modifier=n.name)
    return o
def beam(name,a,b,w,m,d=None):
    A=Vector(B(a));Z=Vector(B(b));q=Z-A;length=q.length
    bpy.ops.mesh.primitive_cube_add(size=1,location=(A+Z)*.5);o=bpy.context.object;o.name=name;o.dimensions=(w,d or w,length);o.rotation_mode="QUATERNION";o.rotation_quaternion=q.to_track_quat("Z","Y");bpy.ops.object.transform_apply(location=False,rotation=False,scale=True);o.data.materials.append(m)
    md=o.modifiers.new("soft edges","BEVEL");md.width=min(w*.13,.012);md.segments=2;bpy.ops.object.modifier_apply(modifier=md.name)
    return o
def cyl(name,p,r,h,m):
    bpy.ops.mesh.primitive_cylinder_add(vertices=12,radius=r,depth=h,location=B(p));o=bpy.context.object;o.name=name;o.data.materials.append(m);return o
def export(name):
    objs=[o for o in bpy.context.scene.objects if o.type=="MESH"]
    assert objs
    count=len(objs);verts=sum(len(o.data.vertices) for o in objs)
    # Merge by material to reduce draw calls while retaining original geometry.
    for m in list(bpy.data.materials):
        candidates=[o for o in bpy.context.scene.objects if o.type=="MESH" and len(o.data.materials)==1 and o.data.materials[0]==m]
        if len(candidates)>1:
            bpy.ops.object.select_all(action="DESELECT")
            for o in candidates:o.select_set(True)
            bpy.context.view_layer.objects.active=candidates[0];bpy.ops.object.join()
    bpy.ops.object.select_all(action="DESELECT")
    bpy.ops.export_scene.gltf(filepath=str(out/(name+".glb")),export_format="GLB",export_yup=True,export_apply=True)
    return {"asset":name,"original_meshes":count,"original_vertices":verts,"export_meshes":sum(o.type=="MESH" for o in bpy.context.scene.objects)}

import hashlib
cream=mat("marine off-white paint",(.57,.62,.60),.16,.61)
hull=mat("deep teal marine hull",(.045,.15,.19),.32,.42)
waterline=mat("dark red antifouling",(.25,.075,.042),.21,.65)
deck=mat("textured work deck",(.22,.28,.27),.30,.72)
rubber=mat("fender rubber",(.028,.036,.04),.06,.84)
cutsteel=mat("worn grab cutting steel",(.25,.32,.34),.62,.43)
def mesh(name,verts,faces,m,bevel=0):
    me=bpy.data.meshes.new(name);me.from_pydata([B(v) for v in verts],[],faces);me.update()
    ob=bpy.data.objects.new(name,me);bpy.context.collection.objects.link(ob);ob.data.materials.append(m)
    bpy.ops.object.select_all(action="DESELECT");ob.select_set(True);bpy.context.view_layer.objects.active=ob
    # Recalculate face normals on every custom closed shell.
    bpy.ops.object.mode_set(mode="EDIT");bpy.ops.mesh.select_all(action="SELECT");bpy.ops.mesh.normals_make_consistent(inside=False);bpy.ops.object.mode_set(mode="OBJECT")
    if bevel:
        md=ob.modifiers.new("fabricated edge radius","BEVEL");md.width=bevel;md.segments=2;bpy.ops.object.modifier_apply(modifier=md.name)
        if hasattr(ob.data,"use_auto_smooth"):ob.data.use_auto_smooth=True
        md=ob.modifiers.new("weighted normals","WEIGHTED_NORMAL");md.keep_sharp=True;bpy.ops.object.modifier_apply(modifier=md.name)
    return ob
def pin(name,a,b,r,m,segments=24):
    A=Vector(B(a));Z=Vector(B(b));q=Z-A
    bpy.ops.mesh.primitive_cylinder_add(vertices=segments,radius=r,depth=q.length,location=(A+Z)*.5)
    ob=bpy.context.object;ob.name=name;ob.rotation_mode="QUATERNION";ob.rotation_quaternion=q.to_track_quat("Z","Y");ob.data.materials.append(m)
    for p in ob.data.polygons:p.use_smooth=len(p.vertices)==4
    return ob
def ring_shell(name,outer,inner,width,m):
    # Open top and hollow interior: four long strips and closed end lips, no solid block.
    n=len(outer);v=[]
    for x in (-width/2,width/2):
        v += [(x,y,z) for y,z in outer]+[(x,y,z) for y,z in inner]
    faces=[]
    for j in range(n-1):
        faces += [(j,j+1,2*n+j+1,2*n+j),(n+j,3*n+j,3*n+j+1,n+j+1),
                  (j,n+j,n+j+1,j+1),(2*n+j,2*n+j+1,3*n+j+1,3*n+j)]
    for j in (0,n-1):faces.append((j,2*n+j,3*n+j,n+j))
    return mesh(name,v,faces,m,.007)
def cheek(name,x,profile,m):
    n=len(profile);v=[(x+a,y,z) for a in (-.035,.035) for y,z in profile]
    faces=[tuple(reversed(range(n))),tuple(range(n,2*n))]+[(j,(j+1)%n,(j+1)%n+n,j+n) for j in range(n)]
    return mesh(name,v,faces,m,.012)
records=[]
clear()
# A fabricated clamshell half-bucket. Origin at the hinge axis; the open cavity
# faces the opposing jaw. The lower lip reaches z=-.12 when closed.
outer=[(.10,.03),(-.01,.38),(-.25,.65),(-.52,.66),(-.75,.40),(-.84,-.12)]
inner=[(.045,.015),(-.065,.33),(-.29,.59),(-.48,.60),(-.70,.35),(-.78,-.12)]
ring_shell("curved hollow scoop plate",outer,inner,1.44,cutsteel)
for x in [-.69,.69]:
    cheek("side cheek plate",x,[outer[0],*outer[1:],(-.56,-.12),(-.18,-.05)],guide)
    pin("hinge boss",(x-.085,.055,0),(x+.085,.055,0),.124,steel)
    for j in range(6):
        yy,zz=outer[j]
        pin("cheek bolt",(x-.052,yy+.025,zz*.91),(x+.052,yy+.025,zz*.91),.029,steel,12)
for x in [-.48,-.16,.16,.48]:
    for (y,z),(yy,zz) in zip(outer,outer[1:]):
        beam("outer stiffener",(x,y,z+.012),(x,yy,zz+.012),.064,guide)
for x in [-.58,-.39,-.20,0,.20,.39,.58]:
    # Tapered, replaceable cutting teeth extend out of the lip.
    v=[(x+a,-.79,b) for a in [-.065,.065] for b in [-.15,-.015]]
    v += [(x+a,-.91,b) for a in [-.043,.043] for b in [-.22,-.14]]
    mesh("tapered cutting tooth",v,[(0,1,3,2),(4,6,7,5),(0,4,5,1),(2,3,7,6),(0,2,6,4),(1,5,7,3)],paint,.008)
box("cutting edge",(0,-.813,-.106),(1.48,.086,.16),steel,.012)
pin("full hinge axle",(-.82,.055,0),(.82,.055,0),.065,steel)
records.append(export("grab-jaw"))
clear()
# Crosshead and rope sheave assembly, all at the shared hinge reference.
box("crosshead",(0,.36,0),(1.46,.25,.48),paint,.035)
for x in [-.70,.70]:
    box("bearing hanger",(x,.15,0),(.16,.43,.42),guide,.018)
    for z in [-.13,.13]:pin("bearing pin",(x-.125,.055,z),(x+.125,.055,z),.085,steel)
for x in [-.23,.23]:
    pin("rope pulley",(x-.075,.58,0),(x+.075,.58,0),.19,dark)
    for k in [-1,1]:pin("pulley flange",(x+k*.074,.58,0),(x+k*.095,.58,0),.213,paint)
box("lifting frame",(0,.77,0),(.52,.17,.29),guide,.021)
pin("lifting shackle",(-.20,.83,0),(.20,.83,0),.075,steel)
records.append(export("grab-head"))
clear()
# Hull loft: actual tapered bow/stern, chine and deck instead of a rounded cube.
sections=[(-3.5,.25),(-3.16,.93),(-2.55,1.40),(2.20,1.40),(2.95,1.08),(3.65,.20)]
rings=[]
for x,w in sections:
    rings.append([(x,-.52,-w*.63),(x,-.43,-w*.92),(x,.13,-w),(x,.25,-w*.97),(x,.25,w*.97),(x,.13,w),(x,-.43,w*.92),(x,-.52,w*.63)])
v=sum(rings,[]);n=8
faces=[tuple(reversed(range(n))),tuple(range((len(rings)-1)*n,len(rings)*n))]
for j in range(len(rings)-1):
    for k in range(n):faces.append((j*n+k,j*n+(k+1)%n,(j+1)*n+(k+1)%n,(j+1)*n+k))
mesh("welded marine hull",v,faces,hull,.035)
# Deck and railing follow outline.
for x in [-2.2,-1.1,0,1.1,2.2]:
    box("deck seam",(x,.257,0),(.018,.016,2.58),steel,.002)
for z in [-1.27,1.27]:
    box("rub rail",(0,.215,z),(5.65,.085,.10),rubber,.012)
    for x in [-2.4,-1.2,0,1.2,2.4]:
        pin("guardrail post",(x,.26,z),(x,.68,z),.025,cream,12)
        pin("rubber fender",(x,-.14,z),(x,.13,z),.13,rubber,20)
    for y in [.48,.68]:pin("guardrail",(-2.4,y,z),(2.4,y,z),.023,cream,12)
for x in [-2.4,2.4]:
    for z in [-.90,.90]:
        box("bollard base",(x,.29,z),(.28,.08,.28),deck)
        pin("mooring bollard",(x,.31,z),(x,.53,z),.083,steel,16)
# Operator cabin, trim, roof, door, windows, ventilation and ladder.
box("cabin",(-1.55,.82,-.64),(1.56,1.14,1.10),cream,.045)
box("cabin roof",(-1.55,1.43,-.64),(1.73,.15,1.25),paint,.035)
for x in [-2.05,-1.55,-1.05]:
    box("window",(x,1.05,-.075),(.37,.41,.03),glass,.012)
box("side glazing",(-.755,1.05,-.64),(.033,.43,.76),glass,.014)
box("equipment enclosure",(-2.4,.52,.50),(.90,.50,.85),guide,.035)
for j in range(7):box("equipment grille",(-2.40,.58+j*.027,.936),(.68,.015,.03),dark,.003)
for x in [-2.18,-1.88]:pin("ladder rail",(x,.28,-.055),(x,.84,-.055),.025,steel,12)
for y in [.36,.48,.60,.72,.84]:pin("ladder rung",(-2.18,y,-.055),(-1.88,y,-.055),.023,steel,12)
pin("signal mast",(-1.65,1.5,-.64),(-1.65,2.05,-.64),.035,cream,12)
pin("antenna",(-1.96,1.86,-.64),(-1.34,1.86,-.64),.022,cream,12)
# Slew platform and triangulated lattice crane. Tip equals the existing cable origin:
# local (2.5,2.1,2.8) + vessel world (-2.5,SEA,-2.8).
pin("slew ring",(.15,.26,.2),(.15,.49,.2),.64,steel,40)
box("crane chassis",(.15,.68,.2),(1.13,.48,1.02),paint,.048)
box("counterweight",(-.50,.77,.2),(.45,.52,.93),guide,.031)
A=Vector((.15,.93,.2));Z=Vector((2.5,2.10,2.8));q=(Z-A).normalized()
side=Vector((-q.z,0,q.x)).normalized();up=q.cross(side).normalized()
for j in range(7):
    a=A.lerp(Z,j/7);b=A.lerp(Z,(j+1)/7);w=.21-.07*j/7;ww=.21-.07*(j+1)/7
    corners=lambda p,d:[p+side*d,p-side*d,p+up*d*1.15]
    ca,cb=corners(a,w),corners(b,ww)
    for k in range(3):
        beam("lattice chord",ca[k],cb[k],.087,paint)
        beam("lattice crossmember",ca[k],ca[(k+1)%3],.047,brace)
        beam("lattice diagonal",ca[k],cb[(k+1)%3],.048,paint)
pin("boom tip sheave",(2.39,2.10,2.8),(2.61,2.10,2.8),.115,dark)
for x in [-.32,.62]:
    pin("cable drum",(x,.72,-.25),(x,.72,.39),.18,dark)
    for z in [-.26,.40]:pin("drum flange",(x,.72,z-.015),(x,.72,z+.015),.22,paint)
records.append(export("dredger-vessel"))
for r in records:
    p=out/(r["asset"]+".glb");r["bytes"]=p.stat().st_size;r["sha256"]=hashlib.sha256(p.read_bytes()).hexdigest()
    assert r["bytes"]>10000
(out/"asset-audit.json").write_text(json.dumps({"blender":bpy.app.version_string,"axis":"glTF Y-up, authored local units","original":True,"assets":records},indent=2))
print(json.dumps(records,indent=2),flush=True)
