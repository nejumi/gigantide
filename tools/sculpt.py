"""Build the real-time reinforcement and creature sculptures.

Local space in this authoring file uses the landmarks of the orthographic
texture sheets. Output is metric with two UVs and a seam weight per vertex.
Run with the same offline Python environment as forge.py.
"""
import numpy as np
from scipy.ndimage import gaussian_filter, map_coordinates
from skimage.measure import marching_cubes
from scipy.spatial.transform import Rotation
import fast_simplification
import struct

class Body:
    def __init__(self,lo,hi,step):
        self.step=step
        self.base=np.array(lo)
        self.d=np.full(np.ceil((np.array(hi)-lo)/step).astype(int),1000,dtype='f')

    def shape(self,p,r,k=8,exp=2,tilt=(0,0,0),cut=False):
        R=Rotation.from_euler('xyz',tilt).as_matrix()
        extent=abs(R)@r+k*1.8+2*self.step
        sl=tuple(slice(max(0,int(a)),max(0,int(b)+1)) for a,b in
                 zip((p-extent-self.base)/self.step,(p+extent-self.base)/self.step))
        sl=tuple(slice(q.start,min(q.stop,n)) for q,n in zip(sl,self.d.shape))
        field=self.d[sl]
        if not field.size:return
        x=[(a*self.step+self.base[i]-p[i]).astype('f') for i,a in
           enumerate(np.ogrid[tuple(slice(s.start,s.stop) for s in sl)])]
        q=[sum(x[i]*R[i,j] for i in range(3))/r[j] for j in range(3)]
        sdf=(sum(u**exp for u in q)**(1/exp)-1)*min(r)
        if cut:field*=-1
        t=np.clip(.5+.5*(sdf-field)/k,0,1)
        field[:]=sdf+(field-sdf)*t-k*t*(1-t)
        if cut:field*=-1

    def arc(self,pts,k=9):
        for a,b in zip(pts,pts[1:]):
            a,b=np.array(a),np.array(b)
            for u in np.linspace(0,1,2+int(np.linalg.norm(b[:3]-a[:3])/max(3,min(a[3],b[3])*.72))):
                x,y,z,r=a*(1-u)+b*u
                self.shape((x,y,z),(r,r,r),k)

    def bake(self,limits,coords,rough):
        x,y,z=np.ogrid[tuple(slice(0,n) for n in self.d.shape)]
        self.d+=rough*(np.sin(.81*x+.31*y+.23*z)+np.sin(.35*x-.81*y+.51*z)+.49*np.sin(.58*x+.23*y-1.31*z))
        v,f,_,_=marching_cubes(self.d,0,allow_degenerate=False)
        normals=np.gradient(gaussian_filter(self.d,.81))
        for count in limits:
            p,t=fast_simplification.simplify(v.astype('d'),f.astype(np.int32),target_count=count,agg=7)
            n=np.array([map_coordinates(a,p.T,order=1,mode='nearest') for a in normals]).T
            n/=np.linalg.norm(n,axis=1)[:,None]+1.e-7
            pt,n,uv,m=coords((p*self.step+self.base).T,n)
            if np.einsum('ij,ij->',np.cross(pt[t[:,0]],pt[t[:,1]]),pt[t[:,2]])<0:t=t[:,::-1]
            a=np.empty(len(p),dtype=[('p','<i2',3),('n','i1',3),('mix','u1'),('uv','<u2',3)])
            a['p']=np.round(pt*10000)
            a['n']=np.round(n*127)
            a['mix']=np.clip(m*255,0,255)
            a['uv']=np.round(np.clip(uv,0,1)*65535)
            output.write(struct.pack('<II',len(a),t.size)+a.tobytes()+t.astype('<u2').tobytes())
            print(len(a),len(t),flush=True)

