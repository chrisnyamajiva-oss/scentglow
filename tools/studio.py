import bpy,bmesh,sys,math,random,time,os
import numpy as np
from mathutils import Vector
pi=math.pi
def hx(h,a=1):
    c=[int(h[i:i+2],16)/255 for i in(1,3,5)]
    return tuple(x/12.92 if x<=.04045 else((x+.055)/1.055)**2.4 for x in c)+(a,)
S=None
def reset():
    global S
    bpy.ops.wm.read_factory_settings(use_empty=True); S=bpy.context.scene
def mat(name,col,rough=.35,metal=0,trans=0,ior=1.45,coat=0,sheen=0,aniso=0,sub=0,spec=.5,bump=0):
    m=bpy.data.materials.new(name)
    m.use_nodes=True
    n=m.node_tree.nodes; b=next(x for x in n if x.type=='BSDF_PRINCIPLED')
    def s(k,v):
        if k in b.inputs:b.inputs[k].default_value=v
    s('Base Color',hx(col));s('Roughness',rough);s('Metallic',metal);s('Transmission Weight',trans);s('IOR',ior)
    s('Coat Weight',coat);s('Coat Roughness',.04);s('Sheen Weight',sheen);s('Specular IOR Level',spec);s('Anisotropic',aniso)
    if sub: s('Subsurface Weight',sub);s('Subsurface Radius',(.08,.03,.02));s('Subsurface Scale',1)
    if bump:
        t=n.new('ShaderNodeTexNoise');t.inputs['Scale'].default_value=60;t.inputs['Detail'].default_value=6
        u=n.new('ShaderNodeBump');u.inputs['Strength'].default_value=bump;u.inputs['Distance'].default_value=.02
        m.node_tree.links.new(t.outputs[0],u.inputs['Height']);m.node_tree.links.new(u.outputs[0],b.inputs['Normal'])
    return m
def obj(v,f,m,sharp=40,name='o'):
    me=bpy.data.meshes.new(name);me.from_pydata([tuple(map(float,p)) for p in v],[],f);me.update()
    bm=bmesh.new();bm.from_mesh(me);bmesh.ops.recalc_face_normals(bm,faces=bm.faces);bm.to_mesh(me);bm.free()
    for p in me.polygons:p.use_smooth=True
    me.set_sharp_from_angle(angle=math.radians(sharp))
    if m:me.materials.append(m)
    o=bpy.data.objects.new(name,me);S.collection.objects.link(o);return o
def rings(R,m,cap0=True,cap1=True,**k):
    n=len(R[0]);v=[p for r in R for p in r]
    f=[(i*n+j,i*n+(j+1)%n,(i+1)*n+(j+1)%n,(i+1)*n+j) for i in range(len(R)-1) for j in range(n)]
    if cap0:f.append(tuple(range(n))[::-1])
    if cap1:f.append(tuple((len(R)-1)*n+j for j in range(n)))
    return obj(v,f,m,**k)
def rnd(P,seg=7):
    "polyline with optional corner radius (x,z,rad)"
    out=[]
    for i,p in enumerate(P):
        r=p[2] if len(p)>2 else 0
        if not r or i in(0,len(P)-1):out.append((p[0],p[1]));continue
        a,b,c=(np.array(q[:2],float) for q in(P[i-1],p,P[i+1]))
        u=(a-b)/np.linalg.norm(a-b);w=(c-b)/np.linalg.norm(c-b)
        r=min(r,np.linalg.norm(a-b)*.49,np.linalg.norm(c-b)*.49)
        for t in np.linspace(0,1,seg):out.append(tuple((1-t)**2*(b+u*r)+2*t*(1-t)*b+t*t*(b+w*r)))
    return out
def lathe(P,m,n=96,at=(0,0,0),**k):
    R=[[(max(r,1e-4)*math.cos(2*pi*j/n)+at[0],max(r,1e-4)*math.sin(2*pi*j/n)+at[1],z+at[2]) for j in range(n)] for r,z in rnd(P)]
    return rings(R,m,**k)
def sq(P,hw,hd,m,e=7,n=160,at=(0,0,0),**k):
    "P: (inset,z,rad); super-ellipse section"
    R=[]
    for ins,z in rnd(P):
        r=[]
        for j in range(n):
            t=2*pi*j/n;c,s=math.cos(t),math.sin(t);q=(abs(c)**e+abs(s)**e)**(-1/e)
            r.append((c*q*max(hw-ins,1e-3)+at[0],s*q*max(hd-ins,1e-3)+at[1],z+at[2]))
        R.append(r)
    return rings(R,m,**k)
def cyl(r,z0,z1,m,b=.02,at=(0,0,0)):return lathe([(0,z0),(r,z0,b),(r,z1,b),(0,z1)],m,at=at)
FT={}
def text(s,size,z,m,R=0,y=0,font='bodoni',track=1.0,x=0,off=.003):
    if font not in FT or FT[font] not in list(bpy.data.fonts):FT[font]=bpy.data.fonts.load(os.path.join(os.path.dirname(os.path.abspath(__file__)),f'{font}.ttf'))
    c=bpy.data.curves.new('t','FONT');c.body=s;c.font=FT[font];c.size=size;c.align_x='CENTER';c.align_y='CENTER';c.space_character=track
    o=bpy.data.objects.new('t',c);S.collection.objects.link(o);bpy.context.view_layer.update()
    me=bpy.data.meshes.new_from_object(o.evaluated_get(bpy.context.evaluated_depsgraph_get()));bpy.data.objects.remove(o)
    bm=bmesh.new();bm.from_mesh(me)
    if R:
        xs=[v.co.x for v in bm.verts];st=R*.06
        for q in np.arange(min(xs),max(xs),st):bmesh.ops.bisect_plane(bm,geom=bm.verts[:]+bm.edges[:]+bm.faces[:],plane_co=(q,0,0),plane_no=(1,0,0))
    for v in bm.verts:
        X,Y=v.co.x+x,v.co.y
        v.co=((R+off)*math.sin(X/R),-(R+off)*math.cos(X/R),z+Y) if R else (X,-y-off,z+Y)
    bm.to_mesh(me);bm.free();me.materials.clear();me.materials.append(m)
    o=bpy.data.objects.new('t',me);S.collection.objects.link(o);return o
def group(before,loc=(0,0,0),rot=(0,0,0),sc=1):
    e=bpy.data.objects.new('g',None);S.collection.objects.link(e)
    for o in list(S.objects):
        if o not in before and o is not e and o.parent is None:o.parent=e
    e.location=loc;e.rotation_euler=[math.radians(a) for a in rot];e.scale=(sc,)*3;return e
