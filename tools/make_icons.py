from PIL import Image, ImageDraw
import math
S=4; W=96*S
C=(243,245,248,255); A=(240,180,41,255); T=(0,0,0,0)
def new(): 
    im=Image.new('RGBA',(W,W),T); return im, ImageDraw.Draw(im)
def P(*xy): return [v*S for v in xy]
def line(d,pts,w,col=C):
    pts=[(x*S,y*S) for x,y in pts]; d.line(pts,fill=col,width=int(w*S),joint='curve')
    for x,y in (pts[0],pts[-1]): r=w*S/2; d.ellipse([x-r,y-r,x+r,y+r],fill=col)
def rr(d,box,r,col=C,outline=None,w=0): d.rounded_rectangle(P(*box),r*S,fill=col,outline=outline,width=int(w*S))
def circ(d,cx,cy,r,col=C,outline=None,w=0): d.ellipse(P(cx-r,cy-r,cx+r,cy+r),fill=col,outline=outline,width=int(w*S))
def rails(d,y=86): line(d,[(6,y),(90,y)],3.2)
def wheels(d,xs,y,r=5.5):
    for x in xs: circ(d,x,y,r); circ(d,x,y,r-2.6,col=T)
def save(im,name): im.resize((96,96),Image.LANCZOS).save(f'/home/claude/littlerailway/godot/data/ui/icon_{name}.pngd','PNG')

# logging: a flat wagon carrying a stack of logs (end-on rings)
im,d=new(); rails(d)
rr(d,(10,64,86,71),2); wheels(d,[24,72],77)
for x,y in [(26,52),(48,52),(70,52),(37,33),(59,33)]:
    circ(d,x,y,10.5); circ(d,x,y,6.5,col=T); circ(d,x,y,3,col=A)
line(d,[(12,62),(12,28)],3); line(d,[(84,62),(84,28)],3)
save(im,'logging')

# ore: a hopper wagon heaped with ore
im,d=new(); rails(d)
d.polygon([(10*S,40*S),(86*S,40*S),(78*S,68*S),(18*S,68*S)],fill=C)
d.polygon([(14*S,40*S),(30*S,24*S),(44*S,30*S),(58*S,20*S),(72*S,28*S),(82*S,40*S)],fill=A)
for x in (36,48,60): line(d,[(x,46),(x,62)],2.6,col=T)
wheels(d,[26,70],76)
save(im,'mining')

# scotsman: Edinburgh Castle on its rock, the line passing below
im,d=new(); rails(d)
d.polygon([(8*S,72*S),(20*S,48*S),(30*S,42*S),(72*S,42*S),(80*S,54*S),(88*S,72*S)],fill=C)
for x,y,w in ((26,30,14),(42,18,14),(58,26,16)):
    d.rectangle([x*S,y*S,(x+w)*S,43*S],fill=C)
    for k in range(3):
        cw=w/5; d.rectangle([(x+2*k*cw)*S,(y-4)*S,(x+(2*k+1)*cw)*S,(y+1)*S],fill=C)
for x,y in ((33,36),(49,26),(49,36),(66,33)): rr(d,(x-2,y-3,x+2,y+3),1.5,col=A)
line(d,[(49,14),(49,5)],1.6,col=T); d.polygon([(49*S,5*S),(60*S,8*S),(49*S,11*S)],fill=A)
save(im,'scotsman')

# mountain: snowy peak with the line climbing round it
im,d=new()
d.polygon([(4*S,84*S),(40*S,20*S),(58*S,46*S),(68*S,34*S),(92*S,84*S)],fill=C)
d.polygon([(40*S,20*S),(31*S,36*S),(37*S,33*S),(42*S,38*S),(47*S,32*S),(51*S,35*S)],fill=A)
line(d,[(10,80),(34,68),(60,72),(80,58)],3.4,col=(30,36,46,255))
for t in range(6):
    x=12+t*13; 
save(im,'mountain')

# sydney: the Harbour Bridge arch over the water
im,d=new()
pts=[(10+i*76/20, 66-38*(1-((i/10)-1)**2)) for i in range(21)]
line(d,pts,4.2)
pts2=[(14+i*68/20, 66-28*(1-((i/10)-1)**2)) for i in range(21)]
line(d,pts2,2.6)
for i in range(1,10):
    x=14+i*68/10; yy=66-28*(1-((i/5)-1)**2)
    line(d,[(x,yy),(x,62)],1.8)
rr(d,(4,60,92,66),1.5)
rr(d,(2,44,13,70),1.5); rr(d,(83,44,94,70),1.5)
for k in range(3): line(d,[(8+k*28,80),(26+k*28,80)],3,col=A)
save(im,'sydney')

# steam engine: boiler, chimney, cab and a puff of smoke
im,d=new(); rails(d)
rr(d,(16,46,64,66),6)
rr(d,(60,32,86,68),3); rr(d,(65,38,80,50),2,col=T)
rr(d,(22,32,32,46),2)
for cx,cy,r in [(26,22,7),(36,14,6),(46,10,5)]: circ(d,cx,cy,r,col=A)
d.polygon([(8*S,68*S),(18*S,58*S),(18*S,68*S)],fill=C)
wheels(d,[30,48],75,7); wheels(d,[76],77,5)
save(im,'steam')

# diesel: the rounded nose of a streamlined cab unit
im,d=new(); rails(d)
d.rounded_rectangle(P(10,34,88,70),10*S,fill=C)
d.pieslice(P(4,34,40,96),180,270,fill=C)
rr(d,(18,40,36,50),3,col=T)
for x in (50,62,74): rr(d,(x-4,42,x+4,48),1.5,col=T)
line(d,[(10,60),(86,60)],2.6,col=A)
wheels(d,[24,36,64,76],77,4.6)
save(im,'diesel')

