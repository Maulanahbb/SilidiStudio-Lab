"""ToonStory S03 episode E01: original courier story, shared S03 geometry and Blender renderer.
Invoked by scene.py --task episode-proof or episode-frames. No new rendering engine."""
import random
FPS=30
N=1440
SHOTS=16
PER=90
W,H=720,1280
PROOF_FRAMES=[i*PER+45 for i in range(SHOTS)]
S.frame_end=N
S.render.resolution_x=W; S.render.resolution_y=H
S.cycles.seed=1847; S.cycles.use_animated_seed=False
S.cycles.use_denoising=True
C=camera(); C.data.sensor_fit="VERTICAL"; C.data.sensor_height=36; C.data.clip_end=32
# Art palette: warm confectionery, cooler street, golden party. Same graphic face topology.
for n,h in [("mint","397F79"),("cream","F8E3C4"),("pink","F09EAA"),("berry","B12F4A"),
 ("frost","FFEEDE"),("cake","BD824E"),("boxcard","D7AA75"),("bluecloth","3D7199"),
 ("purplecloth","9F6598"),("apron","E6DDCC"),("tealwall","719A94"),("warmwall","D9BF95"),
 ("tile","C6A88C"),("darktile","9C826F"),("banana","E5B832"),("fruit","CF563C"),
 ("lightblue","7C9FB6"),("gold","E3B74D"),("balloon","DC7381"),("whitewood","EDE0C5")]:
    M[n]=mat(n,h)
for n,h in [("g_delivery","317E89"),("g_delivery_dark","205361"),("g_baker","B7535E"),
 ("g_child","D6A03D"),("g_parent","73629A"),("g_cream","FFF4D9"),
 ("g_cocoa","3C2830"),("g_auburn","835642"),("g_teeth","FFF9E7"),("g_tongue","D47788")]:
    graphic_material(n,h)
# Main illumination is motivated by the room or exterior; sun stays directional.
sun=light("Episode angled daylight","SUN",(-8,-7,10),2.6,(1,.94,.82),target=(0,0,0))
key=light("Local key","AREA",(0,-4,5),350,(1,.91,.79),size=4)
fill=light("Local bounce","AREA",(3,-1,4),100,(.73,.85,1),size=5)
def at(p,q): return tuple(a+b for a,b in zip(p,q))
def move_light(o,loc,target,power,color):
    o.location=loc; o.rotation_euler=(Vector(target)-o.location).to_track_quat("-Z","Y").to_euler()
    o.data.energy=power; o.data.color=color
def mood_light(stage):
    base={"street":0,"bakery":38,"party":76}[stage]
    sun.data.energy=2.2 if stage=="street" else 1.1
    move_light(key,(base-3,-4,5),(base,0,1.5),450 if stage=="bakery" else 320,(1,.91,.77) if stage!="street" else (.88,.94,1))
    move_light(fill,(base+3,-1,4),(base,0,1.5),160 if stage=="party" else 105,(1,.74,.54) if stage=="party" else (.70,.83,1))
def descendants(root):
    return [root]+list(root.children_recursive)
def recolor(o,material):
    if o.type in {"MESH","CURVE"} and len(o.data.materials): o.data.materials[0]=M[material]