def satin(col,seed=1,w=14,flat=1.0,amp=.17,back=2.0,rough=.35,centre=(0,0),wide=1.0):
    rs=np.random.RandomState(seed);nx,ny=520,620
    X=np.linspace(-w/2,w/2,nx);V=np.linspace(-4.5,9,ny);x,v=np.meshgrid(X,V)
    ph=rs.rand(12)*6.28
    wx=x+.55*np.sin(v*.75+ph[0])+.25*np.sin(v*1.6+x*.6+ph[1]);wv=v+.4*np.sin(x*.8+ph[2])
    rg=lambda t:(1-np.abs(np.sin(t)))**1.6
    h=np.zeros_like(x)
    for a,f,t,i in((1,.95,.35,3),(.7,1.5,-.45,4),(.42,2.5,.7,5),(.2,4.1,-.2,6)):
        env=.55+.45*np.sin(.7*x*math.sin(i)+.6*v+ph[i])
        h+=a*env*rg(f*(wx*math.cos(t)+wv*math.sin(t))+ph[i])
    h+=.06*np.sin(7*wx+2*wv+ph[8])*np.sin(1.3*wv+ph[9])
    d=np.hypot((x-centre[0])/wide,(v-centre[1]));k=np.clip((d-flat*.72)/(flat*1.1),0,1);k=k*k*(3-2*k)
    h*=.22+.78*np.clip((v+.4)/1.6,0,1)
    h=h*amp*k*(1+.9*np.clip((v-back)/2,0,1))
    r=1.6;s=v-back;a=np.clip(s/r,0,pi/2*.93)
    y=np.where(s<0,v,back+r*np.sin(a));z=np.where(s<0,0,r-r*np.cos(a));ex=np.clip(s-r*pi/2*.93,0,None)
    ca,sa=np.cos(a),np.sin(a);y=y+ex*ca;z=z+ex*sa
    y=y-h*sa;z=z+h*ca
    P=np.stack([x,y,z],-1).reshape(-1,3)
    f=[(j*nx+i,j*nx+i+1,(j+1)*nx+i+1,(j+1)*nx+i) for j in range(ny-1) for i in range(nx-1)]
    m=mat('satin',col,rough=rough,metal=.62,spec=.35,aniso=.5)
    return obj(P,f,m,sharp=180,name='satin')
def area(loc,to,sx,sy,p,col=(1,1,1)):
    l=bpy.data.lights.new('a','AREA');l.shape='RECTANGLE';l.size=sx;l.size_y=sy;l.energy=p;l.color=col
    o=bpy.data.objects.new('a',l);S.collection.objects.link(o);o.location=loc
    o.rotation_euler=(Vector(to)-Vector(loc)).to_track_quat('-Z','Y').to_euler();return o
def lights(k=1,H=1):
    w=bpy.data.worlds.new('w');S.world=w;w.use_nodes=True
    b=next(x for x in w.node_tree.nodes if x.type=='BACKGROUND');b.inputs[0].default_value=(1,.86,.84,1);b.inputs[1].default_value=.13*k
    area((-3.6,-2.2,3.4),(0,0,.6),1.6,3.6,230*k,(1,.95,.9))
    area((3.8,-.6,2.4),(0,0,.7),.7,3.6,150*k,(1,.9,.9))
    area((.6,1.6,5),(0,.4,0),3,1.4,150*k)
    area((0,-6,3.4),(0,0,.6),3,1.4,60*k)
def cam(target,dist,el=10,az=0,lens=85,fs=5.6,focus=None):
    c=bpy.data.cameras.new('c');c.lens=lens;c.sensor_fit='VERTICAL';c.sensor_height=30;o=bpy.data.objects.new('c',c);S.collection.objects.link(o)
    e,a=math.radians(el),math.radians(az);t=Vector(target)
    o.location=t+Vector((math.sin(a)*math.cos(e),-math.cos(a)*math.cos(e),math.sin(e)))*dist
    o.rotation_euler=(t-o.location).to_track_quat('-Z','Y').to_euler();S.camera=o
    c.dof.use_dof=True;c.dof.focus_distance=focus or dist-.25;c.dof.aperture_fstop=fs/10;return o
# ---------- materials
def gold():return mat('gold','#e7b56a',.16,1)
def glass(c='#ffffff',r=.0):return mat('glass',c,r,trans=1,ior=1.47)
def ink(c='#ffffff',r=.5):return mat('ink',c,r)
WINE='#4a0212'
# ---------- products (front is -y, base z=0)
def lipstick(col,full=True):
    lac=mat('lac',WINE,.12,coat=1);g=gold();b=mat('bul',col,.36,spec=.45,sub=.05)
    cyl(.2,0,.62,lac,.02);lathe([(0,.62),(.204,.62,.008),(.204,.68,.008),(0,.68)],g);cyl(.165,.68,1.0,g,.015)
    n=96;P=rnd([(.0,.9),(.135,.9),(.135,1.42,.05),(.115,1.55,.08),(.05,1.6,.04),(0,1.6)],9);R=[]
    for r,z in P:
        ring=[]
        for j in range(n):
            t=2*pi*j/n;x,y=max(r,1e-4)*math.cos(t),max(r,1e-4)*math.sin(t)
            k=max(0,min(1,(z-1.2)/.4));ring.append((x,y,z+k*(-.95*x+.25*y)))
        R.append(ring)
    rings(R,b,sharp=60)
    text('S&G',.095,.34,mat('foil','#f3cf8e',.45,.6),R=.2)
def lipcap():
    lac=mat('lac',WINE,.12,coat=1);cyl(.206,0,.98,lac,.03);lathe([(0,0),(.21,0,.008),(.21,.05,.008),(0,.05)],gold())
def bloom():
    g=gold();sq([(.62,0),(.0,0,.05),(0,1.16,.09),(.62,1.16)],.62,.27,glass('#fff4f4'))
    sq([(.5,.09),(0,.09,.04),(0,.98,.02),(.5,.98)],.54,.2,mat('juice','#ff7f93',.02,trans=.8,ior=1.34))
    cyl(.17,1.15,1.28,g,.012)
    sq([(.3,1.29),(0,1.29,.03),(0,1.74,.05),(.3,1.74)],.27,.2,mat('cap',WINE,.1,coat=1))
    sq([(.3,0),(0,0),(0,.7),(.3,.7)],.4,.004,mat('lab','#fdf0ea',.5),e=30,at=(0,-.274,.2))
    text('Bloom',.27,.66,ink('#6b0015',.35),y=.28);text('Scent and Glow',.07,.42,ink('#6b0015',.35),y=.28);text('eau de parfum',.055,.3,ink('#6b0015',.35),y=.28,font='hanken')
def dropper():
    a=mat('amber','#c8641a',.02,trans=1,ior=1.47)
    lathe([(0,0),(.32,0,.05),(.32,.82,.13),(.13,.98,.03),(.13,1.05),(0,1.05)],a)
    lathe([(0,.05),(.27,.05,.04),(.27,.7,.02),(0,.7)],mat('oil','#f08a2c',0,trans=1,ior=1.35))
    g=gold();cyl(.165,1.0,1.24,g,.015);lathe([(0,1.24),(.105,1.24),(.112,1.42,.05),(.098,1.62,.1),(.0,1.64)],mat('rub','#f7e9e4',.45))
    lathe([(.322,.18),(.3225,.18),(.3225,.66),(.322,.66)],mat('lab','#fbefe9',.5),cap0=False,cap1=False)
    k=ink('#5a0012');text('C',.24,.5,k,R=.323,);text('Vitamin C serum',.062,.33,k,R=.323,font='hanken');text('Scent and Glow',.055,.25,k,R=.323)