# electric: a double-deck electric train with its pantograph
im,d=new(); rails(d)
line(d,[(8,14),(88,14)],2.2)
line(d,[(40,30),(52,16),(60,30)],2.6,col=A)
rr(d,(8,30,88,72),8)
for x in (20,36,52,68): rr(d,(x-5,37,x+5,46),2,col=T); rr(d,(x-5,53,x+5,62),2,col=T)
rr(d,(78,38,86,64),2,col=T)
wheels(d,[22,34,62,74],77,4.6)
save(im,'electric')

# shinkansen: the long duck-bill nose of a bullet train, with speed lines
im,d=new(); rails(d)
d.polygon([tuple(P(x,y)) for x,y in [(4,64),(10,52),(30,42),(52,36),(92,34),(92,70),(4,70)]],fill=C)
d.polygon([tuple(P(x,y)) for x,y in [(30,44),(46,39),(50,46),(34,49)]],fill=T)
line(d,[(8,62),(92,58)],2.4,col=A)
for x in (58,68,78,88): rr(d,(x-3.5,42,x+3.5,50),1.5,col=T)
for y,x0 in ((24,52),(30,62),(18,70)): line(d,[(x0,y),(x0+20,y)],2.0)
wheels(d,[30,44,70,84],77,4.2)
save(im,'shinkansen')

# big boy: a huge articulated steam engine, two sets of drivers under a long boiler
im,d=new(); rails(d)
rr(d,(14,36,70,58),10); rr(d,(66,30,90,64),3)
rr(d,(20,26,26,38),1.5); rr(d,(30,28,36,38),2)
rr(d,(4,56,20,64),2); circ(d,10,47,4,col=A)
rr(d,(70,36,84,46),1.5,col=T)
wheels(d,[18,28,38,48,58,68,80],76,4.4)
circ(d,30,18,5,col=A); circ(d,39,12,4,col=A)
save(im,'bigboy')

# hst: the wedge nose of an InterCity 125 power car, with its stripe
im,d=new(); rails(d)
d.polygon([tuple(P(x,y)) for x,y in [(6,70),(6,56),(22,34),(90,34),(90,70)]],fill=C)
d.polygon([tuple(P(x,y)) for x,y in [(14,48),(22,38),(34,38),(30,48)]],fill=T)
line(d,[(8,58),(90,58)],2.6,col=A)
for x in (48,62,76): rr(d,(x-4,42,x+4,50),1.5,col=T)
wheels(d,[24,36,66,78],77,4.6)
save(im,'hst')

# dda40x: the longest diesel, a wide cab and cowl nose over a long hood, two four-axle trucks
im,d=new(); rails(d)
rr(d,(22,40,92,66),2)
d.polygon([tuple(P(x,y)) for x,y in [(4,66),(4,52),(8,48),(22,46),(22,66)]],fill=C)
rr(d,(14,28,32,48),3)
rr(d,(17,32,29,40),1.2,col=T)
rr(d,(44,34,70,42),1.5)
line(d,[(24,52),(92,52)],2.2,col=A)
circ(d,6,56,2.2,col=A)
wheels(d,[22,30,38,46],77,3.6); wheels(d,[62,70,78,86],77,3.6)
save(im,'dda40x')

# ea: a 1937 streamliner, the cab up high behind a long sloping nose, porthole windows, A1A trucks
im,d=new(); rails(d)
d.polygon([tuple(P(x,y)) for x,y in [(92,34),(40,34),(30,36),(22,44),(8,56),(4,62),(4,68),(92,68)]],fill=C)
d.polygon([tuple(P(x,y)) for x,y in [(30,38),(38,37),(36,45),(25,45)]],fill=T)
line(d,[(10,58),(92,58)],2.2,col=A)
for x in (54,68,82): circ(d,x,46,3.2,col=T)
circ(d,14,56,2.4,col=A)
wheels(d,[14,22,30],77,3.4); wheels(d,[66,74,82],77,3.4)
save(im,'ea')

# qj: a big 2-10-2 freight steam engine with smoke deflectors and its tender
im,d=new(); rails(d)
rr(d,(14,36,64,58),9); rr(d,(60,30,80,62),2); rr(d,(80,40,94,66),2)
rr(d,(4,30,10,58),1.5); rr(d,(20,26,26,38),1.5)
circ(d,16,42,3,col=A); circ(d,16,50,3,col=A)
rr(d,(64,36,74,46),1.5,col=T)
rr(d,(4,60,14,66),1.5,col=A)
wheels(d,[24,34,44,54,64],76,4.4)
circ(d,28,18,4,col=A); circ(d,36,12,3.4,col=A)
save(im,'qj')

# zero: the 0 series' round "dango" nose, a window band, the nose cap
im,d=new(); rails(d)
d.polygon([tuple(P(x,y)) for x,y in [(94,34),(40,34),(30,36),(20,42),(10,50),(5,57),(5,64),(10,68),(94,68)]],fill=C)
d.polygon([tuple(P(x,y)) for x,y in [(30,38),(40,36.5),(38,44),(24,45)]],fill=T)
line(d,[(36,48),(94,48)],3,col=A)
circ(d,8,60,3.2,col=A)
wheels(d,[20,30],77,3.4); wheels(d,[72,82],77,3.4)
save(im,'zero')