def make_actor(name,role):
    a=actor_graphic(name)
    color={"courier":"g_delivery","baker":"g_baker","child":"g_child","parent":"g_parent"}[role]
    for o in descendants(a["body"]):
        if "waistcoat" in o.name.lower(): recolor(o,color)
    if role=="courier":
        # Brandless cap, collar piping, badge and cloth texture are graphic shape details.
        h=a["head"]
        ell("Courier cap crown",(0,-.015,.47),(.49,.30,.15),"g_delivery_dark",h,seg=40)
        ell("Courier cap visor",(0,-.30,.405),(.43,.22,.042),"g_delivery",h,seg=32)
        patch("Chest patch",[(-.19,.13),(-.08,.13),(-.08,.04),(-.19,.04)],TORSO,"g_cream",a["body"],.014)
        for side in (-1,1):
            conform_line("Jacket piping",[(side*.19,.23),(side*.17,.03),(side*.17,-.12)],TORSO,.007,"g_cream",a["body"],.013)
    elif role=="baker":
        a["shell"].data.materials[2]=M["g_auburn"]
        ell("Baker cloth cap",(0,.005,.48),(.43,.27,.13),"g_cream",a["head"],seg=32)
        patch("Baker apron",[(-.16,.21),(.16,.21),(.21,-.20),(-.21,-.20)],TORSO,"g_cream",a["body"],.018)
        for i in range(3):
            conform_line("Apron stitch",[(-.14,-.05-i*.04),(.14,-.05-i*.04)],TORSO,.004,"g_baker",a["body"],.022)
    elif role=="child":
        a["root"].scale=(.72,)*3
        a["shell"].data.materials[2]=M["g_auburn"]
        for z in (-.11,0,.10):
            conform_line("Sweater stripes",[(-.19,z),(-.09,z),(0,z),(.09,z),(.19,z)],TORSO,.014,"g_cream",a["body"],.016)
        # A party cone has a distinct silhouette and stays attached to the head.
        bpy.ops.mesh.primitive_cone_add(vertices=32,radius1=.20,radius2=.015,depth=.45)
        hat=bpy.context.object; hat.name="Birthday paper hat"; hat.parent=a["head"]; hat.location=(.10,.01,.71);hat.rotation_euler.y=.18;setmat(hat,"g_child")
        ell("Party hat pom",(.14,.01,.94),(.06,.06,.06),"g_baker",a["head"])
    else:
        a["root"].scale=(1.06,)*3
        a["shell"].data.materials[2]=M["g_cocoa"]
        for x in (-.182,.182):
            conform_line("Parent spectacles",[(x+.11*cos(i*pi/24),.015+.112*sin(i*pi/24)) for i in range(49)],HEAD,.012,"g_ink",a["head"],.023)
        conform_line("Spectacle bridge",[(-.068,.03),(0,.055),(.068,.03)],HEAD,.009,"g_ink",a["head"],.023)
    a["open_mouth"]=disk("Dark expressive mouth",0,-.22,.09,.06,HEAD,"g_ink",a["head"],.014)
    a["teeth"]=disk("Smile teeth",0,-.195,.073,.018,HEAD,"g_teeth",a["head"],.019)
    a["tongue"]=disk("Mouth tongue",0,-.248,.045,.017,HEAD,"g_tongue",a["head"],.019)
    return a
B=make_actor("Budi","courier")
MIRA=make_actor("Mira","baker")
KID=make_actor("Ari","child")
MOM=make_actor("Ibu Ari","parent")
ACTORS=[B,MIRA,KID,MOM]
def expressive(a,t,emotion,gaze=0):
    base={"happy":"neutral","laugh":"smug","focus":"worried","surprise":"shock","worry":"worried","proud":"smug"}.get(emotion,"neutral")
    face(a,t%6,base,gaze)
    opened=emotion in ("laugh","surprise","happy")
    a["mouth"].hide_render=opened
    for k in ("open_mouth","teeth","tongue"): a[k].hide_render=not opened
    if opened:
        rz=.085 if emotion=="surprise" else .047+.017*sin(8*t)**2
        rx=.085 if emotion=="surprise" else .13
        update_disk(a["open_mouth"],0,-.215,rx,rz,.014)
        update_disk(a["teeth"],0,-.215+rz*.42,rx*.70,rz*.23,.020)
        update_disk(a["tongue"],0,-.215-rz*.40,rx*.49,rz*.22,.020)
        a["teeth"].hide_render=emotion=="surprise"
    if emotion=="focus": a["sweat"].hide_render=True
def world_local(loc,yaw,xyz):
    x,y,z=xyz; return Vector((loc[0]+cos(yaw)*x-sin(yaw)*y,loc[1]+sin(yaw)*x+cos(yaw)*y,loc[2]+z))
