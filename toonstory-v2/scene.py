"""ToonStory V2 original creative candidate. Blender 4.3.2; deterministic per-frame posing."""
import bpy, math, json, sys, argparse, os
from mathutils import Vector
from pathlib import Path
from math import sin, cos, pi, sqrt
P=argparse.ArgumentParser()
P.add_argument("--task",choices=["master","frames"],required=True)
P.add_argument("--start",type=int,default=1)
P.add_argument("--end",type=int,default=360)
P.add_argument("--out",required=True)
A=P.parse_args(sys.argv[sys.argv.index("--")+1:])
OUT=Path(A.out).resolve(); OUT.mkdir(parents=True,exist_ok=True)
bpy.ops.wm.read_factory_settings(use_empty=True)
S=bpy.context.scene
S.render.engine="CYCLES"; S.cycles.device="CPU"; S.cycles.samples=4
S.cycles.use_denoising=True
S.render.fps=30; S.frame_start=1; S.frame_end=360
S.render.image_settings.file_format="PNG"; S.render.image_settings.color_mode="RGB"
S.render.resolution_percentage=100
S.view_settings.view_transform="Standard"; S.view_settings.look="None"
S.view_settings.exposure=-.3; S.view_settings.gamma=1
S.world=bpy.data.worlds.new("Street daylight")
S.world.use_nodes=True
S.world.node_tree.nodes["Background"].inputs[0].default_value=(.16,.23,.34,1)
S.world.node_tree.nodes["Background"].inputs[1].default_value=.28
def lin(v): return v/12.92 if v<=.04045 else ((v+.055)/1.055)**2.4
def mat(n,h,rough=.72,metal=0):
    m=bpy.data.materials.new(n); m.diffuse_color=tuple(lin(int(h[i:i+2],16)/255) for i in (0,2,4))+(1,)
    m.use_nodes=True; p=m.node_tree.nodes.get("Principled BSDF")
    p.inputs["Base Color"].default_value=m.diffuse_color
    p.inputs["Roughness"].default_value=rough; p.inputs["Metallic"].default_value=metal
    return m
M={n:mat(n,h,r,m) for n,h,r,m in [
("ink","252633",.8,0),("hair","362C32",.7,0),("hair2","66504B",.76,0),
("skin","F6DBAF",.83,0),("cheek","D8947B",.8,0),("white","FFF3D7",.7,0),
("shirt","E8E6D6",.82,0),("vest","BC663F",.8,0),("vestdark","82402E",.8,0),
("tie","256D72",.7,0),("pants","34445D",.82,0),("shoe","29303B",.7,0),
("boss","235B62",.78,0),("bossdark","17444D",.8,0),
("road","535A63",.88,0),("pave","A7A49A",.88,0),("joint","737B7B",.92,0),
("curb","C4C1AE",.85,0),("brick","934D3B",.9,0),("trim","D6C4A5",.85,0),
("glass","5E8B9C",.23,.12),("glassdark","344B5D",.24,.15),
("wood","70544B",.8,0),("green","537C51",.91,0),("leaf","72964B",.91,0),
("leafdark","395D46",.91,0),("yellow","E1A841",.7,0),
("car","547B72",.37,.12),("metal","B5C4C6",.3,.35),("red","B74536",.65,0),
("paper","EDE3C9",.83,0),("clock","EEE3C3",.7,0),("studio","83919A",.88,0)]}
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
def hair_cap(p,style):
    # Open-bottom cap fitted around the head; asymmetrical swept hairline.
    verts=[]; faces=[]; N=64; R=18
    for j in range(R+1):
        for i in range(N):
            a=2*pi*i/N
            front=max(0,-sin(a))
            limit=1.88-.84*front+.12*sin(2*a)*front if style=="Budi" else 1.9-.72*front
            t=.004+(limit-.004)*j/R
            verts.append((.573*sin(t)*cos(a),.405*sin(t)*sin(a),.625*cos(t)+.04))
    for j in range(R):
        for i in range(N):
            a=j*N+i; b=j*N+(i+1)%N
            faces.append((a,b,b+N,a+N))
    mesh=bpy.data.meshes.new("fitted scalp"); mesh.from_pydata(verts,[],faces); mesh.update()
    o=bpy.data.objects.new("Asymmetric sculpted hair",mesh); S.collection.objects.link(o)
    parent(o,p); setmat(smooth(o),"hair"); sol=o.modifiers.new("Hair thickness","SOLIDIFY"); sol.thickness=.016
    if style=="Budi":
        for i in range(4):
            tuft=ell("Swept fringe",(-.22+i*.105,-.295,.39-i*.034),(.23,.095,.15),"hair",p)
            tuft.rotation_euler.y=-.45
        for i in range(3):
            tube("Etched hair sweep",[(-.37+i*.085,-.31,.41),(-.22+i*.08,-.39,.53),(.02+i*.07,-.29,.59)],.009,"hair2",p)
    else:
        for x in (-.37,.37):
            ell("Side hair",(x,-.045,.12),(.18,.36,.40),"hair",p)