# hudson: the Dreyfuss shroud: a half-dome nose with its fin, the long shroud, three big drivers, the striped tender
im,d=new(); rails(d)
d.pieslice(P(4,28,30,62),90,270,fill=C); rr(d,(16,28,62,52),6)
d.polygon([tuple(P(x,y)) for x,y in [(4,46),(16,46),(16,64),(2,70)]],fill=C)
rr(d,(58,30,70,62),2); rr(d,(70,36,94,66),3)
line(d,[(17,27.5),(58,27.5)],2.2,col=A); d.arc(P(4,28,30,62),180,268,fill=A,width=int(2.2*S))
circ(d,6,45,2.6,col=A)
rr(d,(62,36,68,44),1.2,col=T)
line(d,[(72,52),(93,52)],2.6,col=A)
wheels(d,[28,42,56],75,6.2); wheels(d,[10],79,2.6); wheels(d,[66],78,3.2); wheels(d,[78,88],80,2.6)
save(im,'hudson')

# coal: a colliery's winding tower and sheave wheel over a wagon heaped with coal
im,d=new(); rails(d)
line(d,[(20,62),(40,12)],3); line(d,[(60,62),(40,12)],3); line(d,[(26,47),(54,47)],2.4); line(d,[(31,33),(49,33)],2.4)
circ(d,40,12,9); circ(d,40,12,5.6,col=T); circ(d,40,12,2.2)
d.polygon([tuple(P(x,y)) for x,y in [(10,60),(86,60),(80,72),(16,72)]],fill=C)
d.polygon([tuple(P(x,y)) for x,y in [(14,60),(26,53),(36,56),(48,50),(60,55),(72,52),(82,60)]],fill=A)
wheels(d,[26,70],77)
save(im,'coal')

# re460: the Lok 2000's raked nose, the roof sloping in above the waist, a raised pantograph, the striped logo
im,d=new(); rails(d)
d.polygon([tuple(P(x,y)) for x,y in [(4,66),(4,50),(14,34),(26,30),(84,30),(90,36),(92,66)]],fill=C)
d.polygon([tuple(P(x,y)) for x,y in [(7,48),(15,36),(25,34),(23,48)]],fill=T)
line(d,[(30,30),(84,30)],2.2,col=A)
for k,(a,b) in enumerate([(52,60),(49,63),(48,64),(48,64),(49,63),(52,60)]): line(d,[(a,40+k*3.2),(b+14,40+k*3.2)],1.6,col=A)
line(d,[(60,30),(52,18),(64,10)],2.2); line(d,[(56,10),(72,10)],2.2)
circ(d,8,58,2.4,col=A)
wheels(d,[20,32],77,4.6); wheels(d,[68,80],77,4.6)
save(im,'re460')

# wclass: the W's drop-centre body, the low middle with its doors, a pantograph up to the wire
im,d=new(); rails(d)
d.polygon([tuple(P(x,y)) for x,y in [(6,62),(6,38),(10,30),(86,30),(90,38),(90,62),(64,62),(64,70),(32,70),(32,62)]],fill=C)
for x in (14,24,72,82): rr(d,(x-3.6,36,x+3.6,48),1.2,col=T)
for x in (40,56): rr(d,(x-4,36,x+4,64),1.2,col=T)
line(d,[(6,56),(90,56)],2.0,col=A)
line(d,[(42,30),(50,14),(58,30)],2.0); line(d,[(36,12),(64,12)],2.2)
wheels(d,[16,26],77,4.6); wheels(d,[70,80],77,4.6)
save(im,'wclass')

# zclass: the Z3's square body, raked windscreen, three doors, the green band
im,d=new(); rails(d)
d.polygon([tuple(P(x,y)) for x,y in [(4,68),(4,42),(10,30),(90,30),(92,68)]],fill=C)
d.polygon([tuple(P(x,y)) for x,y in [(7,44),(12,34),(20,34),(20,46)]],fill=T)
for x in (28,40,64,76): rr(d,(x-4.4,36,x+4.4,46),1.2,col=T)
for x in (52,86): rr(d,(x-3.2,36,x+3.2,64),1,col=T)
line(d,[(6,54),(90,54)],2.6,col=A)
line(d,[(42,30),(50,16),(58,30)],2.0); line(d,[(38,14),(62,14)],2.2)
wheels(d,[16,26],77,4.2); wheels(d,[70,80],77,4.2)
save(im,'zclass')

# gclass: three low-floor sections, the rounded nose, the window band, the arm pantograph
im,d=new(); rails(d)
for a,b in [(4,34),(36,58),(60,92)]:
    rr(d,(a,30,b,70),3)
d.polygon([tuple(P(x,y)) for x,y in [(4,52),(4,40),(9,32),(14,32),(14,52)]],fill=T)
for a,b in [(16,32),(38,56),(62,90)]: rr(d,(a,36,b,48),1.4,col=T)
line(d,[(4,62),(92,62)],2.4,col=A)
line(d,[(40,30),(54,22),(46,12)],2.0); line(d,[(38,12),(56,12)],2.2)
wheels(d,[14,24],77,3.8); wheels(d,[43,51],77,3.8); wheels(d,[72,82],77,3.8)
save(im,'gclass')

# melbourne: Flinders Street Station's dome and clocks, the tram tracks in the street
im,d=new()
rr(d,(10,46,86,80),3)
for x in (24,40,56,72): d.pieslice(P(x-6,56,x+6,68),180,360,fill=T); rr(d,(x-6,62,x+6,80),0,col=T)
circ(d,48,40,18); rr(d,(28,40,68,48),0)
circ(d,48,22,3,col=A); line(d,[(48,16),(48,10)],2.0,col=A)
for x in (36,44,52,60): circ(d,x,50,2.4,col=A)
line(d,[(2,88),(94,88)],2.4,col=A); line(d,[(2,93),(94,93)],2.4,col=A)
save(im,'melbourne')

