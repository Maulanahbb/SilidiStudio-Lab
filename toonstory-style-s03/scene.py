"""S03 continuity proof: one manifold graphic head, readable insert and measured card reach."""
import bpy, math, json, sys, argparse, os
from mathutils import Vector
from mathutils.geometry import tessellate_polygon
from bpy_extras.object_utils import world_to_camera_view
from pathlib import Path
from math import sin, cos, pi, sqrt
P=argparse.ArgumentParser()
P.add_argument("--task",choices=["master","frames","proofs","check","episode-proof","episode-frames"],required=True)
P.add_argument("--start",type=int,default=1)
P.add_argument("--end",type=int,default=180)
P.add_argument("--out",required=True)
P.add_argument("--insert-config",type=Path)
A=P.parse_args(sys.argv[sys.argv.index("--")+1:])
OUT=Path(A.out).resolve(); OUT.mkdir(parents=True,exist_ok=True)
bpy.ops.wm.read_factory_settings(use_empty=True)
S=bpy.context.scene
S.render.engine="CYCLES"; S.cycles.device="CPU"; S.cycles.samples=8
S.cycles.use_denoising=True
S.render.fps=30; S.frame_start=1; S.frame_end=180
S.render.image_settings.file_format="PNG"; S.render.image_settings.color_mode="RGB"
S.render.resolution_percentage=100
S.render.resolution_x=540; S.render.resolution_y=960
S.view_settings.view_transform="Standard"; S.view_settings.look="None"
S.view_settings.exposure=-.05; S.view_settings.gamma=1
S.world=bpy.data.worlds.new("Street daylight")
S.world.use_nodes=True
wn=S.world.node_tree.nodes; wl=S.world.node_tree.links
ambient=wn["Background"]; ambient.inputs[0].default_value=(.30,.43,.64,1); ambient.inputs[1].default_value=.38
sky=wn.new("ShaderNodeBackground"); sky.inputs[0].default_value=(.11,.31,.67,1); sky.inputs[1].default_value=.95
rays=wn.new("ShaderNodeLightPath"); mix=wn.new("ShaderNodeMixShader")
wl.new(rays.outputs["Is Camera Ray"],mix.inputs[0]); wl.new(ambient.outputs[0],mix.inputs[1])
wl.new(sky.outputs[0],mix.inputs[2]); wl.new(mix.outputs[0],wn["World Output"].inputs["Surface"])
def lin(v): return v/12.92 if v<=.04045 else ((v+.055)/1.055)**2.4
def mat(n,h,rough=.72,metal=0):
    m=bpy.data.materials.new(n); m.diffuse_color=tuple(lin(int(h[i:i+2],16)/255) for i in (0,2,4))+(1,)
    m.use_nodes=True; p=m.node_tree.nodes.get("Principled BSDF")
    p.inputs["Base Color"].default_value=m.diffuse_color
    p.inputs["Roughness"].default_value=rough; p.inputs["Metallic"].default_value=metal
    return m
M={n:mat(n,h,r,m) for n,h,r,m in [
("ink","20232C",.86,0),("hair","302A2C",.84,0),("hair2","58443B",.86,0),
("skin","F8E9D9",.88,0),("cheek","D8A294",.88,0),("white","FFFDF5",.85,0),
("shirt","E8E6D6",.82,0),("vest","BC663F",.8,0),("vestdark","82402E",.8,0),
("tie","256D72",.7,0),("pants","34445D",.82,0),("shoe","29303B",.7,0),
("boss","235B62",.78,0),("bossdark","17444D",.8,0),
("road","535A63",.88,0),("pave","A7A49A",.88,0),("joint","737B7B",.92,0),
("curb","C4C1AE",.85,0),("brick","934D3B",.9,0),("trim","D6C4A5",.85,0),
("glass","5E8B9C",.23,.12),("glassdark","344B5D",.24,.15),
("wood","70544B",.8,0),("green","537C51",.91,0),("leaf","72964B",.91,0),
("leafdark","395D46",.91,0),("yellow","E1A841",.7,0),
("car","397C9F",.4,.12),("metal","B5C4C6",.3,.35),("red","B74536",.65,0),
("paper","EDE3C9",.83,0),("clock","EEE3C3",.7,0),("studio","83919A",.88,0)]}
# Modest graphic face fill preserves soft shadows without the waxy toy look.
for key in ("skin","white"):
    p=M[key].node_tree.nodes.get("Principled BSDF")
    p.inputs["Emission Color"].default_value=M[key].diffuse_color
    p.inputs["Emission Strength"].default_value=.18
def setmat(o,m): o.data.materials.append(M[m] if isinstance(m,str) else m); return o
def parent(o,p): 
    if p: o.parent=p
    return o
def empty(n,p=None,loc=(0,0,0)):
    o=bpy.data.objects.new(n,None); S.collection.objects.link(o); parent(o,p); o.location=loc; return o
def smooth(o):
    for f in o.data.polygons: f.use_smooth=True
    return o
def ell(n,loc,sc,m,p=None,seg=24):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=seg,ring_count=16)
    o=bpy.context.object; o.name=n; parent(o,p); o.location=loc; o.scale=sc
    return setmat(smooth(o),m)
def box(n,loc,dim,m,p=None,bevel=.035):
    bpy.ops.mesh.primitive_cube_add(size=1)
    o=bpy.context.object; o.name=n; o.dimensions=dim
    bpy.ops.object.transform_apply(location=False,rotation=False,scale=True)
    parent(o,p); o.location=loc
    if bevel:
        b=o.modifiers.new("Soft manufactured edge","BEVEL"); b.width=bevel; b.segments=3
        b=o.modifiers.new("Weighted normals","WEIGHTED_NORMAL")
    return setmat(o,m)
def tube(n,pts,r,m,p=None):
    c=bpy.data.curves.new(n,"CURVE"); c.dimensions="3D"; c.resolution_u=1
    c.bevel_depth=r; c.bevel_resolution=3
    sp=c.splines.new("POLY"); sp.points.add(len(pts)-1)
    for pt,co in zip(sp.points,pts): pt.co=(*co,1)
    o=bpy.data.objects.new(n,c); S.collection.objects.link(o); parent(o,p); return setmat(o,m)
