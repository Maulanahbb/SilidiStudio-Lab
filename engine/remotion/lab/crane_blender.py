"""Build original bevelled steel assemblies, exported in glTF Y-up coordinates.
Dimensions are illustrative, not an engineered crane specification."""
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
records=[]
clear()
# Mast: four posts, cross-braces, bearing plates, visible ladder and fastener detail.
for x in [-.72,.72]:
    for z in [-.72,.72]:
        box("chord",(x,1.2,z),(.15,2.4,.15),paint,.014)
        for y in [.035,2.365]:
            box("bearing flange",(x,y,z),(.27,.07,.27),steel,.007)
            for dx in [-.085,.085]:
                for dz in [-.085,.085]:cyl("hex-like fastener",(x+dx,y+(.025 if y<1 else -.025),z+dz),.026,.04,steel)
for s in [-1,1]:
    for y in [.15,.82,1.58,2.25]:
        beam("horizontal",(-.72,y,s*.72),(.72,y,s*.72),.085,paint)
        beam("horizontal",(s*.72,y,-.72),(s*.72,y,.72),.085,paint)
    for j in range(3):
        a=.15+j*.70;b=a+.70
        beam("cross brace",(-.72 if j%2==0 else .72,a,s*.72),(.72 if j%2==0 else -.72,b,s*.72),.075,brace)
        beam("cross brace",(s*.72,a,-.72 if j%2==0 else .72),(s*.72,b,.72 if j%2==0 else -.72),.075,brace)
for x in [-.19,.19]:beam("access ladder",(x,.15,-.42),(x,2.25,-.42),.035,steel)
for i in range(9):beam("ladder rung",(-.19,.24+i*.245,-.42),(.19,.24+i*.245,-.42),.031,steel)
records.append(export("mast"))
clear()
# Open-front cage. No front crossbar through the module's insertion corridor.
for x in [-1.28,1.28]:
    for z in [-1.18,1.18]:box("guide post",(x,-2.42,z),(.16,4.84,.16),guide,.014)
for z in [-1.18,1.18]:
    for y in [-4.75,-3.60,-2.52,-1.30,-.10]:
        beam("side rail",(-1.28,y,z),(1.28,y,z),.13,guide)
    for j in range(4):
        a=-4.75+j*1.16;b=min(-.10,a+1.16)
        beam("side brace",(-1.28 if j%2==0 else 1.28,a,z),(1.28 if j%2==0 else -1.28,b,z),.085,guide)
for y in [-4.75,-3.60,-2.52,-1.30,-.10]:beam("rear rail",(-1.28,y,-1.18),(-1.28,y,1.18),.13,guide)
for z in [-1.18,1.18]:
    box("walkway",(-.18,-.20,z), (2.3,.10,.40),dark)
    beam("guard rail",(-1.27,.42,z),(1.14,.42,z),.045,steel)
    for x in [-1.2,-.1,1.04]:beam("guard post",(x,-.15,z),(x,.42,z),.04,steel)
records.append(export("cage"))
clear()
# Slewing deck and flat-top triangular jib, cabin, motors and rear ballast.
box("deck",(0,.15,0),(2.5,.30,2.1),dark,.025)
cyl("slewing bearing",(0,.42,0),.99,.24,steel)
box("upper deck",(0,.64,0),(2.5,.25,2.0),paint,.018)
box("operator cabin",(-.46,1.40,1.05),(.91,1.22,.86),dark,.035)
box("front window",(.005,1.48,1.05),(.04,.81,.68),glass,.008)
box("side window",(-.46,1.48,1.489),(.68,.81,.04),glass,.008)
# Triangular cross section along +x.
for z in [-.38,.38]:beam("jib lower chord",(0,1.24,z),(10.8,1.24,z),.115,paint)
beam("jib upper chord",(0,2.35,0),(10.8,1.62,0),.13,paint)
for i in range(10):
    x=i*1.08;xn=(i+1)*1.08;yt=2.35-.73*i/10;yn=2.35-.73*(i+1)/10
    for z in [-.38,.38]:
        beam("jib diagonal",(x,yt,0),(xn,1.24,z),.075,brace)
        beam("jib vertical",(x,1.24,z),(x,yt,0),.065,paint)
    beam("jib cross",(x,1.24,-.38),(x,1.24,.38),.07,paint)
for z in [-.5,.5]:
    beam("counter jib",(0,1.2,z),(-4.2,1.2,z),.14,paint)
    for i in range(4):
        x=-i*1.05;beam("counter brace",(x,2.08,0),(x-1.05,1.2,z),.10,brace)
beam("counter chord",(0,2.08,0),(-4.2,2.08,0),.12,paint)
box("rear service deck",(-2.4,1.13,0),(3.5,.13,1.22),dark)
for i in range(4):box("ballast",(-3.90+i*.31,1.77,0),(.28,1.14,1.12),ballast,.025)
box("motor housing",(-1.38,1.57,0),(.86,.68,.84),guide,.035)
for z in [-.63,.63]:
    beam("rear guard",(-4.05,2.36,z),(-1.0,2.36,z),.042,steel)
    for x in [-4.05,-3.0,-2.0,-1.0]:beam("guard upright",(x,1.19,z),(x,2.36,z),.04,steel)
records.append(export("head"))
(out/"blender-audit.json").write_text(json.dumps({"blender":bpy.app.version_string,"assets":records,"source":"original procedural bevelled meshes, not engineering CAD"},indent=2))
print("BLENDER ASSETS",json.dumps(records))
