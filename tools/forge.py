"""Build original articulated creature meshes from smooth signed distance fields.
Offline only. Run from the project directory with numpy, scipy, scikit-image and fast-simplification.
cast.bin stores three LODs per part. Each starts with little-endian uint32 vertex and index counts,
then int16 xyz at 0.1 mm, int8 normals, uint8 ambient occlusion per vertex and uint16 indices.
"""
from pathlib import Path
import struct
import numpy as np
from skimage.measure import marching_cubes
from scipy.spatial.transform import Rotation
import fast_simplification

target=Path("assets")
target.mkdir(exist_ok=True,parents=True)

class Sculpt:
    def __init__(self,lo,hi,res=.007):
        self.base=np.array(lo)
        self.r=res
        self.d=np.full(np.ceil((np.array(hi)-lo)/res).astype(int),1.,'f')
    def add(self,center,radii,rot=(0,0,0),k=.025,subtract=False,hard=False):
        c=np.array(center);a=np.array(radii)
        R=Rotation.from_euler("xyz",rot).as_matrix()
        ext=abs(R)@a+2*k+.012
        sl=tuple(slice(max(0,int(x)),max(0,int(y)+1)) for x,y in zip((c-ext-self.base)/self.r,(c+ext-self.base)/self.r))
        region=self.d[sl]
        if not region.size:return
        v=[((v* self.r+self.base[i])-c[i]).astype('f') for i,v in enumerate(np.ogrid[tuple(slice(m.start,m.start+n) for m,n in zip(sl,region.shape))])]
        v=[sum(v[i]*R[i,j] for i in range(3))/a[j] for j in range(3)]
        power=6 if hard else 2
        shape=(sum(u**power for u in v)**(1/power)-1)*np.min(a)
        if subtract:region*=-1
        h=np.clip(.5+.5*(shape-region)/k,0,1)
        region[:]=shape+(region-shape)*h-k*h*(1-h)
        if subtract:region*=-1
    def tube(self,p,k=.012):
        for aa,bb in zip(p[:-1],p[1:]):
            a,b=np.array(aa),np.array(bb)
            l=np.linalg.norm((a-b)[:3])
            for x in np.linspace(0,1,int(l/max(.004,min(a[3],b[3])*.69))+2):
                i,j,z,r=a+x*(b-a)
                self.add((i,j,z),(r,r,r),k=k)
    def save(self,name,count,rough=.002):
        from scipy.ndimage import map_coordinates, gaussian_filter
        x,y,z=np.ogrid[tuple(slice(0,n) for n in self.d.shape)]
        self.d+=rough*(.5*np.sin(x*.27+y*.62+z*.23)+.5*np.cos(z*.33+x*.63-y*.26)+.3*np.cos(y*.28+x*.14+z*.93))
        v,f,_,_=marching_cubes(self.d,level=0,allow_degenerate=False)
        v=v.astype('d')
        # Cavity occlusion and an uncluttered normal for the decimated mesh.
        grid=np.gradient(gaussian_filter(self.d,.95))
        for lod,limit in enumerate([count,count//5,count//16]):
            p,t=fast_simplification.simplify(v,f.astype(np.int32),target_count=limit,agg=7 if lod==0 else 8)
            if np.einsum("ij,ij->",np.cross(p[t[:,0]],p[t[:,1]]),p[t[:,2]])<0:t=t[:,::-1]
            n=np.array([map_coordinates(g,p.T,order=1) for g in grid]).T
            n/=np.linalg.norm(n,axis=1)[:,None]+1e-9
            ao=0
            for r in (1.8,4,9,16):
                for i in range(12):
                    a=i*2.4
                    direction=np.array([np.sin(a)*np.sqrt(1-((i-5.5)/6)**2),(i-5.5)/6,np.cos(a)*np.sqrt(1-((i-5.5)/6)**2)])
                    ao+=np.clip(-map_coordinates(self.d,(p+direction*r).T,order=1,cval=.08)/self.r+.5,0,1)
            data=np.empty(len(p),dtype=[('p','<i2',3),('n','i1',3),('a','u1')])
            data['p']=np.round((p*self.r+self.base)*10000)
            data['n']=np.round(n*127)
            data['a']=np.clip(270-ao*4.75,28,255)
            output.write(struct.pack('<II',len(p),t.size)+data.tobytes()+t.astype('<u2').tobytes())
        print(name,flush=True)
def torso():
    s=Sculpt((-.53,.59,-.43),(.53,1.98,.46))
    a=s.add
    a((0,1.36,0),(.345,.39,.222),k=.1)
    a((0,1.07,.02),(.225,.31,.157),k=.07)
    a((0,.899,.036),(.268,.203,.187))
    a((0,1.625,-.038),(.152,.24,.17),k=.085)
    for h in (-1,1):
        a((.202*h,1.553,0),(.24,.12,.175),(0,0,-.33*h),.055)
        a((.167*h,1.441,-.171),(.193,.125,.086),(.22,0,.02*h),.021)
        a((.196*h,1.418,.145),(.144,.264,.118),(0,0,-.31*h),.031)
        a((.146*h,.86,.117),(.139,.162,.129))
        a((.23*h,1.227,0),(.081,.236,.132),(0,0,-.42*h))
        for j in range(4):
            a((.077*h,1.27-j*.097,-.173+.012*j),(.075,.053,.053),(.07,0,-.091*h),.014)
            a((h*(.243-j*.021),1.304-j*.066,-.118),(.083,.044,.059),(0,0,.64*h),.015)
        s.tube([(h*.31,1.54,-.09,.046),(h*.181,1.589,-.167,.036),(h*.025,1.546,-.186,.018)],.009)
    for j in range(10):
        a((0,1.73-.082*j,.205),(.046,.062,.091),k=.018)
    s.save("trunk",11000)

def limbs():
    s=Sculpt((.19,.13,-.55),(.86,1.83,.34),.0065)
    a=s.add
    a((.389,1.489,-.005),(.164,.187,.166),(0,0,.29),.06)
    a((.456,1.30,.04),(.116,.26,.136),(-.27,0,.24),.062)
    a((.446,1.281,-.05),(.088,.167,.071),(-.32,0,.23),.026)
    a((.498,1.232,.137),(.104,.179,.074),(-.24,0,.22),.042)
    a((.53,1.038,.117),(.095,.119,.106))
    s.tube([(.49,1.205,.076,.081),(.53,1.038,.117,.087),(.548,.946,.066,.079)],.026)
    a((.568,.824,.012),(.123,.255,.111),(.48,0,.21),.042)
    a((.594,.713,-.084),(.086,.248,.088),(.46,0,.06))
    for j in range(3):
        s.tube([(.631,.99-.11*j,.108-.05*j,.041),(.706,.999-.11*j,.17-.05*j,.024),(.747,1.055-.10*j,.23-.04*j,.006)])
    a((.588,.507,-.204),(.078,.137,.105),(.46,0,-.16))
    for i in range(4):
        z=-.31+.062*i
        d=.092 if i in [0,3] else .024
        s.tube([(.57,.49,z+.04,.039),(.613,.386+d*.6,z,.033),(.62,.281+d,z-.018,.023),(.596,.219+d,z-.032,.014),(.564,.186+d,z-.051,.005)],.006)
    s.tube([(.554,.556,-.257,.045),(.5,.501,-.335,.031),(.473,.444,-.39,.018),(.479,.393,-.398,.006)],.009)
    s.save("talon",7300)
    s=Sculpt((.001,-.11,-.46),(.468,1.15,.34),.006)
    a=s.add
    a((.165,.739,.012),(.148,.229,.166),(.42,0,.18),.036)
    a((.21,.627,-.081),(.118,.238,.123),(.47,0,.25),.025)
    a((.201,.491,-.139),(.099,.121,.104),k=.038)
    a((.22,.331,-.041),(.091,.202,.105),(-.6,0,.121),.039)
    a((.24,.355,.014),(.083,.171,.087),(-.56,0,.1),.033)
    a((.221,.187,.014),(.067,.168,.073),(.37,0,-.086))
    a((.208,.088,-.076),(.103,.082,.154),(.24,0,0))
    for i in range(4):
        x=.13+i*.049
        a((x,.049,-.185),(.032,.043,.083))
        s.tube([(x,.065,-.209,.023),(x,.042,-.268,.014),(x,.012,-.286,.004)],.004)
    s.save("leg",4500)

def skull():
    s=Sculpt((-.195,1.38,-.45),(.195,2,.06),.003)
    a=s.add
    a((0,1.766,-.149),(.141,.159,.164),k=.036)
    a((0,1.699,-.22),(.13,.107,.107),k=.025)
    a((0,1.648,-.258),(.086,.083,.092),(.21,0,0),.02)
    for h in (-1,1):
        a((.111*h,1.712,-.236),(.04,.041,.067),(.37,0,.39*h),.014)
        a((.104*h,1.675,-.213),(.036,.078,.06),(-.12,0,-.4*h),.014)
        a((.074*h,1.593,-.203),(.028,.109,.053),(-.65,0,-.29*h),.018)
        a((.045*h,1.54,-.26),(.031,.045,.055),k=.014)
        a((.144*h,1.705,-.135),(.024,.055,.032),(-.36,0,-.26*h),.008)
        a((.155*h,1.707,-.156),(.017,.036,.018),(-.36,0,-.26*h),.006,True)
        a((.061*h,1.731,-.303),(.055,.039,.059),(.08,0,.34*h),.012,True)
        a((.061*h,1.776,-.289),(.079,.024,.045),(.27,0,.36*h),.009)
        a((.064*h,1.838,-.257),(.031,.092,.048),(-.6,0,-.52*h),.012)
        a((.097*h,1.686,-.282),(.042,.018,.033),(.2,.24*h,.58*h),.013)
        a((.047*h,1.66,-.313),(.026,.049,.026),(.23,0,.37*h),.009)
    a((0,1.516,-.263),(.061,.04,.054),k=.012)
    a((0,1.59,-.32),(.064,.071,.125),k=.007,subtract=True)
    a((0,1.711,-.304),(.023,.058,.04),(.42,0,0),.011)
    for h in (-1,1):
        a((.013*h,1.682,-.343),(.01,.021,.026),(.21,0,.26*h),.004,True)
    s.save('skull',9200,.00125)
def ghoul():
    s=Sculpt((-.36,.71,-.31),(.36,1.84,.26),.005)
    a=s.add
    a((0,1.37,.01),(.224,.25,.135),k=.03)
    a((0,1.15,.015),(.141,.25,.098),k=.06)
    a((0,.91,.006),(.192,.131,.128),k=.03,hard=True)
    a((0,1.571,-.062),(.084,.191,.119),(.56,0,0),.055)
    for h in [-1,1]:
        a((.116*h,1.509,0),(.139,.064,.106),(0,0,-.39*h),.03)
        a((.122*h,1.428,-.09),(.114,.07,.059),(.16,0,-.05*h),.012)
        a((.133*h,1.369,.087),(.095,.156,.055),(.08,0,-.24*h),.023)
        a((.166*h,1.21,.026),(.039,.179,.068),(0,0,-.29*h),.012)
        a((.101*h,1.062,0),(.069,.159,.082),k=.014)
        a((.116*h,1.004,-.092),(.083,.034,.056),(0,0,.16*h),.012,hard=True)
        for j in range(6):
            a((h*(.126-j*.01),1.358-j*.037,-.068+.004*j),(.1-j*.005,.019,.054),(.08,0,.5*h),.008)
            a((.036*h,1.28-j*.045,-.087+.004*j),(.036,.03,.023),(.15,0,-.208*h),.009)
        s.tube([(.223*h,1.49,-.055,.025),(.115*h,1.508,-.107,.017),(.016*h,1.478,-.131,.014)],.007)
        s.tube([(.021*h,1.48,-.128,.018),(.068*h,1.59,-.153,.014),(.096*h,1.716,-.146,.012)],.006)
    s.save('chest',3900)
    s=Sculpt((.09,.57,-.402),(.54,1.66,.21),.0045)
    a=s.add
    a((.238,1.46,0),(.079,.097,.106),k=.025)
    a((.282,1.317,.041),(.064,.162,.074),(-.34,0,.23),.02)
    a((.291,1.268,-.001),(.048,.131,.049),(-.39,0,.21),.012)
    # The upper arm slopes back to the elbow. The extended forearm
    # bends forward from this same landmark in the vertex shader.
    a((.319,1.129,.103),(.056,.062,.062),k=.015)
    s.tube([(.301,1.231,.066,.047),(.319,1.129,.103,.051),(.342,1.041,.056,.044)],.012)
    a((.349,1,.038),(.06,.153,.057),(.61,0,.19),.025)
    a((.361,.909,-.036),(.04,.154,.038),(.71,0,.047),.019)
    a((.368,.764,-.16),(.036,.092,.055),(.59,0,.12),.014)
    for i in range(4):
        z=-.24+i*.028
        d=.035 if i in [0,3] else .003
        s.tube([(.368,.751,z+.043,.017),(.386,.702+d,z,.014),(.379,.648+d,z-.029,.012),(.348,.628+d,z-.043,.007)],.004)
    s.tube([(.345,.797,-.19,.019),(.321,.779,-.222,.017),(.316,.744,-.24,.011)],.005)
    s.save('hand',2150,.001)
    s=Sculpt((-.04,-.026,-.318),(.31,1.081,.236),.005)
    a=s.add
    a((.109,.769,-.035),(.099,.212,.125),(.38,0,.134),.032)
    a((.135,.641,-.092),(.083,.174,.098),(.38,0,.146),.024)
    a((.151,.503,-.139),(.078,.087,.091),k=.017,hard=True)
    a((.158,.32,-.064),(.066,.203,.079),(-.411,0,.05),.027)
    for i in range(4):
        a((.164,.21+i*.038,.001-i*.016),(.065,.033,.069),(.19,0,.35*np.cos(i*2)),.009)
    a((.16,.151,.006),(.065,.095,.076),k=.016,hard=True)
    a((.161,.077,-.071),(.074,.065,.145),(.17,0,0),.02,hard=True)
    a((.16,.02,-.071),(.078,.021,.155),k=.008,hard=True)
    s.save('boot',1900,.0018)
with (target/'cast.bin').open('wb') as output:
    torso();limbs();skull();ghoul()
