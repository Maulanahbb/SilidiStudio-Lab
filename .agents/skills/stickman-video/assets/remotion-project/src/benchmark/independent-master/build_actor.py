"""Original stylized master actor: Blender-authored weighted meshes, bones and morphs.

All geometry is original, meters, Z up, front -Y. The authored gate action is
baked at 30 fps. No source/reference character assets are copied. Blender's
native rig is retained; exported GLB contains skeletal animation and morphs.
The motion is an authored procedural keyframe candidate, not motion capture.
"""
import bpy, sys, math, json, struct, hashlib
from pathlib import Path
from mathutils import Vector, Matrix, Quaternion
from math import sin, cos, pi, sqrt
OUT=Path(sys.argv[sys.argv.index("--")+1]).resolve()
OUT.mkdir(parents=True,exist_ok=True)
ROLE=sys.argv[sys.argv.index("--")+2]
assert ROLE in ("clerk","supervisor")
CLERK=ROLE=="clerk"
FPS=30; FRAMES=228
V=Vector
def vec(x,y,z): return V((x,y,z))
def clamp(t): return max(0.,min(1.,t))
def ease(t):
    t=clamp(t);return t*t*t*(10+t*(-15+6*t))
def lerp(a,b,t):return a+(b-a)*t
bpy.ops.wm.read_factory_settings(use_empty=True)
scene=bpy.context.scene
scene.render.fps=FPS;scene.frame_start=1;scene.frame_end=FRAMES
def material(name,hexcode,rough=.85,metal=0):
    m=bpy.data.materials.new(name);m.use_nodes=True
    s=m.node_tree.nodes.get("Principled BSDF")
    rgb=tuple(int(hexcode[i:i+2],16)/255 for i in (0,2,4))
    rgb=tuple(c/12.92 if c<=.04045 else ((c+.055)/1.055)**2.4 for c in rgb)
    s.inputs["Base Color"].default_value=(*rgb,1);s.inputs["Roughness"].default_value=rough;s.inputs["Metallic"].default_value=metal
    m.diffuse_color=(*rgb,1);m.use_backface_culling=False
    return m
ink=material("Deep ink outline","302625",.97)
hair=material("Hair", "52372D" if CLERK else "696C73",.92)
hairline=material("Hair engraved strand","795041" if CLERK else "93949C",.96)
face=material("Warm ivory face","FFFDF6",.98)
face.node_tree.nodes.get("Principled BSDF").inputs["Emission Color"].default_value=(.82,.79,.72,1)
face.node_tree.nodes.get("Principled BSDF").inputs["Emission Strength"].default_value=.10
shirt=material("Oxford shirt" if CLERK else "Navy waistcoat","7DA7BE" if CLERK else "344B65",.93)
collar=material("Collar highlight","DCECF2" if CLERK else "F4ECDD",.95)
seam=material("Fabric seams","506D7A" if CLERK else "1F3248",.98)
tie=material("Burgundy apron" if CLERK else "Copper neckwear","864450" if CLERK else "C38957",.91)
leather=material("Burnished leather","93643D",.88)
strap=material("Dark leather seam","5B3D2C",.91)
brass=material("Antique brass clasp","C7A16B",.47,.26)
sole=material("Dark rubber sole","2A2627",.93)
arm=bpy.data.armatures.new("MasterActorSkeleton")
rig=bpy.data.objects.new("MasterActorRig",arm);scene.collection.objects.link(rig)
bpy.context.view_layer.objects.active=rig;rig.select_set(True)
bpy.ops.object.mode_set(mode="EDIT")
R={}
def bone(name,a,b,parent=None):
    q=arm.edit_bones.new(name);q.head=a;q.tail=b
    if parent:q.parent=arm.edit_bones[parent];q.use_connect=False
    R[name]=(V(a),V(b),parent)