def helmeted():
    b=Body((-177,-18,641),(177,892,1184),2.8)
    a=b.shape
    # Gesture, waist, load-bearing vest, and the curved back and chest plates.
    a((0,254,798),(92,135,76),25,2,(.15,0,0))
    a((1,390,780),(94,89,64),18,4)
    a((0,222,790),(95,94,79),12,4,(-.12,0,0))
    a((0,211,723),(75,69,18),6,4,(-.16,0,0))
    a((0,198,878),(76,52,18),10,4,(-.27,0,0))
    a((0,289,789),(82,46,82),8,4)
    a((0,366,778),(95,21,73),4,6)
    for j in (-1,0,1):
        a((j*36,321,701),(16,34,23),4,6)
        a((j*36,314,860),(16,32,29),4,6,(-.19,0,0))
    a((0,145,815),(63,57,71),11,4)
    a((0,91,835),(53,64,61),14)
    a((0,66,838),(56,40,69),6)
    a((0,103,882),(46,42,20),5,4)
    a((0,85,781),(26,17,8),3,4)
    for s in (-1,1):
        a((s*51,89,838),(11,27,24),4,4)
        a((s*18,35,911),(11,31,11),4,4,(-.55,0,0))
        a((s*42,147,777),(19,26,41),8)
        a((s*91,380,779),(19,26,37),5,6)
        # Separate shoulders and bent forearms wrap around the weapon.
        hand=943 if s==1 else 1035
        b.arc([(s*73,180,782,47),(s*100,214,808,36),(s*106,266,844,32)],10)
        b.arc([(s*106,266,844,32),(s*84,258,884,31),(s*66,220,hand-42,26),(s*34,202,hand,23)],8)
        a((s*91,183,783),(38,52,53),6,4,(-.48,-s*.24,s*.37))
        a((s*27,189,hand),(29,26,28),5,4)
        for j in range(3):
            a((s*(95-j*6),251-j*11,870+j*(hand-897)/3),(27,19,26),4,2)
        # Cloth folds, knee break and distinct insteps; a staggered firing stance.
        u=792-s*18
        b.arc([(s*56,426,773,53),(s*75,470,788,51),(s*90,545,u+20,44),(s*96,608,u+18,40)],11)
        b.arc([(s*96,606,u+18,40),(s*98,674,u-9,38),(s*112,731,u-30,39),(s*111,791,u-34,27)],7)
        a((s*98,606,u+46),(36,46,19),6,4,(.16,0,-s*.12))
        for j in range(4):
            a((s*(91+j*2),562+j*20,u+8),(42,10,42),4,4,(.12,0,s*.27))
            a((s*(105+j*1),702+j*19,u-23),(41,16,37),7,2,(.38,0,s*.42*np.cos(j)))
        a((s*109,813,u-25),(29,49,35),6,4)
        a((s*114,842,u+1),(32,23,74),6,4,(.07,s*.14,0))
        a((s*114,861,u+1),(32,9,75),3,6,(0,s*.14,0))
    a((102,469,782),(21,39,33),5,4,(.19,0,0))
    # Rifle stock, receiver, barrel, optic, magazine.
    a((13,170,889),(15,17,72),3,4)
    a((13,163,975),(18,23,62),3,6)
    a((13,159,1054),(15,15,47),3,6)
    a((13,163,1123),(7,7,34),2,4)
    a((13,128,986),(13,16,18),3,4)
    a((13,208,994),(13,43,14),3,6,(.19,0,0))
    def uv(p,n):
        x,y,z=p
        side=np.clip((abs(n[:,0])-.34)*1.89,0,1)
        front=(n[:,2]>0)&(z>783)
        shoulder=(abs(x)>75)&(y>137)&(y<231)&(z>774)&(z<850)
        side=np.where(shoulder,np.maximum(side,.9),side)
        side=np.where(z>910,1.,side)
        # Keep the optics on the same island as the helmet mount.
        side=np.where((y<72)&(z>878),0.,side)
        # The views must not blend the sights into the soldier's helmet.
        side=np.where((y<157)&(abs(x)<40)&(z<905),0.,side)
        side=np.where((z<733)&(y<378)&(abs(x)<67),side*.18,side)
        # Store signed projection coverage rather than interpolating across
        # the two islands. A zero weight switches sides at the profile.
        tx=304+np.where((y<60)&(z>870),x*.74,x)
        side=.5+.5*np.where(front,1.-side,side-1.)
        uv=np.stack([tx/1774,z/1774,1-y/887],1)
        return np.stack([x,872-y,786-z],1)*.00212,n*[1,-1,-1],uv,side
    b.bake([8600,2000],uv,.44)