def path_update(o,pts):
    for p,co in zip(o.data.splines[0].points,pts): p.co=(*co,1)
def cyl(n,r,depth,m,p=None,loc=(0,0,0)):
    bpy.ops.mesh.primitive_cylinder_add(vertices=32,radius=r,depth=depth)
    o=bpy.context.object; o.name=n; parent(o,p); o.location=loc
    b=o.modifiers.new("Soft rim","BEVEL"); b.width=min(.025,r*.22); b.segments=3
    return setmat(smooth(o),m)
def segment(n,r,m,p): return cyl(n,r,1,m,p)
def place_seg(o,a,b):
    a,b=Vector(a),Vector(b); d=b-a
    o.location=(a+b)*.5; o.rotation_mode="QUATERNION"
    o.rotation_quaternion=d.to_track_quat("Z","Y"); o.scale.z=d.length
def label(n,text,loc,size,m,p=None,align="CENTER"):
    cu=bpy.data.curves.new(n,"FONT"); cu.body=text; cu.size=size
    cu.align_x=align; cu.align_y="CENTER"; cu.extrude=.001
    o=bpy.data.objects.new(n,cu); S.collection.objects.link(o); parent(o,p)
    o.location=loc; o.rotation_euler=(pi/2,0,0); setmat(o,m); return o
def ease(x): x=max(0,min(1,x)); return x*x*(3-2*x)
def blend(a,b,t): return Vector(a).lerp(Vector(b),ease(t))
def ik(a,b,l1,l2,pole):
    a,b=Vector(a),Vector(b); d=b-a; length=d.length
    direction=d.normalized() if length>1e-6 else Vector((0,0,-1))
    distance=max(abs(l1-l2)+.001,min(l1+l2-.001,length))
    end=a+direction*distance
    pv=Vector(pole); axis=pv-direction*pv.dot(direction)
    if axis.length<.01: axis=direction.cross(Vector((0,1,0)))
    if axis.length<.01: axis=direction.cross(Vector((1,0,0)))
    axis.normalize()
    x=(l1*l1-l2*l2+distance*distance)/(2*distance)
    elbow=a+direction*x+axis*sqrt(max(0,l1*l1-x*x))
    return elbow,end,abs(length-distance)
def light(n,kind,loc,power,color,size=5,target=(0,0,1.5)):
    data=bpy.data.lights.new(n,kind); data.energy=power; data.color=color
    if kind=="AREA": data.shape="DISK"; data.size=size
    if kind=="SUN": data.angle=.09
    o=bpy.data.objects.new(n,data); S.collection.objects.link(o); o.location=loc
    o.rotation_euler=(Vector(target)-o.location).to_track_quat("-Z","Y").to_euler(); return o
def camera():
    d=bpy.data.cameras.new("Director"); c=bpy.data.objects.new("Director",d); S.collection.objects.link(c); S.camera=c
    d.sensor_width=36; d.lens=42; d.clip_end=150; return c
def aim(c,loc,target,lens):
    c.location=loc; c.rotation_euler=(Vector(target)-c.location).to_track_quat("-Z","Y").to_euler()
    c.data.lens=lens
def brick_material():
    m=M["brick"].copy(); m.name="Running-bond brick procedural"
    n=m.node_tree.nodes; l=m.node_tree.links
    tc=n.new("ShaderNodeTexCoord"); sep=n.new("ShaderNodeSeparateXYZ"); comb=n.new("ShaderNodeCombineXYZ")
    l.new(tc.outputs["Generated"],sep.inputs[0]); l.new(sep.outputs["X"],comb.inputs["X"]); l.new(sep.outputs["Z"],comb.inputs["Y"])
    br=n.new("ShaderNodeTexBrick"); l.new(comb.outputs[0],br.inputs["Vector"])
    br.inputs["Color1"].default_value=(.27,.092,.056,1); br.inputs["Color2"].default_value=(.11,.034,.021,1)
    br.inputs["Mortar"].default_value=(.42,.37,.29,1); br.inputs["Scale"].default_value=9
    br.inputs["Brick Width"].default_value=.5; br.inputs["Row Height"].default_value=.24
    br.inputs["Mortar Size"].default_value=.016
    p=n.get("Principled BSDF"); l.new(br.outputs["Color"],p.inputs["Base Color"])
    return m
def window(x,z):
    box("Window frame",(x,3.08,z),(1.12,.18,1.3),"trim")
    box("Recessed glazing",(x,2.964,z),(.93,.09,1.10),"glassdark")
    box("Glass blue reflection",(x-.18,2.906,z+.08),(.35,.025,.9),"glass",bevel=.01)
    box("Window vertical mullion",(x,2.88,z),(.045,.045,1.12),"trim",bevel=.007)
    box("Window horizontal mullion",(x,2.88,z-.16),(.94,.045,.035),"trim",bevel=.007)
    box("Projecting sill",(x,2.88,z-.65),(1.28,.30,.11),"trim")