bone("root",(0,0,0),(0,0,.23))
bone("pelvis",(0,0,.70),(0,0,.83),"root")
bone("spine",(0,0,.70),(0,0,1.17),"pelvis")
bone("head",(0,0,1.26),(0,0,1.60),"spine")
for sign,label in [(-1,"L"),(1,"R")]:
    bone("upper_arm."+label,(sign*.177,0,1.16),(sign*.235,-.018,.895),"spine")
    bone("forearm."+label,(sign*.235,-.018,.895),(sign*.24,-.055,.65),"upper_arm."+label)
    bone("hand."+label,(sign*.24,-.055,.65),(sign*.24,-.095,.60),"forearm."+label)
    bone("thigh."+label,(sign*.095,0,.70),(sign*.10,-.047,.39),"pelvis")
    bone("shin."+label,(sign*.10,-.047,.39),(sign*.102,0,.075),"thigh."+label)
    bone("foot."+label,(sign*.102,0,.075),(sign*.102,-.128,.063),"shin."+label)
bpy.ops.object.mode_set(mode="OBJECT")
rig.show_in_front=True
M={k:rig.data.bones[k].matrix_local.copy() for k in R}
for p in rig.pose.bones:p.rotation_mode="QUATERNION"
mesh_stats=[]
def skin(name,verts,faces,mat,weights,shapes=None,smooth=True):
    mesh=bpy.data.meshes.new(name+"Geometry");mesh.from_pydata(verts,[],faces);mesh.update()
    obj=bpy.data.objects.new(name,mesh);scene.collection.objects.link(obj)
    obj.parent=rig;obj.data.materials.append(mat)
    for p in mesh.polygons:p.use_smooth=smooth
    if isinstance(weights,str):weights=[{weights:1.} for _ in verts]
    groups={k:obj.vertex_groups.new(name=k) for k in sorted({k for w in weights for k in w})}
    for i,w in enumerate(weights):
        assert abs(sum(w.values())-1)<1e-5
        for k,v in w.items():
            if v>1e-8:groups[k].add([i],v,"REPLACE")
    mod=obj.modifiers.new("Skeletal deformation","ARMATURE");mod.object=rig
    mod.use_vertex_groups=True
    if shapes:
        obj.shape_key_add(name="Basis")
        for k,coords in shapes.items():
            key=obj.shape_key_add(name=k)
            assert len(coords)==len(verts)
            for v,p in zip(key.data,coords):v.co=p
            key.value=0.
    mesh_stats.append(dict(name=name,vertices=len(verts),weighted=True,morphs=list(shapes or {})))
    return obj
def loft(name,rings,mat,weight,n=40,smooth=True):
    # Rings: center x,y,z, half width, half depth. Closed, tailored profile.
    vv=[];ff=[]
    for x,y,z,rx,ry in rings:
        vv.extend([(x+rx*cos(2*pi*j/n),y+ry*sin(2*pi*j/n),z) for j in range(n)])
    for i in range(len(rings)-1):
        for j in range(n):ff.append((i*n+j,i*n+(j+1)%n,(i+1)*n+(j+1)%n,(i+1)*n+j))
    ff.extend([tuple(reversed(range(n))),tuple(range((len(rings)-1)*n,len(rings)*n))])
    w=weight if isinstance(weight,str) else [weight(z) for _,_,z,_,_ in rings for _ in range(n)]
    return skin(name,vv,ff,mat,w,smooth=smooth)
def ellipsoid(name,center,radii,mat,weight,n=40,m=24):
    x,y,z=center;rx,ry,rz=radii
    v=[(x,y,z-rz)];f=[]
    for j in range(1,m):
        phi=-pi/2+pi*j/m
        for i in range(n):
            a=2*pi*i/n
            v.append((x+rx*cos(phi)*cos(a),y+ry*cos(phi)*sin(a),z+rz*sin(phi)))
    v.append((x,y,z+rz))
    for i in range(n):f.append((0,1+(i+1)%n,1+i))
    for j in range(m-2):
        a=1+j*n;b=a+n
        for i in range(n):f.append((a+i,a+(i+1)%n,b+(i+1)%n,b+i))
    a=1+(m-2)*n
    for i in range(n):f.append((len(v)-1,a+i,a+(i+1)%n))
    return skin(name,v,f,mat,weight)