def jar(r,h,body,lid,name,tc='#5a0012',inner=None):
    lathe([(0,0),(r,0,.07),(r,h,.05),(r*.9,h),(0,h)],body)
    lathe([(0,h+.012),(r*1.01,h+.012,.02),(r*1.01,h+.3*r+.12,.04),(0,h+.3*r+.12)],lid)
    k=ink(tc);text(name,.15*r/.6,h*.58,k,R=r);text('Scent and Glow',.068*r/.6,h*.3,k,R=r,font='bodoni')
def curl():jar(.68,.66,mat('tub','#e98a9c',.32,coat=.4),gold(),'Curl butter')
def cream():jar(.56,.4,mat('por','#fdf1ec',.18,coat=1,sub=.1),mat('lid','#b8001d',.12,coat=1),'Daily glow')
def found(col):
    sq([(.4,0),(0,0,.05),(0,1.02,.08),(.4,1.02)],.36,.2,glass())
    sq([(.3,.07),(0,.07,.03),(0,.94,.03),(.3,.94)],.315,.16,mat('fl',col,.22,sub=.05))
    cyl(.13,1.0,1.09,gold(),.01);sq([(.2,1.1),(0,1.1,.03),(0,1.62,.04),(.2,1.62)],.2,.18,mat('cap',WINE,.1,coat=1))
    k=ink('#fff6ef');text('Skin tint',.135,.6,k,y=.2,off=.004);text('Scent and Glow',.056,.45,k,y=.2,off=.004)
def pump(z,m,g):
    cyl(.17,z,z+.17,g,.015);cyl(.05,z+.17,z+.36,g,.005);cyl(.13,z+.34,z+.47,m,.03)
    b=set(S.objects);sq([(.05,0),(0,0,.02),(0,.5,.02),(.05,.5)],.055,.045,m,e=4,n=48);group(b,(.13,0,z+.42),(0,-92,0))
def shampoo():
    b=mat('sh','#7d0018',.16,coat=1);g=gold();lathe([(0,0),(.36,0,.06),(.36,1.42,.16),(.16,1.56,.03),(0,1.56)],b);pump(1.55,b,g)
    k=mat('i','#f6d9b4',.3,.4);text('Moisture',.17,.95,k,R=.36);text('shampoo',.17,.79,k,R=.36);text('Scent and Glow',.065,.42,k,R=.36)
def wrap(o,hw=.44,hd=.25,e=2.6):
    bm=bmesh.new();bm.from_mesh(o.data)
    for q in np.arange(-.4,.4,.02):bmesh.ops.bisect_plane(bm,geom=bm.verts[:]+bm.edges[:]+bm.faces[:],plane_co=(q,0,0),plane_no=(1,0,0))
    for v in bm.verts:v.co.y=-hd*(1-abs(v.co.x/hw)**e)**(1/e)-.004
    bm.to_mesh(o.data);bm.free()
def lotion():
    b=mat('lo','#ecc79a',.2,.45,coat=1);w=mat('p',WINE,.12,coat=1);sq([(.4,0),(0,0,.08),(0,1.2,.22),(.22,1.36,.04),(.4,1.36)],.44,.25,b,e=2.6);pump(1.35,w,gold())
    k=ink('#5a0012');wrap(text('Shimmer',.18,.8,k));wrap(text('body lotion',.075,.64,k,font='hanken'));wrap(text('Scent and Glow',.065,.36,k))
def mist():
    lathe([(0,0),(.27,0,.05),(.27,1.3,.1),(.14,1.4),(0,1.4)],glass('#fff3e6'))
    lathe([(0,.06),(.225,.06,.03),(.225,1.18,.02),(0,1.18)],mat('ju','#ff8a2a',.02,trans=.7,ior=1.34))
    cyl(.17,1.38,1.46,gold(),.01);lathe([(0,1.47),(.225,1.47,.02),(.225,1.92,.05),(0,1.92)],mat('c','#fdf1ec',.2,coat=1))
    k=ink('#fffaf4');text('Citrus',.2,.78,k,R=.27);text('body mist',.08,.62,k,R=.27,font='hanken');text('Scent and Glow',.055,.4,k,R=.27)
def blush(col):
    l=mat('lac',WINE,.1,coat=1);g=gold();r=.62
    lathe([(0,0),(r,0,.04),(r,.13,.03),(r*.9,.13),(0,.13)],l);lathe([(r*.8,.128),(r*.86,.128),(r*.86,.142),(r*.8,.142)],g,cap0=False,cap1=False)
    lathe([(0,.12),(r*.8,.12),(r*.8,.139,.01),(0,.146)],mat('pow',col,.85,sheen=.4,bump=.12))
    b=set(S.objects);lathe([(0,0),(r,0,.03),(r,.09,.03),(0,.09)],l);lathe([(0,-.002),(r*.86,-.002),(r*.86,-.006),(0,-.006)],mat('mir','#f4f1f1',.02,1));lathe([(r*.86,-.001),(r*.9,-.001),(r*.9,-.01),(r*.86,-.01)],g,cap0=False,cap1=False)
    for o in S.objects:
        if o not in b:
            for v in o.data.vertices:v.co.y-=r
    group(b,(0,r,.16),(-108,0,0))
    cyl(.05,-.12,.12,g,.01).matrix_world=__import__('mathutils').Matrix.Translation((0,r+.01,.13))@__import__('mathutils').Matrix.Rotation(pi/2,4,'Y')
def wash():
    n=128;w=mat('tu','#f6c3c9',.3,coat=.5);R=[]
    for t in np.linspace(0,1,40):
        z=.34+t*1.5;a=.33+.07*t;d=.33*(1-t**1.7)+.012;R.append([(a*math.cos(2*pi*j/n),d*math.sin(2*pi*j/n),z) for j in range(n)])
    rings(R,w);sq([(.2,1.83),(0,1.83,.005),(0,2.0,.005),(.2,2.0)],.4,.016,w,e=20)
    cyl(.335,0,.35,mat('c','#b8001d',.12,coat=1),.03)
    k=ink('#6b0015')
    def on(s,sz,z,f='bodoni'):
        t=(z-.34)/1.5;o=text(s,sz,z,k,font=f)
        for v in o.data.vertices:
            t=(v.co.z-.34)/1.5;a=.33+.07*t;d=.33*(1-t**1.7)+.012;v.co.y=-d*math.sqrt(max(0,1-(v.co.x/a)**2))-.006
    on('Gentle',.17,1.3);on('gel cleanser',.075,1.15,'hanken');on('Scent and Glow',.062,.72)
