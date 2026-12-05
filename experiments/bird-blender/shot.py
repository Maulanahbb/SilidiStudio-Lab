"""Bird print handoff, 216 deterministic frames. Run with blender -b -P shot.py."""
import bpy, math, os
from mathutils import Vector
from pathlib import Path
from math import sin,cos,pi
D=Path(__file__).resolve().parent
b=bpy; b.ops.wm.read_factory_settings(use_empty=True)
s=b.context.scene; s.render.engine='CYCLES'; s.cycles.samples=8; s.cycles.use_denoising=False
s.cycles.max_bounces=3
s.render.resolution_x=540;s.render.resolution_y=960;s.render.resolution_percentage=100
s.render.fps=30;s.frame_end=216;s.render.image_settings.file_format='PNG'
s.world=b.data.worlds.new('Daylight');s.world.color=(.36,.40,.47)
def v(*a): return Vector(a)
def mat(n,h):
 m=b.data.materials.new(n);m.diffuse_color=tuple(int(h[i:i+2],16)/255 for i in (0,2,4))+(1,);return m
ink=mat('ink','16121a');paper=mat('warm paper','f6edcd');white=mat('porcelain','f8f5ed');gold=mat('ochre','aa5728');teal=mat('petrol','205454');hair=mat('umber','312422'); brick=mat('terracotta','854938');cream=mat('limestone','c6bda2');glass=mat('window','284859');wood=mat('walnut','513322'); steel=mat('iron','323438'); amber=mat('brass','ce983d')
def obj(o,n,m,parent):
 o.name=n;o.data.materials.append(m);o.parent=parent;return o
def box(n,p,dim,m,parent=None):
 b.ops.mesh.primitive_cube_add(size=1);o=obj(b.context.object,n,m,parent);o.location=p;o.dimensions=dim;return o
def ell(n,p,scale,m,parent=None):
 b.ops.mesh.primitive_uv_sphere_add(segments=20,ring_count=12);o=obj(b.context.object,n,m,parent);o.location=p;o.scale=scale
 for f in o.data.polygons:f.use_smooth=True
 return o
def root(n,p):
 o=b.data.objects.new(n,None);s.collection.objects.link(o);o.location=p;return o
def tube(n,a,c,r,m,parent=None):
 b.ops.mesh.primitive_cylinder_add(vertices=12,radius=r,depth=1);o=obj(b.context.object,n,m,parent);orient(o,Vector(a),Vector(c));return o
def orient(o,a,c):
 d=c-a;o.location=(a+c)*.5;o.rotation_euler=d.to_track_quat('Z','Y').to_euler();o.scale.z=max(.001,d.length)
def label(n,p,size,m):
 t=b.data.curves.new(n,'FONT');t.body=n;t.align_x='CENTER';t.size=size;t.extrude=.003
 o=b.data.objects.new(n,t);s.collection.objects.link(o);o.location=p;o.rotation_euler.x=pi/2;t.materials.append(m)
box('sidewalk',(0,0,-.09),(20,8,.16),cream)
for j in range(-4,5):
 x=j*2.9
 box('brick frontage',(x,2.1,2.2),(2.89,.4,4.4),brick)
 box('showroom',(x,1.86,1.32),(2.62,.09,2.21),glass)
 for a in [-1.26,-.44,.42,1.26]: box('mullion',(x+a,1.78,1.39),(.04,.11,2.15),cream)
 for z in [.35,1.98,2.43,3.05]:box('cornice',(x,1.75,z),(2.9,.18,.06),cream)
 for a in [-.75,.75]:box('upper sash',(x+a,1.84,3.70),(.93,.09,1.02),glass)
 box('shop sign',(x,1.78,2.72),(2.83,.12,.46),teal)
 label('FIELD & FEATHER' if j==0 else 'MARKET STREET',(x,1.70,2.66),.215,paper)
box('counter',(0,.37,.84),(2.65,.72,.13),wood)
for x in [-1.12,1.12]:box('leg',(x,.47,.40),(.14,.44,.8),wood)
actors=[]
for idx,x in enumerate([-.65,.68]):
 sign=1 if idx==0 else -1; shirt=[gold,teal][idx]; body=root('seller' if idx==0 else 'clerk',(x,0,0));body.rotation_euler.z=sign*.31
 ell('tailored jacket',(0,0,1.03),(.235,.155,.36),shirt,body)
 for k in [-1,1]:
  tube('trouser',(k*.086,0,.81),(k*.14,.02,.17),.046,ink,body);ell('shoe',(k*.14,-.065,.105),(.075,.14,.060),ink,body)
 for z in [1.03,1.13,1.23]:ell('button',(0,-.151,z),(.017,.012,.017),amber,body)
 head=root('head',(0,0,1.61));head.parent=body
 ell('face',(0,0,0),(.255,.226,.27),white,head)
 ell('hair',(-.015,.028,.164),(.254,.221,.139),hair,head)
 ell('side part',(-.17,-.142,.15),(.094,.065,.085),hair,head)
 eyes=[]; brows=[]
 for k in [-1,1]:
  eyes.append(ell('eye',(k*.090,-.211,.020),(.025,.016,.034),ink,head))
  brows.append(tube('brow',(k*.09-.037,-.213,.076),(k*.09+.037,-.213,.084),.010,ink,head))
  if idx:
   b.ops.mesh.primitive_torus_add(major_radius=.075,minor_radius=.007,major_segments=24,minor_segments=8)
   o=obj(b.context.object,'spectacles',ink,head);o.location=(k*.089,-.219,.023);o.rotation_euler.x=pi/2
 if idx:tube('bridge',(-.017,-.222,.032),(.017,-.222,.032),.006,ink,head)
 mouth=ell('mouth',(0,-.214,-.082),(.041,.01,.012),ink,head)
 shoulder=v(x+sign*.17,-.055,1.23)
 arms=[tube('sleeve',shoulder,shoulder+v(0,0,-.2),.052,shirt),tube('forearm',shoulder,shoulder+v(0,0,-.2),.032,ink)]
 wrist=ell('hand',shoulder,(.062,.045,.064),ink)
 fingers=[ell('gripping fingertip',shoulder,(.036,.022,.017),ink) for _ in range(3)]
 tube('relaxed arm',(-sign*.17,0,1.22),(-sign*.23,-.03,.89),.037,ink,body)
 actors.append((sign,head,eyes,brows,mouth,shoulder,arms,wrist,fingers))