def tube(name,points,radii,mat,weights,n=12):
    points=[V(p) for p in points];v=[];f=[];w=[]
    for i,p in enumerate(points):
        d=(points[min(i+1,len(points)-1)]-points[max(0,i-1)]).normalized()
        x=d.cross(V((0,1,0)))
        if x.length<.01:x=d.cross(V((1,0,0)))
        x.normalize();y=d.cross(x).normalized()
        for j in range(n):
            a=2*pi*j/n;v.append(p+radii[i]*(x*cos(a)+y*sin(a)))
            w.append(weights if isinstance(weights,dict) else weights[i])
    for i in range(len(points)-1):
        for j in range(n):f.append((i*n+j,i*n+(j+1)%n,(i+1)*n+(j+1)%n,(i+1)*n+j))
    f.extend([tuple(reversed(range(n))),tuple(range((len(points)-1)*n,len(points)*n))])
    return skin(name,v,f,mat,w)
def strip(name,pts,width,mat,weight):
    # Thin outlined raised ribbon lying along the garment.
    vv=[]
    for i,(x,y,z) in enumerate(pts):
        a=V(pts[max(0,i-1)]);b=V(pts[min(len(pts)-1,i+1)]);d=b-a
        n=V((d.z,0,-d.x)).normalized()*width/2
        vv.extend([V((x,y,z))+n,V((x,y,z))-n])
    return skin(name,vv,[(2*i,2*i+1,2*i+3,2*i+2) for i in range(len(pts)-1)],mat,weight,smooth=False)
def flat(name,verts,mat,weight):return skin(name,verts,[tuple(range(len(verts)))],mat,weight,smooth=False)
# Tailored garment, broad shoulders, compact torso, defined neck and hem.
profile=[(0,0,.674,.112,.079),(0,0,.701,.136,.101),(0,0,.78,.145,.105),(0,0,.93,.157,.097),(0,0,1.08,.171,.087),(0,0,1.155,.150,.069),(0,0,1.185,.068,.046)]
def torso_weight(z):
    t=ease((z-.72)/.26);return {"pelvis":1-t,"spine":t}
# Do not enclose the shirt in an opaque larger mesh: trim only the silhouette edges.
loft("Garment_hem",[(0,0,.674,.115,.082),(0,0,.688,.131,.095)],ink,torso_weight)
loft("Garment_cloth",[(x,y-.004,z+.001,rx,ry) for x,y,z,rx,ry in profile],shirt,torso_weight)
# Collar, tie, seam, cuffs and compact messenger pouch.
flat("Collar_L",[(-.062,-.090,1.165),(-.13,-.096,1.114),(-.033,-.109,1.075),(-.005,-.101,1.142)],collar,"spine")
flat("Collar_R",[(.062,-.090,1.165),(.005,-.101,1.142),(.033,-.109,1.075),(.13,-.096,1.114)],collar,"spine")
flat("Tie_knot",[(-.030,-.117,1.122),(.030,-.117,1.122),(.020,-.116,1.072),(-.020,-.116,1.072)],tie,"spine")
flat("Tie_blade",[(-.016,-.117,1.078),(.016,-.117,1.078),(.035,-.116,.873),(0,-.119,.834),(-.035,-.116,.873)],tie,"spine")
strip("Garment_seam",[(.012,-.111,.82),(.012,-.111,.75)],.009,seam,"pelvis")
flat("Pocket",[(-.138,-.102,1.014),(-.066,-.111,1.014),(-.066,-.112,.930),(-.138,-.104,.930)],collar,"spine")
strip("Pocket_seam",[(-.141,-.115,1.014),(-.064,-.120,1.014)],.008,seam,"spine")
loft("Belt",[(0,0,.702,.142,.107),(0,0,.733,.144,.110)],strap,"pelvis")
flat("Belt_buckle",[(-.028,-.118,.706),(.028,-.118,.706),(.028,-.118,.733),(-.028,-.118,.733)],brass,"pelvis")
# A distinct original compact back satchel, not the reference's costume.
ellipsoid("Satchel_shell",(-.075,.104,.80),(.116,.073,.128),strap,"pelvis")
ellipsoid("Satchel_leather",(-.075,.151,.806),(.107,.046,.112),leather,"pelvis")
flat("Satchel_flap",[(-.171,.193,.857),(.025,.193,.857),(.007,.197,.786),(-.153,.197,.786)],leather,"pelvis")
flat("Satchel_clasp",[(-.088,.199,.787),(-.062,.199,.787),(-.062,.199,.814),(-.088,.199,.814)],brass,"pelvis")
strip("Shoulder_strap_front",[(-.124,-.098,.78),(-.065,-.117,.92),(.055,-.111,1.07),(.125,-.077,1.157)],.026,strap,"spine")
strip("Shoulder_strap_back",[(.125,.073,1.157),(.06,.109,1.04),(-.015,.123,.93),(-.075,.16,.86)],.026,strap,"spine")
# Clear overlapping decorative layers before fitting the role-specific clothing.
remove_prefix=("Tie_","Pocket","Garment_seam","Shoulder_strap_front","Belt_buckle") if CLERK else ("Satchel_","Shoulder_strap_")
removed=[o for o in list(bpy.data.objects) if o.name.startswith(remove_prefix)]
for o in removed:
    mesh_stats[:]=[m for m in mesh_stats if m["name"]!=o.name]
    bpy.data.objects.remove(o,do_unlink=True)