def street():
    box("Road",(0,-5,-.18),(32,14,.32),"road",bevel=.02)
    box("Sidewalk",(0,.4,-.10),(32,5,.2),"pave")
    box("Curb",(0,-2.1,.04),(32,.24,.24),"curb")
    for i in range(-16,17):
        box("Paving joint",(i*1.0,.36,.006),(.018,4.6,.012),"joint",bevel=0)
    for y in (-1.4,-.3,.8,1.9): box("Paving cross joint",(0,y,.008),(32,.017,.012),"joint",bevel=0)
    for x in range(-14,15,3):
        box("Road dashed stripe",(x,-6,.001),(1.7,.12,.012),"yellow",bevel=0)
    bmat=brick_material()
    box("Opposite sidewalk",(0,-12.6,-.10),(32,3.2,.2),"pave")
    for j,x in enumerate((-12,-6,0,6,12)):
        h=4.9+.55*(j%3)
        box("Far street building",(x,-15,h/2),(5.9,2.5,h),bmat if j%2 else "trim",bevel=.03)
        box("Far roof cornice",(x,-13.69,h-.16),(5.95,.31,.24),"wood")
        for dx in (-1.75,0,1.75):
            for z in (1.4,h-.95):
                box("Far window frame",(x+dx,-13.69,z),(1.18,.12,1.32),"trim")
                box("Far glazing",(x+dx,-13.59,z),(.96,.08,1.10),"glassdark")
                box("Far mullion",(x+dx,-13.53,z),(.045,.05,1.1),"trim")
        box("Far shop awning",(x,-13.35,2.26),(3.25,.80,.18),"red" if j%2 else "boss")
        for dx in (-1.2,-.4,.4,1.2): box("Awning stripe",(x+dx,-12.93,2.26),(.32,.04,.18),"white",bevel=.005)
    for x in (-8,-2,4,10):
        box("Masonry facade",(x,4.45,3.35),(5.92,2.65,6.7),bmat,bevel=.02)
        box("Foundation",(x,3.04,.28),(5.9,.22,.56),"trim")
        box("Cornice",(x,2.99,6.42),(6,.30,.26),"trim")
        box("Stone belt course",(x,3.01,3.43),(5.95,.24,.16),"trim")
        for wx in (x-1.8,x,x+1.8):
            window(wx,4.85)
        for wx in (x-1.78,x+1.78): window(wx,1.6)
        if x!= -2:
            box("Shopfront",(x,3.0,1.15),(1.6,.18,2.3),"glassdark")
            box("Shop sign",(x,2.83,2.55),(2,.20,.44),"wood")
            label("Shop lettering","TOKO  /  "+("KOPI" if x==4 else "KOTA"),(x,2.71,2.55),.17,"paper")
    # Office portal and a real clock, visually central to the story.
    box("Office door surround",(-2,2.98,1.35),(1.85,.25,2.7),"trim")
    box("Office door",(-2,2.80,1.28),(1.55,.14,2.54),"glassdark")
    box("Glass insert",(-2,2.70,1.75),(1.26,.035,.95),"glass")
    tube("Door handle",[(-1.55,2.61,1.05),(-1.55,2.52,1.05),(-1.55,2.52,1.39),(-1.55,2.61,1.39)],.035,"metal")
    box("Office fascia",(-2,2.73,2.98),(2.44,.23,.47),"boss")
    label("Office name","KANTOR 17",(-2,2.59,2.98),.25,"paper")
    clk=empty("Stopped office clock",loc=(-2,2.74,3.91))
    for name,r,m,yy,depth in [("Clock bezel",.42,"ink",0,.14),("Clock dial",.365,"clock",-.087,.045)]:
        o=cyl(name,r,depth,m,clk,loc=(0,yy,0)); o.rotation_euler.x=pi/2
    for i in range(12):
        ang=2*pi*i/12
        tube("Clock tick",[(.29*sin(ang),-.117,.29*cos(ang)),(.335*sin(ang),-.117,.335*cos(ang))],.013,"ink",clk)
    tube("Stopped hands",[(-.20,-.132,-.116),(0,-.132,0),(0,-.132,.29)],.019,"ink",clk)
    for x in (-6,5.5):
        box("Planter",(x,1.73,.16),(.92,.92,.32),"wood")
        o=cyl("Trunk",.115,2.45,"wood",loc=(x,1.73,1.5))
        for i,(dx,dy,dz) in enumerate([(0,0,0),(-.55,.1,-.15),(.48,-.05,-.04),(.05,.22,.46)]):
            ell("Layered foliage",(x+dx,1.73+dy,2.76+dz),(.68,.62,.64),"green" if i%2 else "leaf",seg=16)
    for x in (-10,2,11):
        o=cyl("Street lamp",.055,3.6,"ink",loc=(x,-1.6,1.8))
        tube("Lamp elbow",[(x,-1.6,3.6),(x,-1.6,3.85),(x+.38,-1.6,3.85)],.045,"ink")
        ell("Lamp shade",(x+.41,-1.6,3.76),(.22,.17,.12),"yellow")
    # Layered vehicle, distinct original prop.
    car=empty("Parked compact car",loc=(4,-3.7,0))
    box("Vehicle chassis",(0,0,.57),(3.7,1.48,.65),"car",car,.18)
    box("Cabin",(0,0,1.04),(1.94,1.29,.65),"glassdark",car,.24)
    box("Roof",(0,0,1.39),(1.59,1.24,.12),"car",car,.06)
    for x in (-1.22,1.22):
        for y in (-.73,.73):
            o=cyl("Tyre",.37,.25,"ink",car,loc=(x,y,.39)); o.rotation_euler.x=pi/2
            o=cyl("Hub",.22,.035,"metal",car,loc=(x,y+(.145 if y>0 else -.145),.39)); o.rotation_euler.x=pi/2
    for y in (-.47,.47): box("Headlamp",(-1.87,y,.65),(.055,.28,.17),"paper",car,.02)
    for y in (-.48,.48): box("Tail lamp",(1.87,y,.65),(.055,.22,.13),"red",car,.02)
    box("Front bumper",(-1.9,0,.39),(.10,1.32,.12),"metal",car,.025)
    for x in (-.36,.36): box("Pillar",(x,-.66,1.1),(.075,.06,.52),"car",car,.01)
    box("Door seam",(0,-.747,.58),(.022,.015,.44),"ink",car,.004)
    box("Door handle",(.37,-.77,.79),(.20,.045,.045),"metal",car,.012)
def render(path,w,h,samples):
    S.render.resolution_x=w; S.render.resolution_y=h; S.cycles.samples=samples
    S.render.filepath=str(path); bpy.ops.render.render(write_still=True)

