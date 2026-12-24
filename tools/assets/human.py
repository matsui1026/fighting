"""MakeHuman base mesh (CC0) -> male/female bodies posed on the Quaternius skeleton (CC0).
python3 human.py <makehuman data dir> <UAL2_Standard.glb> <out dir>"""
import sys, json, struct, numpy as np
MH, UAL, OUT = sys.argv[1:4]
def glb(p):
    b=open(p,'rb').read(); n=struct.unpack('<I',b[12:16])[0]; return json.loads(b[20:20+n]), b[20+n+8:]
j,b=glb(UAL); N=j['nodes']; sk=j['skins'][0]; a=j['accessors'][sk['inverseBindMatrices']]; bv=j['bufferViews'][a['bufferView']]
I=np.frombuffer(b,np.float32,a['count']*16,bv.get('byteOffset',0)+a.get('byteOffset',0)).reshape(-1,4,4).transpose(0,2,1)
names=[N[i]['name'] for i in sk['joints']]; R={n:np.linalg.inv(I[k]) for k,n in enumerate(names)}
V=[];VT=[];F={};g=None
for l in open(MH+'/3dobjs/base.obj'):
    s=l.split()
    if not s: continue
    if s[0]=='v': V.append([float(x) for x in s[1:4]])
    elif s[0]=='g': g=s[1]
    elif s[0]=='f': F.setdefault(g,[]).append([int(x.split('/')[0])-1 for x in s[1:]])
BASE=np.array(V)
def tgt(p,w):
    D=np.zeros_like(BASE)
    for l in open(f'{MH}/targets/{p}.target'):
        if l[0]=='#': continue
        s=l.split()
        if len(s)==4: D[int(s[0])]=[float(x) for x in s[1:]]
    return D*w
def body(sex):
    v=BASE.copy()
    for r,w in (('caucasian',.4),('asian',.4),('african',.2)): v+=tgt(f'macrodetails/{r}-{sex}-young',w)
    m=.62 if sex=='male' else .45
    v+=tgt(f'macrodetails/universal-{sex}-young-maxmuscle-averageweight',m)+tgt(f'macrodetails/universal-{sex}-young-averagemuscle-averageweight',1-m)
    return v
S=json.load(open(MH+'/rigs/default.mhskel')); W=json.load(open(MH+'/rigs/default_weights.mhw'))['weights']
def mp(n):
    s='_l' if n.endswith('.L') else '_r'; k=n.split('.')[0]
    if n in('root','spine05') or k=='pelvis': return 'pelvis'
    if n=='spine04': return 'spine_01'
    if n=='spine03': return 'spine_02'
    if n in('spine02','spine01') or k=='breast': return 'spine_03'
    if k.startswith('neck'): return 'neck_01'
    if k.startswith('clavicle') or k.startswith('shoulder'): return 'clavicle'+s
    if k.startswith('upperarm'): return 'upperarm'+s
    if k.startswith('lowerarm'): return 'lowerarm'+s
    if k.startswith('wrist') or k.startswith('metacarpal'): return 'hand'+s
    if k.startswith('finger'): a,b=k[6:].split('-'); return ('thumb','index','middle','middle','middle')[int(a)-1]+'_0'+b+s
    if k.startswith('upperleg'): return 'thigh'+s
    if k.startswith('lowerleg'): return 'calf'+s
    if k.startswith('foot'): return 'foot'+s
    if k.startswith('toe'): return 'ball'+s
    return 'Head'
KEEP=['pelvis','spine_01','spine_02','spine_03','neck_01','Head']
for s in 'lr': KEEP+=[x+'_'+s for x in('clavicle','upperarm','lowerarm','hand','thumb_01','thumb_02','thumb_03','index_01','index_02','index_03','middle_01','middle_02','middle_03','thigh','calf','foot','ball')]
wt=np.zeros((len(BASE),len(KEEP)))
for n,l in W.items():
    k=KEEP.index(mp(n))
    for i,w in l: wt[i,k]+=w