# Extra original tailored costume panel and garment seams.
if CLERK:
    loft("Apron_wrap",[(0,0,.687,.140,.109),(0,0,.724,.153,.115),(0,0,.83,.159,.119),(0,0,.955,.163,.112),(0,0,1.013,.167,.102)],tie,torso_weight)
    # Curved fabric panel, stitch and shoulder loops follow the actual torso.
    def apron_weight(z):return torso_weight(z)
    def apron_panel(name,rings,mat):
        vv=[];ff=[];ww=[]
        for z,rx,ry in rings:
            for j in range(17):
                a=-.70+1.40*j/16
                vv.append((rx*sin(a),-ry*cos(a)-.005,z));ww.append(apron_weight(z))
        for i in range(len(rings)-1):
            for j in range(16):
                a=i*17+j;ff.append((a,a+1,a+18,a+17))
        return skin(name,vv,ff,mat,ww)
    apron_panel("Apron_pocket",[(.770,.135,.130),(.82,.139,.137),(.88,.143,.130)],leather)
    for sign in (-1,1):
        strip("Apron_strap_"+str(sign),[(sign*.112,-.093,1.147),(sign*.113,-.089,1.085),(sign*.105,-.104,1.015)],.024,tie,"spine")
    apron_panel("Apron_upper_trim",[(.998,.166,.105),(1.015,.167,.106)],strap)
    flat("Worker_badge",[(-.083,-.103,1.084),(-.032,-.103,1.084),(-.032,-.111,1.047),(-.083,-.111,1.047)],collar,"spine")
else:
    for i in range(3):
        ellipsoid("Vest_button_%d"%i,(.071,-.108,1.015-.087*i),(.010,.008,.010),brass,"spine",n=16,m=10)
# Skinning blends across the elbow and knee rather than disconnected rigid rods.
for sign,label in [(-1,"L"),(1,"R")]:
    for first,second,name,radius in [("upper_arm","forearm","Arm",.022),("thigh","shin","Leg",.020)]:
        A,B,_=R[first+"."+label];_,C,_=R[second+"."+label]
        ps=[A,A.lerp(B,.37),A.lerp(B,.80),B,B.lerp(C,.20),B.lerp(C,.62),C]
        ws=[{first+"."+label:1},{first+"."+label:1},{first+"."+label:.9,second+"."+label:.1},{first+"."+label:.5,second+"."+label:.5},{first+"."+label:.1,second+"."+label:.9},{second+"."+label:1},{second+"."+label:1}]
        rr=[radius*1.12,radius,radius,radius*.97,radius*.92,radius*.88,radius*.84]
        tube(name+"_"+label,ps,rr,ink,ws)
    A,B,_=R["upper_arm."+label]
    tube("Rolled_sleeve_"+label,[A,A.lerp(B,.13),A.lerp(B,.31)],[.048,.043,.036],shirt,{"upper_arm."+label:1})
    tube("Cuff_"+label,[A.lerp(B,.28),A.lerp(B,.34)],[.038,.038],collar,{"upper_arm."+label:1})
    h=R["hand."+label][0]
    ellipsoid("Mitten_"+label,h+V((0,-.015,-.027)),(.032,.025,.047),ink,"hand."+label,n=24,m=14)
    ellipsoid("Thumb_"+label,h+V((-sign*.023,-.024,-.012)),(.017,.020,.027),ink,"hand."+label,n=20,m=12)
    f=R["foot."+label][0]
    ellipsoid("Shoe_"+label,(f.x,-.066,.052),(.049,.116,.037),sole,"foot."+label,n=32,m=16)