# highlands: a curved viaduct of tall arches over a glen, the moon over the hills (day train or sleeper)
im,d=new()
d.polygon([(2*S,60*S),(22*S,34*S),(36*S,46*S),(56*S,24*S),(78*S,44*S),(94*S,36*S),(94*S,60*S)],fill=(243,245,248,120))
circ(d,76,16,9,col=A); circ(d,81,13,8,col=T)
rr(d,(4,50,92,57),1.5); d.rectangle([5*S,57*S,91*S,88*S],fill=C)
for k in range(7):
    x0=8+k*12.6+2.2; x1=x0+8.2
    d.ellipse([x0*S,62*S,x1*S,(62+x1-x0)*S],fill=T); d.rectangle([x0*S,(62+(x1-x0)/2)*S,x1*S,88*S],fill=T)
line(d,[(2,90),(94,90)],2.4)
save(im,'highlands')

# sanfrancisco: a steep street down to the bay, stepped houses with bay windows along it, a Golden Gate tower
im,d=new()
rr(d,(66,10,70,58),0,col=A); rr(d,(78,10,82,58),0,col=A); rr(d,(64,20,84,23),0,col=A); rr(d,(64,34,84,37),0,col=A)
line(d,[(40,44),(68,10),(82,10),(96,40)],1.6,col=A)
d.polygon([(2*S,92*S),(2*S,40*S),(94*S,74*S),(94*S,92*S)],fill=T)
for k in range(4):
    x=4+k*20; y=36+k*8.4
    rr(d,(x,y,x+17,y+30),1.2)
    for wy in (y+6,y+16): rr(d,(x+4,wy,x+13,wy+6),0.8,col=T)
line(d,[(2,74),(94,94)],2.6,col=C)
line(d,[(2,82),(78,99)],2.0,col=A)
save(im,'sanfrancisco')

# cablecar: the open end with its posts and benches, the closed cabin, the clerestory roof, the grip down to the slot
im,d=new(); rails(d)
rr(d,(6,24,90,31),2.4); rr(d,(16,19,80,25),1.6)
rr(d,(42,31,88,66),1.6)
for x in (50,62,74): rr(d,(x-4,36,x+4,48),1.2,col=T)
for x in (8,20,32): line(d,[(x,31),(x,66)],2.2)
rr(d,(6,50,40,56),1); rr(d,(4,64,92,70),1.6)
line(d,[(40,56),(40,82)],2.0,col=A); line(d,[(34,50),(40,58)],2.4,col=A)
line(d,[(4,56),(92,56)],1.6,col=A)
wheels(d,[18,30],77,4.4); wheels(d,[66,78],77,4.4)
save(im,'cablecar')

# gp9: a road switcher: the low short hood, the cab, the long hood with its handrail, two trucks
im,d=new(); rails(d)
rr(d,(30,42,92,66),2)
rr(d,(4,50,18,66),2)
rr(d,(16,30,32,66),2.5)
rr(d,(19,34,29,44),1.2,col=T)
line(d,[(4,54),(92,54)],2.0,col=A)
rr(d,(2,66,94,70),1.2)
wheels(d,[14,26],77,4.2); wheels(d,[70,82],77,4.2)
save(im,'gp9')

# f7: the bulldog nose under the cab's windshield, the cab door, a porthole, the stripe along the side, B trucks
im,d=new(); rails(d)
d.polygon([tuple(P(x,y)) for x,y in [(92,34),(26,34),(20,37),(15,44),(9,47),(5,52),(3,58),(3,68),(92,68)]],fill=C)
d.polygon([tuple(P(x,y)) for x,y in [(20,38),(26,37),(25,44),(16,44)]],fill=T)
line(d,[(6,58),(92,58)],2.2,col=A)
circ(d,46,46,3.0,col=T)
circ(d,8,52,2.0,col=A)
wheels(d,[18,28],77,4.0); wheels(d,[70,80],77,4.0)
save(im,'f7')

# tgv: the long sloping nose under the windscreen, the white stripe, the grey panel on the power car, a trailer behind
im,d=new(); rails(d)
d.polygon([tuple(P(x,y)) for x,y in [(92,40),(40,40),(32,42),(24,48),(14,54),(6,58),(3,62),(3,68),(92,68)]],fill=C)
d.polygon([tuple(P(x,y)) for x,y in [(31,43),(39,41),(39,47),(24,48)]],fill=T)
line(d,[(8,61),(92,61)],2.0,col=A)
rr(d,(50,45,88,56),1.5,col=T)
wheels(d,[18,28],77,3.8); wheels(d,[66,76],77,3.8)
save(im,'tgv')

# rathole: a tunnel mouth in a hill, the line coming out of it over a trestle
im,d=new(); d.pieslice(P(4,14,92,112),180,360,fill=C); d.rectangle([4*S,60*S,92*S,64*S],fill=C); d.pieslice(P(30,28,66,70),180,360,fill=A); d.rectangle([30*S,48*S,66*S,62*S],fill=A); d.pieslice(P(35,33,61,65),180,360,fill=T); d.rectangle([35*S,48*S,61*S,62*S],fill=T)
line(d,[(42,62),(30,92)],3.4); line(d,[(54,62),(66,92)],3.4)
for y,w in((68,10),(76,14),(85,18)): line(d,[(48-w,y),(48+w,y)],2.8)
save(im,'rathole')