def mascara():
    l=mat('lac',WINE,.1,coat=1);g=gold();cyl(.15,0,1.15,l,.03);cyl(.105,1.15,1.3,g,.01)
    o=text('Big lash',.15,0,g);bm=bmesh.new();bm.from_mesh(o.data)
    for q in np.arange(-.1,.1,.012):bmesh.ops.bisect_plane(bm,geom=bm.verts[:]+bm.edges[:]+bm.faces[:],plane_co=(0,0,q),plane_no=(0,0,1))
    bm.to_mesh(o.data);bm.free()
    for v in o.data.vertices:
        a,b=v.co.x,v.co.z;v.co=(.153*math.sin(-b/.15),-.153*math.cos(b/.15),a+.58)
    b=set(S.objects);cyl(.15,0,.95,l,.03);lathe([(0,.95),(.152,.95,.005),(.152,1.0,.005),(0,1.0)],g);cyl(.022,1.0,1.45,g,.002)
    bk=mat('br','#0b0506',.5);cyl(.018,1.45,2.02,bk,.004);random.seed(2);v=[];f=[]
    for i in range(2600):
        z=1.47+.53*i/2600;a=i*2.39996;r=.1*math.sin(pi*min(1,.18+.75*(z-1.45)/.57))+.012;q=.0035;c,s=math.cos(a),math.sin(a);k=len(v)
        v+=[(-s*q,c*q,z),(s*q,-c*q,z),(0,0,z+q*1.6),(c*r,s*r,z+random.uniform(-.006,.006))];f+=[(k,k+1,k+3),(k+1,k+2,k+3),(k+2,k,k+3)]
    obj(v,f,bk);return group(b,(.42,-.05,.0),(0,0,0))
# ---------- scenes
def put(fn,*a,loc=(0,0,0),rot=(0,0,0),sc=1):
    b=set(S.objects);fn(*a);return group(b,loc,rot,sc)
LIP=['#c40022','#d1005c','#8f2f1c','#4f1d14','#e8541e'];FND=['#c58a56','#a0622f','#74401f','#40200f'];BL=['#f2674a','#ea4668','#8d1240']
RED,PINK,WN,CHAMP='#b00018','#f0a3b0','#5a0012','#efd0b8'
def single(col,H,W,fn,*a,seed=1,rot=-14,el=11,fill=.6,k=1,flat=1.0):
    satin(col,seed,flat=flat);(fn is blush and area((-2.5,-2.5,1.5),(.15,.6,.75),1.9,1.7,34,(1,.78,.76)));put(fn,*a,rot=(0,0,rot));lights(k)
    fh=max(H/fill,W/.62*1.25);cam((0,0,H*.5),fh*85/30,el)
def sc_lip(i):
    satin(RED if i!=4 else PINK,3,flat=1.0);put(lipstick,LIP[i],loc=(-.2,0,0),rot=(0,0,-4))
    put(lipcap,loc=(.05,-.42,.206),rot=(0,90,18));lights(1);cam((.12,0,.78),2.6*85/30,13)
def sc_masc():
    satin(PINK,5,flat=1.1);b=set(S.objects);g=mascara();group(b,(-.28,0,0),(0,0,0));lights(1);cam((-.02,0,1.0),2.95*85/30,9)
def sc_row():
    satin('#4a0010',8,flat=1.5,amp=.13,wide=2.4,w=16)
    W=6.2;sp=W*.1816
    for n,i in enumerate([1,0,2,3,4]):put(lipstick,LIP[i],loc=((n-2)*sp,0,0),rot=(0,0,-(n-2)*3),sc=1.25)
    lights(1.15);cam((0,0,1.0),W/2*85/30*1.35,7,lens=85*1.35,fs=8)
def group_shot(dx=0):
    put(bloom,loc=(dx+.1,.35,0),rot=(0,0,-12),sc=1.15)
    put(lipstick,LIP[0],loc=(dx-.82,-.2,0),rot=(0,0,-4));put(lipcap,loc=(dx-.95,-.78,.206),rot=(0,90,12),sc=1)
    put(dropper,loc=(dx+1.08,.05,0),rot=(0,0,-14),sc=1.0);put(cream,loc=(dx+.5,-.62,0),rot=(0,0,-6),sc=.8)
def sc_hero():
    satin('#a80017',11,w=18,flat=1.25,amp=.2,centre=(1.75,0),wide=1.25,back=1.7);group_shot(1.75);lights(1.05)
    for o in S.objects:
        if o.type=='LIGHT':o.location.x+=1.2
    cam((.35,0,1.0),3.3*85/30,10,fs=8)
def sc_phone():
    satin('#a80017',11,w=14,flat=1.3,amp=.2,back=1.7,wide=1.2);group_shot(0);lights(1.05);cam((.1,0,1.8),5.4*85/30,9,fs=8)
P=(720,900)
J={'hero':(sc_hero,(),(1800,990)),'hero-phone':(sc_phone,(),(860,1720)),'row':(sc_row,(),(1700,850))}
for i in range(5):J['lip'+(f'-{i}' if i else '')]=(sc_lip,(i,),P)
s=lambda *a,**k:(lambda:single(*a,**k))
J['bloom']=(s(PINK,1.74,1.24,bloom,seed=4),(),P)
J['serum']=(s(CHAMP,1.6,.66,dropper,seed=6),(),P)
J['curl']=(s(WN,1.0,1.38,curl,seed=7,rot=-8,k=1.25),(),P)
J['cream']=(s(PINK,.72,1.14,cream,seed=9,rot=-6),(),P)
for i in range(4):J['found'+(f'-{i}' if i else '')]=(s(RED,1.62,.75,found,FND[i],seed=12),(),P)
J['shampoo']=(s(PINK,2.02,.8,shampoo,seed=13,rot=-6),(),P)
J['mist']=(s(RED,1.92,.6,mist,seed=14,rot=-6),(),P)
for i in range(3):J['blush'+(f'-{i}' if i else '')]=(s(CHAMP,1.2,1.3,blush,BL[i],seed=15,rot=-18,el=24),(),P)
J['wash']=(s(WN,2.0,.8,wash,seed=16,rot=-6,k=1.25),(),P)
J['mascara']=(sc_masc,(),P)
J['lotion']=(s(RED,1.82,.9,lotion,seed=17,rot=-8),(),P)

def g_lips(dx):
    for i,(x,y,r) in {1:(-.95,.1,6),0:(-.3,.5,0),4:(.38,.15,-6),2:(1.05,.45,-10)}.items():put(lipstick,LIP[i],loc=(dx+x,y,0),rot=(0,0,r),sc=1.2)
    put(lipcap,loc=(dx-.45,-.55,.25),rot=(0,90,14),sc=1.2);put(blush,BL[1],loc=(dx+.86,-.6,0),rot=(0,0,-20),sc=.62)