# Graphic character design: planar, ink-drawn facial shapes on shallow volume.
def graphic_material(n,h):
    m=bpy.data.materials.new(n); m.use_nodes=True
    rgb=tuple(lin(int(h[i:i+2],16)/255) for i in (0,2,4))
    m.diffuse_color=(*rgb,1)
    nd=m.node_tree.nodes; lk=m.node_tree.links; nd.clear()
    e=nd.new("ShaderNodeEmission"); e.inputs["Color"].default_value=(*rgb,1); e.inputs["Strength"].default_value=1
    out=nd.new("ShaderNodeOutputMaterial")
    if n in ("g_face","g_hair","g_shirt","g_vest","g_tie"):
        # Mostly illustration color with a small amount of physically lit shape.
        d=nd.new("ShaderNodeBsdfDiffuse"); d.inputs["Color"].default_value=(*rgb,1)
        mix=nd.new("ShaderNodeMixShader"); mix.inputs[0].default_value=.21
        lk.new(e.outputs[0],mix.inputs[1]); lk.new(d.outputs[0],mix.inputs[2]); lk.new(mix.outputs[0],out.inputs["Surface"])
    else: lk.new(e.outputs[0],out.inputs["Surface"])
    M[n]=m
for n,h in [("g_ink","221D29"),("g_face","FFF9ED"),("g_hair","47332B"),("g_hair_line","735745"),
            ("g_shirt","F2E6C9"),("g_vest","A65D32"),("g_tie","286B70"),("g_teal","276F76"),
            ("g_sweat","8CCDDC"),("g_red","A93632"),("g_display","D7E5CD")]:
    graphic_material(n,h)
def poly(n,pts,y,m,p):
    mesh=bpy.data.meshes.new(n); mesh.from_pydata([(x,y,z) for x,z in pts],[],[tuple(range(len(pts)))])
    mesh.update(); o=bpy.data.objects.new(n,mesh); S.collection.objects.link(o); o.parent=p
    return setmat(o,m)
def oval(n,x,z,rx,rz,y,m,p):
    return poly(n,[(x+rx*cos(2*pi*i/64),z+rz*sin(2*pi*i/64)) for i in range(64)],y,m,p)
def line(n,pts,y,r,m,p):
    return tube(n,[(x,y,z) for x,z in pts],r,m,p)
def stroke(n,npts,r,m,p):
    return tube(n,[(0,0,0)]*npts,r,m,p)
def outline_shape(n,pts,y,p):
    poly(n,pts,y,"g_hair",p)
    line(n+" outline",pts+[pts[0]],y-.006,.013,"g_ink",p)
# All face graphic vertices follow the same ellipsoid; no billboard/paper plate.
HEAD=(.555,.286,.572,0.)
TORSO=(.267,.165,.375,.08)
def map_surface(x,z,shape,offset=.005,rear=False):
    rx,ry,rz,cz=shape; u=x/rx; v=(z-cz)/rz
    rad=u*u+v*v
    if rad>.996:
        k=sqrt(.996/rad); x*=k; z=cz+(z-cz)*k; rad=.996
    depth=ry*sqrt(max(0,1-rad))+offset
    return (x,depth if rear else -depth,z)
def surface_mesh(n,verts,faces,m,p):
    mesh=bpy.data.meshes.new(n); mesh.from_pydata(verts,[],faces); mesh.update()
    o=bpy.data.objects.new(n,mesh); S.collection.objects.link(o); o.parent=p
    return setmat(smooth(o),m)
def subdiv_tri(a,b,c,level,out):
    if level==0:
        out.extend((a,b,c)); return
    ab=(a+b)*.5; bc=(b+c)*.5; ca=(c+a)*.5
    for tri in ((a,ab,ca),(ab,b,bc),(ca,bc,c),(ab,bc,ca)): subdiv_tri(*tri,level-1,out)
def patch(n,pts,shape,m,p,offset=.005,rear=False):
    poly=[Vector((x,0,z)) for x,z in pts]; tris=tessellate_polygon([poly])
    assert tris, "Cannot triangulate "+n
    coords=[]
    for tri in tris:
        # Blender versions can return vertex indices instead of Vector instances.
        vertices = [poly[v] if isinstance(v, int) else v for v in tri]
        assert len(vertices)==3 and all(isinstance(v,Vector) for v in vertices), ("Unexpected triangulation",tri)
        subdiv_tri(*vertices,3,coords)
    verts=[map_surface(v.x,v.z,shape,offset,rear) for v in coords]
    return surface_mesh(n,verts,[(i,i+1,i+2) for i in range(0,len(verts),3)],m,p)
def disk_coords(x,z,rx,rz,shape,offset,rear=False):
    pts=[map_surface(x,z,shape,offset,rear)]
    for j in range(1,9):
        for i in range(64):
            t=2*pi*i/64; k=j/8
            pts.append(map_surface(x+k*rx*cos(t),z+k*rz*sin(t),shape,offset,rear))
    return pts
def disk(n,x,z,rx,rz,shape,m,p,offset=.006,rear=False):
    faces=[(0,1+i,1+(i+1)%64) for i in range(64)]
    for ring in range(7):
        a=1+ring*64; b=a+64
        for i in range(64):
            j=(i+1)%64; faces.append((a+i,b+i,b+j,a+j))
    return surface_mesh(n,disk_coords(x,z,rx,rz,shape,offset,rear),faces,m,p)
def update_disk(o,x,z,rx,rz,offset):
    pts=disk_coords(x,z,rx,rz,HEAD,offset)
    assert len(pts)==len(o.data.vertices)
    for v,co in zip(o.data.vertices,pts): v.co=co
    o.data.update()
def conform_line(n,pts,shape,r,m,p,offset=.006,rear=False):
    dense=[]
    for (x,z),(xx,zz) in zip(pts,pts[1:]):
        for k in range(5):
            u=k/5; dense.append((x+(xx-x)*u,z+(zz-z)*u))
    dense.append(pts[-1])
    return tube(n,[map_surface(x,z,shape,offset,rear) for x,z in dense],r,m,p)

# Single continuous head surface with material borders, instead of overlapping
# dark shell, rear hair sphere and tessellated white face patches.
def head_point(phi,t,offset=0):
    rx,ry,rz,cz=HEAD
    return ((rx+offset)*sin(t)*cos(phi),-(ry+offset)*cos(t),cz+(rz+offset)*sin(t)*sin(phi))