# london: a train on a row of brick arches
im,d=new()
rr(d,(4,30,92,46),2)
rr(d,(8,34,20,40),1,col=T); rr(d,(26,34,38,40),1,col=T); rr(d,(44,34,56,40),1,col=T); rr(d,(62,34,74,40),1,col=T)
d.rectangle([4*S,50*S,92*S,90*S],fill=C)
for k in range(5):
    x0=8+k*17.2; x1=x0+12.6
    d.ellipse([x0*S,60*S,x1*S,(60+x1-x0)*S],fill=T); d.rectangle([x0*S,(60+(x1-x0)/2)*S,x1*S,90*S],fill=T)
line(d,[(2,48),(94,48)],2.0,col=A)
save(im,'london')

# tgvalpes: snowy peaks behind, a high-speed train's long nose on a viaduct
im,d=new()
d.polygon([(2*S,62*S),(24*S,22*S),(36*S,38*S),(54*S,12*S),(76*S,40*S),(94*S,28*S),(94*S,62*S)],fill=A)
d.polygon([(19*S,31*S),(24*S,22*S),(29*S,31*S)],fill=C); d.polygon([(47*S,25*S),(54*S,12*S),(61*S,25*S)],fill=C)
d.polygon([tuple(P(x,y)) for x,y in [(92,50),(44,50),(30,54),(14,60),(6,64),(6,70),(92,70)]],fill=C)
d.polygon([tuple(P(x,y)) for x,y in [(42,52),(52,52),(52,57),(34,57)]],fill=T)
d.rectangle([4*S,74*S,92*S,78*S],fill=C)
for x in (14,40,66,88): d.rectangle([(x-2)*S,78*S,(x+2)*S,92*S],fill=C)
save(im,'tgvalpes')

# indianpacific: the wedge-tailed eagle's wings over a dead straight line to the horizon, the sun on it
im,d=new()
d.pieslice([30*S,34*S,66*S,70*S],180,360,fill=A); d.rectangle([4*S,52*S,92*S,55*S],fill=C)
d.polygon([tuple(P(x,y)) for x,y in [(46.6,58),(49.4,58),(74,92),(66,92)]],fill=C); d.polygon([tuple(P(x,y)) for x,y in [(46.6,58),(49.4,58),(30,92),(22,92)]],fill=C)
for y,h,w in ((62,1.6,7),(68,2.2,13),(76,3,21),(86,4,31)): d.rectangle([(48-w)*S,y*S,(48+w)*S,(y+h)*S],fill=C)
d.polygon([tuple(P(x,y)) for x,y in [(48,28),(38,18),(24,12),(6,14),(14,17),(12,21),(20,21),(20,25),(29,24),(38,28),(44,31),(43,38),(48,35),(53,38),(52,31),(58,28),(67,24),(76,25),(76,21),(84,21),(82,17),(90,14),(72,12),(58,18)]],fill=C)
save(im,'indianpacific')

# class710: the Aventra's face: the big rounded windscreen in its arch, a lamp cluster either side, the skirt cut away
im,d=new(); rails(d)
rr(d,(20,12,76,76),20); d.rectangle([20*S,46*S,76*S,76*S],fill=C)
rr(d,(27,19,69,49),10,col=T); rr(d,(36,22,60,26),1.5,col=A)
for x in (28,68): rr(d,(x-4,53,x+4,65),4,col=T); d.ellipse([(x-2.6)*S,59*S,(x+2.6)*S,64*S],fill=A)
rr(d,(39,55,57,62),1.5,col=T); d.rectangle([20*S,67*S,76*S,69*S],fill=A); rr(d,(38,71,58,78),1.5,col=T)
line(d,[(50,36),(59,47)],1.6)
save(im,'class710')

# nrclass: the flat-faced cab with its raked windscreen and horns, the long hood with its handrail, two long bogies
im,d=new(); rails(d)
d.polygon([(60*S,32*S),(80*S,32*S),(88*S,46*S),(89*S,68*S),(60*S,68*S)],fill=C); d.rectangle([6*S,35*S,58*S,64*S],fill=C); d.rectangle([5*S,64*S,90*S,69*S],fill=A)
d.polygon([(80*S,36*S),(83*S,36*S),(87*S,46*S),(82*S,46*S)],fill=T); rr(d,(65,37,77,46),1.5,col=T)
for x in (14,22,46): d.rectangle([x*S,40*S,(x+5)*S,48*S],fill=T)
line(d,[(9,54),(55,54)],1.4,col=T)
for x in (66,71,76): line(d,[(x,32),(x+4,27)],2.2)
for x in (16,25,34,64,73,82): d.ellipse([(x-4.4)*S,69*S,(x+4.4)*S,78*S],fill=C); circ(d,x,73.4,1.6,col=T)
save(im,'nrclass')

# black5: a 4-6-0 from the side: short flared chimney, the top feed and dome, the square-shouldered firebox, the high tender
im,d=new(); rails(d)
rr(d,(12,36,50,58),3); d.polygon([(46*S,34*S),(64*S,34*S),(64*S,60*S),(46*S,60*S)],fill=C); d.polygon([(13*S,24*S),(25*S,24*S),(22*S,28*S),(22*S,37*S),(16*S,37*S),(16*S,28*S)],fill=C)
rr(d,(30,31,42,40),4); rr(d,(64,28,76,60),2); rr(d,(67,33,73,42),1,col=T); d.rectangle([8*S,58*S,77*S,62*S],fill=A); rr(d,(79,34,92,66),3); d.rectangle([5*S,60*S,11*S,67*S],fill=A)
for x in (15,25): circ(d,x,74,4.6); circ(d,x,74,1.6,col=T)
for x in (39,54,69): circ(d,x,70.5,8.2); circ(d,x,70.5,4.6,col=T); circ(d,x,70.5,1.8)
line(d,[(26,68),(39,74),(69,74)],2,col=A)
for x in (83,90): circ(d,x,74.5,4); circ(d,x,74.5,1.4,col=T)
save(im,'black5')