def g_skin(dx):
    put(wash,loc=(dx-.62,.35,0),rot=(0,0,6),sc=1.08);put(dropper,loc=(dx+.86,.15,0),rot=(0,0,-12),sc=1.22);put(cream,loc=(dx+.12,-.55,0),rot=(0,0,-4),sc=.95)
def g_hair(dx):
    put(shampoo,loc=(dx-.5,.3,0),rot=(0,0,4),sc=1.12);put(curl,loc=(dx+.48,-.35,0),rot=(0,0,-8),sc=1.0)
def wide(g,col,seed,k=1):
    satin(col,seed,w=18,flat=1.25,amp=.2,centre=(1.75,0),wide=1.25,back=1.7);g(1.75);lights(k)
    for o in S.objects:
        if o.type=='LIGHT':o.location.x+=1.2
    cam((.35,0,1.0),3.3*85/30,10,fs=8)
def tall(g,col,seed,k=1):
    satin(col,seed,w=14,flat=1.3,amp=.2,back=1.7,wide=1.2);g(0);lights(k);cam((.08,0,1.8),5.4*85/30,9,fs=8)
for n,g,col,seed,k in(('lips',g_lips,PINK,21,1),('skin',g_skin,CHAMP,22,1),('hair',g_hair,WN,23,1.3)):
    J['s-'+n]=(wide,(g,col,seed,k),(1800,990));J['s-'+n+'-phone']=(tall,(g,col,seed,k),(860,1720))
def g_hair_p(dx):
    put(shampoo,loc=(dx-.56,.3,0),rot=(0,0,4),sc=.96);put(curl,loc=(dx+.5,-.4,0),rot=(0,0,-8),sc=.86)
J['s-hair-phone']=(tall,(g_hair_p,WN,23,1.3),(860,1720))

# ---------- close-ups, petals, shopping bag
def close(tgt,dist,el=14,az=16,fs=3.2):return lambda:cam(tgt,dist*85/30,el,az,fs=fs)
def petal(loc,rot,sc,m,seed):
    rs=np.random.RandomState(seed);nu,nv=14,18;v=[];c1,c2=rs.uniform(.25,.6),rs.uniform(-.3,.3)
    for i in range(nu):
        for j in range(nv):
            a=j/(nv-1)*2-1;t=i/(nu-1);w=math.sin(pi*min(.98,t*.82+.1))**.75*.5;x=a*w;y=t-.5
            v.append((x,y+.06*abs(a)*t,c1*(x*x*1.6+y*y)+c2*x*y+.03*math.sin(6*a+c1*9)*t))
    f=[(i*nv+j,i*nv+j+1,(i+1)*nv+j+1,(i+1)*nv+j) for i in range(nu-1) for j in range(nv-1)]
    o=obj(v,f,m,sharp=180);o.location=loc;o.rotation_euler=rot;o.scale=(sc,)*3
    d=o.modifiers.new('s','SOLIDIFY');d.thickness=.008;return o
def petals(cx,seed=3,n=34,spread=1.9,avoid=()):
    rs=np.random.RandomState(seed);ms=[mat('pet',c,.42,sub=.2,sheen=.5) for c in('#c4082c','#a80020','#e0305a')];k=0;done=0
    while done<n and k<900:
        k+=1;x,y=cx+rs.normal(0,spread),rs.uniform(-1.5,1.0)
        if any(math.hypot(x-a,y-b)<r for a,b,r in avoid):continue
        petal((x,y,.05+rs.uniform(0,.04)),(rs.uniform(-.3,.3)+(pi if rs.rand()<.3 else 0),rs.uniform(-.3,.3),rs.uniform(0,6.28)),rs.uniform(.2,.34),ms[done%3],k);done+=1
def sc_scent():
    satin(PINK,31,w=18,flat=1.6,amp=.2,centre=(0,0),wide=1.7,back=1.8)
    put(bloom,loc=(-1.05,.2,0),rot=(0,0,10),sc=1.2);put(mist,loc=(1.15,.2,0),rot=(0,0,-8),sc=1.0)
    petals(0,avoid=((-1.05,.2,.85),(1.15,.2,.4)));lights(1.05);cam((0,0,1.0),3.35*85/30,11,fs=8)
def carrier():
    w,d,h=.72,.34,1.75;m=mat('bagp','#8a0018',.45,coat=.15);g=gold()
    sq([(0,0),(0,h)],w,d,m,e=40,n=320,cap1=False);sq([(.02,h-.05),(.02,h-.049)],w,d,mat('in','#3a0009',.7),e=40,n=320)
    foil=mat('foil','#f3cf8e',.35,.8);text('Scent',.36,1.08,foil,y=d,off=.006);text('and Glow',.27,.76,foil,y=d,off=.006)
    for yy in(-d+.03,d-.03):
        c=bpy.data.curves.new('h','CURVE');c.dimensions='3D';c.bevel_depth=.022;c.bevel_resolution=4;sp=c.splines.new('BEZIER');sp.bezier_points.add(2)
        for p,(x,z) in zip(sp.bezier_points,((-.3,h-.04),(0,h+.52),(.3,h-.04))):p.co=(x,yy,z);p.handle_left_type=p.handle_right_type='AUTO'
        o=bpy.data.objects.new('h',c);S.collection.objects.link(o);c.materials.append(g)
def sc_bag():
    satin(PINK,33,flat=1.5,wide=1.3);put(carrier,loc=(-.12,.35,0),rot=(0,0,-14),sc=1.05);put(lipstick,LIP[0],loc=(.98,-.35,0),rot=(0,0,-6),sc=.8);put(cream,loc=(-.72,-.62,0),rot=(0,0,8),sc=.62)
    petals(0,seed=8,n=9,spread=1.0,avoid=((-.12,.35,.95),(.98,-.35,.3),(-.72,-.62,.5)));lights(1.05);cam((.08,0,1.12),3.3*85/30,10,fs=8)
J['scent']=(sc_scent,(),(1800,1000));J['bag']=(sc_bag,(),(900,1080))
_cam=cam
CU={'bloom':((0,-.2,.78),1.35,14,-22),'serum':((0,0,1.02),1.15,16,20),'curl':((0,-.2,.5),1.5,24,-20),'cream':((0,-.2,.34),1.25,24,20),'found':((0,0,1.0),1.15,14,-22),'shampoo':((0,0,1.45),1.35,13,22),'mist':((0,0,1.25),1.25,13,-20),'blush':((0,-.1,.2),.98,34,-20),'wash':((0,0,1.0),1.3,13,22),'lotion':((0,0,1.3),1.35,13,-20),'lip':((-.2,0,1.12),1.05,15,-24),'mascara':((.02,0,1.4),1.2,12,14)}
def near(f,a,k):
    def go_():
        global cam
        t,d,el,az=CU[k];cam=lambda *x,**y:_cam(t,d*85/30,el,az,fs=4)
        try:f(*a)
        finally:cam=_cam
    return go_