# One continuous weighted head surface: no overlaid face plate or separate mask.
# The front-to-back latitude follows a non-circular hairline. Shared vertex normals
# across the material boundary preserve the physical volume from every angle.
CZ=1.60; RX=.346 if CLERK else .332; RY=.326 if CLERK else .317; RZ=.352 if CLERK else .365
def surface(x,z,offset=.004):
    return (x,-RY*sqrt(max(.006,1-(x/RX)**2-((z-CZ)/RZ)**2))-offset,z)
N=96
def edge(a):
    return 1.65-.57*max(0,sin(a))+.055*cos(a)+.052*sin(3*a)+(.035*cos(5*a) if CLERK else 0)
def point(theta,a):
    return (RX*sin(theta)*cos(a),-RY*cos(theta),CZ+RZ*sin(theta)*sin(a))
verts=[point(0,0)]
bands=[("face",i/20) for i in range(1,21)]+[("outline",1)]+[("hair",i/20) for i in range(1,20)]
for kind,u in bands:
    for j in range(N):
        a=2*pi*j/N;b=edge(a)
        theta=b*u if kind=="face" else b+.044 if kind=="outline" else lerp(b+.044,pi,u)
        verts.append(point(theta,a))
verts.append(point(pi,0))
polys=[];mats=[]
for j in range(N):polys.append((0,1+j,1+(j+1)%N));mats.append(0)
for i in range(len(bands)-1):
    a=1+i*N;b=a+N;kind=bands[i+1][0]
    for j in range(N):
        polys.append((a+j,b+j,b+(j+1)%N,a+(j+1)%N))
        mats.append(0 if kind=="face" else 1 if kind=="outline" else 2)
a=1+(len(bands)-1)*N
for j in range(N):polys.append((len(verts)-1,a+(j+1)%N,a+j));mats.append(2)
head=skin("Unified_Head_Surface",verts,polys,face,"head")
head.data.materials.append(ink);head.data.materials.append(hair)
for p,m in zip(head.data.polygons,mats):p.material_index=m
# A true silhouette contour, not a frontal billboard. Inverted hull faces are
# invisible on the near side. Native Cycles uses a backface-transparent shader;
# GLB uses a one-sided black material with the same reversed winding.
contour_native=material("Contour_native","282128",.99)
nt=contour_native.node_tree;bs=nt.nodes.get("Principled BSDF");outnode=nt.nodes.get("Material Output")
g=nt.nodes.new("ShaderNodeNewGeometry");tr=nt.nodes.new("ShaderNodeBsdfTransparent");mixsh=nt.nodes.new("ShaderNodeMixShader")
nt.links.new(g.outputs["Backfacing"],mixsh.inputs[0])
nt.links.new(bs.outputs[0],mixsh.inputs[1]);nt.links.new(tr.outputs[0],mixsh.inputs[2]);nt.links.new(mixsh.outputs[0],outnode.inputs["Surface"])
contour_native.use_backface_culling=True
outline_verts=[(x*1.034,y*1.034,CZ+(z-CZ)*1.034) for x,y,z in verts]
outline=skin("Head_Contour_InvertedHull",outline_verts,[tuple(reversed(p)) for p in polys],contour_native,"head")
# Outline must not cast an enclosing dark shadow across the face.
if hasattr(outline,"visible_shadow"):outline.visible_shadow=False
contour_glb=material("Contour_glTF","282128",1.)
contour_glb.use_backface_culling=True
for i in range(9):
    a=-1.18+i*.295;pts=[]
    for j in range(17):
        t=j/16;phi=.29+2.42*t;theta=a+.16*sin(t*pi)
        pts.append(((RX+.001)*sin(phi)*sin(theta),(RY+.001)*sin(phi)*cos(theta),CZ+(RZ+.001)*cos(phi)))
    tube("Hair_strand_%02d"%i,pts,[.0021]*len(pts),hairline,{"head":1},n=8)