def actor(n,coat,boss=False):
    root=empty(n); body=empty(n+" body",root); head=empty(n+" head",body,(0,-.005,2.21))
    ell("Head contour",(0,0,0),(.568,.398,.625),"ink",head)
    ell("Warm face plane",(0,-.039,-.016),(.544,.383,.599),"skin",head)
    for x in (-.552,.552):
        ell("Ear",(x,.01,-.07),(.105,.10,.135),"skin",head)
        ell("Ear crease",(x,-.078,-.07),(.044,.026,.065),"cheek",head)
    hair_cap(head,"Boss" if boss else "Budi")
    eyes=[]; pupils=[]; brows=[]
    for side in (-1,1):
        x=side*.197
        eye=empty("Eye controller",head,(x,-.385,.057)); eyes.append(eye)
        ell("Eye ink rim",(0,0,0),(.107,.023,.133),"ink",eye)
        ell("Eye white",(0,-.012,0),(.091,.022,.113),"white",eye)
        pup=ell("Pupil",(0,-.034,.002),(.043,.018,.061),"ink",eye); pupils.append(pup)
        ell("Eye glint",(-.012,-.049,.023),(.011,.008,.015),"white",eye)
        br=empty("Brow controller",head,(x,-.375,.256)); brows.append(br)
        tube("Expressive brow",[(-.1,0,-.006),(-.04,-.018,.025),(.035,-.018,.027),(.09,0,.004)],.025,"ink",br)
        ell("Cheek accent",(side*.32,-.326,-.12),(.065,.016,.032),"cheek",head)
    ell("Nose",(0,-.417,-.09),(.061,.064,.066),"skin",head)
    mouth=tube("Mouth expression",[(0,0,0)]*11,.023,"ink",head)
    if boss:
        for side in (-1,1):
            tube("Spectacle rim",[(side*.197+.133*cos(i*2*pi/48),-.421,.057+.151*sin(i*2*pi/48)) for i in range(49)],.018,"ink",head)
        tube("Spectacle bridge",[(-.064,-.431,.06),(0,-.449,.092),(.064,-.431,.06)],.016,"ink",head)
    ell("Neck",(0,.01,1.66),(.14,.14,.24),"skin",body)
    ell("Jacket silhouette",(0,.015,1.32),(.39,.245,.43),"ink",body)
    ell("Jacket body",(0,-.02,1.33),(.373,.237,.412),coat,body)
    box("Shirt insert",(0,-.244,1.47),(.32,.055,.39),"shirt",body,.04)
    for side in (-1,1):
        flap=box("Lapel",(side*.16,-.281,1.52),(.11,.045,.31),coat,body,.025)
        flap.rotation_euler.y=side*.32
        collar=box("Folded collar",(side*.087,-.287,1.625),(.115,.05,.12),"white",body,.018)
        collar.rotation_euler.y=side*.45
    tie=box("Tie blade",(0,-.301,1.39),(.085,.045,.3),"tie",body,.023)
    tie.rotation_euler.y=.03
    ell("Tie knot",(0,-.314,1.57),(.063,.038,.053),"tie",body)
    for z in (1.20,1.07): ell("Jacket button",(0,-.247,z),(.026,.018,.026),"yellow",body)
    box("Chest pocket",(-.22,-.217,1.39),(.126,.035,.074),coat,body,.014)
    tube("Pocket seam",[(-.28,-.242,1.42),(-.16,-.242,1.42)],.008,"ink",body)
    ell("Trouser hip",(0,.025,.93),(.275,.203,.19),"pants",body)
    arms=[]; legs=[]
    for side in (-1,1):
        upper=segment("Tailored sleeve",.107,coat,body)
        elbow=ell("Elbow seam",(0,0,0),(.109,.109,.109),coat,body)
        fore=segment("Shirt forearm",.082,"shirt",body)
        cuff=segment("Cuff",.094,"white",body)
        hand=empty("Hand contact target",body)
        ell("Palm",(0,0,.03),(.091,.064,.125),"skin",hand)
        for k in range(3):
            ell("Finger silhouette",((k-1)*.043,-.014,.115),(.028,.037,.066),"skin",hand)
        ell("Thumb",(-side*.077,-.025,.033),(.044,.04,.072),"skin",hand)
        if side==-1:
            band=cyl("Watch strap",.092,.055,"ink",hand,loc=(0,0,-.082))
            face=cyl("Watch face",.068,.025,"metal",hand,loc=(0,-.099,-.082)); face.rotation_euler.x=pi/2
            dial=cyl("Watch dial",.054,.028,"white",hand,loc=(0,-.117,-.082)); dial.rotation_euler.x=pi/2
            tube("Watch hands",[(0,-.136,-.043),(0,-.136,-.082),(.029,-.136,-.082)],.007,"ink",hand)
        arms.append((side,upper,elbow,fore,cuff,hand))
        thigh=segment("Trouser thigh",.103,"pants",body)
        knee=ell("Trouser knee",(0,0,0),(.103,.103,.103),"pants",body)
        shin=segment("Tapered trouser shin",.085,"pants",body)
        foot=empty("Foot plant",body)
        ell("Shoe upper",(0,-.065,.005),(.124,.202,.081),"shoe",foot)
        box("Sole",(0,-.064,-.052),(.23,.36,.051),"ink",foot,.025)
        for k in range(2):
            tube("Shoe stitch",[(-.068,-.09+k*.05,.063),(.068,-.09+k*.05,.063)],.007,"metal",foot)
        legs.append((side,thigh,knee,shin,foot))
    return dict(root=root,body=body,head=head,eyes=eyes,pupils=pupils,brows=brows,mouth=mouth,arms=arms,legs=legs)