for k in list(J):
    b=k.split('-')[0]
    if b in CU:J['c-'+k]=(near(J[k][0],J[k][1],b),(),P)
# ---------- naturals and candles
GRN,OCH,TER='#0f3d22','#d98a1f','#b5431c'
def pod(col='#7a6a2c',L=.62,R=.33):
    m=mat('pod',col,.85,sheen=.15,bump=.3);P=[(R*math.sin(t)**.8*(1+.04*math.sin(9*t)),L*(1-math.cos(t))) for t in np.linspace(0.001,pi-.001,40)]
    o=lathe(P,m,sharp=180)
    for v in o.data.vertices:
        a=math.atan2(v.co.y,v.co.x);k=1+.035*math.cos(5*a);v.co.x*=k;v.co.y*=k
    lathe([(0,2*L-.02),(.035,2*L-.02),(.028,2*L+.2,.02),(0,2*L+.22)],mat('stem','#5a3d22',.8),n=24)
def fruit(r=.13,col='#c9b93a'):
    m=mat('fr',col,.5,sub=.15,bump=.06);lathe([(r*math.sin(t),r*(1-math.cos(t))*1.05) for t in np.linspace(.001,pi-.001,28)],m,n=48,sharp=180)
    lathe([(0,2*r*1.05-.012),(.02,2*r*1.05-.012),(.016,2*r*1.05+.035),(0,2*r*1.05+.035)],mat('stem','#5a3d22',.8),n=16)
def leaf(loc,rot,L=.5,W=.2,m=None,bend=.25):
    nu,nv=26,11;v=[]
    for i in range(nu):
        t=i/(nu-1);w=W*.5*math.sin(pi*t**.8)**.9+.004
        for j in range(nv):
            a=j/(nv-1)*2-1;v.append((a*w,t*L,bend*L*math.sin(pi*t*.8)*.6+.35*abs(a)*w+.01*math.cos(t*40)*abs(a)*W))
    f=[(i*nv+j,i*nv+j+1,(i+1)*nv+j+1,(i+1)*nv+j) for i in range(nu-1) for j in range(nv-1)]
    o=obj(v,f,m,sharp=180);o.location=loc;o.rotation_euler=[math.radians(q) for q in rot];d=o.modifiers.new('s','SOLIDIFY');d.thickness=.006;return o
def leafm():return mat('leaf','#2f7a36',.42,coat=.25,sheen=.2)
def sprig(n=9,L=1.1,lf=.34,w=.14,seed=1,col=None):
    rs=np.random.RandomState(seed);m=mat('leaf',col or '#3f8a3e',.45,coat=.2);g=mat('stk','#5c6a2c',.6)
    c=bpy.data.curves.new('s','CURVE');c.dimensions='3D';c.bevel_depth=.012;sp=c.splines.new('POLY');sp.points.add(19)
    for i,p in enumerate(sp.points):t=i/19;p.co=(.12*math.sin(t*2.2),t*L,.05+.06*math.sin(t*3),1)
    o=bpy.data.objects.new('s',c);S.collection.objects.link(o);c.materials.append(g)
    for i in range(n):
        t=.12+.85*i/(n-1)
        for sd in(-1,1):
            k=1-.5*t;leaf((.12*math.sin(t*2.2),t*L,.05+.06*math.sin(t*3)),(rs.uniform(5,28),rs.uniform(-15,15),-sd*rs.uniform(42,68)),lf*k,w*k,m,rs.uniform(.1,.4))
    leaf((.12*math.sin(2.2),L,.06),(12,0,-8),lf*.5,w*.5,m)
def loofah(L=1.7,R=.33,seed=1,n=1500):
    "a dried luffa: a web of fine fibres over a slightly bent, ribbed tube with three seed channels at the ends"
    rs=np.random.RandomState(seed);cs=[]
    for col,share in(('#e2bf7c',.55),('#cfa35a',.3),('#f0d9a6',.15)):
        c=bpy.data.curves.new('f','CURVE');c.dimensions='3D';c.bevel_depth=.0052;c.bevel_resolution=1;c.materials.append(mat('fib',col,.6,sub=.1));cs.append((c,share))
    def rad(t,a):
        e=min(1,min(t,1-t)*7+.42);return R*(e**.6)*(.86+.16*math.sin(pi*t))*(1+.05*math.cos(9*a))
    def pt(t,a,d):
        r=rad(t,a)*d;return (r*math.cos(a)+.10*math.sin(pi*t)-.05,r*math.sin(a),t*L,1)
    def add(P):
        c=cs[rs.choice(3,p=[.55,.3,.15])][0];s=c.splines.new('POLY');s.points.add(len(P)-1)
        w=rs.uniform(.6,1.7)
        for p,q in zip(s.points,P):p.co=q;p.radius=w
    for i in range(n):
        k=rs.rand();d=1-abs(rs.normal(0,.09));a=rs.uniform(0,2*pi);t=rs.uniform(0,1);N=rs.randint(9,18)
        da,dt=((rs.normal(0,.012),rs.choice([-1,1])*rs.uniform(.016,.03)) if k<.42 else (rs.choice([-1,1])*rs.uniform(.07,.13),rs.normal(0,.004)) if k<.8 else (rs.choice([-1,1])*.07,rs.choice([-1,1])*.014))
        P=[]
        for j in range(N):
            if 0<=t<=1:P.append(pt(t,a,d+.02*math.sin(j*1.7+i)))
            a+=da+rs.normal(0,.03);t+=dt+rs.normal(0,.003)
        if len(P)>2:add(P)
    for z in(0.0,1.0):                                   # end web: rings round three channels, and spokes
        for q in range(3):
            A=q*2*pi/3+.5;cx,cy=.42*math.cos(A),.42*math.sin(A)
            for rr in np.linspace(.26,.4,7):
                rd=rad(z,0);add([((cx+rr*math.cos(b)*(1+.06*math.sin(3*b+rr*30)))*rd-.05,(cy+rr*math.sin(b))*rd,z*L+rs.normal(0,.008),1) for b in np.linspace(0,2*pi,26)])
        for q in range(110):
            b=rs.uniform(0,2*pi);rd=rad(z,0);r1,r2=rs.uniform(.75,1),rs.uniform(.6,1);b2=b+rs.uniform(-.6,.6)
            add([(rd*(r1+(r2-r1)*u)*math.cos(b+(b2-b)*u)-.05,rd*(r1+(r2-r1)*u)*math.sin(b+(b2-b)*u),z*L+rs.normal(0,.01),1) for u in np.linspace(0,1,6)])
    for c,_ in cs:o=bpy.data.objects.new('f',c);S.collection.objects.link(o)
    core=mat('core','#a9793a',.9);lathe([(0,.05*L),(R*.5,.05*L,.05),(R*.74,.3*L,.3),(R*.74,.7*L,.3),(R*.5,.95*L,.05),(0,.95*L)],core).location.x=.03