if not CLERK:
    ellipsoid("Hair_knot",(0,.278,CZ+.145),(.135,.105,.124),hair,"head",n=32,m=22)
def radial(fn,n=64,rings=12):
    v=[fn(0,0)]
    for i in range(1,rings+1):
        for j in range(n):v.append(fn(i/rings,2*pi*j/n))
    f=[(0,1+j,1+(j+1)%n) for j in range(n)]
    for i in range(rings-1):
        a=1+i*n;b=a+n
        for j in range(n):f.append((a+j,b+j,b+(j+1)%n,a+(j+1)%n))
    return v,f
# Facial features are actual surface meshes with shape keys exported to glTF.
def oval_feature(name,x,z,rx,rz,morphs,tilt=0,curve0=0):
    def coords(r,a,rx0,rz0,tilt0,shift=0,curve=0,dx=0):
        X=rx0*r*cos(a);Z=rz0*r*sin(a)
        px=x+dx+X*cos(tilt0)-Z*sin(tilt0);pz=z+shift+X*sin(tilt0)+Z*cos(tilt0)+curve*(X/max(rx0,1e-5))**2
        return surface(px,pz,.0045)
    v,f=radial(lambda r,a:coords(r,a,rx,rz,tilt,0,curve0),n=32,rings=3)
    sh={k:radial(lambda r,a,args=args:coords(r,a,*args),n=32,rings=3)[0] for k,args in morphs.items()}
    return skin(name,v,f,ink,"head",sh)
for sign,label in [(-1,"L"),(1,"R")]:
    oval_feature("Eye_"+label,sign*.112,CZ+.018,.021,.029,{"Blink":(.027,.003,0),"Widen":(.026,.041,0),"Squint":(.028,.010,-sign*.18),"LookLeft":(.021,.029,0,0,0,-.028),"LookRight":(.021,.029,0,0,0,.028)})
    oval_feature("Brow_"+label,sign*.110,CZ+.105,.056,.009,{"Concern":(.057,.011,-sign*.28,.015,-.013),"Angry":(.058,.010,sign*.34,-.012,-.006),"Raised":(.056,.010,0,.025,-.014)},tilt=-sign*.06,curve0=-.011)
oval_feature("Mouth",0,CZ-.104,.043,.005,{"Smile":(.060,.006,0,0,.024),"Frown":(.055,.006,0,0,-.023),"Open":(.035,.043,0),"Talk":(.044,.023,0),"Uneasy":(.047,.006,.13,0,-.014)},curve0=.004)
if not CLERK:
    for sign in (-1,1):
        pts=[surface(sign*.112+.075*cos(2*pi*j/48),CZ+.018+.060*sin(2*pi*j/48),.009) for j in range(49)]
        tube("Spectacle_"+str(sign),pts,[.0045]*len(pts),ink,{"head":1},n=8)
    tube("Spectacle_bridge",[surface(-.037,CZ+.025,.010),surface(0,CZ+.036,.010),surface(.037,CZ+.025,.010)],[.004]*3,ink,{"head":1},n=8)
# Deterministic authoring of a real Blender armature action.
def solve(a,target,l1,l2,pole):
    d=target-a;n=d.length
    d=d.normalized() if n>1e-8 else V((0,0,-1))
    L=max(abs(l1-l2)+.0001,min(l1+l2-.0001,n))
    p=pole-d*pole.dot(d)
    if p.length<1e-5:p=V((0,1,0))-d*d.y
    if p.length<1e-5:p=V((1,0,0))-d*d.x
    p.normalize()
    along=(L*L+l1*l1-l2*l2)/(2*L)
    b=a+d*along+p*sqrt(max(0,l1*l1-along*along))
    return b,a+d*L,abs(n-L)