def pose(a,loc,yaw,t,walk=0,gesture="idle",emotion="neutral",phase=0):
    root,body,head=a["root"],a["body"],a["head"]
    root.location=loc; root.rotation_euler.z=yaw
    # All body segments solved by two-bone IK, with invariant segment lengths.
    bob=.025*sin(2*pi*phase*2)*walk+.007*sin(t*3)
    body.location.z=bob
    head.rotation_euler=(.03*sin(t*2),.025*sin(t*2.2),.025*sin(t*1.7))
    if gesture=="watch": head.rotation_euler.x=-.24
    if gesture=="point": head.rotation_euler.x=.13
    if gesture=="react": head.rotation_euler.y=.10*sin(t*4)
    blink=1
    for center in (.82,3.18,5.76,8.9,11.2):
        blink=min(blink,.10+.90*min(1,abs(t-center)/.085))
    gaze_x=.032 if gesture in ("point","react") else 0
    gaze_z=-.038 if gesture=="watch" else .024 if gesture=="point" else 0
    for side,eye,pup,br in zip((-1,1),a["eyes"],a["pupils"],a["brows"]):
        eye.scale.z=blink*(1.17 if emotion=="surprised" else .83 if emotion=="stern" else 1)
        pup.location.x=gaze_x; pup.location.z=gaze_z
        br.location.z=.275 if emotion=="surprised" else .23 if emotion=="stern" else .247
        br.rotation_euler.y=side*(-.24 if emotion=="stern" else .19 if emotion=="surprised" else -.07)
    # Face changes are expressive but narrator is off-screen; not fake dialogue lip sync.
    mouth=[]
    for k in range(11):
        u=(k-5)/5
        if emotion=="surprised":
            mouth.append((.082*cos(k*2*pi/10),-.406,-.245+.056*sin(k*2*pi/10)))
        else:
            mouth.append((u*.12,-.404,-.233+(.045 if emotion=="happy" else -.034 if emotion=="stern" else .012)*u*u))
    path_update(a["mouth"],mouth)
    errs=[]
    for side,upper,elbow,fore,cuff,hand in a["arms"]:
        start=Vector((side*.355,0,1.56))
        default=Vector((side*.40,-.09+.22*walk*sin(2*pi*phase+side*pi/2),.87+.04*walk))
        target=default
        if gesture=="watch":
            target=blend(default,(side*.23,-.49,1.36 if side==-1 else 1.21),ease(phase))
        elif gesture=="point" and side==1:
            target=blend(default,(.52,-.26,2.05),phase)
        elif gesture=="show" and side==-1:
            target=blend(default,(-.42,-.54,1.49),phase)
        elif gesture=="react":
            target=blend(default,(side*.68,-.38,1.48+.04*sin(t*6+side)),phase)
        e,end,err=ik(start,target,.37,.355,(side*.48,.34,-.23))
        place_seg(upper,start,e); elbow.location=e; place_seg(fore,e,end)
        direction=(end-e).normalized(); place_seg(cuff,end-direction*.066,end+direction*.018)
        hand.location=end; hand.rotation_mode="QUATERNION"; hand.rotation_quaternion=direction.to_track_quat("Z","Y")
        errs.append(err)
    for side,thigh,knee,shin,foot in a["legs"]:
        p=(phase+(0 if side==-1 else .5))%1
        stride=.36; footy=walk*(-stride+2*stride*p) if p<.60 else walk*(stride*.2-1.2*stride*ease((p-.6)/.4))
        lift=walk*.14*sin(pi*(p-.60)/.40) if p>.60 else 0
        target=(side*.15,footy,.081-bob+lift)
        start=(side*.15,.015,.96)
        e,end,err=ik(start,target,.48,.48,(0,-1,.07))
        place_seg(thigh,start,e); knee.location=e; place_seg(shin,e,end)
        foot.location=end; foot.rotation_euler.x=-.22*sin(pi*(p-.60)/.40)*walk if p>.60 else 0
        errs.append(err)
    return max(errs)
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
C=camera()
light("Warm sunlight","SUN",(-6,-7,9),2.4,(1,.84,.67),target=(0,0,0))
light("Sky fill","AREA",(5,-5,7),380,(.71,.84,1),size=7)
light("Warm bounce","AREA",(-5,2,5),160,(1,.68,.46),size=5)
B=actor("Budi","vest")
if A.task=="master":
    box("Studio cyclorama",(0,0,-.09),(200,200,.16),"studio")
    pose(B,(0,0,0),0,0,gesture="idle",emotion="happy")
    for i,az in enumerate((0,45,90,135,180,225,270,315)):
        ang=math.radians(az)
        aim(C,(6*sin(ang),-6*cos(ang),2.55),(0,0,1.43),49)
        render(OUT/f"character_{az:03d}.png",540,960,12)
    for emotion in ("neutral","happy","surprised","stern"):
        pose(B,(0,0,0),0,0,gesture="idle",emotion=emotion)
        aim(C,(.45,-3.1,2.44),(0,0,2.19),52)
        render(OUT/f"expression_{emotion}.png",540,960,12)