def face_boundary(phi):
    # Original asymmetric fringe, with a rounded lower face contour.
    fringe=[(.49,.13),(.39,.30),(.25,.36),(.10,.345),(.02,.37),(-.13,.33),(-.27,.355),(-.39,.28),(-.49,.13)]
    a0=pi-math.asin(.13/.525); a1=2*pi+math.asin(.13/.525)
    contour=fringe+[(.515*cos(a0+(a1-a0)*i/48),.525*sin(a0+(a1-a0)*i/48)) for i in range(1,48)]
    contour=[(x/HEAD[0],(z-HEAD[3])/HEAD[2]) for x,z in contour]
    dx,dz=cos(phi),sin(phi); hits=[]
    for (x,z),(xx,zz) in zip(contour,contour[1:]+contour[:1]):
        ex,ez=xx-x,zz-z; det=dx*ez-dz*ex
        if abs(det)<1e-10: continue
        t=(x*ez-z*ex)/det; u=(x*dz-z*dx)/det
        if t>0 and -1e-8<=u<=1+1e-8: hits.append(t)
    assert hits,("Face outline not star shaped",phi)
    return math.asin(min(.97,min(hits)))
def unified_head(p):
    n=192; front=24; rear=36; rings=front+1+rear-1
    bounds=[face_boundary(2*pi*i/n) for i in range(n)]
    verts=[(0,-HEAD[1],HEAD[3])]
    for k in range(1,rings+1):
        for i,b in enumerate(bounds):
            edge=b+.085
            theta=b*k/front if k<=front else edge if k==front+1 else edge+(pi-edge)*(k-front-1)/rear
            verts.append(head_point(2*pi*i/n,theta))
    back=len(verts); verts.append((0,HEAD[1],HEAD[3]))
    faces=[]; mats=[]
    for i in range(n):
        faces.append((0,1+i,1+(i+1)%n)); mats.append(0)
    for k in range(1,rings):
        a=1+(k-1)*n; b=a+n
        for i in range(n):
            j=(i+1)%n
            faces.append((a+i,b+i,b+j,a+j)); mats.append(0 if k<front else 1 if k==front else 2)
    a=1+(rings-1)*n
    for i in range(n):
        faces.append((a+i,back,a+(i+1)%n)); mats.append(2)
    ob=surface_mesh("Unified graphic head",verts,faces,"g_face",p)
    ob.data.materials.append(M["g_ink"]); ob.data.materials.append(M["g_hair"])
    for f,m in zip(ob.data.polygons,mats): f.material_index=m
    # Subtle strokes follow the exact continuous shell, never the white region.
    for az in (.48,.85,1.22,1.59,1.96,2.33,2.70):
        b=face_boundary(az)+.14
        pts=[head_point(az,b+(min(1.86,b+.55)-b)*j/18,.005) for j in range(19)]
        tube("Combed hair strand",pts,.0038,"g_hair_line",p)
    for az in (.3,.95,1.6,2.25,2.9):
        tube("Rear hair grain",[head_point(az,1.97+.72*j/22,.005) for j in range(23)],.0038,"g_hair_line",p)
    return ob
def actor_graphic(name):
    root=empty(name); body=empty(name+" torso pivot",root,(0,0,1.11))
    ell("Cream shirt full shell",(0,0,.08),TORSO[:3],"g_shirt",body)
    # Cloth continues onto the back; seam and neckline are real curved marks.
    for rear in (False,True):
        rim=[(.256*cos(2*pi*i/72),.08+.36*sin(2*pi*i/72)) for i in range(73)]
        conform_line("Tailored silhouette line",rim,TORSO,.013,"g_ink",body,.005,rear)
    left=[(-.24,-.10),(-.218,.25),(-.09,.19),(-.025,-.14),(-.03,-.22),(-.18,-.22)]
    right=[(-x,z) for x,z in left[::-1]]
    for n,panel in (("left",left),("right",right)):
        patch("Curved waistcoat "+n,panel,TORSO,"g_vest",body,.005)
        conform_line("Vest edge "+n,panel+[panel[0]],TORSO,.007,"g_ink",body,.009)
    back=[(-.23,-.13),(-.255,.13),(-.18,.32),(-.095,.28),(0,.22),(.095,.28),(.18,.32),(.255,.13),(.23,-.13),(.16,-.23),(-.16,-.23)]
    patch("Full back waistcoat",back,TORSO,"g_vest",body,.006,True)
    conform_line("Rear jacket seam",[(0,-.19),(0,.06),(0,.25)],TORSO,.008,"g_ink",body,.009,True)
    for side in (-1,1):
        conform_line("Collar ink",[(side*.06,.32),(side*.15,.21),(side*.045,.16)],TORSO,.009,"g_ink",body,.008)
    patch("Curved teal tie",[(0,.25),(-.043,.19),(-.028,.14),(-.045,-.075),(0,-.14),(.045,-.075),(.028,.14),(.043,.19)],TORSO,"g_tie",body,.011)
    conform_line("Vest pocket seam",[(-.19,-.12),(-.095,-.12)],TORSO,.008,"g_ink",body,.013)
    head=empty(name+" rounded illustration pivot",body,(0,-.004,.99))
    shell=unified_head(head)
    eyes=[]; pupils=[]; brows=[]
    for side in (-1,1):
        x=side*.181
        rim=disk("Curved eye ink",x,.015,.093,.094,HEAD,"g_ink",head,.009)
        white=disk("Curved eye fill",x,.015,.074,.075,HEAD,"g_face",head,.013)
        pup=disk("Curved pupil",x,.015,.032,.037,HEAD,"g_ink",head,.017)
        eyes.append((rim,white)); pupils.append(pup); brows.append(stroke("Graphic brow",7,.021,"g_ink",head))
    mouth=stroke("Expression mouth",17,.017,"g_ink",head)
    sweat_pts=[(.39,.05),(.43,.13),(.478,.045),(.48,-.014),(.45,-.041),(.41,-.028)]
    sweat=patch("Curved sweat drop",sweat_pts,HEAD,"g_sweat",head,.014)
    sweat.hide_render=True
    arms=[]; legs=[]
    for side in (-1,1):
        arm=stroke("Ink arm",3,.032,"g_ink",root)
        hand=ell("Ink mitten",(0,0,0),(.060,.050,.066),"g_ink",root)
        arms.append((side,arm,hand))
        leg=stroke("Ink leg",3,.031,"g_ink",root)
        shoe=ell("Simple shoe",(0,0,0),(.081,.155,.055),"g_ink",root)
        legs.append((side,leg,shoe))
    return dict(root=root,body=body,head=head,shell=shell,eyes=eyes,pupils=pupils,brows=brows,mouth=mouth,sweat=sweat,arms=arms,legs=legs)