def travel(t):return -1.95*ease((t-2.0)/1.48)
def gait(t,sign):
    period=.46;phase=(t-2.0)/period+(0 if sign<0 else .5)
    cycle=math.floor(phase);u=phase-cycle
    t0=2.0+(cycle-(0 if sign<0 else .5))*period
    a=travel(t0+.27*period);b=travel(t0+period+.27*period)
    if u<=.54:y=a;lift=0.
    else:
        s=(u-.54)/.46;y=lerp(a,b,ease(s));lift=.13*sin(pi*s)**1.4
    blend=ease((t-2)/.14)*(1-ease((t-3.34)/.14))
    return V((sign*.102,(y-travel(t))*blend,.075+lift*blend)),blend,phase
def matrix_at(name,p,d):
    old=(R[name][1]-R[name][0]).normalized()
    q=old.rotation_difference(d.normalized())
    return Matrix.Translation(p)@(q.to_matrix()@M[name].to_3x3()).to_4x4()
def apply(P):
    for k,(a,b,parent) in R.items():
        local=(P[parent]@M[parent].inverted()@M[k]).inverted()@P[k] if parent else M[k].inverted()@P[k]
        pb=rig.pose.bones[k];pb.matrix_basis=local
        for path in ("location","rotation_quaternion","scale"):pb.keyframe_insert(data_path=path,frame=frame,group=k)
errors=[];hand_positions=[];yaw_values=[]
for frame in range(1,FRAMES+1):
    t=(frame-1)/FPS
    run=ease((t-2.0)/.14)*(1-ease((t-3.34)/.14))
    pivot=ease((t-3.48)/.38)
    yaw=pi*pivot
    crouch=ease((t-4.08)/.30)*(1-ease((t-4.76)/.36))
    reach=ease((t-4.19)/.24)*(1-ease((t-4.68)/.23))
    reaction=ease((t-5.45)/.15)*(1-ease((t-6.22)/.50))
    hip=V((.013*sin(2*pi*(t-2)/.46)*run,0,.70-.047*run-.205*crouch+.015*run*sin(4*pi*(t-2)/.46)**2+.006*sin(5*t)*(1-run)))
    lean=.035*run+.19*crouch-.035*reaction
    shoulder=hip+V((0,-lean,.47*sqrt(max(.2,1-(lean/.47)**2))))
    headpivot=shoulder+V((0,-.022*crouch,.090))
    W=Matrix.Translation((0,travel(t),0))@Matrix.Rotation(yaw,4,"Z")
    P={}
    P["root"]=W@M["root"]
    P["pelvis"]=W@matrix_at("pelvis",hip,V((0,0,1)))
    P["spine"]=W@matrix_at("spine",hip,shoulder-hip)
    gaze=.18*sin(4*t)*(1-run)*(1-crouch)-.38*reaction
    tilt=.13*crouch-.08*reaction
    P["head"]=W@Matrix.Translation(headpivot)@Matrix.Rotation(gaze,4,"Z")@Matrix.Rotation(tilt,4,"X")@M["head"].to_3x3().to_4x4()
    for sign,label in [(-1,"L"),(1,"R")]:
        foot,_,phase=gait(t,sign)
        if 3.48<t<3.86:foot.z+=.037*sin(pi*pivot)*(1 if sign>0 else .35)
        h=hip+V((sign*.095,0,0))
        k,end,err=solve(h,foot,(R["thigh."+label][1]-R["thigh."+label][0]).length,(R["shin."+label][1]-R["shin."+label][0]).length,V((sign*.10,-1,0)))
        P["thigh."+label]=W@matrix_at("thigh."+label,h,k-h)
        P["shin."+label]=W@matrix_at("shin."+label,k,end-k)
        P["foot."+label]=W@matrix_at("foot."+label,end,V((0,-.128,-.012)))
        a=shoulder+V((sign*.177,0,-.010))
        swing=sin(2*pi*phase+pi/2)*run
        rest=V((sign*.242,-.055,.65))+hip-V((0,0,.70))
        target=rest+V((sign*.045*reaction,-.23*swing-.09*reaction,.13*run*abs(swing)+.20*reaction))
        if sign>0:target=target.lerp(V((.235,-.355,.43)),reach)
        else:target+=V((-.035*crouch,-.08*crouch,.035*crouch))
        el,hnd,err=solve(a,target,(R["upper_arm."+label][1]-R["upper_arm."+label][0]).length,(R["forearm."+label][1]-R["forearm."+label][0]).length,V((sign*.75,.65,-.25)))
        P["upper_arm."+label]=W@matrix_at("upper_arm."+label,a,el-a)
        P["forearm."+label]=W@matrix_at("forearm."+label,el,hnd-el)
        P["hand."+label]=W@matrix_at("hand."+label,hnd,V((0,-.04,-.05)).lerp(V((0,-.06,0)),reach if sign>0 else 0))
        if sign>0 and reach>.95:errors.append(err);hand_positions.append(list(W@hnd))
    apply(P);yaw_values.append(yaw)