def cord(z=1.7):
    c=bpy.data.curves.new('h','CURVE');c.dimensions='3D';c.bevel_depth=.022;sp=c.splines.new('BEZIER');sp.bezier_points.add(3)
    for p,q in zip(sp.bezier_points,((-.05,0,z-.15),(-.2,-.02,z+.28),(.04,0,z+.5),(.0,0,z-.15))):p.co=q;p.handle_left_type=p.handle_right_type='AUTO'
    o=bpy.data.objects.new('h',c);S.collection.objects.link(o);c.materials.append(mat('cord','#b8001d',.8,sheen=.5))
def tag():
    sq([(0,0,.004),(0,.016,.004)],.26,.17,mat('tag','#fdf0ea',.6),e=30);k=ink('#6b0015')
    for t,s,y in(('Loofah',.13,.03),('Scent and Glow',.05,-.075)):
        o=text(t,s,0,k)
        for v in o.data.vertices:v.co=(v.co.x,v.co.z+y,.019)
def loof():
    b=set(S.objects);loofah();cord();group(b)
    b=set(S.objects);tag();group(b,(.30,-.40,.62),(78,0,10))
def oil(name,sub,col,glassc='#ffffff'):
    lathe([(0,0),(.3,0,.05),(.3,1.02,.1),(.13,1.16,.03),(.13,1.24),(0,1.24)],glass(glassc));lathe([(0,.06),(.255,.06,.03),(.255,.94,.04),(0,.94)],mat('ju',col,.08,trans=.12,ior=1.36))
    cyl(.165,1.2,1.62,mat('wood','#8a4f26',.5,bump=.15),.03);cyl(.168,1.2,1.25,gold(),.006)
    lathe([(.303,.2),(.3035,.2),(.3035,.78),(.303,.78)],mat('lab','#fdf0ea',.5),cap0=False,cap1=False)
    k=ink('#12351d');text(name,.145,.6,k,R=.3035);text(sub,.06,.45,k,R=.3035,font='hanken');text('Scent and Glow',.052,.31,k,R=.3035)
def mafura():jar(.66,.62,mat('tub','#d98a1f',.3,coat=.5),mat('wood','#8a4f26',.5,bump=.15),'Mafura butter',tc='#23040a')
def soap():
    m=mat('soap','#b3ae7e',.62,sub=.3,bump=.12);sq([(.05,0,.02),(0,.05,.05),(0,.27,.05),(.06,.32,.03),(.2,.32)],.56,.36,m,e=5)
    rs=np.random.RandomState(4);d=mat('fleck','#33502a',.7)
    for i in range(70):
        x,y=rs.uniform(-.48,.48),rs.uniform(-.3,.3);o=leaf((x,y,.317),(0,0,rs.uniform(0,360)),rs.uniform(.02,.05),.012,d,0)
    k=ink('#2c4420')
    for t,s,y in(('Zumbani',.21,.05),('Scent and Glow',.075,-.13)):
        o=text(t,s,0,k)
        for v in o.data.vertices:v.co=(v.co.x,v.co.z+y,.3225)
def soaps():
    put(soap,loc=(.05,.12,0),rot=(0,0,8));b=set(S.objects);soap();group(b,(-.02,-.1,.325),(0,0,-10))
def candle(n1,n2,col,wax='#f8e8cf'):
    g=mat('ves',col,.1,coat=1);r=.46;h=.98
    lathe([(0,0),(r,0,.06),(r,h,.02),(r-.045,h,.02),(r-.045,.7),(0,.7)],g)
    lathe([(0,.69),(r-.047,.69),(r-.047,.79,.01),(.1,.775),(0,.77)],mat('wax',wax,.35,sub=.6))
    cyl(.011,.76,.9,mat('wick','#1a0f0a',.9),.003)
    f=mat('fl','#ffb347',.5);b=next(x for x in f.node_tree.nodes if x.type=='BSDF_PRINCIPLED');b.inputs['Emission Color'].default_value=(1,.5,.13,1);b.inputs['Emission Strength'].default_value=14
    lathe([(0,.86),(.022,.88,.015),(.033,.94,.03),(.015,1.03,.03),(0,1.09)],f,n=32,sharp=180)
    l=bpy.data.lights.new('p','POINT');l.energy=9;l.color=(1,.6,.25);l.shadow_soft_size=.05;o=bpy.data.objects.new('p',l);S.collection.objects.link(o);o.location=(0,0,1.2)
    lathe([(r+.003,.16),(r+.0035,.16),(r+.0035,.62),(r+.003,.62)],mat('lab','#fdf0ea',.5),cap0=False,cap1=False)
    k=ink('#23040a');R=r+.0035;z=.46 if n2 else .43
    text(n1,.15 if len(n1)<9 else .128,z+(.02 if n2 else 0),k,R=R)
    if n2:text(n2,.128,.345,k,R=R)
    text('Scent and Glow',.05,.235,k,R=R)
CN=[('Zumbani','','#1c6b3a'),('Nyanga','pine','#0f4552'),('Wild honey','','#c9761a'),('Resurrection','bush','#9c3114')]
def lone(col,H,W,fn,*a,seed=1,rot=-10,el=12,fill=.6,k=1,flat=1.0,extra=None):
    satin(col,seed,flat=flat)
    if extra:extra()
    put(fn,*a,rot=(0,0,rot));lights(k);cam((0,0,H*.5),max(H/fill,W/.62*1.25)*85/30,el)
def x_bao():put(pod,loc=(.52,.12,.0),rot=(0,9,20),sc=.62);leaf((-.55,-.25,.02),(6,0,35),.5,.2,leafm());leaf((-.35,-.42,.02),(8,0,80),.42,.17,leafm())
def x_mar():
    for x,y,s in((.5,-.12,1),(.72,.18,1.1),(.47,.3,.95),(-.52,-.2,1.05)):put(fruit,loc=(x,y,0),sc=s,rot=(0,20*x,60*x))
    leaf((.5,-.4,.02),(8,0,-60),.45,.18,leafm())
def x_maf():leaf((-.7,-.5,.02),(8,0,-75),.5,.2,leafm());leaf((-.62,-.62,.02),(8,0,-38),.4,.17,leafm())
def x_zum():put(sprig,8,1.0,.3,.12,3,loc=(.35,-.55,.0),rot=(0,0,62));put(sprig,8,1.0,.3,.12,5,loc=(-.5,-.1,.0),rot=(0,0,-18))
def x_can(i):
    if i==0:put(sprig,7,.9,.3,.12,3,loc=(.1,-.62,0),rot=(0,0,-72))
    elif i==1:
        m=mat('ndl','#1f5b3a',.5);rs=np.random.RandomState(2)
        for q in range(60):leaf((.35+.5*q/60,-.5+.25*q/60,.03),(rs.uniform(0,40),0,-60+rs.choice([-1,1])*rs.uniform(20,60)),rs.uniform(.25,.36),.014,m,.1)
    elif i==2:
        w=mat('hc','#e39a1e',.3,sub=.3,coat=.4)
        for a in range(4):
            for b in range(3):
                if (a,b) in((0,2),(3,0)):continue
                x=.4+a*.118+(b%2)*.059;y=-.52+b*.102;lathe([(.052,0),(.066,0),(.066,.13),(.052,.13),(.052,0.02),(0,.02)],w,n=6,at=(x,y,0),sharp=20)
    else:put(sprig,11,.95,.17,.09,7,'#6f7b34',loc=(.15,-.6,0),rot=(0,0,-70))