# gp40: a tall-nosed road switcher: the square nose with the shield on its railing, the cab, the long hood with its sweep, fans on top
im,d=new(); rails(d)
rr(d,(6,36,60,64),2); d.polygon([(6*S,56*S),(24*S,45*S),(60*S,42*S),(60*S,46*S),(26*S,50*S),(6*S,62*S)],fill=A)
d.polygon([(56*S,33*S),(60*S,28*S),(74*S,28*S),(77*S,33*S),(77*S,64*S),(56*S,64*S)],fill=C); rr(d,(61,35,71,43),1,col=T); d.rectangle([77*S,42*S,88*S,64*S],fill=C)
for x in (10,19,28): rr(d,(x,32,x+7,35),1)
d.rectangle([4*S,64*S,92*S,68*S],fill=A); d.polygon([(82*S,48*S),(94*S,48*S),(94*S,56*S),(88*S,61*S),(82*S,56*S)],fill=A); d.polygon([(88*S,69*S),(94*S,69*S),(95*S,82*S),(88*S,79*S)],fill=C)
rr(d,(36,69,58,76),2)
for x in (14,26,68,80): circ(d,x,75,5.6); circ(d,x,75,2,col=T)
save(im,'gp40')

# limiteds: a line that divides: one road to a skyscraper, the other to a dome
im,d=new()
for w,col in ((9,C),(3.4,T)):
    line(d,[(48,92),(48,74),(40,62),(22,50)],w,col=col); line(d,[(48,92),(48,74),(56,62),(74,50)],w,col=col)
d.rectangle([12*S,26*S,32*S,46*S],fill=C); d.rectangle([16*S,14*S,28*S,26*S],fill=C); d.polygon([(18*S,14*S),(26*S,14*S),(22*S,2*S)],fill=A)
for y in (18,30,38):
    for x in ((19,24) if y==18 else (15,20.5,26)): d.rectangle([x*S,y*S,(x+2.6)*S,(y+4)*S],fill=T)
d.rectangle([58*S,38*S,92*S,46*S],fill=C); d.rectangle([67*S,28*S,83*S,37*S],fill=C); d.pieslice(P(66,15,84,41),180,360,fill=A); line(d,[(75,15),(75,8)],2.6,col=A)
for x in (62,69,76,83): d.rectangle([x*S,40*S,(x+2.6)*S,46*S],fill=T)
save(im,'limiteds')

# superchief: a mesa and a butte against the setting sun, the line running out to them
im,d=new(); circ(d,60,40,17,col=A)
d.polygon([(4*S,62*S),(12*S,48*S),(14*S,30*S),(40*S,30*S),(42*S,48*S),(50*S,62*S)],fill=C); d.polygon([(60*S,62*S),(67*S,50*S),(69*S,36*S),(80*S,36*S),(82*S,50*S),(91*S,62*S)],fill=C)
d.rectangle([14*S,37*S,42*S,39*S],fill=T); d.rectangle([4*S,62*S,92*S,65*S],fill=C)
line(d,[(30,92),(45,68)],3.2); line(d,[(66,92),(51,68)],3.2)
for y,w in((72,6),(78,10),(85,15)): line(d,[(48-w,y),(48+w,y)],2.4)
save(im,'superchief')

# gotthard: a snowy peak, the white church on its hill, the line looping round below it
im,d=new(); d.polygon([(6*S,50*S),(34*S,8*S),(48*S,28*S),(56*S,20*S),(76*S,50*S)],fill=C); d.polygon([(34*S,8*S),(24*S,23*S),(31*S,20*S),(36*S,26*S),(41*S,18*S)],fill=T)
d.rectangle([58*S,42*S,84*S,56*S],fill=A); d.rectangle([76*S,30*S,85*S,56*S],fill=A); d.polygon([(74*S,30*S),(87*S,30*S),(80.5*S,12*S)],fill=A)
for x in (61,67): d.rectangle([x*S,46*S,(x+3)*S,52*S],fill=T)
line(d,[(4,60),(78,60)],4); d.arc(P(62,60,92,76),270,90,fill=C,width=int(4*S)); line(d,[(18,76),(78,76)],4); d.arc(P(4,76,32,92),90,270,fill=C,width=int(4*S)); line(d,[(18,92),(92,92)],4)
save(im,'gotthard')

# fortescue: the battery locomotive: a low square nose with its porch, the cab, a tall flat body with a battery on its side
im,d=new(); rails(d)
rr(d,(24,32,93,66),1.5); rr(d,(12,42,26,66),1.5); rr(d,(2,60,14,66),1)
d.polygon([tuple(P(x,y)) for x,y in [(24,28),(40,28),(40,44),(17,44)]],fill=C)
d.polygon([tuple(P(x,y)) for x,y in [(24,32),(31,32),(31,40),(20,40)]],fill=T)
line(d,[(4,50),(4,60)],1.6); line(d,[(4,50),(12,50)],1.6)
rr(d,(56,42,82,58),2,col=A); rr(d,(82,47,85,53),.8,col=A)
d.polygon([tuple(P(x,y)) for x,y in [(71,43),(62,51),(68,51),(66,57),(76,49),(70,49)]],fill=C)
wheels(d,[18,26,35,43],77,3.4); wheels(d,[62,70,79,87],77,3.4)
save(im,'fortescue')