card=root('print',(0,-.30,1.21));box('mount',(0,0,0),(.56,.018,.43),paper,card)
photo=b.data.materials.new('kingfisher photograph');photo.use_nodes=True
im=photo.node_tree.nodes.new('ShaderNodeTexImage');im.image=b.data.images.load(str(D/'print.jpg'));photo.node_tree.links.new(im.outputs['Color'],photo.node_tree.nodes.get('Principled BSDF').inputs['Base Color'])
for y in [-.012,.012]:
 b.ops.mesh.primitive_plane_add(size=1);o=obj(b.context.object,'photograph',photo,card);o.location=(0,y,.009);o.rotation_euler.x=pi/2;o.scale=(.52,.375,1)
def light(p,power,size):
 b.ops.object.light_add(type='AREA',location=p);o=b.context.object;o.data.energy=power;o.data.shape='DISK';o.data.size=size;o.rotation_euler=(v(0,0,1)-o.location).to_track_quat('-Z','Y').to_euler()
light((-3,-4,5),430,3);light((2,1,4),260,2)
b.ops.object.camera_add();cam=b.context.object;s.camera=cam
def ease(t,a,c):
 u=min(1,max(0,(t-a)/(c-a)));return u*u*(3-2*u)
def lerp(a,c,u):return a+(c-a)*u
def update(scene):
 t=(scene.frame_current-1)/30; shared=ease(t,.16,.77);passed=ease(t,.86,1.54);turn=ease(t,1.57,3.18);lift=ease(t,5.17,6.86)
 center=v(-.29+.31*shared+.18*passed,-.335,1.18+.11*passed+.29*lift)
 angle=-.14+.14*shared+pi*turn;card.location=center;card.rotation_euler.z=angle
 for j,(sg,head,eyes,brows,mouth,sh,arms,wrist,fingers) in enumerate(actors):
  side=-sg;edge=center+v(side*.275*cos(angle),side*.275*sin(angle),-.055)
  # Clerk grips lower centre; the same paper coordinate drives all fingers during the turn.
  if j:edge=center+v(.075*cos(angle),.075*sin(angle),-.194)
  rest=sh+v(sg*.08,-.08,-.35)
  grip=ease(t,.12,.72) if j else 1-ease(t,.90,1.44)
  hand=rest.lerp(edge,grip);d=hand-sh;perp=v(0,-.35,-1);perp=(perp-d.normalized()*perp.dot(d.normalized())).normalized()
  elbow=(sh+hand)*.5+perp*math.sqrt(max(.003,.37**2-(d.length/2)**2))
  orient(arms[0],sh,elbow);orient(arms[1],elbow,hand);wrist.location=hand
  for k,f in enumerate(fingers):
   f.location=hand+v(.023*sin(angle),-.025*cos(angle),.018*k-.014);f.rotation_euler.z=angle
  head.rotation_euler.z=sg*(.2+.25*ease(t,.1,.8)-.31*lift)
  head.rotation_euler.x=-.12+.26*ease(t,.2,1.2)-.28*lift
  for k,eye in enumerate(eyes):eye.location.x=(2*k-1)*.09+sg*.010;eye.scale.z=.03*(1-.85*max(0,1-abs(t-(2.0+j*.5))/.10))
  mouth.scale.z=.010+.016*ease(t,2.1,3.6) 
 if t<1.46:
  eye=v(-.37+.21*shared,-3.65+.18*shared,1.63);look=v(0,-.07,1.27);lens=39
 elif t<3.30:
  eye=v(1.20-.32*turn,-2.38+.15*turn,1.75);look=v(.28,-.14,1.37);lens=41
 elif t<5.18:
  # Match the screen-space location of the fork after the reverse side turns toward camera.
  eye=center+v(.05,-.94,.05);look=center+v(.067,0,.008);lens=45
 else:
  eye=v(.97-.18*lift,-2.00+.18*lift,1.77);look=v(.44,-.12,1.49+.085*lift);lens=42
 cam.location=eye;cam.rotation_euler=(look-eye).to_track_quat('-Z','Y').to_euler();cam.data.lens=lens;cam.data.sensor_fit='VERTICAL';cam.data.sensor_height=36
s.frame_start=int(os.environ.get('FIRST','1'));s.frame_end=int(os.environ.get('LAST','216'))
b.app.handlers.frame_change_pre.append(update);s.frame_set(s.frame_start)
s.render.filepath=str(Path(os.environ['OUT']).resolve()/'f-')
b.ops.render.render(animation=True)