def act(a,loc,yaw,t,emotion="happy",walk=0,distance=0,lean=0,roll=0,crouch=0,look=0,pitch=0,gesture="rest",targets=None):
    targets=targets or {}; root=a["root"]; body=a["body"]; head=a["head"]
    root.location=loc; root.rotation_euler.z=yaw
    stride=.76; phase=distance/stride
    bob=.025*cos(4*pi*phase)*walk+.007*sin(4*t)
    body.location.z=1.11+bob-crouch
    body.rotation_euler=(lean,roll,.025*walk*sin(2*pi*phase))
    head.rotation_euler=(pitch+.025*sin(4*t),-.035*sin(3*t),look+.025*sin(4*t))
    expressive(a,t,emotion,1 if targets else 0)
    bpy.context.view_layer.update()
    inv=root.matrix_world.inverted()
    contact=[]; feet=[]; clamps=[]
    for side,arm,hand in a["arms"]:
        shoulder=inv@(body.matrix_world@Vector((side*.205,0,.31)))
        rest=Vector((side*.29,-.10+.22*walk*sin(2*pi*phase+side*pi/2),.64-crouch+.04*sin(5*t+side)))
        if gesture=="cheer": rest=Vector((side*(.55+.05*sin(6*t)), -.20,1.63+.09*sin(5*t+side)))
        elif gesture=="point" and side==1: rest=Vector((.48,-.49,1.44-crouch+.06*sin(5*t)))
        elif gesture=="wave" and side==1: rest=Vector((.50+.06*sin(8*t),-.19,1.55+.08*sin(6*t)))
        elif gesture=="gasp": rest=Vector((side*.22,-.43,1.86-crouch+.025*sin(8*t)))
        elif gesture=="clap": rest=Vector((side*(.12+.10*abs(sin(9*t))),-.45,1.30-crouch))
        elif gesture=="reach": rest=Vector((side*.37,-.52,1.27-crouch))
        target=inv@Vector(targets[side]) if side in targets else rest
        e,end,err=ik(shoulder,target,.52,.49,(side*.5,.31,-.20))
        path_update(arm,[shoulder,e,end]); hand.location=end; clamps.append(err)
        if side in targets: contact.append((root.matrix_world@end-Vector(targets[side])).length)
    for side,leg,shoe in a["legs"]:
        hip=inv@(body.matrix_world@Vector((side*.12,0,-.24)))
        cyc=phase+(0 if side==-1 else .5); p=cyc-math.floor(cyc); extent=.60*stride/2
        fy=walk*(-extent+stride*p) if p<.60 else walk*(extent-2*extent*ease((p-.60)/.40))
        lift=walk*.14*sin(pi*(p-.6)/.4) if p>.6 else 0
        foot=Vector((side*.14,fy,.073+lift))
        knee,end,err=ik(hip,foot,.455,.455,(0,-1,.06))
        path_update(leg,[hip,knee,end]); shoe.location=end+Vector((0,-.045,-.006)); clamps.append(err)
        feet.append(dict(side=side,world=list(root.matrix_world@end),stance=bool(walk>.99 and p<.60),cycle=math.floor(cyc)))
    bpy.context.view_layer.update()
    return dict(contact=contact,feet=feet,max_clamp=max(clamps))
# World library: real 3D sets with texture, foreground detail and differentiated silhouettes.
street(); paving_detail()
def room(base,name,party=False):
    g=empty(name,loc=(base,0,0))
    box("Floor",(0,0,-.12),(12,11,.23),"tile",g)
    for i in range(-7,8):
        box("Floor grout X",(i*.72,0,.003),(.012,10,.008),"darktile",g,0)
    for i in range(-7,8):
        box("Floor grout Y",(0,i*.72,.003),(11,.012,.008),"darktile",g,0)
    box("Back wall",(0,3.4,2.6),(12,.24,5.2),"warmwall" if party else "tealwall",g)
    box("Lower wall panel",(0,3.22,.65),(12,.09,1.3),"whitewood",g)
    box("Panel molding",(0,3.12,1.32),(12,.13,.08),"wood",g)
    for x in (-4.7,4.7):
        box("Side wall",(x,.6,2.6),(.24,5.8,5.2),"warmwall" if party else "tealwall",g)
    for x in (-3.2,3.2):
        box("Window trim",(x,3.17,3.05),(2,.19,2.3),"wood",g)
        box("Window pane",(x,3.05,3.05),(1.82,.08,2.12),"lightblue",g)
        for dx in (-.46,.46): box("Window mullion",(x+dx,2.98,3.05),(.045,.08,2.1),"whitewood",g)
        box("Window transom",(x,2.98,3.02),(1.84,.08,.055),"whitewood",g)
        box("Window sill",(x,2.96,1.94),(2.15,.35,.14),"wood",g)
    return g