# overland: a butte over a truss bridge, the sun behind
im,d=new()
circ(d,70,34,13,col=A)
d.polygon([tuple(P(x,y)) for x,y in [(6,58),(14,46),(17,20),(40,18),(44,44),(56,58)]],fill=C)
line(d,[(16,30),(42,29)],1.8,col=T); line(d,[(15,39),(43,38)],1.8,col=T)
line(d,[(4,76),(92,76)],3); line(d,[(14,76),(24,62),(72,62),(82,76)],2.6)
for x in (24,36,48,60,72): line(d,[(x,62),(x,76)],2)
line(d,[(24,62),(36,76),(48,62),(60,76),(72,62)],1.8)
rr(d,(29,78,34,92),1); rr(d,(62,78,67,92),1)
save(im,'overland')

# chicago: a train on the steel elevated, towers behind it
im,d=new()
for x,y,w in ((8,30,14),(26,10,15),(45,20,13),(62,4,12),(78,26,12)): d.rectangle([x*S,y*S,(x+w)*S,58*S],fill=A)
d.rectangle([31*S,2*S,33*S,10*S],fill=A)
rr(d,(2,34,94,58),4)
for x in (8,24,40,56,72): rr(d,(x,39,x+11,48),1.5,col=T)
d.rectangle([2*S,62*S,94*S,68*S],fill=C)
for x in (16,48,80): d.rectangle([(x-3)*S,68*S,(x+3)*S,93*S],fill=C); line(d,[(x-11,69),(x,80)],2.6); line(d,[(x+11,69),(x,80)],2.6)
save(im,'chicago')

# cta7000: the L car's end: two tall panels, the chained door between them, an oval lamp cluster below each
im,d=new(); rails(d)
rr(d,(16,12,80,78),14)
for x in (22,56): rr(d,(x,20,x+18,54),5,col=T); rr(d,(x,58,x+18,68),5,col=T); circ(d,x+(5 if x>40 else 13),63,3.2,col=A)
rr(d,(42.5,14,53.5,18),1,col=A); rr(d,(44,24,52,44),3,col=T); line(d,[(43,50),(48,56),(53,50)],1.8,col=T)
rr(d,(34,78,62,83),1.5)
save(im,'cta7000')

# remodelado: Lisbon's little four-wheeled tram: big windows, a headlight, one short truck, the pantograph
im,d=new(); rails(d)
rr(d,(12,28,84,68),5); rr(d,(20,23,76,30),2)
for k in range(5): x=25+k*11.5; rr(d,(x-4.4,35,x+4.4,48),1.2,col=T)
rr(d,(74,35,81,48),1.2,col=T); rr(d,(15,35,18,64),1,col=T)
line(d,[(12,54),(84,54)],2.6,col=A)
line(d,[(44,23),(56,16),(48,9)],2.0); line(d,[(39,9),(57,9)],2.2)
wheels(d,[37,59],76,5.4)
save(im,'remodelado')

# jupiter: a 4-4-0 from the side: the balloon stack, the box headlight, two domes, the cab and its two tall drivers, the pilot
im,d=new(); rails(d)
rr(d,(20,42,62,57),3); d.polygon([(19*S,20*S),(37*S,20*S),(31*S,36*S),(31*S,43*S),(25*S,43*S),(25*S,36*S)],fill=C); rr(d,(8,27,18,37),1.5); circ(d,11.5,32,3,col=T); d.rectangle([8*S,37*S,24*S,39*S],fill=A)
rr(d,(40,34,48,43),2,col=A); rr(d,(52,30,60,43),3); rr(d,(62,33,84,60),2); rr(d,(66,38,79,47),1,col=T); d.rectangle([59*S,30*S,87*S,34*S],fill=A)
d.polygon([(19*S,60*S),(19*S,68*S),(4*S,77*S),(10*S,77*S),(22*S,70*S)],fill=C); d.rectangle([18*S,57*S,84*S,60*S],fill=C)
for x in (25,37): circ(d,x,73.5,5); circ(d,x,73.5,1.6,col=T)
for x in (55,74): circ(d,x,69,9.4); circ(d,x,69,6,col=T); line(d,[(x-6,69),(x+6,69)],1.4); line(d,[(x,63),(x,75)],1.4); circ(d,x,69,2)
line(d,[(33,66),(55,72),(74,72)],2,col=A)
save(im,'jupiter')

# pacific: a train's line on a timber trestle between two pines, the snowy Sierra behind
im,d=new(); d.polygon([(4*S,50*S),(24*S,22*S),(33*S,33*S),(50*S,10*S),(70*S,36*S),(78*S,28*S),(92*S,50*S)],fill=A); d.polygon([(50*S,10*S),(60*S,23*S),(54*S,21*S),(50*S,26*S),(45*S,20*S),(42*S,21*S)],fill=C)
d.rectangle([4*S,50*S,92*S,55*S],fill=C); d.rectangle([4*S,46*S,92*S,48*S],fill=C)
for x in (22,35,48,61,74):
    line(d,[(x-1.5,55),(x-5,88)],2.2); line(d,[(x+1.5,55),(x+5,88)],2.2)
    for a,b in ((56,71),(72,87)): w=2+(a-55)*.12; line(d,[(x-w,a),(x+w+1.4,b)],1.3); line(d,[(x+w,a),(x-w-1.4,b)],1.3)
for x in (9,87):
    for k in range(3): d.polygon([(x*S,(56+k*8)*S),((x-3-k*1.6)*S,(68+k*9)*S),((x+3+k*1.6)*S,(68+k*9)*S)],fill=C)
save(im,'pacific')