sm=wt.sum(1,keepdims=True); print('unweighted',int((sm[:,0]==0).sum())); wt=wt/np.maximum(sm,1e-9)
def pose(v):
    J=lambda n,e='head':v[S['joints'][f'{S["bones"][n][e]}'] if S['bones'][n][e] in S['joints'] else S['joints'][f'{n}____{e}']].mean(0)
    P=lambda n:R[n][:3,3]
    mid=lambda a,b:(a+b)/2
    h0=mid(J('upperleg01.L'),J('upperleg01.R')); n0=J('neck01'); H0=mid(P('thigh_l'),P('thigh_r')); N0=P('neck_01')
    sc=np.linalg.norm(N0-H0)/np.linalg.norm(n0-h0); print('scale',sc)
    def frame(d,ref):
        y=d/np.linalg.norm(d); x=np.cross(y,ref); x/=np.linalg.norm(x); return np.stack([x,y,np.cross(x,y)],1)
    def M(p0,p1,q0,q1,r0,r1,stretch=True):
        A=frame(p1-p0,r0); B=frame(q1-q0,r1); k=np.linalg.norm(q1-q0)/np.linalg.norm(p1-p0) if stretch else sc
        L=B@np.diag([sc,k,sc])@A.T; T=np.eye(4); T[:3,:3]=L; T[:3,3]=q0-L@p0; return T
    fz=np.array([0,0,1.]); up=np.array([0,1.,0])
    X={}; T=M(h0,n0,H0,N0,fz,fz)
    for n in KEEP: X[n]=T
    hd=J('head'); tp=hd+np.array([0,1.,0])*.5; T=np.eye(4); T[:3,:3]*=sc*1.0; T[:3,3]=P('Head')-T[:3,:3]@hd; X['Head']=T
    X['neck_01']=M(n0,hd,N0,P('Head'),fz,fz)
    for s,t in(('l','L'),('r','R')):
        sh,el,wr=J(f'upperarm01.{t}'),J(f'lowerarm01.{t}'),J(f'wrist.{t}')
        f1=[J(f'finger{i}-1.{t}') for i in(2,3,4,5)]; back=np.cross(f1[0]-wr,f1[3]-wr)*(1 if s=='l' else -1)
        if back@up<0: back=-back
        # elbow axis: arms hang with elbows back, so use the forward direction as the roll reference
        X['upperarm_'+s]=M(sh,el,P('upperarm_'+s),P('lowerarm_'+s),fz,fz); X['lowerarm_'+s]=M(el,wr,P('lowerarm_'+s),P('hand_'+s),fz,fz)
        X['hand_'+s]=M(wr,f1[1],P('hand_'+s),P('middle_01_'+s),back,up)
        for i,nm in((1,'thumb'),(2,'index'),(3,'middle')):
            for q in(1,2,3):
                p0,p1=J(f'finger{i}-{q}.{t}'),J(f'finger{i}-{q}.{t}','tail'); q0=P(f'{nm}_0{q}_{s}'); q1=P(f'{nm}_0{q+1}_{s}') if q<3 else P(f'{nm}_04_leaf_{s}')
                X[f'{nm}_0{q}_{s}']=M(p0,p1,q0,q1,back,up)
        hp,kn,an=J(f'upperleg01.{t}'),J(f'lowerleg01.{t}'),J(f'foot.{t}'); bl=J(f'toe2-1.{t}'); tt=J(f'toe2-3.{t}','tail')
        X['thigh_'+s]=M(hp,kn,P('thigh_'+s),P('calf_'+s),fz,fz); X['calf_'+s]=M(kn,an,P('calf_'+s),P('foot_'+s),fz,fz)
        T=M(an,bl,P('foot_'+s),P('ball_'+s),up,up); X['foot_'+s]=T; X['ball_'+s]=M(bl,tt,P('ball_'+s),P('ball_'+s)+np.array([0,0,1.])*np.linalg.norm(tt-bl)*sc,up,up)
    v4=np.c_[v,np.ones(len(v))]; out=np.zeros((len(v),3))
    # ring and little fingers keep their own place by following the palm transform at the root
    for k,n in enumerate(KEEP):
        m=wt[:,k]>0; out[m]+=wt[m,k:k+1]*(v4[m]@X[n].T)[:,:3]
    return out
for sex in('male','female'):
    p=pose(body(sex)); np.round(p,5).astype(np.float32).tofile(f'{OUT}/{sex}.pos'); print(sex,p[:13380].min(0),p[:13380].max(0))
wt.astype(np.float32).tofile(f'{OUT}/weights.bin')
def tri(k): return [t for f in F[k] for t in((f[0],f[1],f[2]),(f[0],f[2],f[3])) if len(set(t))==3]
json.dump({'bones':KEEP,'n':len(BASE),'body':F['body'],'tights':F['helper-tights'],'rest':{n:R[n].T.flatten().round(6).tolist() for n in KEEP+['root']}},open(f'{OUT}/human.json','w'))