def face(a,t,mood,gaze=0):
    blink=1.
    for center in (.52,1.77,4.35,5.52):
        blink=min(blink,.12+.88*min(1,abs(t-center)/.085))
    for side,(rim,white),pup,br in zip((-1,1),a["eyes"],a["pupils"],a["brows"]):
        if mood=="smug": sx,sz=1.12,.42
        elif mood=="worried": sx,sz=1.13,1.10
        elif mood=="shock": sx,sz=1.20,1.27
        else: sx,sz=1.,.86
        x=side*.181; z=.015; sy=sz*blink
        update_disk(rim,x,z,.093*sx,.094*sy,.009)
        update_disk(white,x,z,.074*sx,.075*sy,.013)
        update_disk(pup,x+.020*gaze,z+(.006 if mood=="shock" else -.005)*blink,.032*sx,.037*sy,.017)
        height=.188+(.035 if mood=="shock" else .013 if mood=="worried" else -.022 if mood=="smug" else 0)
        tilt=side*(.038 if mood=="worried" else -.028 if mood=="smug" else 0)
        path_update(br,[map_surface(x+u*.093,height+.017*(1-u*u)+tilt*u,HEAD,.009) for u in [-1,-.67,-.33,0,.33,.67,1]])
    if mood=="shock":
        pts=[(.085*cos(2*pi*i/16),-.205+.091*sin(2*pi*i/16)) for i in range(17)]
    elif mood=="worried":
        pts=[(.137*(i-8)/8,-.18+(.022 if i%2 else -.012)) for i in range(17)]
    else:
        pts=[(.135*(i-8)/8,-.205+(.046 if mood=="smug" else .018)*((i-8)/8)**2) for i in range(17)]
    path_update(a["mouth"],[map_surface(x,z,HEAD,.009) for x,z in pts])
    a["sweat"].hide_render=mood not in ("worried","shock")

def geometry_report(a):
    # Independent radial check of the actual generated face-mesh vertices.
    records=[]
    for ob in a["head"].children:
        if ob.type!="MESH" or not ob.name.startswith("Curved"): continue
        offsets=[]
        for v in ob.data.vertices:
            x,y,z=v.co; rx,ry,rz,cz=HEAD
            radial=(x/rx)**2+((z-cz)/rz)**2
            offsets.append(-y-ry*sqrt(max(0,1-radial)))
        records.append(dict(name=ob.name,vertices=len(offsets),min_offset_m=min(offsets),max_offset_m=max(offsets)))
    assert len(records)==7, ("Expected six eye layers and sweat",len(records))
    mesh=a["shell"].data
    edges={}
    for face in mesh.polygons:
        ids=list(face.vertices)
        for u,v in zip(ids,ids[1:]+ids[:1]):
            key=tuple(sorted((u,v))); edges[key]=edges.get(key,0)+1
    assert all(n==2 for n in edges.values()), "Head surface is not closed/manifold"
    assert set(f.material_index for f in mesh.polygons)=={0,1,2}, "Missing head surface material"
    rx,ry,rz,cz=HEAD
    error=max(abs((v.co.x/rx)**2+(v.co.y/ry)**2+((v.co.z-cz)/rz)**2-1) for v in mesh.vertices)
    assert error<1e-5,("Head radial error",error)
    (OUT/"head-topology.json").write_text(json.dumps(dict(vertices=len(mesh.vertices),faces=len(mesh.polygons),
        nonmanifold_edges=sum(n!=2 for n in edges.values()),max_ellipsoid_residual=error,
        material_regions=3,overlapping_head_shells=0),indent=2))
    assert all(r["min_offset_m"]>=-.001 and r["max_offset_m"]<=.025 for r in records),records
    (OUT/"geometry.json").write_text(json.dumps(records,indent=2))
def pose_graphic(a,loc,yaw,t,mood,lean=0,turn=0,pitch=0,hand_world=None,react=0,contact_weight=1):
    root=a["root"]; body=a["body"]; head=a["head"]
    root.location=loc; root.rotation_euler.z=yaw
    body.rotation_euler.x=lean; body.location.z=1.11+.014*sin(t*3.1)
    head.rotation_euler=(pitch,.018*sin(t*3),turn); face(a,t,mood,1 if hand_world is not None else 0)
    bpy.context.view_layer.update()
    inv=root.matrix_world.inverted(); errors=[]
    for side,arm,hand in a["arms"]:
        shoulder=inv@(body.matrix_world@Vector((side*.205,0,.31)))
        rest=Vector((side*(.28+.31*react),-.04-.20*react,.54+1.10*react+.025*sin(3*t+side)))
        target=rest.lerp(inv@Vector(hand_world),contact_weight) if side==1 and hand_world is not None else rest
        e,end,err=ik(shoulder,target,.52,.49,(side*.44,.28,-.30))
        path_update(arm,[shoulder,e,end]); hand.location=end
        errors.append(err)
    for side,leg,shoe in a["legs"]:
        hip=inv@(body.matrix_world@Vector((side*.12,0,-.24)))
        foot=Vector((side*.14,-.06+side*.042,.073))
        knee,end,err=ik(hip,foot,.414,.414,(0,-1,.08))
        path_update(leg,[hip,knee,end]); shoe.location=end+Vector((0,-.045,-.006))
        errors.append(err)
    bpy.context.view_layer.update()
    return max(errors)