def head(boss):
    b=Body((-376,-24,707),(376,1042,1542),6.45 if boss else 6.1)
    a=b.shape
    eye=410 if boss else 350
    if boss:
        a((0,409,1085),(251,265,304),43)
        a((0,570,1144),(213,171,201),39,4)
        a((0,713,1290),(144,106,155),36,2)
        a((0,777,1387),(88,59,61),26)
        a((0,505,1394),(96,59,96),18,4)
        a((0,455,1437),(74,51,60),20)
        a((0,298,1330),(61,134,86),23)
        a((0,774,973),(211,279,163),43,2,(-.18,0,0))
        for s in [-1,1]:
            b.arc([(s*124,255,1210,86),(s*218,253,1110,75),(s*282,229,971,70),(s*301,182,910,56),(s*282,108,906,41),(s*250,56,947,25),(s*217,15,997,7)],23)
            b.arc([(s*33,376,1391,43),(s*128,330,1340,54),(s*198,306,1231,58)],16)
            b.arc([(s*172,446,1105,56),(s*258,409,968,31),(s*311,363,887,5)],14)
            b.arc([(s*201,500,1100,31),(s*269,494,1024,19),(s*303,466,965,6)],12)
            a((s*153,462,1284),(74,43,107),12,2,(.08,-s*.21,-s*.4))
            a((s*137,656,1281),(48,121,93),21)
            a((s*96,412,1392),(48,26,48),10,2,cut=True)
            a((s*49,472,1480),(21,23,40),8,2,cut=True)
    else:
        a((0,313,1058),(246,302,312),30)
        a((0,503,1126),(207,201,256),42)
        a((0,600,1276),(138,186,118),26,4)
        a((0,723,1300),(110,97,85),22)
        a((0,514,1346),(112,63,95),17,4)
        a((0,402,1408),(42,98,50),21,2,(.6,0,0))
        a((0,466,1456),(47,44,51),17)
        a((0,739,970),(166,305,187),54,2,(-.28,0,0))
        for s in [-1,1]:
            a((s*99,300,1348),(95,49,68),17,2,(-.3,s*-.42,-s*.19))
            a((s*154,436,1256),(83,52,95),28,2,(.11,-s*.25,-s*.35))
            a((s*175,576,1138),(39,93,141),21)
            a((s*239,443,991),(53,95,80),10,2,(.21,s*.49,0))
            a((s*276,435,1001),(26,62,44),12,2,cut=True)
            a((s*112,350,1371),(60,36,53),13,2,cut=True)
            a((s*49,454,1420),(27,29,49),14)
            b.arc([(s*117,594,1191,33),(s*128,786,1000,31),(s*199,962,940,29)],20)
    a((0,627,1449 if boss else 1395),(113 if boss else 86,89,146 if boss else 98),11,4,cut=True)
    def uv(p,n):
        x,y,z=p
        side=np.clip((abs(x)-110)/101,0.,1.)
        side=np.where(z<1109,np.maximum(side,np.clip((1109-z)/95,0.,1.)),side)
        if boss:side=np.where((abs(x)>200)&(y<284),.29,side)
        # Use the profile texture for the sides of the jaw and the ears.
        else:side=np.clip((abs(x)-116)/85,0,1)*np.clip((1322-z)/118,0,1)+np.clip((985-z)/120,0,1)
        side=np.minimum(side,1)
        u=((378 if boss else 338)+x)/1536
        uv=np.stack([u,z/1536,1-y/1024],1)
        k=.000727 if boss else .000398
        xyz=np.stack([-x*k,1.73+(eye-y)*k,(-.138 if boss else -.132)-(z-1110)*k],1)
        return xyz,-n,uv,side
    b.bake([10400,2820,668] if boss else [5360,1176,306],uv,2.73 if boss else 1.48)

with open('assets/figures.bin','wb') as output:
    helmeted()
    head(True)
    head(False)