# ice3: the smooth rounded nose, the big curved windscreen, the sail of the side window, the stripe running to the front
im,d=new(); rails(d)
d.pieslice(P(4,30,76,106),180,270,fill=C); d.rectangle([40*S,30*S,92*S,68*S],fill=C); d.rectangle([4*S,68*S,92*S,120*S],fill=T); d.rounded_rectangle(P(4,58,60,71),6*S,fill=C); d.rectangle([40*S,60*S,92*S,71*S],fill=C)
d.polygon([tuple(P(x,y)) for x,y in [(12,51),(18,43),(26,37),(35,34),(33,41),(24,47)]],fill=T)
d.polygon([tuple(P(x,y)) for x,y in [(32,52),(40,43),(52,38),(62,38),(62,52)]],fill=T); rr(d,(74,38,92,48),1.5,col=T)
line(d,[(14,60),(92,57)],2.4,col=A)
rails(d); wheels(d,[24,36],77,4.2); wheels(d,[72,84],77,4.2)
save(im,'ice3')

# e5: the long low nose, the canopy running back to a point, the line along the side dying away on the nose
im,d=new(); rails(d)
pts=[(94,30),(66,30),(55,34),(45,41),(28,46),(12,52),(5,59),(4,66),(8,72),(94,72)]; d.polygon([tuple(P(x,y)) for x,y in pts],fill=C); d.ellipse(P(3,54,19,72),fill=C)
d.polygon([tuple(P(x,y)) for x,y in [(43,44),(54,36),(64,33.5),(76,36),(62,42)]],fill=T); line(d,[(94,56),(60,56),(34,60)],2.6,col=A)
for x in (70,79,88): rr(d,(x,45,x+5,51),1.5,col=T)
wheels(d,[30,42],78,4.0); wheels(d,[76,88],78,4.0)
save(im,'e5')

# tohoku: a snowy mountain, the train going down into the mouth of the tunnel under the waves
im,d=new()
d.polygon([tuple(P(x,y)) for x,y in [(4,54),(34,10),(42,10),(74,54)]],fill=C); d.polygon([tuple(P(x,y)) for x,y in [(27,20.5),(34,10),(42,10),(49.6,20.5),(44,27),(39,20),(34,28)]],fill=A)
for y in (62,71):
    pts=[(4+88*k/40,y+2.6*math.sin(k/40*math.pi*7)) for k in range(41)]; line(d,pts,3)
d.pieslice(P(30,74,66,110),180,360,fill=C); d.rectangle(P(30,91,66,94),fill=C); d.pieslice(P(37,80,59,104),180,360,fill=T); d.rectangle(P(37,91,59,94),fill=T); d.ellipse(P(43,84,53,94),fill=A)
save(im,'tohoku')

# cologne: the cathedral's twin spires over the arches of the bridge
im,d=new()
for x in (34,58):
    d.polygon([(x*S,4*S),((x-7)*S,38*S),((x+7)*S,38*S)],fill=A); d.rectangle([(x-8)*S,38*S,(x+8)*S,62*S],fill=A)
    for q in (-3.6,3.6): d.rectangle([(x+q-1.2)*S,43*S,(x+q+1.2)*S,58*S],fill=T)
d.polygon([(42*S,50*S),(46*S,44*S),(50*S,50*S)],fill=A); d.rectangle([42*S,50*S,50*S,62*S],fill=A)
for x0,x1 in ((2,32),(32,64),(64,94)):
    pts=[(x0+(x1-x0)*k/20,78-15*math.sin(math.pi*k/20)) for k in range(21)]; line(d,pts,3.2)
    for k in (5,8,12,15): line(d,[pts[k],(pts[k][0],78)],1.5)
d.rectangle([0,77*S,96*S,81*S],fill=C)
for x in (2,32,64,94): d.rectangle([(x-2.6)*S,81*S,(x+2.6)*S,94*S],fill=C)
save(im,'cologne')

# lisboa: a steep street with the tram climbing it between tall houses, the river below
im,d=new()
for x0,x1,y in ((4,20,20),(21,33,30),(63,75,30),(76,92,20)):
    d.rectangle([x0*S,y*S,x1*S,90*S],fill=C); d.polygon([tuple(P(a,b)) for a,b in [(x0-1.5,y),((x0+x1)/2,y-8),(x1+1.5,y)]],fill=A)
    for wy in range(y+6,80,13): rr(d,((x0+x1)/2-3,wy,(x0+x1)/2+3,wy+7),0.8,col=T)
rr(d,(37,38,59,74),4); rr(d,(41,34,55,40),1.5)
rr(d,(40,43,56,54),1.4,col=T); circ(d,48,62,3.4,col=A); line(d,[(37,57),(59,57)],1.8,col=T)
line(d,[(42,76),(34,94)],2.4,col=A); line(d,[(54,76),(62,94)],2.4,col=A)
line(d,[(48,34),(48,20)],1.6); line(d,[(41,20),(55,20)],2.0)
save(im,'lisboa')

o=Image.new('RGBA',(106*51+10,110),(13,17,22,255))
for i,n in enumerate(['logging','mining','scotsman','mountain','sydney','steam','diesel','electric','shinkansen','bigboy','hst','dda40x','ea','qj','zero','hudson','coal','re460','wclass','zclass','gclass','melbourne','highlands','sanfrancisco','cablecar','gp9','f7','tgv','rathole','london','tgvalpes','indianpacific','class710','nrclass','black5','gp40','limiteds','superchief','gotthard','fortescue','overland','chicago','cta7000','remodelado','lisboa','jupiter','pacific','ice3','cologne','e5','tohoku']):
    o.alpha_composite(Image.open(f'/home/claude/littlerailway/godot/data/ui/icon_{n}.pngd'),(i*106,7))
o.resize((o.width*2,o.height*2)).save('/tmp/icons.png')