def terminal():
    # A card punch machine gives a legible object-led action, distinct from the reference story.
    g=empty("Original attendance terminal",loc=(-.45,.32,0)); g.rotation_euler.z=-pi/2
    box("Cast base",(0,0,.065),(.47,.45,.13),"ink",g,.03)
    box("Pedestal",(0,0,.72),(.15,.18,1.32),"metal",g,.025)
    box("Terminal main housing",(0,0,1.55),(.58,.32,.56),"bossdark",g,.055)
    box("Terminal front plate",(0,-.172,1.55),(.51,.047,.47),"boss",g,.025)
    box("Display ink bezel",(0,-.202,1.61),(.41,.026,.185),"ink",g,.014)
    box("Display pale panel",(0,-.218,1.61),(.36,.016,.139),"g_display",g,.007)
    ok=label("Display 08","08:00",(0,-.233,1.61),.094,"g_ink",g)
    late=label("Display 09","09:00",(0,-.233,1.61),.094,"g_red",g)
    red=label("Late message","TELAT",(0,-.236,1.45),.082,"g_red",g)
    box("Paper inlet",(0,0,1.835),(.32,.073,.012),"ink",g,.007)
    box("Paper inlet rim",(0,.061,1.837),(.35,.028,.020),"metal",g,.008)
    label("Punch clock brand","ABSEN",(0,-.225,1.795),.046,"paper",g)
    card=empty("Punch card")
    box("Cream attendance card",(0,0,0),(.245,.017,.26),"paper",card,.009)
    for i in range(4):
        box("Time card printed row",(0,-.011,.045-i*.042),(.177,.006,.007),"joint",card,.001)
    box("Time card header",(0,-.014,.09),(.18,.006,.017),"boss",card,.001)
    card.rotation_euler.z=-pi/2
    return g,card,ok,late,red

def paving_detail():
    # Real spatial brick pattern for foreground, rather than large bare slabs.
    m=M["brick"].copy(); m.name="Small red running-bond paving"; ns=m.node_tree.nodes; ls=m.node_tree.links
    ns.clear()
    tex=ns.new("ShaderNodeTexCoord"); scale=ns.new("ShaderNodeVectorMath"); scale.operation="MULTIPLY"
    scale.inputs[1].default_value=(32,1.0,1)
    ls.new(tex.outputs["Generated"],scale.inputs[0])
    br=ns.new("ShaderNodeTexBrick"); ls.new(scale.outputs[0],br.inputs["Vector"])
    br.inputs["Scale"].default_value=5; br.inputs["Brick Width"].default_value=.8; br.inputs["Row Height"].default_value=.35
    br.inputs["Mortar Size"].default_value=.027
    br.inputs["Color1"].default_value=(.25,.08,.038,1); br.inputs["Color2"].default_value=(.11,.034,.02,1)
    br.inputs["Mortar"].default_value=(.13,.095,.075,1)
    bs=ns.new("ShaderNodeBsdfPrincipled"); bs.inputs["Roughness"].default_value=.91
    ls.new(br.outputs["Color"],bs.inputs["Base Color"]); out=ns.new("ShaderNodeOutputMaterial"); ls.new(bs.outputs[0],out.inputs["Surface"])
    box("Red brick sidewalk border",(0,-1.42,.018),(32,1.0,.018),m,bevel=.005)
    for i in range(3):
        x=1.2+i*1.4
        box("Storefront lower panel",(x,2.72,.49),(1.18,.10,.58),"wood",bevel=.013)

if A.task in ("episode-proof","episode-frames"):
    import runpy
    runpy.run_path(str(Path(__file__).with_name("episode_e01.py")),init_globals=globals())