bak=room(38,"Bakery")
box("Pastry service counter",(0,1.38,.56),(5.8,.90,1.12),"wood",bak)
box("Counter worktop",(0,1.38,1.15),(6.0,1.0,.11),"cream",bak)
box("Packing table worktop",(0,.05,1.035),(1.25,.88,.13),"cream",bak)
for xx in (-.52,.52):
    for yy in (-.29,.39): box("Packing table leg",(xx,yy,.48),(.09,.09,.96),"wood",bak)
for x in (-2.3,-1.3,-.3,.7,1.7):
    box("Counter front panel",(x,.91,.58),(.83,.055,.77),"mint",bak)
for z in (2.0,2.8,3.6):
    box("Bread shelf",(0,2.93,z),(3.9,.60,.09),"wood",bak)
    for i in range(8):
        x=-1.65+i*.47
        if z==3.6:
            cyl("Ingredient jar",.145,.40,"cream",bak,(x,2.77,z+.245))
            cyl("Jar lid",.16,.05,"mint",bak,(x,2.77,z+.455))
        else:
            ell("Baked loaf",(x,2.77,z+.16),(.20,.16,.12),"cake",bak,16)
            for k in range(2):
                tube("Bread scoring",[(x-.07+k*.10,2.64,z+.23),(x-.04+k*.10,2.67,z+.26)],.010,"cream",bak)
box("Bakery sign",(0,3.03,4.35),(3.1,.18,.55),"wood",bak)
label("Bakery name","TOKO KUE MIRA",(0,2.91,4.35),.24,"cream",bak)
for x in (-2.5,2.5):
    tube("Pendant stem",[(x,1,4.8),(x,1,3.87)],.022,"ink",bak)
    ell("Pendant shade",(x,1,3.8),(.32,.32,.16),"gold",bak)
    ell("Warm pendant glass",(x,1,3.69),(.19,.19,.06),"frost",bak)
# Street action props and a sheltered repair bench.
cart=empty("Fruit trolley")
box("Trolley platform",(0,0,.32),(1.30,.72,.13),"wood",cart)
for x in (-.48,.48):
    for y in (-.29,.29):
        tire=cyl("Trolley wheel",.15,.075,"ink",cart,(x,y,.16)); tire.rotation_euler.x=pi/2
box("Fruit crate",(0,0,.59),(1.19,.64,.44),"wood",cart)
for z in (.44,.60,.74):
    box("Crate plank",(0,-.34,z),(1.16,.055,.10),"cream",cart)