action=rig.animation_data.action;action.name="MasterMotionGate"
for fc in action.fcurves:
    for k in fc.keyframe_points:k.interpolation="LINEAR"
scene.frame_set(1);bpy.context.view_layer.update()
bpy.ops.wm.save_as_mainfile(filepath=str(OUT/"MasterActor.blend"))
# Export the same contour geometry with a glTF-compatible single-sided material.
outline.data.materials[0]=contour_glb
# Export supported glTF animation properties; fail loudly instead of silently omitting rig/morphs.
opts=dict(filepath=str(OUT/"MasterActor.glb"),export_format="GLB",export_animations=True,export_force_sampling=True,export_animation_mode="ACTIONS",export_morph=True,export_skins=True,export_yup=True)
supported=set(bpy.ops.export_scene.gltf.get_rna_type().properties.keys())
missing=set(opts)-supported
if missing:raise RuntimeError("Unsupported glTF export options: "+repr(missing))
bpy.ops.export_scene.gltf(**opts)
raw=(OUT/"MasterActor.glb").read_bytes()
magic,version,size=struct.unpack_from("<4sII",raw,0);length,kind=struct.unpack_from("<I4s",raw,12)
assert magic==b"glTF" and version==2 and size==len(raw) and kind==b"JSON"
g=json.loads(raw[20:20+length])
skins=g.get("skins",[]);animations=g.get("animations",[]);meshes=g.get("meshes",[])
targets=sum(len(p.get("targets",[])) for m in meshes for p in m.get("primitives",[]))
jointcount=max([len(s["joints"]) for s in skins] or [0])
channels=sum(len(a.get("channels",[])) for a in animations)
assert jointcount>=16 and targets>=21 and channels>=48, (jointcount,targets,channels)
duration=max((g["accessors"][s["input"]].get("max",[0])[0] for a in animations for s in a["samplers"]),default=0)
assert duration>=7.4, duration
report=dict(role=ROLE,blender=bpy.app.version_string,frames=FRAMES,fps=FPS,armature_bones=len(R),glb_skin_joints=jointcount,glb_skins=len(skins),morph_targets=targets,animation_channels=channels,animation_duration=duration,animations=[a.get("name") for a in animations],mesh_stats=mesh_stats,hand_target_samples=len(errors),hand_target_max_error_m=max(errors,default=None),hand_world_positions=hand_positions,source="Original geometry and authored keyframes; approximate procedural contact; not Mocap; face morphs driven at runtime",sha256=hashlib.sha256(raw).hexdigest())
(OUT/"asset-qa.json").write_text(json.dumps(report,indent=2))
print("MASTER_GLB_OK",json.dumps({k:report[k] for k in ["blender","armature_bones","glb_skin_joints","morph_targets","animation_channels","animation_duration","hand_target_max_error_m"]}))