else:
    C=camera()
    light("Strong angled sun","SUN",(-6,-6,8),2.9,(1,.96,.86),target=(0,0,0))
    light("Cool sky fill","AREA",(5,-5,7),220,(.69,.81,1),size=8)
    light("Gentle bounce","AREA",(-5,2,5),95,(1,.79,.65),size=5)
    B=actor_graphic("Budi graphic S03")
    if A.task=="master":
        box("Neutral stage",(0,0,-.09),(100,100,.16),"studio")
        pose_graphic(B,(0,0,0),0,0,"neutral")
        for az in (0,45,90,135,180,225,270,315):
            rad=math.radians(az); aim(C,(5.3*sin(rad),-5.3*cos(rad),2.1),(0,0,1.25),48)
            render(OUT/f"character_{az:03d}.png",540,960,12)
        for mood in ("neutral","smug","worried","shock"):
            pose_graphic(B,(0,0,0),0,0,mood)
            aim(C,(.15,-2.65,2.22),(0,0,2.10),50)
            render(OUT/f"expression_{mood}.png",540,960,12)
        geometry_report(B)
    else:
        street(); paving_detail()
        g,card,ok,late,red=terminal()
        records=[]
        def direct(f, insert_camera=None):
            t=(f-1)/30; S.frame_set(f)
            # Continuous object contact through all editorial cuts.
            down=ease((t-.24)/1.80); card.location=(-.45,.32,2.02-.19*down)
            fired=t>=2.38; ok.hide_render=fired; late.hide_render=not fired; red.hide_render=not fired
            hand_target=card.location+Vector((-.015,.045,.106))
            react=ease((t-3.78)/.40)
            hold=hand_target if t<3.78 else None
            yaw=pi/2-.49*react
            mood="smug" if t<1.33 else "worried" if t<3.78 else "shock"
            error=pose_graphic(B,(-1.10,.32,0),yaw,t,mood,
                 lean=.11-.14*react,turn=-.56-.37*react,pitch=.10-.16*react,
                 hand_world=hand_target,react=react,contact_weight=1-react)
            if f<73:
                shot=1
                aim(C,(.92-.20*ease(t/2.4),-3.20+.16*ease(t/2.4),2.32),
                    (-.82,.32,1.52),41)
                focus={"head":B["head"].matrix_world.translation,"card":card.location}
            elif f<115:
                shot=2
                # One fixed insert transform selected using the actual scene and sightlines.
                loc,lens=insert_camera if insert_camera is not None else ((-.98,.20,1.25),24)
                aim(C,loc,(-.685,.32,1.61),lens)
                focus={"display":g.matrix_world@Vector((0,-.232,1.61))}
            else:
                shot=3; u=(t-3.8)/2.2
                aim(C,(-.19,-2.34+.16*ease(u),2.30),(-1.10,.32,1.99),49)
                focus={"head":B["head"].matrix_world.translation}
            bpy.context.view_layer.update()
            proj={n:list(world_to_camera_view(S,C,Vector(v))) for n,v in focus.items()}
            hand=B["arms"][1][2].matrix_world.translation
            visible=None; display_width=None; display_height=None; blockers=[]
            if shot==2:
                deps=bpy.context.evaluated_depsgraph_get()
                origin=C.matrix_world.translation
                clear=0; pixels=[]
                # Nine rays to the front of the actual numeric display, plus image-plane checks.
                for x in (-.13,0,.13):
                    for z in (1.57,1.61,1.65):
                        dst=g.matrix_world@Vector((x,-.244,z))
                        delta=dst-origin
                        uv=world_to_camera_view(S,C,dst); pixels.append(uv)
                        hit,_,_,_,obj,_=S.ray_cast(deps,origin,delta.normalized(),distance=max(0,delta.length-.002))
                        clear+=int(not hit and .04<=uv.x<=.96 and .04<=uv.y<=.96 and uv.z>0)
                        if hit: blockers.append(obj.name if obj else "unknown")
                visible=clear/9
                display_width=max(v.x for v in pixels)-min(v.x for v in pixels)
                display_height=max(v.y for v in pixels)-min(v.y for v in pixels)
            return dict(frame=f,shot=shot,rotation=list(C.rotation_euler.to_quaternion()),
                        camera=list(C.location),lens=C.data.lens,focus=proj,ik_error=error,
                        contact_m=(hand-hand_target).length if hold is not None else None,
                        display_visible_fraction=visible,display_projected_width=display_width,
                        display_projected_height=display_height,display_blockers=blockers)
        def choose_insert_camera():
            # Search only camera placement in this same scene. No per-frame camera jumps,
            # hidden actor, alternative renderer or relaxed visibility threshold.
            # Candidate lens choices retain a readable display and surrounding machine.
            candidates=[]
            for dist in (.34,.44,.54,.64):
                for lateral in (-.28,-.14,0,.14,.28):
                    for z in (1.18,1.33,1.46):
                        loc=(-.45-dist,.32+lateral,z)
                        for lens in (20,25,30):
                            cam=(loc,lens); r=direct(93,cam)
                            w,h=r["display_projected_width"],r["display_projected_height"]
                            if r["display_visible_fraction"]>=8/9 and .35<=w<=.90 and .055<=h<=.55:
                                score=(r["display_visible_fraction"],min(w,.75)*min(h,.22),-abs(lateral),-abs(lens-25))
                                candidates.append((score,cam))
            candidates.sort(key=lambda x:x[0],reverse=True)
            best=None
            # Every selected camera must pass all 42 insert poses, not just a still.
            for _,cam in candidates:
                checks=[direct(f,cam) for f in range(73,115)]
                v=min(r["display_visible_fraction"] for r in checks)
                w=min(r["display_projected_width"] for r in checks)
                h=min(r["display_projected_height"] for r in checks)
                result=dict(location=list(cam[0]),lens=cam[1],frames=len(checks),
                            min_visible_fraction=v,min_projected_width=w,min_projected_height=h,
                            blockers=sorted({n for r in checks for n in r["display_blockers"]}),
                            candidates_passing_midpoint=len(candidates))
                if best is None or (v,w,h)>(best[0]["min_visible_fraction"],best[0]["min_projected_width"],best[0]["min_projected_height"]):
                    best=(result,cam)
                if v>=8/9 and w>=.35 and h>=.055:
                    result["gate_pass"]=True
                    (OUT/"insert-camera.json").write_text(json.dumps(result,indent=2))
                    return cam
            # Preserve real diagnostics if the creative staging still cannot pass.
            if best is None:
                cam= ((-.98,.20,1.25),24)
                checks=[direct(f,cam) for f in range(73,115)]
                best=(dict(location=list(cam[0]),lens=cam[1],frames=len(checks),
                           min_visible_fraction=min(r["display_visible_fraction"] for r in checks),
                           min_projected_width=min(r["display_projected_width"] for r in checks),
                           min_projected_height=min(r["display_projected_height"] for r in checks),
                           blockers=sorted({n for r in checks for n in r["display_blockers"]}),
                           candidates_passing_midpoint=0),cam)
            report,cam=best; report["gate_pass"]=False
            (OUT/"insert-camera.json").write_text(json.dumps(report,indent=2))
            return cam
        if A.insert_config is not None:
            frozen=json.loads(A.insert_config.read_text())
            assert frozen["gate_pass"] and frozen["min_visible_fraction"]>=8/9
            assert frozen["min_projected_width"]>=.35 and frozen["min_projected_height"]>=.055
            insert=(tuple(frozen["location"]),frozen["lens"])
            (OUT/"insert-camera.json").write_text(json.dumps(frozen,indent=2))
        else:
            insert=choose_insert_camera()
        proof_frames=(12,48,76,103,132,166)
        frame_list=proof_frames if A.task=="proofs" else range(A.start,A.end+1)
        for f in frame_list:
            rec=direct(f,insert); records.append(rec)
            if A.task=="frames": render(OUT/f"{f:04d}.png",540,960,8)
            if A.task!="check" and f in proof_frames: render(OUT/f"proof_{f:04d}.png",720,1280,16)
        (OUT/("motion-all.json" if A.task=="check" else "motion.json")).write_text(json.dumps(records,indent=2))