else:
    street(); boss=actor("Supervisor","boss",True)
    records=[]
    def direct(f):
        t=(f-1)/30; shot=min(2,int(t/4)); u=t-shot*4
        S.frame_set(f)
        if shot==0:
            walk=1-ease((u-1.65)/.45); x=-4.0+2.15*ease(u/2.1)
            g="watch" if u>=2.2 else "idle"; ph=ease((u-2.2)/.7) if g=="watch" else u*1.9
            yaw=pi/2-(pi/2+.16)*ease((u-1.65)/.55)
            e=pose(B,(x,-.05,0),yaw,t,walk,g,"happy" if u<2.5 else "neutral",ph)
            pose(boss,(-2,3.5,0),0,t,emotion="neutral")
            aim(C,(x+2.5,-6.6+ .45*ease(u/4),2.7),(x+.25,.2,1.6),40)
        elif shot==1:
            e=pose(B,(-1.85,.08,0),.30,t,0,"point","surprised",ease(u/.65))
            pose(boss,(-2,3.5,0),0,t)
            aim(C,(-.15-.38*ease(u/4),-6.1+.6*ease(u/4),2.9),(-2,1.18,2.52),38)
        else:
            bx=-2.7+.68*ease(u/.8)
            pose(boss,(bx,1.26-.52*ease(u/.8),0),-.21,t,.6*(1-ease(u/.8)),"show","stern" if u<2 else "happy",ease(u/.9))
            e=pose(B,(-.86,-.12,0),.35,t,0,"react","surprised",ease((u-.42)/.65))
            aim(C,(1.2-.32*ease(u/4),-6.15+.48*ease(u/4),2.58),(-1.46,.1,1.65),43)
        return {"frame":f,"shot":shot+1,"camera":list(C.location),"rotation":list(C.rotation_euler.to_quaternion()),"focal_mm":C.data.lens,"max_actor_ik_clamp_m":e}
    for f in range(A.start,A.end+1):
        rec=direct(f); records.append(rec)
        render(OUT/f"{f:04d}.png",432,768,4)
        if f in (45,98,154,210,268,332):
            render(OUT/f"proof_{f:04d}.png",540,960,12)
    (OUT/"motion.json").write_text(json.dumps(records,indent=2))