def sc_can(i):
    a=CN[i];lone((PINK,CHAMP,WN,GRN)[i],1.16,.95,candle,*a,seed=41+i,rot=-4,el=19,fill=.56,k=(.8,.8,1.05,1.0)[i],extra=lambda:x_can(i))
def sc_loof():
    satin(TER,51,flat=1.1);b=set(S.objects);loof();group(b,(-.12,0,0),(0,0,-6));put(loofah,.34,.34,9,520,loc=(.62,-.45,.31),rot=(72,0,24),sc=.9)
    x_=leafm();leaf((-.55,-.5,.02),(8,0,60),.45,.22,x_);lights(1);cam((.1,0,.98),2.85*85/30,12)
J['loofah']=(sc_loof,(),(900,1080))
J['baobab']=(lambda:lone(GRN,1.62,.95,oil,'Baobab','seed oil','#ffa81c',seed=42,extra=x_bao,k=1.25),(),P)
J['marula']=(lambda:lone(TER,1.62,.95,oil,'Marula','kernel oil','#ffd257',seed=43,extra=x_mar),(),P)
J['mafura']=(lambda:lone(GRN,1.0,1.36,mafura,seed=44,rot=-6,extra=x_maf,k=1.25),(),P)
J['soap']=(lambda:lone(CHAMP,.75,1.2,soaps,seed=45,rot=-8,el=32,extra=x_zum),(),P)
for i in range(4):J[f'candle-{i}']=(sc_can,(i,),P)
def g_nat(dx):
    put(loof,loc=(dx-.95,.3,0),rot=(0,0,-2),sc=.95);put(oil,'Baobab','seed oil','#ffa81c',loc=(dx-.1,.12,0),rot=(0,0,-4),sc=1.0);put(oil,'Marula','kernel oil','#ffd257',loc=(dx+.62,.42,0),rot=(0,0,-10),sc=.95)
    put(soaps,loc=(dx-.42,-.8,0),rot=(0,0,0),sc=.56);put(mafura,loc=(dx+.72,-.42,0),rot=(0,0,-10),sc=.62);put(pod,loc=(dx+1.2,.35,0),rot=(0,6,30),sc=.68)
    for x,y in((.12,-.72),(.3,-.86)):put(fruit,loc=(dx+x,y,0),sc=.8)
    m=leafm()
    for x,y,r in((-1.25,-.45,70),(-1.0,-.62,20),(1.1,-.7,-70),(1.25,-.45,-30)):leaf((dx+x,y,.02),(8,0,r),.45,.19,m)
def sc_nat():
    satin(OCH,53,w=18,flat=1.8,amp=.18,centre=(0,0),wide=1.8,back=1.8)
    put(loof,loc=(-1.75,.35,0),rot=(0,0,0),sc=.95);put(oil,'Baobab','seed oil','#ffa81c',loc=(-.85,.1,0),rot=(0,0,4));put(pod,loc=(-.36,.42,0),rot=(0,5,10),sc=.78);put(oil,'Marula','kernel oil','#ffd257',loc=(.12,.2,0),rot=(0,0,-2))
    for x,y in((.28,-.5),(.02,-.56),(.5,-.36)):put(fruit,loc=(x,y,0),sc=.95)
    put(mafura,loc=(1.02,.1,0),rot=(0,0,-6),sc=.82);put(soaps,loc=(1.95,.0,0),rot=(0,0,-8),sc=.78);put(sprig,8,1.0,.3,.12,3,loc=(1.5,-.75,0),rot=(0,0,-64))
    m=leafm()
    for x,y,r in((-1.2,-.5,60),(-1.35,-.35,20),(.75,-.6,-80)):leaf((x,y,.02),(8,0,r),.45,.19,m)
    lights(1.05);cam((.08,0,.85),3.0*85/30,13,fs=8)
def sc_glow():
    satin('#5a0f10',55,w=18,flat=1.7,amp=.16,centre=(0,0),wide=1.9,back=1.8)
    for q in range(4):put(candle,*CN[q],loc=((q-1.5)*1.22,.1,0),rot=(0,0,-(q-1.5)*3),sc=1.08)
    lights(.5);cam((0,0,.72),2.7*85/30,15,fs=8)
J['nat']=(sc_nat,(),(1800,1000));J['glow']=(sc_glow,(),(1800,900))
def sc_nat_p():
    tall(g_nat,GRN,57,1.25);cam((.06,0,2.05),6.15*85/30,9,fs=8)
J['s-nat']=(wide,(g_nat,GRN,57,1.25),(1800,990));J['s-nat-phone']=(sc_nat_p,(),(860,1720))
CU.update({'loofah':((-.1,-.3,1.2),1.15,12,18),'baobab':((0,0,.72),1.2,14,-20),'marula':((0,0,.72),1.2,14,20),'mafura':((0,-.2,.45),1.45,24,20),'soap':((0,-.15,.42),1.15,34,-22),'candle':((0,0,.66),1.45,24,10)})
for k in('loofah','baobab','marula','mafura','soap',*[f'candle-{i}' for i in range(4)]):J['c-'+k]=(near(J[k][0],J[k][1],k.split('-')[0]),(),P)
def go(n,scale,smp,out):
    reset();f,a,(w,h)=J[n];t=time.time();f(*a)
    S.render.engine='CYCLES';c=S.cycles;c.device='CPU';c.samples=smp;c.use_adaptive_sampling=True;c.adaptive_threshold=.03;c.use_denoising=True;c.denoiser='OPENIMAGEDENOISE'
    c.max_bounces=10;c.transmission_bounces=10;c.diffuse_bounces=2;c.glossy_bounces=4;c.caustics_reflective=False;c.caustics_refractive=True;c.blur_glossy=1;c.sample_clamp_indirect=4
    r=S.render;r.resolution_x=w;r.resolution_y=h;r.resolution_percentage=scale;r.image_settings.file_format='PNG';r.filepath=f'{out}/{n}.png'
    S.view_settings.view_transform='Khronos PBR Neutral'
    bpy.ops.render.render(write_still=True);print('DONE',n,round(time.time()-t,1),flush=True)
if __name__=='__main__':
    out,scale,smp=sys.argv[1],int(sys.argv[2]),int(sys.argv[3]);os.makedirs(out,exist_ok=True)
    for n in sys.argv[4:] or J:
        try:go(n,scale,smp,out)
        except Exception as e:
            import traceback;traceback.print_exc()