for i in range(15):
    x=-.45+(i%5)*.225; y=-.22+(i//5)*.21
    ell("Orange fruit",(x,y,.84),(.105,.10,.104),"fruit",cart,16)
tube("Cart push handle",[(-.61,.28,.40),(-.86,.32,.84),(-.86,.32,1.01),(-.86,-.32,1.01)],.034,"metal",cart)
peel=empty("Banana peel",loc=(2.0,-.10,.055))
for i in range(3):
    ang=i*2*pi/3
    pts=[(cos(ang)*r,sin(ang)*r,.015+.075*sin(pi*r/.28)) for r in (0,.06,.12,.18,.24,.28)]
    tube("Banana peel strip",pts,.041,"banana",peel)
box("Shelter bench seat",(6,.90,.70),(2.1,.49,.12),"wood")
for x in (5.2,6.8): box("Bench leg",(x,.90,.35),(.12,.36,.70),"ink")
box("Bench back",(6,1.12,1.08),(2.12,.10,.55),"wood")
for x in (4.55,7.45): box("Shelter upright",(x,1.5,1.75),(.12,.12,3.5),"ink")
box("Shelter roof",(6,.65,3.42),(3.05,2.2,.15),"mint")
# Party interior and original mountain illustration.
party=room(76,"Birthday home",True)
box("Party table",(0,.55,.82),(2.7,1.35,.12),"whitewood",party)
for x in (-1.12,1.12):
    for y in (.02,1.08): box("Table leg",(x,y,.40),(.10,.10,.78),"wood",party)
box("Table cloth",(0,.55,.88),(2.77,1.41,.055),"pink",party)
for x in (-2.0,2.0):
    for j in range(3):
        ell("Party balloon",(x+.23*(j-1),2.60,2.75+.20*j),(.24,.24,.33),["balloon","gold","mint"][j],party,24)
        tube("Balloon string",[(x+.23*(j-1),2.59,2.50+.20*j),(x,2.61,1.54)],.008,"ink",party)
tube("Bunting cord",[(-4.2,2.92,4.1),(-2,2.92,3.75),(0,2.92,3.65),(2,2.92,3.75),(4.2,2.92,4.1)],.014,"wood",party)
for i in range(15):
    x=-4+i*.56; z=3.65+.40*(x/4)**2
    poly("Bunting triangle",[(x-.20,z),(x+.20,z),(x,z-.36)],2.91,["gold","pink","mint"][i%3],party)
for i in range(5):
    x=-3.35+i*.50
    box("Wrapped gift",(x,2.03,.28),(.43,.46,.56),["pink","mint","gold"][i%3],party)
    box("Gift ribbon",(x,1.79,.28),(.075,.025,.58),"cream",party)
box("Mountain picture frame",(0,3.10,2.68),(2.1,.12,1.30),"wood",party)
box("Mountain picture background",(0,3.01,2.68),(1.94,.035,1.13),"lightblue",party)
poly("Painted mountain",[(-.86,2.19),(-.31,3.03),(.16,2.19),(.47,2.94),(.88,2.19)],2.986,"g_delivery_dark",party)
poly("Snow cap",[(-.48,2.76),(-.31,3.03),(-.14,2.76)],2.981,"g_cream",party)
# Shared hero prop: full spatial box, hinged lid, cake tiers and toppers.
carrier=empty("Cake delivery box")
box("Cake box bottom",(0,0,.035),(.98,.94,.07),"boxcard",carrier)
for side in (-1,1):
    box("Box side wall",(side*.465,0,.385),(.045,.94,.70),"boxcard",carrier,.013)
box("Box front wall",(0,-.45,.145),(.96,.045,.22),"boxcard",carrier,.012)
box("Box rear wall",(0,.45,.385),(.96,.045,.70),"boxcard",carrier,.012)
for side in (-1,1):
    tube("Box handle",[(side*.47,-.19,.14),(side*.54,-.19,.14),(side*.54,.19,.14),(side*.47,.19,.14)],.025,"wood",carrier)
lid=empty("Hinged cake box lid",carrier,(0,.45,.755))
box("Cardboard lid",(0,-.45,.025),(.99,.93,.05),"boxcard",lid,.012)
box("Lid label",(0,-.45,.057),(.53,.42,.009),"cream",lid,.003)
cake=empty("Cake lower tier",carrier,(0,0,.08))
cyl("Sponge cake",.34,.23,"cake",cake,(0,0,.12))
cyl("Pink lower frosting",.35,.075,"pink",cake,(0,0,.235))
for i in range(18):
    a=i*2*pi/18; ell("Icing scallop",(.333*cos(a),.333*sin(a),.22),(.057,.057,.047),"frost",cake,16)
top=empty("Offset upper cake tier",cake,(0,0,.285))
cyl("Upper sponge",.235,.20,"cake",top,(0,0,.10))
cyl("Upper frosting",.245,.075,"frost",top,(0,0,.20))
for i in range(9):
    a=i*2*pi/9; ell("Strawberry decoration",(.185*cos(a),.185*sin(a),.252),(.039,.041,.054),"berry",top,16)
flag=empty("Summit flag",top,(.02,0,.30))
cyl("Flag pole",.012,.29,"wood",flag,(0,0,.145))
poly("Summit flag pennant",[(0,.28),(.20,.235),(0,.19)],-.005,"g_delivery",flag)
# Tray and flag targets are calculated from the actual prop transform.
def place_carrier(loc,yaw=0,tilt=0,opening=0,damage=0,flag_on=False):
    carrier.location=loc; carrier.rotation_euler=(tilt,tilt*.35,yaw)
    lid.rotation_euler.x=-opening
    top.location=(.15*damage,.035*damage,.285);top.rotation_euler=(0,-.26*damage,0)
    flag.location=(.02,0,.27); flag.scale=(1,1,.48) if flag_on else (.00001,)*3
    bpy.context.view_layer.update()
def grips():
    return {s:carrier.matrix_world@Vector((s*.54,0,.14)) for s in (-1,1)}
def carry(loc,yaw,tilt=0,opening=0,damage=0,flag_on=False,z=1.14):
    place_carrier(world_local(loc,yaw,(0,-.48,z)),yaw,tilt,opening,damage,flag_on)
    return grips()
def headpoint(a): return a["head"].matrix_world.translation.copy()
def framecam(target,delta,lens):
    target=Vector(target); aim(C,target+Vector(delta),target,lens)
def reset():
    for i,a in enumerate(ACTORS): a["root"].location=(200+i*4,200,0)
    cart.location=(220,0,0); peel.location=(220,0,0)
    carrier.location=(220,0,0)
    bpy.context.view_layer.update()
def direct(f):
    t=(f-1)/FPS; shot=(f-1)//PER; u=((f-1)%PER)/PER; v=ease(u); lt=t-shot*3
    S.frame_set(f); reset(); records=[]; focus={}; stage="street"
    # Each shot has a concrete visual action, a different spatial composition, and an original narrative beat.
    if shot==0: # Hook: slip and catch, box open in mid-action.
        p=(-.75+.38*v,-.06,0); yaw=.15; dip=.20*sin(pi*u); tilt=-.65*sin(pi*u)
        tar=carry(p,yaw,tilt,1.35*ease(u/.23),.65*ease(u/.6),False,1.16-dip)
        records.append(act(B,p,yaw,t,"surprise",lean=.20*sin(pi*u),roll=-.18*sin(pi*u),crouch=dip,look=.04,pitch=.18,targets=tar))
        framecam((p[0],-.28,1.48),(.95-.55*v,-4.7+.55*v,1.05),38)
        focus={"courier":headpoint(B),"cake":carrier.matrix_world@Vector((0,0,.30))}
    elif shot==1: # Bakery handoff.
        stage="bakery"; p=(37.05,-.28,0); q=(38.95,.05,0)
        place_carrier((38,.05,1.10),0,opening=1.5)
        records.append(act(B,p,-.52,t,"happy",lean=.07,look=.18,gesture="reach"))
        records.append(act(MIRA,q,.52,t,"happy",lean=.08,look=-.18,gesture="point"))
        framecam((38,-.1,1.52),(.8-.55*v,-5.8+.35*v,1.05),35)
        focus={"baker":headpoint(MIRA),"courier":headpoint(B),"cake":carrier.matrix_world@Vector((0,0,.28))}
    elif shot==2: # Establish the child's love of mountains.
        stage="party"; p=(76.0,1.65,0)
        records.append(act(KID,p,3.05,t,"happy",look=-.35+.15*sin(3*lt),gesture="point"))
        records.append(act(MOM,(77.20,1.72,0),2.75,t,"happy",look=-.3,gesture="wave"))
        framecam((76.32,2.05,2.35),(2.35-.30*v,-3.8+.20*v,1.1),35)
        focus={"picture":Vector((76,2.98,2.68)),"child":headpoint(KID)}
    elif shot==3: # Close lid and pick up box.
        stage="bakery"; p=(38,-.4,0); yaw=.05
        opening=1.5*(1-ease((u-.1)/.45)); rise=.13*ease((u-.5)/.5)
        tar=carry(p,yaw,0,opening,0,False,1.02+rise)
        if u<.65:
            lid_grip=lid.matrix_world@Vector((.30,-.30,.03))
            tar[1]=tar[1].lerp(lid_grip,1-ease((u-.48)/.17))
        records.append(act(B,p,yaw,t,"focus",lean=.10*(1-v),pitch=.19,targets=tar))
        records.append(act(MIRA,(39.2,.2,0),.2,t,"happy",gesture="wave"))
        framecam((38,-.45,1.48),(-1.10+.30*v,-4.7+.2*v,1.3),40)
        focus={"courier":headpoint(B),"box":carrier.matrix_world.translation}
    elif shot==4: # Distance-driven walk, tracking the courier through a rich street.
        d=2.55*u; p=(-4.5+d,.10,0); yaw=pi/2
        tar=carry(p,yaw,0,0)
        records.append(act(B,p,yaw,t,"happy",walk=1,distance=d,lean=.075,look=-.42,pitch=.04,targets=tar))
        records.append(act(MOM,(-1.05-.85*u,1.42,0),-pi/2,t,"neutral",walk=1,distance=.85*u,look=.10))
        framecam((p[0]+.35,.02,1.50),(2.0-.55*v,-5.0+.35*v,.95),36)
        focus={"courier":headpoint(B),"box":carrier.matrix_world.translation}
    elif shot==5: # Trolley rolls across his path, object-led wide shot.
        p=(-1.90+.60*v,.10,0); yaw=pi/2
        cart.location=(.55-1.80*u,-.45,0);cart.rotation_euler.z=pi
        tar=carry(p,yaw,0,0)
        records.append(act(B,p,yaw,t,"surprise",walk=.65,distance=.6*v,lean=-.10,look=.18,targets=tar))
        records.append(act(MOM,(.95-.38*v,1.35,0),-.50,t,"surprise",gesture="reach",lean=.12))
        framecam((-.52,-.05,1.30),(2.5-.55*v,-5.8+.4*v,1.65),34)
        focus={"courier":headpoint(B),"trolley":cart.matrix_world.translation+Vector((0,0,.6))}
    elif shot==6: # Low insert: shoe approaches the peel, body begins to lose balance.
        peel.location=(2.0,-.10,.035)
        p=(1.28+.67*u,-.10,0); yaw=pi/2
        tar=carry(p,yaw,-.12*v,0)
        records.append(act(B,p,yaw,t,"worry",walk=.85,distance=.67*u,lean=.16*v,crouch=.075*v,targets=tar))
        framecam((1.97,-.10,.30),(1.22-.22*v,-2.25+.2*v,.62),42)
        focus={"peel":Vector((2,-.1,.06))}
    elif shot==7: # Counterpose/catch, hand contacts remain linked to the box.
        p=(2.06+.29*v,-.08,0);yaw=.24
        tilt=-.68*sin(pi*u); dip=.22*sin(pi*u)
        tar=carry(p,yaw,tilt,1.2*ease(u/.36),ease((u-.18)/.65),False,1.14-dip)
        records.append(act(B,p,yaw,t,"surprise",lean=.20*sin(pi*u),roll=-.23*sin(pi*u),crouch=dip,look=-.08,pitch=.18,targets=tar))
        framecam((p[0],-.25,1.43),(.55-.4*v,-4.6+.35*v,.9),38)
        focus={"courier":headpoint(B),"box":carrier.matrix_world.translation}
    elif shot==8: # Under the shelter, inspection.
        p=(5.96,-.03,0)
        place_carrier((6,.71,.79),0,opening=1.5*ease(u/.65),damage=1)
        records.append(act(B,p,3.05,t,"worry",lean=.16,pitch=.29,look=-.34,gesture="reach"))
        framecam((6,.38,1.37),(2.25-.45*v,-3.75+.35*v,1.4),36)
        focus={"courier":headpoint(B),"box":carrier.matrix_world.translation+Vector((0,0,.23))}
    elif shot==9: # Readable cake insert. Tilted tier, icing, texture and strawberries.
        place_carrier((6,.71,.79),0,opening=1.5,damage=1)
        framecam((6,.70,1.10),(1.10-.32*v,-1.72+.12*v,1.06),48)
        focus={"damaged_cake":top.matrix_world.translation+Vector((0,0,.10))}
    elif shot==10: # Turn damage into a summit, with the hand following the topper.
        p=(6.0,-.06,0);yaw=3.05
        place_carrier((6,.60,.79),0,opening=1.5,damage=1,flag_on=True)
        flag.location=(.02,0,.27+.18*(1-ease(u/.65)))
        bpy.context.view_layer.update()
        target=flag.matrix_world@Vector((0,0,.16))
        records.append(act(B,p,yaw,t,"focus",lean=.15,crouch=.17,pitch=.24,look=-.24,targets={1:target}))
        framecam((6,.30,1.38),(2.15-.25*v,-3.55+.2*v,1.35),38)
        focus={"courier":headpoint(B),"flag":flag.matrix_world.translation}
    elif shot==11: # Child and mother wait, visible group acting.
        stage="party"
        records.append(act(KID,(75.25,-.45,0),.18,t,"worry",look=.30*sin(2*lt),gesture="gasp"))
        records.append(act(MOM,(76.68,-.27,0),-.18,t,"happy",lean=.06,gesture="point",look=-.25))
        framecam((76,-.15,1.50),(-.75+.4*v,-5.45+.35*v,1.1),35)
        focus={"child":headpoint(KID),"parent":headpoint(MOM)}
    elif shot==12: # Arrival. Walk slows in the party room.
        stage="party";d=1.45*u;p=(73.55+d,-.70,0);yaw=pi/2
        tar=carry(p,yaw,0,0,1,True)
        records.append(act(B,p,yaw,t,"worry",walk=1,distance=d,lean=.04,look=-.40,targets=tar))
        records.append(act(KID,(76.58,-.45,0),-.50,t,"happy",gesture="wave"))
        framecam((75.1,-.25,1.49),(.7-.35*v,-5.8+.4*v,1.12),34)
        focus={"courier":headpoint(B),"child":headpoint(KID),"box":carrier.matrix_world.translation}
    elif shot==13: # Open at the table. Reactions from three differentiated characters.
        stage="party"; place_carrier((76,.28,.92),0,opening=1.5*ease(u/.65),damage=1,flag_on=True)
        records.append(act(B,(74.9,-.42,0),-.35,t,"worry",gesture="reach",pitch=.18))
        records.append(act(KID,(77.0,-.43,0),.40,t,"surprise",gesture="gasp",pitch=.15))
        records.append(act(MOM,(77.62,.62,0),.28,t,"surprise",gesture="gasp"))
        framecam((76.10,.04,1.42),(.12-.25*v,-6.5+.5*v,1.55),32)
        focus={"cake":top.matrix_world.translation,"courier":headpoint(B),"child":headpoint(KID)}
    elif shot==14: # The child's delighted "mountain" reaction with the cake in the foreground.
        stage="party";place_carrier((76,.28,.92),0,opening=1.5,damage=1,flag_on=True)
        records.append(act(KID,(76.75,.02,0),.30,t,"laugh",gesture="cheer",crouch=.035*sin(5*lt)**2,look=-.12))
        framecam((76.38,.05,1.42),(.65-.15*v,-3.50+.22*v,1.02),38)
        focus={"child":headpoint(KID),"cake":top.matrix_world.translation}
    else: # Payoff: joyful celebration, warm light, shared gesture.
        stage="party";place_carrier((76,.28,.92),0,opening=1.5,damage=1,flag_on=True)
        records.append(act(B,(74.88,-.38,0),-.20,t,"laugh",gesture="clap",look=.10))
        records.append(act(KID,(76.88,-.40,0),.22,t,"laugh",gesture="cheer",crouch=.025*sin(6*lt)**2))
        records.append(act(MOM,(77.70,.58,0),.23,t,"happy",gesture="clap",look=-.13))
        framecam((76.15,.10,1.57),(-.25+.45*v,-6.8-.35*v,1.7),32)
        focus={"courier":headpoint(B),"child":headpoint(KID),"cake":top.matrix_world.translation}
    mood_light(stage)
    bpy.context.view_layer.update()
    projected={name:list(world_to_camera_view(S,C,Vector(p))) for name,p in focus.items()}
    contacts=[e for r in records for e in r["contact"]]
    return dict(frame=f,shot=shot+1,stage=stage,focus=projected,contacts=contacts,
        max_ik_clamp=max((r["max_clamp"] for r in records),default=0),
        camera=list(C.location),rotation=list(C.rotation_euler.to_quaternion()),lens=C.data.lens,
        foot_samples=records[0]["feet"] if records else [])
# Proof first: actual frames, full pose coverage, not an artist approval.
if A.task=="episode-proof":
    data=[]
    for f in range(1,N+1):
        r=direct(f); data.append(r)
        if f in PROOF_FRAMES: render(OUT/f"proof_{f:04d}.png",W,H,16)
    (OUT/"motion.json").write_text(json.dumps(data,indent=2))
else:
    assert 1<=A.start<=A.end<=N
    data=[]
    for f in range(A.start,A.end+1):
        r=direct(f); data.append(r)
        render(OUT/f"{f:04d}.png",W,H,8)
    (OUT/"motion.json").write_text(json.dumps(data,indent=2))
