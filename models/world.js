'use strict';
/* ---------- engines and jobs ----------
   Every engine and every route has a category (passenger, freight, tram); a route is worked by the engines of its
   category, or only those in its own `engs`. Commuter and high-speed trains are passenger ones with a `fit`.
   An engine's `wagons` is how many coaches or wagons it hauls (power cars, tenders and rear driving cars aren't counted).
   A route's `car` is the kind of wagon it uses: coaches, log cars or ore hoppers.
   Stations, platforms and freight sidings are built for up to MAX_WAGONS of the longest engine in the category. */
const MAX_WAGONS=10;
const MAX_CAT={commuter:6,tram:0};   // the most cars a category may run: commuter trains six, trams as built
const maxWagons=fit=>MAX_CAT[fit]??MAX_WAGONS;
const fitOf=x=>x.fit||x.cat;   // commuter and high-speed trains are passenger trains with a `fit` of their own: it sets the platforms, the most cars, and how fast they take a curve
/* platform length (m) for each category: MAX_WAGONS of the longest engine in it, plus a few metres to stop in.
   passenger: InterCity 125, 2 power cars + 10 Mk3 coaches = 264 m;  commuter (six cars at most): Re 460 + 6 EW IV coaches + Bt = 207 m;
   bullet: Shinkansen, 2 end cars + 10 = 306 m.  tools/check_platforms.py checks these against the exported trains. */
const PLATFORM={passenger:272,commuter:212,highspeed:314,tram:72};   // a tram stop: twice the G class (about 25 m) and more, so there's room to stop without backing up
function platLen(jobId){const j=JOBS.find(j=>j.id===jobId);return j.plat||PLATFORM[fitOf(j)]}   // plat: a line with short platforms of its own
const ENGINES=[
 {id:'steam',cat:'passenger',wagons:4,name:'LNER A3 – "Flying Scotsman"',type:'Steam engine',blurb:'LNER A3 Flying Scotsman as BR No. 60103: Brunswick green, smoke deflectors and a double chimney. Top speed 145 km/h.',vmax:40.28,acc:.5,brk:1.1,dial:160,sp:48,pw:70},
 {id:'diesel',cat:'freight',wagons:8,name:'EMD FT103',type:'Diesel engine',blurb:'The 1939 demonstrator that sold the diesel to America\'s freight railroads, in its second life as Southern Railway 6100: green, white and gold, hauling freight between Cincinnati and Chattanooga until 1960. Top speed 105 km/h.',vmax:29.17,acc:.75,brk:1.3,dial:120,sp:35,pw:95},
 {id:'electric',cat:'passenger',fit:'commuter',wagons:4,name:'Downer/CRRC A set – "Waratah"',type:'Electric train',blurb:'Sydney\'s silver and yellow double-decker. Top speed 115 km/h.',vmax:31.94,acc:1.7,brk:1.5,dial:140,sp:38,pw:85},
 {id:'bigboy',cat:'freight',wagons:10,name:'ALCO 4000 class – "Big Boy"',type:'Steam engine',blurb:'Union Pacific 4014: a 4-8-8-4 articulated giant, the biggest steam engine ever built. Top speed 110 km/h.',vmax:30.56,acc:.5,brk:1.1,dial:120,sp:37,pw:100},
 {id:'hst',cat:'passenger',wagons:5,name:'BREL Class 43 (HST) – "InterCity 125"',type:'Diesel high-speed train',blurb:'British Rail\'s InterCity 125: Class 43 power cars at each end, Mark 3 coaches between, in the original blue and yellow. Top speed 200 km/h.',vmax:55.56,acc:.75,brk:1.2,dial:240,sp:67,pw:85},
 {id:'ea',cat:'passenger',wagons:4,name:'EMC EA/EB – B&O 51',type:'Diesel engine',blurb:'The Baltimore & Ohio\'s first streamlined diesel, 1937: an EA cab unit and its EB booster, 3,600 hp from four Winton V12s, in royal blue, grey and gold. Top speed 145 km/h.',vmax:40.28,acc:.65,brk:1.2,dial:160,sp:44,pw:85},
 {id:'hudson',cat:'passenger',wagons:5,name:'ALCO J-3a – "Dreyfuss Hudson"',type:'Steam engine',blurb:'New York Central 5450, 1938: a 4-6-4 under Henry Dreyfuss\'s streamlined shroud, built to haul the 20th Century Limited. 79-inch disc drivers, a booster under the cab. Top speed 150 km/h.',vmax:41.67,acc:.55,brk:1.1,dial:160,sp:50,pw:85},
 {id:'qj',cat:'freight',wagons:7,name:'Datong QJ – "Qianjin"',type:'Steam engine',blurb:'China Railways\' 2-10-2 heavy freight engine, "Forward": 4,700 built at Datong and elsewhere, 1956-88, the last steam class in mass production anywhere. Top speed 80 km/h.',vmax:22.22,acc:.45,brk:1.0,dial:100,sp:28,pw:80},
 {id:'dda40x',cat:'freight',wagons:10,name:'EMD DDA40X – "Centennial"',type:'Diesel engine',blurb:'Union Pacific\'s 6,600 hp giant: two 16-cylinder engines on one 30 m frame, the most powerful single-unit diesel ever built. Top speed 110 km/h.',vmax:30.56,acc:.85,brk:1.3,dial:120,sp:37,pw:100},
 {id:'f7',cat:'passenger',wagons:4,name:'EMD F7 – "Warbonnet"',type:'Diesel engine',blurb:'EMD\'s F7, 1949: the bulldog-nosed cab unit that pulled America\'s streamliners, 1,500 hp from a 16-567B. Santa Fe 315 in the red, yellow and silver "Warbonnet" of the Super Chief. Top speed 145 km/h.',vmax:40.28,acc:.7,brk:1.2,dial:160,sp:44,pw:85},
 {id:'nrclass',cat:'passenger',wagons:10,name:'Goninan NR class – NR27',type:'Diesel engine',blurb:'Australia\'s workhorse diesel, built at Newcastle and Perth from 1996: 4,020 hp and 132 tonnes. NR27 wears the blue and yellow of the Indian Pacific, with ten stainless steel cars behind it. Top speed 115 km/h.',vmax:31.94,acc:.85,brk:1.2,dial:120,sp:38,pw:95},
 {id:'black5',cat:'passenger',wagons:5,name:'LMS Class 5 – "Black Five"',type:'Steam engine',blurb:'Stanier\'s go-anywhere 4-6-0 of 1934: 842 were built. 45407 is a regular on the Jacobite, in lined black with maroon Mark 1 coaches. Top speed 145 km/h.',vmax:40.28,acc:.55,brk:1.1,dial:160,sp:40,pw:70},
 {id:'jupiter',cat:'passenger',wagons:3,name:'Central Pacific 60 – "Jupiter"',type:'Steam engine',blurb:'A wood-burning 4-4-0 built by Schenectady in 1868 and shipped round Cape Horn to California in pieces: blue, vermilion and polished brass, under a balloon stack made to catch the sparks. Top speed 95 km/h.',vmax:26.39,acc:.5,brk:1.0,dial:100,sp:34,pw:62},
 {id:'fortescue',cat:'freight',wagons:10,name:'EMD SD70J-BB – Fortescue 601',type:'Battery locomotive',blurb:'No diesel at all: 14.5 MWh of batteries turning eight axles. Braking puts some of the charge back, and it plugs in at each end of the line. Top speed 80 km/h.',vmax:22.22,acc:1.15,brk:1.35,dial:100,sp:27,pw:98},
 {id:'gp40',cat:'passenger',wagons:8,name:'EMD GP40-3 – "Rocky Mountaineer"',type:'Diesel engine',blurb:'A 3,000 hp road switcher, first built in the 1960s and since rebuilt. 8021 wears the Rocky Mountaineer\'s navy, white and gold, with eight glass-domed coaches behind it. Top speed 105 km/h.',vmax:29.17,acc:.75,brk:1.2,dial:120,sp:35,pw:85},
 {id:'gp9',cat:'freight',wagons:5,name:'EMD GP9 – "Geep"',type:'Diesel engine',blurb:'EMD\'s 1,750 hp general-purpose road switcher, 1954: a long hood, a cab and a short hood on one frame, the engine that replaced steam on branch lines everywhere. SRY Rail Link 128, blue with white stripes on its low nose, at work on Vancouver Island. Top speed 105 km/h.',vmax:29.17,acc:.8,brk:1.3,dial:120,sp:35,pw:90},
 {id:'zero',cat:'passenger',fit:'highspeed',wagons:5,name:'Hitachi/Kawasaki et al. 0 Series – "Dango-bana"',type:'Bullet train',blurb:'The first bullet train, 1964: ivory and blue, a round "dumpling" nose with a glowing cap, every axle motored. Top speed 220 km/h.',vmax:61.11,acc:.8,brk:1.4,dial:240,sp:73,pw:95},
 {id:'class710',cat:'passenger',fit:'commuter',wagons:2,name:'Bombardier Class 710 "Aventra"',type:'Electric train',blurb:'London Overground\'s four-car electric, built in Derby and at work out of Liverpool Street since 2020: walk-through cars, orange doors and a big raked windscreen. Top speed 120 km/h.',vmax:33.33,acc:1.7,brk:1.5,dial:140,sp:40,pw:85},
 {id:'cta7000',cat:'passenger',fit:'commuter',wagons:4,name:'CRRC 7000-series – Chicago "L"',type:'Electric train',blurb:'The newest cars on Chicago\'s elevated railway, built in the city since 2019: ribbed stainless steel with a bright blue face. Six short cars that slip round the tight corners of the Loop. Top speed 90 km/h.',vmax:25,acc:1.25,brk:1.5,dial:100,sp:30,pw:85},
 {id:'re460',cat:'passenger',fit:'commuter',wagons:6,name:'SBB/SLM/ABB Re 460',type:'Electric locomotive',blurb:'Swiss Federal Railways\' Lok 2000, 1991: a 6,100 kW Bo\'Bo\' styled by Pininfarina, in SBB red, hauling EW IV InterCity coaches with a driving trailer at the far end. Top speed 200 km/h.',vmax:55.56,acc:.85,brk:1.3,dial:240,sp:67,pw:90},
 {id:'wclass',cat:'tram',wagons:0,name:'MMTB W class (W8)',type:'Tram',blurb:'Melbourne\'s icon, 1923-56: a drop-centre bogie tram in green and gold with cream, its varnished saloons and sliding doors. Restored as W8s for the City Circle. Top speed 40 km/h on the City Circle.',vmax:11.11,acc:.9,brk:1.4,dial:60,sp:14,pw:35},
 {id:'zclass',cat:'tram',wagons:0,name:'Comeng Z class (Z3)',type:'Tram',blurb:'Comeng\'s 1979 Z3 from Dandenong: a 16.6 m single-unit bogie tram with AEG chopper control, three doors a side, in Yarra Trams white and green. Top speed 70 km/h.',vmax:19.44,acc:1.4,brk:1.6,dial:80,sp:24,pw:55},
 {id:'gclass',cat:'tram',wagons:0,name:'Alstom Flexity 2 – "G class"',type:'Tram',blurb:'Melbourne\'s next generation tram, built by Alstom in Dandenong from 2024: three low-floor sections, about 25 m long, four doors a side, 420 kW. Top speed 80 km/h.',vmax:22.22,acc:1.3,brk:1.6,dial:80,sp:27,pw:60},
 {id:'cablecar',cat:'tram',wagons:0,name:'San Francisco cable car (Powell-Hyde)',type:'Cable car',blurb:'Hallidie\'s idea of 1873, still climbing Nob Hill: no motor at all. The gripman pulls the grip lever to clamp the car onto the steel cable running under the street at 15 km/h, and lets go to stop. Top speed 15 km/h, the speed of the cable.',vmax:4.17,acc:1.0,brk:1.6,dial:20,sp:5,pw:20},
 {id:'remodelado',cat:'tram',wagons:0,name:'Carris Remodelado 543 (Lisbon)',type:'Tram',blurb:'Lisbon\'s little yellow tram: a four-wheeled car of the 1930s on 900 mm gauge, rebuilt in the 1990s with new motors and brakes, short enough for Alfama\'s corners and strong enough for its hills. Top speed 50 km/h.',vmax:13.89,acc:1.25,brk:1.7,dial:60,sp:18,pw:45},
 {id:'tgv',cat:'passenger',fit:'highspeed',wagons:6,name:'Alsthom TGV Sud-Est',type:'High-speed train',blurb:'France\'s first TGV, 1981: a power car at each end and articulated trailers between them, in the orange of the Paris-Lyon line. It set a world record of 380 km/h. Top speed 270 km/h.',vmax:75.0,acc:.9,brk:1.5,dial:300,sp:90,pw:100},
 {id:'ice3',cat:'passenger',fit:'highspeed',wagons:6,name:'Siemens/Bombardier Class 403 "ICE 3"',type:'High-speed train',blurb:'Germany\'s ICE 3, 2000: eight cars with the motors spread under every other one, strong enough for the 4% hills between Cologne and Frankfurt. The driver sits under a great egg of glass. Top speed 300 km/h.',vmax:83.33,acc:1.0,brk:1.6,dial:330,sp:100,pw:100},
 {id:'e5',cat:'passenger',fit:'highspeed',wagons:4,name:'Hitachi/Kawasaki E5 Series "Hayabusa"',type:'Bullet train',blurb:'Japan\'s fastest train: a 15 m nose to hush the boom at the tunnel mouths, and a red E6 coupled on behind as far as Morioka. Top speed 320 km/h.',vmax:88.89,acc:1.0,brk:1.6,dial:350,sp:105,pw:100},
 {id:'shinkansen',cat:'passenger',fit:'highspeed',wagons:6,name:'Hitachi/Kawasaki Shinkansen 500 Series',type:'Bullet train',blurb:'JR West\'s 500 series: a 15 m kingfisher-beak nose, a round body and a fighter-jet cockpit. Top speed 300 km/h.',vmax:83.33,acc:1.0,brk:1.6,dial:320,sp:100,pw:100}];
const JOBS=[
 {id:'logging',cat:'freight',eng:'gp9',engs:['gp9'],name:'Vancouver Island Log Run',kind:'freight',car:'logcar',cargo:'logs',yard:true,shed:true,
  blurb:'Start the engine out of the shed, collect the empty log cars from two sidings and load up at the logging camp. Then it\'s a long run through the forest, over a timber trestle and along the shore to the dock at Nanaimo, where the logs go onto a barge. Bring the empties home and put the engine to bed.'},
 {id:'scotsman',cat:'passenger',eng:'steam',engs:['steam','hst'],name:'The Flying Scotsman',kind:'terminus',car:'coach',pull:1.7,
  blurb:'The ten o\'clock from London King\'s Cross: York and its Minster, Durham on its hill, over the Tyne to Newcastle, then beside the North Sea past Bamburgh and Lindisfarne, over the border and into Edinburgh under the castle by teatime.'},
 {id:'mining',cat:'freight',eng:'fortescue',engs:['fortescue'],name:'Pilbara Iron Ore Mine',kind:'freight',car:'ore',cargo:'ore',
  blurb:'Fill the hoppers at the mine in the red Pilbara, cross the spinifex country and drop the ore onto the conveyor to the ship at the port.'},
 {id:'coal',cat:'freight',eng:'qj',engs:['qj'],name:'Jingpeng Pass: Daban to Jingpeng',kind:'freight',car:'coal',cargo:'coal',loadFar:true,yard:true,shed:true,pull:1.5,
  blurb:'Inner Mongolia, the last main line worked by steam: out of Daban engine shed, up the horseshoe curves and through the summit tunnel, over the Simingyi viaduct to the mine, and back over the pass with the coal.'},
 {id:'rathole',cat:'freight',eng:'diesel',engs:['diesel'],name:'The Rathole: Cincinnati to Chattanooga',kind:'freight',car:'flat',cargo:'goods',yard:true,shed:true,
  blurb:'Southern Railway freight, about 1950. Bring the engine out of the house at Ludlow, collect the empty flatcars from two sidings and load up at Lexington, Danville and Oneida. High Bridge and the tunnels of the Rathole lie between, then the Tennessee River and the wharf at Chattanooga. Bring the empties home and put the engine away.'},
 {id:'overland',cat:'freight',eng:'bigboy',engs:['bigboy','dda40x'],name:'The Overland Route: Cheyenne to Ogden',kind:'freight',car:'mixed',cargo:'mixed',yard:true,shed:true,pull:2.4,
  blurb:'Union Pacific\'s main line over the Rockies. Bring the giant out of the shops at Cheyenne, collect a mixed freight and storm Sherman Hill. Load machinery and crates at Laramie, coal at Rock Springs, sheep and cattle at Evanston; then down Echo Canyon and Weber Canyon, past the Devil\'s Slide, to Ogden.'},
 {id:'mountain',cat:'passenger',eng:'gp40',engs:['gp40'],name:'Rocky Mountaineer',kind:'terminus',car:'coach',pull:1.7,
  blurb:'Two days through the Rockies, all of it in daylight: Vancouver, the Fraser Canyon and a night in Kamloops, then the Spiral Tunnel, Lake Louise and Morant\'s Curve to Banff.'},
 {id:'highlands',cat:'passenger',eng:'black5',engs:['black5'],name:'The Jacobite',kind:'terminus',car:'coach',
  blurb:'The West Highland Line from Fort William to Mallaig: by day the Jacobite steam run along Loch Eil, over the Glenfinnan Viaduct (have your camera ready) and past the lochs to the harbour; or the night sleeper, arriving at dawn.'},
 {id:'indianpacific',cat:'passenger',eng:'nrclass',engs:['nrclass'],name:'Indian Pacific',kind:'terminus',car:'coach',pull:2.2,
  blurb:'Australia from ocean to ocean in about twelve minutes: leave Perth in the morning, Kalgoorlie at midday, dinner under the stars at Rawlinna on the Nullarbor, Adelaide the next day, Broken Hill that evening and Sydney the morning after. Then take the train back to Perth.'},
 {id:'limiteds',cat:'passenger',eng:'hudson',engs:['ea','hudson'],name:'The Chicago Limiteds',kind:'terminus',car:'coach',pull:1.1,
  scenes:{ea:'capitol',hudson:'century'},names:{ea:'Capitol Limited',hudson:'20th Century Limited'},
  blurb:'Two great trains of 1938 on one line out of Chicago. In Ohio it divides: the B&O diesel takes the Capitol Limited to Washington by Pittsburgh and Harpers Ferry; the Hudson takes the 20th Century Limited to New York along Lake Erie and down the Hudson River. By day, or overnight.'},
 {id:'superchief',cat:'passenger',eng:'f7',engs:['f7'],name:'Super Chief',kind:'terminus',car:'coach',pull:1.3,
  blurb:'The Santa Fe\'s "Train of the Stars" from Chicago to Los Angeles, about 1950: over the Mississippi, across the Kansas wheat, over Raton Pass to Albuquerque, past the red cliffs beside Route 66, over Canyon Diablo and down through the orange groves. Two nights on the way.'},
 {id:'pacific',cat:'passenger',eng:'jupiter',engs:['jupiter'],name:'The Pacific Railroad',kind:'terminus',car:'coach',plat:174,pull:2,
  blurb:'The Central Pacific in the 1870s: from the riverfront at Sacramento up through the gold country, round Cape Horn and over the Sierra Nevada in tunnels and timber snow sheds, down to Truckee and Reno, then across the Nevada desert beside the Humboldt River to Promontory in Utah.'},
 {id:'sydney',cat:'passenger',fit:'commuter',eng:'electric',engs:['electric'],name:'T1 North Shore Line',kind:'metro',car:'coach',
  blurb:'Sydney Town Hall to Hornsby over the Harbour Bridge, stopping at 11 stations.'},
 {id:'gotthard',cat:'passenger',fit:'commuter',eng:'re460',engs:['re460'],name:'The Gotthard Line',kind:'metro',car:'coach',pull:1.9,
  blurb:'Over the Alps from Zürich to Lugano by the old mountain line: along Lake Lucerne, round the loops at Wassen, where the same white church goes by three times, through the summit tunnel at Göschenen, and down past castles to palm trees by the lake.'},
 {id:'london',cat:'passenger',fit:'commuter',eng:'class710',engs:['class710'],name:'Liverpool Street to Chingford',kind:'metro',car:'coach',
  blurb:'A London commuter line: out of Liverpool Street\'s great glass train shed, over the brick arches through Bethnal Green and Hackney, across the Lea marshes and through the terraced suburbs of Walthamstow to Chingford by Epping Forest. Trains run at any hour, by day or by night.'},
 {id:'chicago',cat:'passenger',fit:'commuter',eng:'cta7000',engs:['cta7000'],plat:128,pull:1.35,name:'Chicago L – Brown Line',kind:'loop',car:'coach',
  blurb:'Chicago\'s elevated railway, from Kimball over the rooftops and back porches of the North Side, across the river and right round the Loop between the skyscrapers, then home again.'},
 {id:'tgvalpes',cat:'passenger',fit:'highspeed',eng:'tgv',engs:['tgv'],name:'TGV Paris to the Alps',kind:'metro',car:'coach',
  blurb:'From Paris Gare de Lyon across the farmland of Burgundy and over the Saône viaduct to the junction. Set the points: straight on climbs into the snowy Alps to Bourg-Saint-Maurice, the other way runs down to Lyon Part-Dieu.'},
 {id:'tohoku',cat:'passenger',fit:'highspeed',eng:'e5',engs:['e5'],tail:'e6',pull:1.7,name:'The Hayabusa',kind:'terminus',car:'coach',
  blurb:'Tokyo to Hokkaido at 320 km/h: past Sendai and the pine islands of Matsushima to Morioka, where you uncouple the red E6, then through the snowy mountains to Aomori and under the sea by the Seikan Tunnel. Couple up to the E6 again on the way home.'},
 {id:'cologne',cat:'passenger',fit:'highspeed',eng:'ice3',engs:['ice3'],pull:1.7,name:'ICE Cologne to Frankfurt',kind:'metro',car:'coach',
  blurb:'Germany\'s fastest line. Out of Cologne under the cathedral and over the Rhine on the Hohenzollern Bridge, then up and down over the Westerwald and the Taunus beside the motorway, tunnel after tunnel at 300 km/h, past the airport and into Frankfurt under the bank towers.'},
 {id:'melbourne',cat:'tram',eng:'wclass',engs:['wclass','zclass','gclass'],name:'Melbourne City Circle',kind:'loop',car:'coach',first:'Flinders Street Station',
  blurb:'Round Melbourne\'s CBD on the free City Circle: Flinders Street Station, Docklands, Melbourne Central, the State Library and Parliament House. Stop at the red lights, and watch for the traffic crossing your path.'},
 {id:'sanfrancisco',cat:'tram',eng:'cablecar',engs:['cablecar'],name:'Powell-Hyde Cable Car',kind:'loop',car:'coach',first:'Powell & Market',
  blurb:'San Francisco\'s cable car from Powell & Market: up Powell St past Union Square and over Nob Hill, past the Cable Car Barn, up Hyde St over Russian Hill and down past Lombard Street to Fisherman\'s Wharf and Aquatic Park. Turn the car on the turntable and ride back.'},
 {id:'lisboa',cat:'tram',eng:'remodelado',engs:['remodelado'],plat:28,name:'Lisbon Tram 28',kind:'metro',car:'coach',
  blurb:'Lisbon\'s famous 28: from Martim Moniz up to Graça, down through the narrow lanes of Alfama past the viewpoint and the cathedral, across the Baixa, up to Chiado, down to São Bento and up again to the Basilica of Estrela and Prazeres. Steep hills, tight corners and houses close enough to touch.'},
 {id:'shinkansen',cat:'passenger',fit:'highspeed',eng:'shinkansen',engs:['shinkansen','zero'],name:'Tōkaidō Shinkansen',kind:'metro',car:'coach',
  blurb:'Tokyo to Shin-Osaka by day: past Mount Fuji and over the Sekigahara pass to Kyoto, then along the Yodo river into Osaka.'}];


/* ---------- world state ---------- */
let SC=null,LOC=null,TR=null,HF=null,GX0=0,GZ0=0,GNX=1,GNZ=1,TST=20;
const STATIC=[];
let TERRAIN=null,HFTEX=null,HFI=[0,0,1],GRASSW=null,DTF=null,WATER=null,TREES=[],STN=[],ANIMS=[],BOATS=[],SNOW=null,PEOPLE=null,WIRES=false,SITES={};
const occupied=[];
const F_TUN=1,F_BRIDGE=2,F_TT=4,F_NOBRIDGE=8;

/* ---------- track: open or closed centripetal Catmull-Rom, resampled every ~2 m ---------- */
const idx=i=>TR.closed?mod(i,TR.N):clamp(i,0,TR.N-1);
const wrapS=s=>TR.closed?mod(s,TR.L):clamp(s,0,TR.L);
const sI=s=>idx(Math.round(wrapS(s)/TR.ds));
const sDist=(a,b)=>TR.closed?mod(b-a,TR.L):b-a;      /* forward distance from a to b */
function trackAt(s){const f=wrapS(s)/TR.ds;const i=Math.floor(f);return lerp3(TR.P[idx(i)],TR.P[idx(i+1)],f-i)}
function tanAt(s){return TR.T[sI(s)]}
function buildTrack(pts,closed){const n=pts.length;
  const cr=(p0,p1,p2,p3,t)=>{const d=(a,b)=>Math.pow(Math.hypot(b[0]-a[0],b[1]-a[1],b[2]-a[2]),.5)||1e-4;const t0=0,t1=d(p0,p1),t2=t1+d(p1,p2),t3=t2+d(p2,p3);const u=lerp(t1,t2,t);
    const L1=(A,B,ta,tb)=>lerp3(A,B,(u-ta)/(tb-ta));const A1=L1(p0,p1,t0,t1),A2=L1(p1,p2,t1,t2),A3=L1(p2,p3,t2,t3);return L1(L1(A1,A2,t0,t2),L1(A2,A3,t1,t3),t1,t2)};
  const Q=closed?pts:[sub3(sc3(pts[0],2),pts[1]),...pts,sub3(sc3(pts[n-1],2),pts[n-2])];const dense=[];const SUB=120;
  if(closed){for(let k=0;k<n;k++){const p0=pts[(k-1+n)%n],p1=pts[k],p2=pts[(k+1)%n],p3=pts[(k+2)%n];for(let j=0;j<SUB;j++)dense.push(cr(p0,p1,p2,p3,j/SUB))}}
  else{for(let k=0;k<n-1;k++)for(let j=0;j<SUB;j++)dense.push(cr(Q[k],Q[k+1],Q[k+2],Q[k+3],j/SUB));dense.push(pts[n-1])}
  const DN=dense.length,cum=[0];const segN=closed?DN:DN-1;for(let k=1;k<=segN;k++){const a=dense[k-1],b=dense[k%DN];cum.push(cum[k-1]+Math.hypot(b[0]-a[0],b[1]-a[1],b[2]-a[2]))}
  const L=cum[segN];const N=closed?Math.round(L/2):Math.round(L/2)+1,ds=closed?L/N:L/(N-1);const P=[];let j=0;
  for(let k=0;k<N;k++){const s=Math.min(k*ds,L-1e-6);while(j<segN-1&&cum[j+1]<s)j++;const t=(s-cum[j])/(cum[j+1]-cum[j]);P.push(lerp3(dense[j],dense[(j+1)%DN],clamp(t,0,1)))}
  const ix=i=>closed?mod(i,N):clamp(i,0,N-1);const T=[],Rt=[];for(let k=0;k<N;k++){const t=nrm3(sub3(P[ix(k+1)],P[ix(k-1)]));T.push(t);Rt.push(nrm3([-t[2],0,t[0]]))}
  const grid=new Map();P.forEach((p,k)=>{const key=(Math.floor(p[0]/32)+2000)*4000+Math.floor(p[2]/32)+2000;let a=grid.get(key);if(!a)grid.set(key,a=[]);a.push(k)});
  return{L,N,NS:N,ds,P,T,Rt,grid,closed,flag:new Uint8Array(N)}}
function nearestTrack(x,z){const cx=Math.floor(x/32),cz=Math.floor(z/32);let best=1e12,bi=-1;
  for(let a=-2;a<=2;a++)for(let b=-2;b<=2;b++){const arr=TR.grid.get((cx+a+2000)*4000+cz+b+2000);if(!arr)continue;for(const k of arr){const p=TR.P[k];const d=(p[0]-x)**2+(p[2]-z)**2;if(d<best){best=d;bi=k}}}
  return[Math.sqrt(best),bi]}
function nearestS(x,z){let best=1e18,bi=0;TR.P.forEach((p,k)=>{const d=(p[0]-x)**2+(p[2]-z)**2;if(d<best){best=d;bi=k}});return bi*TR.ds}
function flagRange(a,b,f){for(let s=a;s<=b;s+=TR.ds/2)TR.flag[sI(s)]|=f}
const inFlag=(s,f)=>(TR.flag[sI(s)]&f)!==0;
function heightAt(x,z){const W=GNX+1;const gx=clamp((x-GX0)/TST,0,GNX-.001),gz=clamp((z-GZ0)/TST,0,GNZ-.001);const i=Math.floor(gx),j=Math.floor(gz),fx=gx-i,fz=gz-j;
  return lerp(lerp(HF[j*W+i],HF[j*W+i+1],fx),lerp(HF[(j+1)*W+i],HF[(j+1)*W+i+1],fx),fz)}
function addStatic(m,M=I4){STATIC.push({m,M})}
const fr=(i,lat,up)=>{i=idx(i);const P=TR.P[i],R=TR.Rt[i],T=TR.T[i];return{at:[P[0]+R[0]*lat,P[1]+up,P[2]+R[2]*lat],R:basis([-R[0],0,-R[2]],[0,1,0],T)}};
const frS=(s,lat,up)=>fr(sI(s),lat,up);
const placeIn=(F,lp)=>{const R=F.R;return[F.at[0]+R[0]*lp[0]+R[3]*lp[1]+R[6]*lp[2],F.at[1]+R[1]*lp[0]+R[4]*lp[1]+R[7]*lp[2],F.at[2]+R[2]*lp[0]+R[5]*lp[1]+R[8]*lp[2]]};
const mulR=(A,B)=>{const o=[];for(let c=0;c<3;c++)for(let r=0;r<3;r++)o[c*3+r]=A[r]*B[c*3]+A[3+r]*B[c*3+1]+A[6+r]*B[c*3+2];return o};
const onGround=(F,dy=0)=>{F.at[1]=heightAt(F.at[0],F.at[2])+dy;return F};
function ribP(prof,i0,cnt){const p=[],i=[];const m=prof.length;
  for(let k=0;k<cnt;k++){const s=idx(i0+k);const P=TR.P[s],R=TR.Rt[s];for(const[a,b]of prof)p.push(P[0]+R[0]*a,P[1]+b,P[2]+R[2]*a)}
  for(let k=0;k<cnt-1;k++){for(let j=0;j<m-1;j++){const a=k*m+j,b=k*m+j+1,c=a+m,d=b+m;i.push(a,b,c,b,d,c)}}return{p,n:computeNormals(p,i),i}}
function ribSharp(gb,prof,i0,cnt,o){for(let j=0;j<prof.length-1;j++)gb.add(ribP([prof[j],prof[j+1]],i0,cnt),o)}
function okPlace(x,z,r){for(const o of occupied)if((o[0]-x)**2+(o[1]-z)**2<(o[2]+r)**2)return false;return x>GX0+20&&z>GZ0+20&&x<GX0+GNX*TST-20&&z<GZ0+GNZ*TST-20}

/* ---------- terrain: rectangular height grid around the route ---------- */
function buildTerrain(){let mn=[1e9,1e9],mx=[-1e9,-1e9];for(const p of TR.P.concat((SC.extra||[]).map(q=>[q[0],0,q[1]]))){mn=[Math.min(mn[0],p[0]),Math.min(mn[1],p[2])];mx=[Math.max(mx[0],p[0]),Math.max(mx[1],p[2])]}   // SC.extra: more ground to cover (a branch line)
  const M=SC.margin||800;TST=SC.cell||20;GX0=Math.floor((mn[0]-M)/TST)*TST;GZ0=Math.floor((mn[1]-M)/TST)*TST;GNX=Math.ceil((mx[0]-mn[0]+2*M)/TST);GNZ=Math.ceil((mx[1]-mn[1]+2*M)/TST);
  const W=GNX+1,n=W*(GNZ+1);HF=new Float32Array(n);const DT=new Float32Array(n);
  for(let r=0;r<=GNZ;r++)for(let c=0;c<=GNX;c++){const x=GX0+c*TST,z=GZ0+r*TST;let h=SC.nat(x,z);const[d,k]=nearestTrack(x,z);
    const ty=k>=0?TR.P[k][1]:0;if(k>=0&&!(TR.flag[k]&(F_TUN|F_BRIDGE))&&h>ty-6)h=lerp(ty-.65,h,sstep(TST*1.05,TST*1.05+(SC.flatW||40),d));
    if(k>=0&&(TR.flag[k]&F_TUN)&&d<TST*1.2+18)h=Math.max(h,ty+11-Math.max(0,d-18)*.25);  /* keep the hill over every tunnel */  /* every terrain cell the track crosses sits below the ballast */if(SC.post)h=SC.post(x,z,h,d,k);HF[r*W+c]=h;DT[r*W+c]=k>=0?d:999}
  const p=new Float32Array(n*3),nn=new Float32Array(n*3),c=new Float32Array(n*3),m=new Float32Array(n*3),u=new Float32Array(n*2);const G=SC.g;GRASSW=new Float32Array(n);
  const H=(r,cc)=>HF[clamp(r,0,GNZ)*W+clamp(cc,0,GNX)];
  for(let r=0;r<=GNZ;r++)for(let cc=0;cc<=GNX;cc++){const k=r*W+cc,x=GX0+cc*TST,z=GZ0+r*TST,h=HF[k];p.set([x,h,z],k*3);
    const N=nrm3([H(r,cc-1)-H(r,cc+1),2*TST,H(r-1,cc)-H(r+1,cc)]);nn.set(N,k*3);const nz=fbm(x/45,z/45,2,99),slope=1-N[1];
    const kt=DT[k]<60?nearestTrack(x,z)[1]:-1;const tun=kt>=0&&(TR.flag[kt]&F_TUN)&&h>TR.P[kt][1]+4;
    let wgv=tun?0:1-sstep(2.6,6.5,DT[k]+nz*1.5);let wr=sstep(.2,.42,slope+nz*.05)*(SC.rockK||1);
    let ws=G.snowL>-900?sstep(G.snowL-10,G.snowL+10,h+nz*30)*(1-sstep(.35,.55,slope)):0;if(SC.snow)ws=Math.max(ws,(1-sstep(.28,.5,slope))*.95);
    let wsa=G.sandL>-900?1-sstep(G.sandL-.5,G.sandL+.9,h-nz*1.2):0;if(h<SC.water+.2)wsa=1;if(SC.sandF)wsa=Math.max(wsa,SC.sandF(x,z,h,nz));
    if(SC.paveF&&!tun)wgv=Math.max(wgv,SC.paveF(x,z));let rem=1-wgv;wr*=rem;rem-=wr;ws*=rem;rem-=ws;wsa*=rem;const wg=Math.max(rem-wsa,0);
    let avg=0;for(const[dr,dc]of[[-2,0],[2,0],[0,-2],[0,2],[-2,-2],[2,2],[-2,2],[2,-2]])avg+=H(r+dr,cc+dc);avg/=8;const ao=clamp(1-Math.max(avg-h,0)*.09,.5,1);
    c.set([wg,wr,ws],k*3);m.set([wsa,wgv,ao],k*3);u.set([cc/GNX,r/GNZ],k*2);GRASSW[k]=wg*(SC.grassK?SC.grassK(x,z,h):1)}
  const idxA=new Uint32Array(GNX*GNZ*6);let q=0;for(let r=0;r<GNZ;r++)for(let cc=0;cc<GNX;cc++){const a=r*W+cc,b=a+1,c2=a+W,d=c2+1;idxA[q++]=a;idxA[q++]=c2;idxA[q++]=b;idxA[q++]=b;idxA[q++]=c2;idxA[q++]=d}
  TERRAIN=mkMesh(upGeo({p,n:nn,c,m,u,i:idxA}),{cast:false,terrain:true});DTF=DT}
function clearGrassDisc(x,z,r){const W=GNX+1;const c0=Math.max(0,Math.floor((x-r-GX0)/TST)),c1=Math.min(GNX,Math.ceil((x+r-GX0)/TST)),r0=Math.max(0,Math.floor((z-r-GZ0)/TST)),r1=Math.min(GNZ,Math.ceil((z+r-GZ0)/TST));
  for(let rr=r0;rr<=r1;rr++)for(let cc=c0;cc<=c1;cc++){const vx=GX0+cc*TST,vz=GZ0+rr*TST;if((vx-x)**2+(vz-z)**2<r*r)GRASSW[rr*W+cc]=0}}

/* ---------- track bed, buffer stops, bridges, tunnels ---------- */
function buildTrackBed(){if(SC.street){   // tram track in the street: grooved rail set flush in the road, no ballast or sleepers
    /* SC.gauge (m, standard 1.435), SC.slot: a cable car's slot between the rails; SC.railSkip(s): where the line runs
       over its own track again (San Francisco's turntable stubs, drawn once) */
    const G=(SC.gauge||1.435)/2,skip=SC.railSkip||(()=>false);const runs=[];let a=-1;for(let k=0;k<=TR.N;k++){const ok=k<TR.N&&!skip(k*TR.ds);if(ok&&a<0)a=k;if(!ok&&a>=0){runs.push([a,k]);a=-1}}
    for(const[r0,r1]of runs)for(let c0=r0;c0<r1;c0+=100){const c1=Math.min(c0+100,r1);const g=new GB();for(const o of[-G,G]){ribSharp(g,[[o-.036,.155],[o+.036,.155]],c0,c1-c0+1,{c:0xc2c6cc,r:.22,m:.95});
      ribSharp(g,[[o+(o>0?-.08:.04),.153],[o+(o>0?-.04:.08),.153]],c0,c1-c0+1,{c:0x18191a,r:.9})}
      if(SC.slot){for(const o of[-.03,.03])ribSharp(g,[[o-.025,.154],[o+.025,.154]],c0,c1-c0+1,{c:0xb4b8be,r:.3,m:.9});ribSharp(g,[[-.009,.156],[.009,.156]],c0,c1-c0+1,{c:0x0e0f10,r:.9})}
      addStatic(g.mesh({cast:false}))}return}
  const CH=100,ballast=[[-2.4,-.68],[-1.55,-.17],[1.55,-.17],[2.4,-.68]];const rail=o=>[[o-.04,-.17],[o-.04,.12],[o+.04,.12],[o+.04,-.17]];
  const runs=[];let a=-1;for(let k=0;k<TR.N;k++){const ok=!(TR.flag[k]&F_TT);if(ok&&a<0)a=k;if((!ok||k===TR.N-1)&&a>=0){runs.push([a,ok?k:k-1]);a=-1}}
  for(const[r0,r1]of runs)for(let c0=r0;c0<r1;c0+=CH){const c1=Math.min(c0+CH,r1)+(TR.closed&&r1===TR.N-1?1:0);const cnt=c1-c0+1;if(cnt<2)continue;const g=new GB();
    ribSharp(g,ballast,c0,cnt,{c:SC.ballast||0x7a746b,r:.95,mode:1});
    for(const o of[-.7175,.7175]){ribSharp(g,rail(o),c0,cnt,{c:0x5a4a40,r:.6,m:.5,mode:6});ribSharp(g,[[o-.036,.123],[o+.036,.123]],c0,cnt,{c:0xc4c7cb,r:.2,m:1})}
    for(let s=c0*TR.ds;s<(c1)*TR.ds;s+=SC.slStep?SC.slStep(s):.65){const p=trackAt(s),t=tanAt(s);g.box(2.6,.13,.26,{c:SC.sleeper||0x5a4a3c,r:.9,mode:SC.sleeper?3:2,R:basis([t[2],0,-t[0]],[0,1,0],t),at:[p[0],p[1]-.1,p[2]]})}
    addStatic(g.mesh())}
  if(!TR.closed)for(const[s,d]of[[.6,-1],[TR.L-.6,1]]){if(inFlag(s,F_TT))continue;const F=frS(s,0,0);const g=new GB();const rd=0xb02a1f;g.box(2.6,.35,.35,{c:rd,r:.5,R:F.R,at:placeIn(F,[0,.95,0])});
    for(const x of[-.9,.9]){g.box(.25,1.1,.25,{c:0x2a2a2a,R:F.R,at:placeIn(F,[x,.45,-d*.2])});g.cz(.14,.35,{c:0x222222,R:F.R,at:placeIn(F,[x,.95,d*.28])})}
    g.box(.5,.3,.05,{c:0xffffff,R:F.R,at:placeIn(F,[0,1.25,d*.19])});addStatic(g.mesh())}}
function buildBridges(){const g=new GB();let run=[];const flush=()=>{if(run.length<2){run=[];return}const i0=idx(run[0]-3),cnt=run.length+6;
    ribSharp(g,[[-2.2,-1.6],[-2.2,-.66],[2.2,-.66],[2.2,-1.6],[-2.2,-1.6]],i0,cnt,{c:0x7a756e,r:.85,mode:7});
    for(const sx of[-1,1]){const a=sx*2.35,b=sx*2.2;ribSharp(g,sx<0?[[a,-.66],[a,.75],[b,.75],[b,-.66]]:[[b,-.66],[b,.75],[a,.75],[a,-.66]],i0,cnt,{c:SC.bridgeCol||0x7c3426,r:.5,m:.4,mode:6})}
    for(let k=0;k<cnt;k+=5){const i=idx(i0+k),P=TR.P[i],gy=heightAt(P[0],P[2]);if(gy<P[1]-2.5){const F=fr(i,0,0);const h=P[1]-1.6-(gy-1.5);g.box(4.2,h,1.6,{c:0x948e86,r:.9,mode:7,R:F.R,at:[P[0],P[1]-1.6-h/2,P[2]]})}}
    run=[]};
  for(let k=0;k<TR.N;k++){const P=TR.P[k];if(!(TR.flag[k]&(F_TUN|F_NOBRIDGE|F_TT))&&heightAt(P[0],P[2])<P[1]-2.2)run.push(k);else flush()}flush();if(!g.empty)addStatic(g.mesh())}
/* tunnels: an arched concrete lining, sooty low down, with a walkway and handrail on one side, cable trays on the
   other and lamps on the wall. Where an underground station sits the tunnel opens into a wide vaulted hall: tiled
   walls with a coloured band, a painted vault with two rows of hanging light strips, columns along the platform, and
   end walls closing the vault down to the running tunnel. */
const TUN_W=4.4,TUN_SP=3.0;                                         // running tunnel: half-width, springing height
const tunArch=lat=>TUN_SP+Math.sqrt(Math.max(0,TUN_W*TUN_W-lat*lat));
const STN_R=8.6,STN_L=4.6,STN_SP=4.6,STN_RISE=3.2;                    // station hall: platform wall, track wall, vault
const stnVault=lat=>{const c=(STN_R-STN_L)/2,hw=(STN_R+STN_L)/2,u=(lat-c)/hw;return STN_SP+STN_RISE*Math.sqrt(Math.max(0,1-u*u))};
const STN_BAND={'Town Hall':0x8a4a2c,'Wynyard':0x2f6b4f};
function buildTunnels(){const runs=[];let a=-1;for(let k=0;k<TR.N;k++){const t=TR.flag[k]&F_TUN;if(t&&a<0)a=k;if((!t||k===TR.N-1)&&a>=0){runs.push([a,k]);a=-1}}
  for(const[r0,r1]of runs){const g=new GB(),lg=new GB();
    const segs=[];let cur=null;for(let k=r0;k<=r1;k++){const st=STN.find(q=>q.under&&Math.abs(sDist(q.s,k*TR.ds))<q.len/2+6);const w=st?1:0;if(!cur||cur.w!==w){cur={w,a:k,b:k,st};segs.push(cur)}else cur.b=k}
    const lstep=Math.max(1,Math.round(10/TR.ds));
    for(const sg of segs){const n=sg.b-sg.a+2;
      if(!sg.w){
        const arc=[];for(let j=0;j<=12;j++){const t=j/12*PI;arc.push([TUN_W*Math.cos(t),TUN_SP+TUN_W*Math.sin(t)])}
        ribSharp(g,[[TUN_W,-.7],...arc,[-TUN_W,-.7]],sg.a,n,{c:0x86888a,r:.92,mode:3});
        for(const x of[TUN_W-.03,-TUN_W+.03])ribSharp(g,x>0?[[x,-.7],[x,1.3]]:[[x,1.3],[x,-.7]],sg.a,n,{c:0x55534f,r:.95,mode:3});   // soot and damp low down
        ribSharp(g,[[-TUN_W,-.7],[TUN_W,-.7]],sg.a,n,{c:0x3e3b37,r:.95,mode:3});
        ribSharp(g,[[TUN_W-.02,.45],[3.25,.45],[3.25,-.7]],sg.a,n,{c:0x77736c,r:.9,mode:3});                          // the walkway
        ribSharp(g,[[3.32,1.42],[3.38,1.42]],sg.a,n,{c:0xd8b020,r:.5,m:.3});                                          // its handrail
        for(const y of[1.7,2.05,2.4])ribSharp(g,[[-TUN_W+.04,y],[-TUN_W+.32,y],[-TUN_W+.32,y+.1]],sg.a,n,{c:0x2a2b2d,r:.7,m:.3});   // cable trays
        for(let k=sg.a;k<=sg.b;k+=lstep){const F=fr(k,TUN_W-.12,3.4);lg.box(.18,.22,1.1,{c:0xfff1d0,e:7,R:F.R,at:F.at});const F2=fr(k,-TUN_W+.1,2.9);lg.box(.1,.1,.1,{c:0x40ff60,e:3,R:F2.R,at:F2.at})}
      }else{
        const band=STN_BAND[sg.st.name]||0x2f5a7a,TL={c:0xc9c7c1,r:.35,mode:10},VA={c:0xb2b1ad,r:.7,mode:6};
        const vault=[];for(let j=0;j<=14;j++){const lat=STN_R-(STN_R+STN_L)*j/14;vault.push([lat,stnVault(lat)])}
        ribSharp(g,[[STN_R,-.7],[STN_R,STN_SP]],sg.a,n,TL);ribSharp(g,[[-STN_L,STN_SP],[-STN_L,-.7]],sg.a,n,TL);
        ribSharp(g,vault,sg.a,n,VA);
        ribSharp(g,[[-STN_L,-.7],[STN_R,-.7]],sg.a,n,{c:0x3e3b37,r:.95,mode:3});
        for(const[x,dx]of[[STN_R-.02,-1],[-STN_L+.02,1]]){const B={c:band,r:.3,mode:10};const pr=[[x,2.35],[x,2.75]];ribSharp(g,dx<0?pr:pr.reverse(),sg.a,n,B);
          const lo=[[x,dx<0?1.0:-.7],[x,1.0+(dx<0?1.1:1.6)]];ribSharp(g,dx<0?lo:lo.reverse(),sg.a,n,{c:0x7d725e,r:.35,mode:10})}   // band and a darker dado
        ribSharp(g,[[STN_R-.01,STN_SP],[STN_R-.01,STN_SP+.25]],sg.a,n,{c:band,r:.4});ribSharp(g,[[-STN_L+.01,STN_SP+.25],[-STN_L+.01,STN_SP]],sg.a,n,{c:band,r:.4});  // cornice
        const ls=Math.max(1,Math.round(4/TR.ds));
        for(let k=sg.a;k<=sg.b;k+=ls)for(const lat of[.6,5.0]){const y=stnVault(lat)-.7,F=fr(k,lat,y);lg.box(.35,.1,Math.max(1,ls*TR.ds-.6),{c:0xfffbea,e:5,R:F.R,at:F.at});
          if((k-sg.a)%(ls*3)===0)g.seg(placeIn(F,[0,.05,0]),placeIn(fr(k,lat,stnVault(lat)),[0,0,0]),.02,{c:0x333333,m:.6})}
        const cs=Math.max(1,Math.round(9/TR.ds));
        for(let k=sg.a+cs;k<sg.b-2;k+=cs){const F=fr(k,5.3,1);const h=stnVault(5.3)-1;g.cyl(.3,.3,h,14,{c:0xd8d2c2,r:.4,m:.1,R:F.R,at:placeIn(F,[0,h/2,0])});g.cyl(.42,.42,.4,14,{c:band,r:.4,R:F.R,at:placeIn(F,[0,.2,0])})}
        const as=Math.max(1,Math.round(12/TR.ds)),AD=[0xd23a2a,0x2a7ad2,0xf2b21b,0x3aa65a,0x8a3ab2,0xf06a1a];
        for(let k=sg.a+as/2|0,q=0;k<sg.b-2;k+=as,q++){const F=fr(k,-STN_L+.06,3.0);g.box(.06,2.0,3.4,{c:0x1a1a1a,r:.4,m:.3,R:F.R,at:F.at});g.box(.07,1.8,3.2,{c:AD[q%AD.length],r:.5,e:.35,R:F.R,at:F.at})}   // lit poster panels
        // the ends of the hall: close the vault down to the running tunnel
        for(const k of[sg.a,sg.b+1]){const F=fr(k,0,0),wc={c:0xc9c7c1,r:.4,mode:10,R:F.R};
          // (a frame's local +x is the left, -lat)
          g.box(STN_R-TUN_W+.1,8.8,.6,{...wc,at:placeIn(F,[-(STN_R+TUN_W)/2,3.7,0])});
          for(let lat=-TUN_W;lat<TUN_W-.01;lat+=.4){const x=lat+.2,y0=tunArch(Math.max(Math.abs(lat),Math.abs(lat+.4)))-.05,y1=stnVault(x)+.3;if(y1>y0)g.box(.44,y1-y0,.6,{...wc,at:placeIn(F,[-x,(y0+y1)/2,0])})}
          g.box(STN_L-TUN_W+.3,8.8,.6,{...wc,at:placeIn(F,[(STN_L+TUN_W)/2,3.7,0])})}}}
    for(const k of[r0,r1]){const F=fr(k,0,0);const g2=new GB();for(const x of[-6.5,6.5])g2.box(4,9,1.2,{c:0xa39a8a,r:.9,mode:7,R:F.R,at:placeIn(F,[x,3.8,0])});g2.box(17,3,1.2,{c:0xa39a8a,r:.9,mode:7,R:F.R,at:placeIn(F,[0,7.3,0])});addStatic(g2.mesh({cast:true}))}
    addStatic(g.mesh());addStatic(lg.mesh({cast:false}))}}
/* overhead wires for the electric train */
function buildWires(){const g=new GB();const step=25;let prev=null;const last=TR.closed?TR.N:TR.N-1;
  for(let k=0;k<=last;k+=step){const i=idx(k);const tun=TR.flag[i]&F_TUN;const cw=placeIn(fr(i,0,0),[0,5.62,0]),mw=placeIn(fr(i,0,0),[0,tun?5.9:6.5,0]);
    if(!tun&&!(TR.flag[i]&F_TT)){const F=fr(i,-3.4,-.7);g.box(.28,7.7,.28,{c:0x7d8288,r:.5,m:.7,R:F.R,at:placeIn(F,[0,3.85,0])});g.box(3.6,.12,.12,{c:0x7d8288,r:.5,m:.7,R:F.R,at:placeIn(F,[1.7,6.7,0])});g.seg(cw,mw,.04,{c:0x333333,m:.5})}
    if(prev){g.seg(prev[0],cw,.035,{c:0x3a3022,r:.4,m:.8});if(!tun)g.seg(prev[1],mw,.035,{c:0x3a3022,r:.4,m:.8})}prev=[cw,mw]}
  addStatic(g.mesh({cast:false}))}

/* ---------- stations ---------- */
/* station: {name,s,len,style,under,people}; platform is on the right of the track (+lat) */
function buildStation(st){const n=Math.round(st.len/TR.ds),i0=sI(st.s-st.len/2),ic=sI(st.s);const g=new GB(),sg=new GB();const sty=st.style;
  if(sty==='tram'){st.i0=i0;st.n=n;st.ps=i0*TR.ds;st.PL=n*TR.ds;st.ic=ic;buildTramStop(st,i0,n);STN.push(st);return}
  if(sty==='cable'){st.i0=i0;st.n=n;st.ps=i0*TR.ds;st.PL=n*TR.ds;st.ic=ic;buildCableStop(st,i0,n);STN.push(st);return}
  if(sty==='lisboa'){st.i0=i0;st.n=n;st.ps=i0*TR.ds;st.PL=n*TR.ds;st.ic=ic;buildLisStop(st,i0,n);STN.push(st);return}
  if(sty==='ell'){buildEll(st,i0,n);STN.push(st);return}
  if(sty==='country'){ // old brick platform wall, sandstone coping, gravel-and-tar top, a white safety line
    ribSharp(g,[[1.72,-.7],[1.72,.82]],i0,n+1,{c:0x9a5a40,r:.88,mode:4});ribSharp(g,[[1.66,.82],[1.66,1.02],[2.3,1.02]],i0,n+1,{c:0xcfc4aa,r:.8,mode:7});
    ribSharp(g,[[2.3,1.0],[5.8,1.0],[5.8,-.9]],i0,n+1,{c:0x8a847a,r:.9,mode:1});ribSharp(g,[[2.32,1.026],[2.5,1.026]],i0,n+1,{c:0xeeeae0,r:.6})}
  else if(sty==='timber'){   // the 1870s: planks on timber walls (pacific.js)
    ribSharp(g,[[1.72,-.7],[1.72,1.0]],i0,n+1,{c:0x7a6048,r:.92,mode:2});ribSharp(g,[[1.72,1.0],[2.0,1.0]],i0,n+1,{c:0xb09a78,r:.88});ribSharp(g,[[2.0,1.0],[5.8,1.0]],i0,n+1,{c:0x9a8060,r:.9,mode:2});ribSharp(g,[[5.8,1.0],[5.8,-.9]],i0,n+1,{c:0x7a6048,r:.92,mode:2});for(let k=0;k<n;k++){const F=fr(idx(i0+k),3.9,1.006);g.box(3.8,.012,.05,{c:0x5a4836,r:1,R:F.R,at:F.at})}}
  else{const pw=st.under?STN_R-.05:5.8;ribSharp(g,[[1.72,-.7],[1.72,1.0],[pw,1.0],[pw,-.9]],i0,n+1,{c:st.under?0x8f8a82:0xb3ada2,r:st.under?.6:.85,mode:3});ribSharp(g,[[1.76,1.012],[2.2,1.012]],i0,n+1,{c:0xf2c21b,r:.6})}
  if(!st.under)for(const e of[i0,idx(i0+n)]){const F=fr(e,3.76,.15);g.box(4.08,1.7,.3,{c:0xa59f94,r:.9,mode:7,R:F.R,at:F.at})}
  const sign=(k,lat,h)=>{const F=fr(k,lat,1.0);if(!st.under)for(const z of[-1.5,1.5])g.cyl(.05,.05,h,8,{c:sty==='timber'?0x6a3a28:0x223047,r:.5,m:.4,R:F.R,at:placeIn(F,[0,h/2,z])});sg.box(.08,.8,3.6,{c:0xffffff,r:.5,R:F.R,at:placeIn(F,[0,h-.2,0])})};
  const sk=Math.max(10,Math.round(n/6));for(let k=sk;k<n;k+=Math.max(sk,Math.round(n/3)))sign(idx(i0+k),st.under?STN_R-.12:4.9,st.under?2.4:2.5);
  if(sty==='country')heritageStation(g,st,i0,n,ic);
  if(sty==='sydney'||sty==='city'){const roofC=sty==='sydney'?0xd9dcde:0x6d7378;for(let k=6;k<n-6;k+=8){const F=fr(idx(i0+k),3.8,1.0);g.cyl(.1,.1,3.4,8,{c:0x2a3a4a,m:.5,r:.4,R:F.R,at:placeIn(F,[0,1.7,0])})}
    for(let k=4;k<n-4;k+=Math.max(1,Math.round(8/TR.ds))){const F=fr(idx(i0+k),3.7,4.4);g.box(5.6,.18,8.4,{c:roofC,r:.45,m:.4,mode:6,R:mulR(F.R,eul([0,0,.06])),at:F.at})}
    for(let k=10;k<n-10;k+=20){const F=fr(idx(i0+k),4.8,1.0);g.box(1.8,.1,.5,{c:0x5a5f66,m:.5,R:F.R,at:placeIn(F,[0,.48,0])})}
    if(sty==='sydney')sydneyStationDetail(g,st,i0,n,ic)}
  if(sty==='under'){for(let k=4;k<n;k+=8){const F=fr(idx(i0+k),3.6,1);g.box(.45,.45,1.6,{c:0x6a4a2a,r:.7,R:F.R,at:placeIn(F,[0,.45,0])});g.box(.1,.45,.12,{c:0x333333,m:.6,R:F.R,at:placeIn(F,[0,.22,-.7])});g.box(.1,.45,.12,{c:0x333333,m:.6,R:F.R,at:placeIn(F,[0,.22,.7])})}}   // benches
  st.i0=i0;st.n=n;st.ps=i0*TR.ds;st.PL=n*TR.ds;st.ic=ic;
  const dark=st.sign||'#173a7a';const tex=textTex(512,128,(x,w,h)=>{x.fillStyle=dark;x.fillRect(0,0,w,h);x.fillStyle=st.signText||'#fff';if(!st.sign){x.fillRect(8,8,w-16,h-16);x.fillStyle=dark}
    let fs=64;x.font=`700 ${fs}px Fredoka, Arial, sans-serif`;while(x.measureText(st.name).width>w-40&&fs>24){fs-=4;x.font=`700 ${fs}px Fredoka, Arial, sans-serif`}x.textAlign='center';x.textBaseline='middle';x.fillText(st.name,w/2,h/2+4)});
  addStatic(g.mesh());addStatic(sg.mesh({tex,cast:true}));STN.push(st);occupied.push(...[0,.25,.5,.75,1].map(f=>{const F=fr(idx(i0+Math.round(n*f)),4,0);return[F.at[0],F.at[2],6]}))}

/* timber valance: a band with a row of saw-tooth points hanging below it, in the plane x=0, both faces drawn */
function valanceP(len,h,tw){const p=[],n=[],i=[];const face=sx=>{const T=(a,b,c)=>{const s=p.length/3;p.push(...a,...b,...c);n.push(sx,0,0,sx,0,0,sx,0,0);if(sx>0)i.push(s,s+1,s+2);else i.push(s,s+2,s+1)};
    const band=h*.4;T([0,0,-len/2],[0,-band,-len/2],[0,-band,len/2]);T([0,0,-len/2],[0,-band,len/2],[0,0,len/2]);
    const k=Math.max(1,Math.round(len/tw)),w=len/k;for(let j=0;j<k;j++){const z0=-len/2+j*w;T([0,-band,z0],[0,-h,z0+w/2],[0,-band,z0+w])}};
  face(1);face(-1);return{p,n,i}}
/* A Victorian country station: a polychrome brick building with a two-storey stationmaster's house at one end,
   slate roofs, tall chimneys and sash windows; a corrugated-iron platform verandah on cast-iron columns with lace
   brackets and a saw-tooth valance; gas lamps, cast-iron seats, a clock, flower tubs, milk churns and a luggage
   barrow; a picket fence; a timber signal box, a semaphore signal, a water column and a goods shed. */
function heritageStation(g,st,i0,n,ic){const PL=n*TR.ds;const yP=TR.P[ic][1]+1.0;
  const BR=[0xa0553c,0x9a4e36,0xa85a3c][(st.s|0)%3],CREAM=0xe6d6b0,SLATE=0x4a4e56,GRN=0x2f4a34,MAR=0x6a2a24,WH=0xf2eee4,GLASS=0x1d2832;
  const Fb=fr(ic,9.6,1.0),B=lp=>placeIn(Fb,lp),RB=Fb.R,RX=mulR(RB,eul([0,Math.PI/2,0])),RXb=mulR(RB,eul([0,-Math.PI/2,0]));
  const gy=Math.min(...[-1,1].flatMap(a=>[-1,1].map(b=>{const q=B([a*3.5,0,b*11]);return heightAt(q[0],q[2])})));const plinth=Math.max(.3,yP-gy+.6);
  const win=(x,y,z,face,w=1.0,h=1.7)=>{const R=face>0?RX:RXb,o=face*.03;g.add(quadP(w+.25,h+.25),{c:WH,r:.6,R,at:B([x+o,y,z])});g.add(quadP(w,h),{c:GLASS,r:.08,m:.4,R,at:B([x+o*1.6,y,z])});
    g.add(quadP(.06,h),{c:WH,r:.6,R,at:B([x+o*2,y,z])});g.add(quadP(w,.06),{c:WH,r:.6,R,at:B([x+o*2,y,z])});g.box(.18,.16,w+.45,{c:CREAM,r:.8,mode:7,R:RB,at:B([x+face*.05,y+h/2+.22,z])});g.box(.22,.08,w+.4,{c:CREAM,r:.8,R:RB,at:B([x+face*.08,y-h/2-.1,z])})};
  const door=(x,z,face)=>{const R=face>0?RX:RXb,o=face*.03;g.add(quadP(1.5,2.9),{c:WH,r:.6,R,at:B([x+o,1.45,z])});g.add(quadP(1.2,2.2),{c:MAR,r:.6,R,at:B([x+o*1.6,1.1,z])});g.add(quadP(1.2,.45),{c:GLASS,r:.1,m:.4,R,at:B([x+o*1.6,2.55,z])});g.box(.2,.18,1.75,{c:CREAM,r:.8,mode:7,R:RB,at:B([x+face*.05,2.98,z])})};
  // booking office (single storey) and stationmaster's house (two storeys) at the far end
  const L1=16,H1=4.4,L2=7,H2=7.6,z2=L1/2+L2/2;
  g.box(7.4,plinth,L1+L2+.4,{c:0x8e8676,r:.9,mode:7,R:RB,at:B([0,-plinth/2+.05,z2/2-L2/2+L2/2])});
  g.box(7,H1,L1,{c:BR,r:.88,mode:4,R:RB,at:B([0,H1/2,0])});g.box(7,H2,L2,{c:BR,r:.88,mode:4,R:RB,at:B([0,H2/2,z2])});
  for(const[zc,len,h]of[[0,L1,H1],[z2,L2,H2]]){for(const y of h>5?[1.2,3.9,H2-.5]:[1.2,H1-.5])g.box(7.08,.22,len+.08,{c:CREAM,r:.8,mode:4,R:RB,at:B([0,y,zc])});
    for(const a of[-1,1])for(const b of[-1,1])for(let y=.35;y<h-.2;y+=.7)g.box(.5,.32,.5,{c:CREAM,r:.85,mode:7,R:RB,at:B([a*3.32,y,zc+b*(len/2-.17)])})}
  g.add(roofP(),{c:SLATE,r:.7,mode:8,s:[8.2,2.8,L1+.6],R:RB,at:B([0,H1-.02,0])});g.add(roofP(),{c:SLATE,r:.7,mode:8,s:[8.2,3.4,L2+.6],R:RB,at:B([0,H2-.02,z2])});
  g.box(.16,.16,L1+.6,{c:0x8a3a2a,r:.6,R:RB,at:B([0,H1+2.8,0])});g.box(.16,.16,L2+.6,{c:0x8a3a2a,r:.6,R:RB,at:B([0,H2+3.4,z2])});
  for(const z of[-L1/2+.2,L1/2+L2-.2]){const top=z>0?H2+3.4:H1+2.8;g.cyl(.05,.02,.7,6,{c:0x3a3a38,r:.5,m:.6,at:B([0,top+.35,z])})}
  // bargeboards on the gable ends
  for(const[zc,len,hh,rh]of[[0,L1,H1,2.8],[z2,L2,H2,3.4]])for(const e of[-1,1]){const ang=Math.atan2(rh,4.1);for(const sx of[-1,1])g.box(.08,.3,Math.hypot(4.1,rh)+.2,{c:WH,r:.6,R:mulR(mulR(RB,eul([0,Math.PI/2,0])),eul([sx*ang,0,0])),at:B([sx*2.05,hh+rh/2,zc+e*(len/2+.3)])})}
  for(const[z,top]of[[-4,H1+3.6],[4.5,H1+3.6],[z2+1.5,H2+4.2]]){g.box(.9,top-H1+.2,.6,{c:BR,r:.88,mode:4,R:RB,at:B([-1.6,(top+H1)/2,z])});g.box(1.05,.2,.75,{c:CREAM,r:.8,R:RB,at:B([-1.6,top+.1,z])});
    for(const dz of[-.18,.18])g.cyl(.11,.09,.5,8,{c:0xb0603a,r:.8,at:B([-1.6,top+.45,z+dz])})}
  for(const z of[-6.2,-3.6,3.6,6.2])win(3.5,2.2,z,1);door(3.5,-.9,1);door(3.5,1.1,1);for(const z of[-5,0,5])win(-3.5,2.2,z,-1);
  for(const z of[z2-1.5,z2+1.5]){win(3.5,2.2,z,1);win(3.5,5.6,z,1,1,1.5);win(-3.5,5.6,z,-1,1,1.5)}door(-3.5,z2,-1);
  // platform verandah: corrugated iron on cast-iron columns, lace brackets, saw-tooth valance
  const VL=L1+8,vz=-1,vx0=3.5,vx1=7.6,vy0=4.05,vy1=3.45,ang=Math.atan2(vy0-vy1,vx1-vx0);
  g.box(vx1-vx0+.3,.1,VL,{c:0x9aa3a8,r:.5,m:.5,mode:11,R:mulR(RB,eul([0,0,-ang])),at:B([(vx0+vx1)/2+.15,(vy0+vy1)/2,vz])});
  g.box(.14,.22,VL,{c:GRN,r:.5,R:RB,at:B([vx1+.05,vy1-.05,vz])});
  g.add(valanceP(VL,.5,.32),{c:CREAM,r:.7,R:RB,at:B([vx1+.14,vy1-.1,vz])});for(const e of[-1,1])g.add(valanceP(vx1-vx0,.5,.32),{c:CREAM,r:.7,R:mulR(RB,eul([0,Math.PI/2,0])),at:B([(vx0+vx1)/2,vy1+.15,vz+e*VL/2])});
  for(let z=vz-VL/2+1.2;z<=vz+VL/2-1;z+=3.3){const cx=vx1-.35;g.cyl(.075,.075,vy1-.1,10,{c:GRN,r:.4,m:.5,R:RB,at:B([cx,(vy1-.1)/2,z])});g.box(.3,.16,.3,{c:GRN,r:.4,m:.5,R:RB,at:B([cx,.08,z])});g.box(.26,.18,.26,{c:GRN,r:.4,m:.5,R:RB,at:B([cx,vy1-.2,z])});
    for(const dz of[-1,1])g.seg(B([cx,vy1-.9,z]),B([cx,vy1-.15,z+dz*.75]),.07,{c:GRN,r:.4,m:.5});g.seg(B([cx,vy1-.9,z]),B([cx-.75,vy1-.05,z]),.07,{c:GRN,r:.4,m:.5})}
  {const F=fr(ic,5.2,1.0),P=lp=>placeIn(F,lp);g.box(.12,.5,.7,{c:GRN,r:.4,R:F.R,at:P([0,2.9,-3])});for(const sx of[-1,1]){g.add(cylP(.27,.27,.08,18),{c:WH,e:.2,R:mulR(F.R,eul([0,0,Math.PI/2])),at:P([sx*.08,2.85,-3])})}}
  // gas lamps, seats, flower tubs, churns, barrow, fence
  for(let k=6;k<n-4;k+=Math.max(6,Math.round(18/TR.ds))){const F=fr(idx(i0+k),2.9,1.0),P=lp=>placeIn(F,lp);if(Math.abs((k*TR.ds)-PL/2-vz)<VL/2+1)continue;
    g.cyl(.07,.1,3.1,8,{c:GRN,r:.4,m:.5,R:F.R,at:P([0,1.55,0])});g.cyl(.14,.14,.12,8,{c:GRN,r:.4,m:.5,R:F.R,at:P([0,.06,0])});g.box(.7,.05,.05,{c:GRN,r:.4,m:.5,R:F.R,at:P([0,2.95,0])});
    g.box(.2,.06,.2,{c:GRN,r:.4,m:.5,R:F.R,at:P([0,3.1,0])});g.cyl(.1,.15,.34,4,{c:0xf2e2b0,e:.22,r:.2,R:mulR(F.R,eul([0,Math.PI/4,0])),at:P([0,3.3,0])});
    for(const a of[0,1,2,3]){const q=a*Math.PI/2+Math.PI/4;g.box(.025,.36,.025,{c:GRN,r:.4,m:.5,R:F.R,at:P([Math.cos(q)*.14,3.3,Math.sin(q)*.14])})}
    g.cyl(.22,0,.2,4,{c:GRN,r:.4,m:.5,R:mulR(F.R,eul([0,Math.PI/4,0])),at:P([0,3.57,0])});g.add(sphP(.04,5,4),{c:GRN,r:.4,m:.5,R:F.R,at:P([0,3.7,0])})}
  for(const dz of[-7,-2.5,2.5]){const F=fr(ic,5.3,1.0),P=lp=>placeIn(F,lp);const z=dz+vz;g.box(.42,.06,1.9,{c:0x8a5a34,r:.7,mode:2,R:F.R,at:P([0,.46,z])});g.box(.05,.5,1.9,{c:0x8a5a34,r:.7,mode:2,R:mulR(F.R,eul([0,0,.15])),at:P([-.26,.78,z])});
    for(const e of[-.88,.88]){g.box(.5,.45,.06,{c:GRN,r:.4,m:.5,R:F.R,at:P([0,.23,z+e])});g.box(.06,.6,.06,{c:GRN,r:.4,m:.5,R:F.R,at:P([-.25,.75,z+e])})}}
  for(const dz of[-PL/2+8,PL/2-8,-PL/2+20,PL/2-20]){const F=fr(ic,4.9,1.0),P=lp=>placeIn(F,lp);g.cyl(.42,.36,.5,10,{c:0x6a4a32,r:.8,mode:2,R:F.R,at:P([0,.25,dz])});g.add(sphP(.5,8,5),{c:0x3d6a2a,r:.9,s:[1,.6,1],R:F.R,at:P([0,.55,dz])});
    for(let q=0;q<5;q++){const a=q*1.26;g.add(sphP(.09,5,4),{c:[0xd83a3a,0xf0d040,0xf4f0f0,0xd860a0][q%4],r:.7,R:F.R,at:P([Math.cos(a)*.28,.78,dz+Math.sin(a)*.28])})}}
  {const F=fr(ic,4.8,1.0),P=lp=>placeIn(F,lp),z=vz+VL/2-3;for(const dz of[0,.55,1.1])g.cyl(.2,.17,.62,10,{c:0xb8bcbf,r:.35,m:.7,R:F.R,at:P([.2,.31,z+dz])});
    g.box(.9,.08,1.8,{c:0x7a5233,r:.7,mode:2,R:F.R,at:P([-.4,.5,z-2.5])});for(const dz of[-.6,.6])g.cz(.22,.08,{c:0x2a2a28,r:.6,m:.5,R:mulR(F.R,eul([0,Math.PI/2,0])),at:P([-.4,.22,z-2.5+dz])},12);
    g.box(.06,.6,.06,{c:0x7a5233,r:.7,R:F.R,at:P([-.4,.8,z-3.4])})}
  // fence along the back of the platform, open where the building and verandah stand
  const gapA=Math.round((-13+(ic-i0)*TR.ds)/TR.ds),gapB=Math.round((15.5+(ic-i0)*TR.ds)/TR.ds);
  for(const[a,b]of[[0,gapA],[gapB,n]])if(b>a)for(const y of[1.35,1.85])ribSharp(g,[[5.92,y],[5.92,y+.09]],idx(i0+a),b-a+1,{c:WH,r:.7});
  for(let k=2;k<n-1;k+=Math.max(1,Math.round(1.2/TR.ds))){if(k>gapA&&k<gapB)continue;const F=fr(idx(i0+k),5.94,1.0);g.box(.07,1.05,.09,{c:WH,r:.7,R:F.R,at:placeIn(F,[0,.52,0])});g.cyl(.05,0,.12,4,{c:WH,r:.7,R:F.R,at:placeIn(F,[0,1.1,0])})}
  occupied.push([Fb.at[0],Fb.at[2],16],[placeIn(Fb,[0,0,z2])[0],placeIn(Fb,[0,0,z2])[2],8]);
  // signal box beyond the near end of the platform
  {const F=fr(idx(i0-Math.round(14/TR.ds)),7.5,0);F.at[1]=heightAt(F.at[0],F.at[2]);const P=lp=>placeIn(F,lp),RF=F.R,RFx=mulR(RF,eul([0,Math.PI/2,0]));
    g.box(4.2,3,5,{c:BR,r:.88,mode:4,R:RF,at:P([0,1.5,0])});g.box(4.4,.2,5.2,{c:CREAM,r:.8,R:RF,at:P([0,3.05,0])});g.box(4.2,2.4,5,{c:0x7a6a4a,r:.8,mode:2,R:RF,at:P([0,4.35,0])});
    for(const z of[-1.6,0,1.6]){g.add(quadP(1.4,1.4),{c:GLASS,r:.08,m:.4,R:RFx,at:P([2.13,4.55,z])});g.add(quadP(1.5,.08),{c:WH,r:.6,R:RFx,at:P([2.15,5.3,z])})}
    g.add(quadP(3,1.3),{c:GLASS,r:.08,m:.4,R:RF,at:P([0,4.55,2.52])});g.add(quadP(3,1.3),{c:GLASS,r:.08,m:.4,R:mulR(RF,eul([0,Math.PI,0])),at:P([0,4.55,-2.52])});
    g.add(roofP(),{c:SLATE,r:.7,mode:8,s:[5.2,1.8,6],R:RF,at:P([0,5.55,0])});g.add(roofP(),{c:SLATE,r:.7,mode:8,s:[6,1.8,5.2],R:mulR(RF,eul([0,Math.PI/2,0])),at:P([0,5.55,0])});
    const sa=Math.atan2(3.2,4.4);g.box(1,.15,5.4,{c:0x7a6a4a,r:.8,mode:2,R:mulR(RF,eul([-sa,0,0])),at:P([-1.6,1.7,-4.6])});
    g.box(.08,.06,.6,{c:0xffffff,e:.1,R:RF,at:P([2.16,6.3,0])});occupied.push([F.at[0],F.at[2],6])}
  // semaphore home signal well beyond the far end, on the other side of the line
  {const F=fr(idx(i0+n+Math.round(40/TR.ds)),-2.8,0);F.at[1]=heightAt(F.at[0],F.at[2]);const P=lp=>placeIn(F,lp),RF=F.R;
    g.box(.5,.4,.5,{c:0x8e8676,r:.9,mode:7,R:RF,at:P([0,.2,0])});g.box(.22,7.2,.22,{c:WH,r:.6,R:RF,at:P([0,3.8,0])});g.cyl(.12,0,.4,8,{c:0x2a2a28,r:.5,m:.5,R:RF,at:P([0,7.6,0])});
    g.box(1.5,.28,.06,{c:0xc02a22,r:.5,R:mulR(RF,eul([0,0,-.7])),at:P([-.62,6.4,.18])});g.box(.6,.28,.07,{c:WH,r:.5,R:mulR(RF,eul([0,0,-.7])),at:P([-.95,6.67,.18])});
    g.box(.5,.5,.1,{c:0x2a2a28,r:.5,R:RF,at:P([.25,6.2,.2])});g.box(.22,.22,.1,{c:0xd03a2a,e:1.2,R:RF,at:P([.25,6.2,.26])});
    for(let y=.6;y<6;y+=.45)g.box(.5,.05,.05,{c:0x6a6a68,r:.6,m:.4,R:RF,at:P([0,y,-.3])})}
  // water column for the engines at the near end of the platform
  {const F=fr(idx(i0+Math.round(5/TR.ds)),3.3,1.0),P=lp=>placeIn(F,lp),RF=F.R;g.cyl(.22,.18,3.4,10,{c:0x2a2a28,r:.5,m:.6,R:RF,at:P([0,1.7,0])});g.cyl(.36,.36,.3,10,{c:0x2a2a28,r:.5,m:.6,R:RF,at:P([0,.15,0])});
    g.seg(P([0,3.35,0]),P([0,3.35,2.1]),.2,{c:0x2a2a28,r:.5,m:.6});g.seg(P([0,3.35,2.1]),P([.1,1.6,2.4]),.16,{c:0x3a2a20,r:.9})}
  // goods shed beside the line past the stationmaster's house
  {const F=fr(idx(i0+n-Math.round(14/TR.ds)),22,0);F.at[1]=heightAt(F.at[0],F.at[2]);const P=lp=>placeIn(F,lp),RF=F.R;if(okPlace(F.at[0],F.at[2],10)){
    g.box(9,5,16,{c:0x9aa3a8,r:.5,m:.4,mode:11,R:RF,at:P([0,2.3,0])});g.add(roofP(),{c:0x8a9296,r:.5,m:.4,mode:11,s:[9.8,2.4,16.8],R:RF,at:P([0,4.8,0])});
    g.add(quadP(3.6,3.6),{c:MAR,r:.7,mode:2,R:mulR(RF,eul([0,Math.PI/2,0])),at:P([4.53,1.9,0])});g.box(1.6,1.0,16,{c:0x8e8676,r:.9,mode:7,R:RF,at:P([5.3,.5,0])});
    occupied.push([F.at[0],F.at[2],11])}}}
/* a flat rectangle facing local +z: windows and doors drawn as two triangles instead of a box */
function quadP(w,h){return{p:[-w/2,-h/2,0,w/2,-h/2,0,w/2,h/2,0,-w/2,h/2,0],n:[0,0,1,0,0,1,0,0,1,0,0,1],u:[0,0,1,0,1,1,0,1],i:[0,1,2,0,2,3]}}
/* Sydney suburban station: green palisade fence along the back of the platform, a brick station building behind it
   with a hipped roof and awning, timber seats, lamps, a clock, and a footbridge over the line at the Central end */
function sydneyStationDetail(g,st,i0,n,ic){
  ribSharp(g,[[5.86,1.0],[5.86,2.3]],i0,n+1,{c:0x2d4a36,r:.5,m:.3,mode:6});ribSharp(g,[[5.84,2.3],[5.9,2.3]],i0,n+1,{c:0x2d4a36,r:.5,m:.3});
  for(let k=3;k<n-3;k+=Math.max(1,Math.round(6/TR.ds))){const F=fr(idx(i0+k),5.86,1.0);g.box(.1,1.4,.1,{c:0x2d4a36,r:.5,m:.3,R:F.R,at:placeIn(F,[0,.65,0])})}
  // seats and lamps
  for(let k=8;k<n-8;k+=Math.max(6,Math.round(14/TR.ds))){const F=fr(idx(i0+k),5.1,1.0),P=lp=>placeIn(F,lp);
    g.box(.45,.06,1.9,{c:0x8a5a34,r:.7,mode:2,R:F.R,at:P([0,.46,0])});g.box(.06,.45,1.9,{c:0x8a5a34,r:.7,mode:2,R:F.R,at:P([-.22,.72,0])});
    for(const z of[-.8,.8])g.box(.4,.44,.06,{c:0x2a2e32,r:.5,m:.5,R:F.R,at:P([0,.22,z])})}
  for(let k=12;k<n-12;k+=Math.max(8,Math.round(22/TR.ds))){const F=fr(idx(i0+k),2.6,1.0),P=lp=>placeIn(F,lp);
    g.cyl(.06,.06,4.2,6,{c:0x2a2e32,r:.5,m:.5,R:F.R,at:P([0,2.1,0])});g.box(.5,.22,.32,{c:0xf4f0e0,e:.6,R:F.R,at:P([0,4.15,0])})}
  {const F=fr(ic,4.2,1.0),P=lp=>placeIn(F,lp);g.cz(.36,.08,{c:0xf6f2e4,e:.25,R:F.R,at:P([0,3.05,0])},16);g.cz(.42,.06,{c:0x1f2a33,r:.4,R:F.R,at:P([0,3.05,-.03])},16)}
  // station building behind the platform
  const Fb=fr(ic,10.6,0);Fb.at[1]=Math.min(heightAt(Fb.at[0],Fb.at[2]),TR.P[ic][1]+1.2)-.2;const B=lp=>placeIn(Fb,lp);const BL=16,BD=7,BH=4.2;
  const wall=[0xa85a3c,0xb7614a,0x9a5236][(st.s|0)%3];
  g.box(BD,BH+1.4,BL,{c:wall,r:.88,mode:4,R:Fb.R,at:B([0,(BH-1.4)/2+.7,0])});g.box(BD+.3,.3,BL+.3,{c:0xe2d6bc,r:.8,mode:3,R:Fb.R,at:B([0,BH+.65,0])});
  g.add(roofP(),{c:0x8e3a2a,r:.7,mode:8,s:[BD+1.2,2.6,BL+1.2],R:Fb.R,at:B([0,BH+.8,0])});
  for(const z of[-BL/2+1.2,BL/2-1.2])g.box(.7,1.8,.7,{c:0xa0553c,r:.9,mode:4,R:Fb.R,at:B([-1.2,BH+2.4,z])});
  const Rf=mulR(Fb.R,eul([0,Math.PI/2,0]));
  for(const z of[-6,-3.5,3.5,6]){g.add(quadP(1.2,1.6),{c:0xf2eee4,r:.6,R:Rf,at:B([BD/2+.03,2.6,z])});g.add(quadP(.95,1.35),{c:0x1d2832,r:.1,m:.4,R:Rf,at:B([BD/2+.05,2.6,z])})}
  for(const z of[-1,1]){g.add(quadP(1.5,2.6),{c:0xf2eee4,r:.6,R:Rf,at:B([BD/2+.03,2.0,z])});g.add(quadP(1.25,2.4),{c:0x3d5a3a,r:.5,R:Rf,at:B([BD/2+.05,1.9,z])})}
  g.box(2.6,.14,BL-1,{c:0xd9dcde,r:.45,m:.4,mode:6,R:mulR(Fb.R,eul([0,0,-.1])),at:B([BD/2+1.3,BH-.2,0])});
  for(const z of[-BL/2+1,0,BL/2-1])g.cyl(.07,.07,BH-.4,6,{c:0xe8e4da,r:.5,R:Fb.R,at:B([BD/2+2.4,(BH-.4)/2+.7,z])});
  occupied.push([Fb.at[0],Fb.at[2],12]);
  // footbridge at the start of the platform
  const kb=idx(i0+Math.max(3,Math.round(6/TR.ds))),Fd=fr(kb,1.5,6.8),D=lp=>placeIn(Fd,lp),SPAN=19;
  g.box(SPAN,.35,2.8,{c:0x8a8f94,r:.7,mode:3,R:Fd.R,at:D([0,0,0])});for(const z of[-1.45,1.45])g.box(SPAN,1.3,.12,{c:0x3d5a3a,r:.5,m:.3,mode:6,R:Fd.R,at:D([0,.8,z])});
  g.box(SPAN,.12,3.2,{c:0xd9dcde,r:.45,m:.4,mode:6,R:Fd.R,at:D([0,2.6,0])});
  for(const x of[-SPAN/2+.3,-3.2,SPAN/2-.3])for(const z of[-1.45,1.45]){const by=x>-4&&x<5.5?-5.6:-6.6;g.box(.22,2.6-by,.22,{c:0x55606a,r:.6,m:.4,R:Fd.R,at:D([x,(2.6+by)/2,z])})}
  {const len=9.5,ang=Math.atan2(5.8,len);const Fs=fr(idx(kb+Math.round((len/2+1.5)/TR.ds)),4.2,1.0+2.9);g.box(1.6,.3,len*1.08,{c:0x8a8f94,r:.7,mode:3,R:mulR(Fs.R,eul([ang,0,0])),at:Fs.at});
    for(const x of[-.8,.8])g.box(.08,1.0,len*1.08,{c:0x3d5a3a,r:.5,m:.3,R:mulR(Fs.R,eul([ang,0,0])),at:placeIn(Fs,[x,.6,0])})}
  occupied.push([Fd.at[0],Fd.at[2],11])}
/* A leafy North Shore suburb: a grid of quiet streets, each block two rows of brick and weatherboard bungalows on
   their own lots facing the street (gable roofs, chimneys, verandahs, front fences), garden trees out the back. */
function buildSuburb(cx,cz,o={}){const g=new GB(),rd=new GB();const R=rng(Math.round(cx*5+cz*11)+31);const yaw=o.yaw||0,c=Math.cos(yaw),sn=Math.sin(yaw);
  const BX=58,BZ=124,ST=10,RAD=o.radius||200;const RR=eul([0,yaw,0]);const W=(u,v)=>[cx+u*c+v*sn,cz-u*sn+v*c];
  const free=(x,z,r)=>{const[d,k]=nearestTrack(x,z);if(k>=0&&d<r+25&&(TR.flag[k]&F_NOBRIDGE))return false;return d>r};
  const dry=(x,z)=>heightAt(x,z)>SC.water+.8;const inside=(x,z)=>x>GX0+30&&z>GZ0+30&&x<GX0+GNX*TST-30&&z<GZ0+GNZ*TST-30;
  const WALL=o.walls||[0xa85a3c,0xb7614a,0x9a5236,0xc9a37a,0xece4d4,0xd8cdb4,0x8c4a32,0xbfae8e],ROOF=o.roofs||[0x9a4a32,0x8a3e2c,0x6e3a2a,0x5a5d66,0x4a4c52,0x7d4a34,0x6b6e72];
  const nI=Math.ceil(RAD/(BX+ST))+1,nJ=Math.ceil(RAD/(BZ+ST))+1;let houses=0;
  for(let i=-nI;i<=nI;i++)for(let j=-nJ;j<=nJ;j++){const u=i*(BX+ST),v=j*(BZ+ST);const dc=Math.hypot(u,v)/RAD;if(dc>1||(dc>.7&&R()<(dc-.7)*2.5))continue;
    const[bx,bz]=W(u,v);if(!inside(bx,bz))continue;
    // the street down the east side of the block, in 20 m pieces that follow the ground
    for(let t=-BZ/2;t<BZ/2+ST;t+=20){const[x,z]=W(u+BX/2+ST/2,v+t+10);if(!dry(x,z)||!free(x,z,ST))continue;const y=heightAt(x,z)+.1;rd.box(ST-2,.6,20.4,{c:0x45484c,r:.85,mode:5,R:RR,at:[x,y-.3,z]})}
    for(let t=-BX/2;t<BX/2;t+=20){const[x,z]=W(u+t+10,v+BZ/2+ST/2);if(!dry(x,z)||!free(x,z,ST))continue;const y=heightAt(x,z)+.1;rd.box(20.4,.6,ST-2,{c:0x45484c,r:.85,mode:5,R:RR,at:[x,y-.3,z]})}
    for(const side of[-1,1]){const lu=u+side*BX/4,face=yaw+side*Math.PI/2;const RH=eul([0,face,0]);
      for(let lv=v-BZ/2+9;lv<v+BZ/2-6;lv+=16+R()*3){const[x,z]=W(lu+side*2,lv);if(!dry(x,z)||!free(x,z,15)||!okPlace(x,z,6.5))continue;
        const w=9+R()*3,d=10+R()*3,hh=3+R()*.6;const P=lp=>[x+RH[0]*lp[0]+RH[6]*lp[2],0,z+RH[2]*lp[0]+RH[8]*lp[2]];
        const ys=[[-w/2,-d/2],[w/2,-d/2],[-w/2,d/2],[w/2,d/2]].map(([a,b])=>{const q=P([a,0,b]);return heightAt(q[0],q[2])});const y0=Math.min(...ys),dy=Math.max(...ys)-y0;if(dy>3.5)continue;
        const Q=lp=>{const q=P(lp);return[q[0],y0+lp[1],q[2]]};const wc=WALL[R()*WALL.length|0],rc=ROOF[R()*ROOF.length|0],brick=wc===0xa85a3c||wc===0xb7614a||wc===0x9a5236||wc===0x8c4a32;
        g.box(w,hh+dy+.6,d,{c:wc,r:.9,mode:brick?4:2,R:RH,at:Q([0,(hh+dy-.6)/2+.3,0])});
        const rh=2+R()*1.2;g.add(roofP(),{c:rc,r:.75,mode:8,s:[w+.9,rh,d+.9],R:RH,at:Q([0,hh+dy-.02,0])});
        g.box(w+.9,.16,.14,{c:0xe8e6e0,r:.6,R:RH,at:Q([0,hh+dy-.05,d/2+.45])});
        for(const xx of[-w/4-.4,w/4+.6]){g.add(quadP(1.4,1.5),{c:0xf4f2ec,r:.6,R:RH,at:Q([xx,hh*.55+dy,d/2+.02])});g.add(quadP(1.15,1.25),{c:0x1e2a33,r:.08,m:.4,R:RH,at:Q([xx,hh*.55+dy,d/2+.04])})}
        g.add(quadP(1.1,2.1),{c:[0x5a3422,0x2f4f6a,0x7a2a22,0x3d5a3a][R()*4|0],r:.6,R:RH,at:Q([.1,1.05+dy,d/2+.03])});
        if(R()<.6)g.box(.7,rh+1.4,.7,{c:brick?0x8c4a32:0xa85a3c,r:.9,mode:4,R:RH,at:Q([-w/4,hh+dy+rh*.5,-d/6])});
        if(R()<.45){g.box(w+.2,.14,2.2,{c:rc,r:.7,R:mulR(RH,eul([-.12,0,0])),at:Q([0,hh*.8+dy,d/2+1.1])});for(const px of[-w/2+.25,w/2-.25])g.box(.14,hh*.8,.14,{c:0xf4f2ec,r:.6,R:RH,at:Q([px,hh*.4+dy,d/2+2.1])})}
        if(R()<.6){const fq=P([0,0,d/2+5.2]);const fy=heightAt(fq[0],fq[2]);if(Math.abs(fy-y0)<1.5)g.box(w+5,.9,.12,{c:R()<.5?0xf2efe6:0x9a5236,r:.7,mode:R()<.5?0:4,R:RH,at:[fq[0],fy+.45,fq[2]]})}
        if(R()<.45){const tq=P([(R()-.5)*w,0,-d/2-4-R()*4]);(SC.extraTrees=SC.extraTrees||[]).push([tq[0],tq[2],R()<.55?'round':'gum'])}
        occupied.push([x,z,Math.max(w,d)*.6+1]);houses++}}}
  if(!rd.empty)addStatic(rd.mesh({cast:false}));if(!g.empty)addStatic(g.mesh());return houses}
/* ---------- towns, city blocks, trees ---------- */
function buildTown(sC,count,o={}){const g=new GB();const R=rng(Math.round(sC)+7);const WC=o.walls||[0xf1ead8,0xe9e2c8,0xf3d9a4,0xd6e4ee,0xe8c8b0,0xffffff,0xb7614a],RC=o.roofs||[0xa8402e,0x5a5d66,0x7a4b32,0x9c3a2c];let placed=0,tries=0;
  while(placed<count&&tries<count*40){tries++;const s=sC+(R()-.5)*(o.spread||220);const side=R()<(o.rightBias||.5)?1:-1;const lat=side*((o.lat0||22)+R()*(o.lat1||90));const F=frS(s,lat,0);const x=F.at[0],z=F.at[2];
    const w=(o.w||6)+R()*3,d=(o.w||6)+R()*3,hh=(o.h||3.2)+R()*(o.hv||2);if(!okPlace(x,z,Math.max(w,d)*.75+2))continue;const[dd,k]=nearestTrack(x,z);if(dd<16)continue;
    const ys=[[-w/2,-d/2],[w/2,-d/2],[-w/2,d/2],[w/2,d/2]].map(([a,b])=>heightAt(x+a,z+b));const y0=Math.min(...ys),y1=Math.max(...ys);if(y1-y0>5||y0<SC.water+.6)continue;
    const t=k>=0?TR.T[k]:[1,0,0];const yaw=Math.atan2(t[0],t[2])+(R()<.5?0:Math.PI/2);const RR=eul([0,yaw,0]);const P=lp=>[x+RR[0]*lp[0]+RR[6]*lp[2],y0+lp[1],z+RR[2]*lp[0]+RR[8]*lp[2]];
    const wc=WC[R()*WC.length|0],dy=y1-y0,rc=RC[R()*RC.length|0],rh=2+R()*1.2;g.box(w,hh+dy+2,d,{c:wc,r:.9,mode:wc===0xb7614a||wc===0xa0553c?4:3,R:RR,at:P([0,(hh+dy)/2-1,0])});
    g.box(w+.3,.35,d+.3,{c:0x6b6660,r:.9,mode:3,R:RR,at:P([0,dy+.15,0])});
    g.add(roofP(),{c:rc,r:.75,mode:8,s:[w+.8,rh,d+.8],R:RR,at:P([0,hh-.02+dy,0])});
    for(const sx of[-1,1])g.box(w+.9,.14,.16,{c:0xe8e6e0,r:.6,R:RR,at:P([0,hh+dy-.05,sx*(d/2+.42)])});
    const win=(lx,lz,ry)=>{const Rw=mulR(RR,eul([0,ry,0]));const Pw=lp=>{const q=[lx+Math.cos(ry)*lp[0]+Math.sin(ry)*lp[2],lp[1],lz-Math.sin(ry)*lp[0]+Math.cos(ry)*lp[2]];return P(q)};
      g.box(1.3,1.4,.1,{c:0xf4f2ec,r:.5,R:Rw,at:Pw([0,hh*.55+dy,0])});g.box(1.05,1.15,.12,{c:0x1e2a33,r:.08,m:.4,R:Rw,at:Pw([0,hh*.55+dy,.01])});g.box(.06,1.15,.14,{c:0xf4f2ec,r:.5,R:Rw,at:Pw([0,hh*.55+dy,.02])})};
    for(const sz of[-1,1])for(let xx=-w/2+1.4;xx<w/2-.8;xx+=2.3)if(!(sz>0&&Math.abs(xx-w/4)<1.2))win(xx,sz*(d/2+.03),sz>0?0:Math.PI);
    for(const sx of[-1,1])for(let zz=-d/2+1.6;zz<d/2-1;zz+=2.6)win(sx*(w/2+.03),zz,sx*Math.PI/2);
    g.box(1.3,2.25,.1,{c:0xf4f2ec,r:.5,R:RR,at:P([w/4,1.1+dy,d/2+.03])});g.box(1.05,2.05,.14,{c:[0x5a3422,0x2f4f6a,0x7a2a22,0x3d5a3a][R()*4|0],r:.6,R:RR,at:P([w/4,1.05+dy,d/2+.04])});
    g.box(1.8,.22,1.1,{c:0x9a948a,r:.9,mode:3,R:RR,at:P([w/4,dy+.1,d/2+.6])});
    if(R()<.65)g.box(.8,rh+1.6,.8,{c:wc===0xb7614a?0xa0553c:0xb7614a,r:.9,mode:4,R:RR,at:P([-w/4,hh+dy+rh*.5,-d/6])});
    if(R()<.45){g.box(w+.2,.15,2.4,{c:rc,r:.7,R:mulR(RR,eul([-.12,0,0])),at:P([0,hh*.78+dy,d/2+1.2])});for(const px of[-w/2+.2,w/2-.2,0])g.box(.14,hh*.78,.14,{c:0xf4f2ec,r:.6,R:RR,at:P([px,hh*.39+dy,d/2+2.25])});
      g.box(w+.2,.18,2.4,{c:0x8a6a4a,r:.8,mode:2,R:RR,at:P([0,dy+.12,d/2+1.2])})}
    if(R()<.55){const fw=w+7,fd=d+8;for(const[ax,az,len,ry]of[[0,fd/2,fw,0],[0,-fd/2,fw,0],[fw/2,0,fd,Math.PI/2],[-fw/2,0,fd,Math.PI/2]]){const Rf=mulR(RR,eul([0,ry,0]));
        const fy=heightAt(...(()=>{const q=P([ax,0,az]);return[q[0],q[2]]})());const q=P([ax,0,az]);if(Math.abs(fy-y0)>2)continue;
        g.box(len,.1,.06,{c:0xf2efe6,r:.6,R:Rf,at:[q[0],fy+.75,q[2]]});g.box(len,.1,.06,{c:0xf2efe6,r:.6,R:Rf,at:[q[0],fy+.35,q[2]]});
        for(let t=-len/2;t<=len/2;t+=2.4){const pp=[q[0]+Rf[0]*t,fy+.5,q[2]+Rf[2]*t];g.box(.1,1,.1,{c:0xf2efe6,r:.6,R:Rf,at:pp})}}}
    occupied.push([x,z,Math.max(w,d)*.8+2]);placed++}
  if(!g.empty)addStatic(g.mesh())}
/* A city district: a street grid with footpaths, kerbs and lane markings; blocks filled with glass towers,
   offices, sandstone and brick buildings (awnings, parapets, roof plant); street trees and lamps.
   Roughness picks the facade style in the window shader: <.3 curtain wall, <.6 punched windows, else heritage. */
function buildDistrict(cx,cz,o={}){const g=new GB(),rd=new GB();const R=rng(Math.round(cx*7+cz*3)+19);const yaw=o.yaw||0,c=Math.cos(yaw),sn=Math.sin(yaw);
  const BX=o.bx||64,BZ=o.bz||96,ST=o.street||14,RAD=o.radius||400,HM=o.hmax||150;const RR=eul([0,yaw,0]);
  const W=(u,v)=>[cx+u*c+v*sn,cz-u*sn+v*c];   // local (u along x, v along z) to world
  const freeOfTrack=(x,z,r)=>{const[d,k]=nearestTrack(x,z);if(k>=0&&d<r+25&&(TR.flag[k]&F_NOBRIDGE||TR.P[k][1]-heightAt(TR.P[k][0],TR.P[k][2])>2.5))return false;return d>r||(k>=0&&(TR.flag[k]&F_TUN)&&d>3&&heightAt(x,z)>TR.P[k][1]+12)};
  const dry=(x,z)=>heightAt(x,z)>SC.water+.8;
  const nI=Math.ceil(RAD/(BX+ST))+1,nJ=Math.ceil(RAD/(BZ+ST))+1;const used=new Map();
  const STY={glass:{cols:[0x5f7f98,0x6e8aa0,0x4f6f86,0x7d97a8,0x8fa3ae,0x6b8c8a],r:.16,m:.35},office:{cols:[0xc8c2b6,0xb9b2a4,0xd8d2c4,0x9aa3ab,0xa8a094,0xe0dcd2],r:.45,m:.12},
    sand:{cols:[0xd2b48a,0xc9a878,0xdcc29a,0xc4a06e],r:.82,m:0},brick:{cols:[0xa85a3c,0x9a5236,0xb7614a,0x8c4a32],r:.84,m:0}};
  if(o.old){STY.stone={cols:[0xbdb198,0xc8bca0,0xa89a84,0xb0a08a],r:.72,m:0};STY.brick.cols=[0x80604e,0x74544a,0x8c6c5a,0x6c5046];STY.sand.cols=[0xb8a68a,0xa89274,0xc4b698,0x9c8670]}   // o.old: a city of the 1930s, stone and dull brick, no glass
  const pickT=f=>{const r=R();if(o.old)return r<.3*(1-.5*f)?'stone':r<.55?'sand':'brick';const tw=(o.towers??1)*(1-f);return r<.42*tw?'glass':r<.42*tw+.3?'office':r<.42*tw+.3+.18+.1*f?'sand':'brick'};
  const piece=(u0,v0,u1,v1,y,col,mode,rough)=>{const[x,z]=W((u0+u1)/2,(v0+v1)/2);rd.box(Math.abs(u1-u0),.4,Math.abs(v1-v0),{c:col,r:rough,mode,R:RR,at:[x,y-.2,z]})};
  const okB=(i,j)=>{const key=i+','+j;if(used.has(key))return used.get(key);const u=i*(BX+ST),v=j*(BZ+ST);let ok=Math.hypot(u,v)<=RAD&&[[-1,-1],[1,-1],[-1,1],[1,1],[0,0]].every(([a,b])=>{const[x,z]=W(u+a*BX/2,v+b*BZ/2);
      return dry(x,z)&&freeOfTrack(x,z,a||b?14:BX*.25+8)&&x>GX0+30&&z>GZ0+30&&x<GX0+GNX*TST-30&&z<GZ0+GNZ*TST-30});
    /* the whole block, not just its corners: the line can cut across a block between them */
    for(let a=0;ok&&a<=6;a++)for(let b=0;ok&&b<=6;b++){const[x,z]=W(u+(a/6-.5)*BX,v+(b/6-.5)*BZ);if(!freeOfTrack(x,z,10))ok=false}
    used.set(key,ok);return ok};
  for(let i=-nI;i<=nI;i++)for(let j=-nJ;j<=nJ;j++){const u=i*(BX+ST),v=j*(BZ+ST);const[bxw,bzw]=W(u,v);const dc=Math.hypot(u,v);
    const cornersOk=okB(i,j);
    // streets on the east and south sides of each block, only next to real blocks (in pieces so they follow the ground)
    for(const[su,sv,len,along,nb]of[[u+BX/2+ST/2,v,BZ+ST,'v',okB(i+1,j)],[u,v+BZ/2+ST/2,BX+ST,'u',okB(i,j+1)]]){if(!cornersOk&&!nb)continue;const n=Math.ceil(len/20);
      for(let k=0;k<n;k++){const t0=-len/2+k*len/n,t1=t0+len/n;const pu=along==='v'?su:su+(t0+t1)/2,pv=along==='v'?sv+(t0+t1)/2:sv;const[x,z]=W(pu,pv);
        if(!dry(x,z)||!freeOfTrack(x,z,ST*.6+4))continue;const y=heightAt(x,z)+.08;
        if(along==='v'){piece(su-ST/2,pv-len/n/2,su+ST/2,pv+len/n/2,y,0x3c3f44,5,.85);if(k%2===0)piece(su-.12,pv-3,su+.12,pv+3,y+.03,0xe8e4d8,0,.6)}
        else{piece(pu-len/n/2,sv-ST/2,pu+len/n/2,sv+ST/2,y,0x3c3f44,5,.85);if(k%2===0)piece(pu-3,sv-.12,pu+3,sv+.12,y+.03,0xe8e4d8,0,.6)}}}
    if(!cornersOk)continue;
    // the block: footpath slab with a kerb, then lots
    const hs=[[-1,-1],[1,-1],[-1,1],[1,1]].map(([a,b])=>{const[x,z]=W(u+a*BX/2,v+b*BZ/2);return heightAt(x,z)});const y0=Math.max(...hs)+.18,ylo=Math.min(...hs);
    g.box(BX,y0-ylo+1.5,BZ,{c:0xb4b0a8,r:.9,mode:3,R:RR,at:[bxw,(y0+ylo-1.5)/2,bzw]});
    occupied.push([bxw,bzw,Math.hypot(BX,BZ)*.5]);const f=dc/RAD;
    if(R()<(o.park??.08)){ // a small park
      g.box(BX-6,.12,BZ-6,{c:0x4e7a34,r:.95,R:RR,at:[bxw,y0+.06,bzw]});for(let t=0;t<5;t++){const[x,z]=W(u+(R()-.5)*(BX-14),v+(R()-.5)*(BZ-14));(SC.extraTrees=SC.extraTrees||[]).push([x,z,R()<.5?'round':o.tree||'gum'])}continue}
    const nu=2,nv=o.dense?3:R()<.5?2:3;
    for(let a=0;a<nu;a++)for(let b=0;b<nv;b++){const lw=BX/nu,ld=BZ/nv;const lu=u-BX/2+lw*(a+.5),lv=v-BZ/2+ld*(b+.5);const[x,z]=W(lu,lv);
      if(o.avoid&&o.avoid.some(([ax,az,ar])=>(ax-x)**2+(az-z)**2<(ar+Math.max(lw,ld)*.55)**2))continue;
      const T=pickT(f),S=STY[T],col=S.cols[R()*S.cols.length|0];const sb=3.2;const w=lw-sb,d=ld-sb;
      let hh=T==='glass'?(45+Math.pow(R(),1.3)*(HM-45))*(1-.55*f):T==='office'?(22+R()*55)*(1-.4*f):T==='stone'?(20+R()*(HM-14))*(1-.4*f):T==='sand'?11+R()*16:9+R()*12;hh=Math.max(hh,8);
      g.box(w,hh,d,{c:col,r:S.r,m:S.m,mode:9,R:RR,at:[x,y0+hh/2,z]});
      // shopfronts: a band of dark glass round the ground floor, and on older buildings a timber water tank on the roof
      if(hh>10)g.box(w+.16,3.3,d+.16,{c:0x26323c,r:.12,m:.4,R:RR,at:[x,y0+1.65,z]});
      if((T==='brick'||T==='sand')&&R()<.35){const[tx,tz]=W(lu+(R()-.5)*w*.4,lv+(R()-.5)*d*.4);g.cyl(1.5,1.5,2.4,10,{c:0x6b5a44,r:.85,mode:2,at:[tx,y0+hh+2.4,tz]});g.cyl(1.7,0,1.2,10,{c:0x4a4440,r:.7,at:[tx,y0+hh+4.2,tz]});
        for(const[a,b]of[[-1,-1],[1,1],[-1,1],[1,-1]])g.box(.14,1.4,.14,{c:0x3a3e42,r:.6,at:[tx+a*1.1,y0+hh+.7,tz+b*1.1]})}
      if(T!=='glass'){const pc=o.old?0xb0a48e:T==='brick'?0xd8d0c0:T==='sand'?0xe2cca4:0x9a9fa4;g.box(w+.5,.9,d+.5,{c:pc,r:.8,mode:3,R:RR,at:[x,y0+hh+.2,z]});if(o.old)g.box(w-.7,.4,d-.7,{c:0x5c5750,r:.95,mode:3,R:RR,at:[x,y0+hh+.62,z]});if(T==='sand')g.box(w+.3,.5,d+.3,{c:pc,r:.8,mode:3,R:RR,at:[x,y0+4.3,z]})}
      else g.box(w-.4,1.2,d-.4,{c:0x8a8f94,r:.6,m:.3,R:RR,at:[x,y0+hh+.6,z]});
      if(T!=='glass'&&R()<.75){for(const side of[-1,1]){const[ax,az]=W(lu,lv+side*(d/2+1.3));g.box(w,.18,2.6,{c:0x3a3f44,r:.5,m:.3,R:RR,at:[ax,y0+3.6,az]})}}
      if(T==='glass'||T==='office'){if(R()<.7){const[px,pz]=W(lu+(R()-.5)*w*.3,lv+(R()-.5)*d*.3);g.box(w*.32,3.2,d*.28,{c:0x9aa0a6,r:.6,mode:6,R:RR,at:[px,y0+hh+1.6,pz]})}
        if(hh>70&&R()<.5){const w2=w*(.55+R()*.2),d2=d*(.55+R()*.2),h2=hh*(.15+R()*.2);g.box(w2,h2,d2,{c:S.cols[R()*S.cols.length|0],r:S.r,m:S.m,mode:9,R:RR,at:[x,y0+hh+h2/2,z]})}}}
    // street trees and lamps along the footpath edge
    for(const[eu,ev,len,al]of[[u-BX/2+1.2,v,BZ,'v'],[u+BX/2-1.2,v,BZ,'v'],[u,v-BZ/2+1.2,BX,'u'],[u,v+BZ/2-1.2,BX,'u']])
      for(let t=-len/2+6;t<len/2-4;t+=16){const[x,z]=al==='v'?W(eu,v+t):W(u+t,ev);if(R()<.6)(SC.extraTrees=SC.extraTrees||[]).push([x,z,o.tree||'round',y0]);
        else{g.cyl(.09,.07,6.5,6,{c:0x3a3e42,r:.5,m:.5,at:[x,y0+3.25,z]});g.box(.25,.12,1.2,{c:0x3a3e42,r:.5,R:RR,at:[x,y0+6.4,z]})}}}
  if(!rd.empty)addStatic(rd.mesh({cast:false}));if(!g.empty)addStatic(g.mesh())}
/* rows of city buildings lining the railway where it runs through town (s0..s1, only where w(s) says it is urban) */
function buildTrackside(s0,s1,o={}){const g=new GB();const R=rng(Math.round(s0*13+s1)+23);const wf=o.w||(()=>1);
  const STY=[[[0xc8c2b6,0xb9b2a4,0xd8d2c4,0x9aa3ab],.45,.12],[[0xd2b48a,0xc9a878,0xdcc29a],.82,0],[[0xa85a3c,0x9a5236,0xb7614a],.84,0],[[0x5f7f98,0x6e8aa0,0x7d97a8],.16,.35]];
  if(o.old){STY[0]=[[0xbdb198,0xc8bca0,0xa89a84],.72,0];STY[1][0]=[0xb8a68a,0xa89274,0x9c8670];STY[2][0]=[0x80604e,0x74544a,0x8c6c5a]}
  for(const side of[-1,1])for(let s=s0;s<s1;){const wd=14+R()*12;const sc=s+wd/2;s+=wd+2+R()*4;const k=sI(sc);if(TR.flag[k]&(F_TUN|F_BRIDGE|F_TT|F_NOBRIDGE))continue;{const p=TR.P[k];if(p[1]-heightAt(p[0],p[2])>2.5)continue}
    const ws=wf(sc);if(R()>ws)continue;const dep=14+R()*10,lat=side*((o.gap||24)+R()*6+dep/2);const F=frS(sc,lat,0);const x=F.at[0],z=F.at[2];
    if(!okPlace(x,z,Math.max(wd,dep)*.45))continue;const[dd]=nearestTrack(x,z);if(dd<(o.gap||24)-2)continue;
    const T=TR.T[k],yaw=Math.atan2(T[0],T[2]),RR=eul([0,yaw,0]);const hs=[[-1,-1],[1,-1],[-1,1],[1,1]].map(([a,b])=>heightAt(x+RR[0]*a*wd/2+RR[6]*b*dep/2,z+RR[2]*a*wd/2+RR[8]*b*dep/2));
    const y0=Math.min(...hs)-.5,y1=Math.max(...hs);if(y1-y0>9||y0<SC.water+.5)continue;const st=STY[R()<.12*(o.towers??1)?3:R()*3|0];const col=st[0][R()*st[0].length|0];
    const hh=(st[1]<.3?40+R()*60:st[1]<.6?14+R()*30:10+R()*14)*(o.hk||1)*(.5+.5*ws);
    g.box(dep,hh+(y1-y0),wd,{c:col,r:st[1],m:st[2],mode:9,R:RR,at:[x,y0+(hh+(y1-y0))/2,z]});g.box(dep+.5,.9,wd+.5,{c:0xa8a49c,r:.8,mode:3,R:RR,at:[x,y0+hh+(y1-y0)+.3,z]});
    if(R()<.5)g.box(dep*.3,2.6,wd*.3,{c:0x9aa0a6,r:.6,mode:6,R:RR,at:[x,y0+hh+(y1-y0)+1.6,z]});occupied.push([x,z,Math.max(wd,dep)*.55])}
  if(!g.empty)addStatic(g.mesh())}
function buildRocks(spec,R){const g=new GB();const W=GNX*TST,Hh=GNZ*TST;let placed=0,tries=0;
  while(placed<spec.n&&tries<spec.n*20){tries++;const x=GX0+30+R()*(W-60),z=GZ0+30+R()*(Hh-60);const h=heightAt(x,z);if(h<SC.water+.5)continue;const[d]=nearestTrack(x,z);if(d<9)continue;
    if(R()>(spec.dens?spec.dens(x,z,h,d):1))continue;if(!okPlace(x,z,1.5))continue;const sz=spec.size[0]+Math.pow(R(),2.2)*(spec.size[1]-spec.size[0]);
    const k=1+(R()<.35?2+(R()*3|0):0);for(let i=0;i<k;i++){const ss=sz*(i?.35+R()*.45:1),ox=i?(R()-.5)*sz*2.4:0,oz=i?(R()-.5)*sz*2.4:0;const hy=heightAt(x+ox,z+oz);
      const big=ss>1.4;g.sph(1,{c:spec.cols[R()*spec.cols.length|0],r:.92,mode:7,s:[ss*(.8+R()*.6),ss*(.45+R()*.4),ss*(.8+R()*.6)],R:eul([(R()-.5)*.5,R()*6.28,(R()-.5)*.5]),at:[x+ox,hy-ss*.18,z+oz]},big?7:5,big?5:3)}
    placed++}
  if(!g.empty)addStatic(g.mesh())}
function buildTrees(spec,R){const TG=treeGeos();const TEX={};const TILE=300;const lists={};const n=Math.round(spec.n*(window.__expPatched?1:.4)*(isTouch?.75:1));  /* the web build keeps fewer trees than the Godot export */let placed=0,tries=0;const W=GNX*TST,Hh=GNZ*TST;
  while(placed<n&&tries<n*12){tries++;const x=GX0+30+R()*(W-60),z=GZ0+30+R()*(Hh-60);const h=heightAt(x,z);if(h<SC.water+.9)continue;const[d]=nearestTrack(x,z);
    const pr=(spec.dens?spec.dens(x,z,h,d):1)*(d<450?1:d<1000?.6:.3);if(R()>pr)continue;let r=R(),type=spec.t[0][0];for(const[t,p]of spec.t){if(r<p){type=t;break}r-=p}if(spec.pick)type=spec.pick(x,z,h,type,R);
    const small=type==='bush'||type==='spin';if(d<(small?6.5:10))continue;if(!okPlace(x,z,small?1.5:2.5))continue;
    const s=(small?.6:.7)+R()*(small?.7:.9),yaw=R()*6.28;const key=type+'|'+Math.floor((x-GX0)/TILE)+'|'+Math.floor((z-GZ0)/TILE);(lists[key]=lists[key]||[]).push([x,h-.15,z,s,yaw]);placed++}
  const roofed=(x,z)=>(SITES.roofs||[]).some(([cx,cz,ux,uz,hl,hw])=>{const dx=x-cx,dz=z-cz;return Math.abs(dx*ux+dz*uz)<hl&&Math.abs(-dx*uz+dz*ux)<hw});
  for(const[x,z,type,yy]of SC.extraTrees||[]){if(roofed(x,z))continue;const h=yy!==undefined?yy:heightAt(x,z);const key=type+'|'+Math.floor((x-GX0)/TILE)+'|'+Math.floor((z-GZ0)/TILE);(lists[key]=lists[key]||[]).push([x,h-.1,z,.55+R()*.35,R()*6.28])}
  for(const key in lists){const[type]=key.split('|');const arr=lists[key];const tg=TG[type];const mats=new Float32Array(arr.length*16),cols=new Float32Array(arr.length*3);
    arr.forEach(([x,y,z,s,yaw],k)=>{const c=Math.cos(yaw)*s,sn=Math.sin(yaw)*s,sy=s*(.9+hash2(k,3,9)*.25);mats.set([c,0,-sn,0,0,sy,0,0,sn,0,c,0,x,y,z,1],k*16);const v=.8+hash2(k,1,1)*.35;cols.set([v*(.92+hash2(k,2,2)*.14),v,v*(.85+hash2(k,4,4)*.2)],k*3)});
    if(!TEX[tg.tex])TEX[tg.tex]=leafTex(tg.tex);if(tg.t)TREES.push(mkMesh(tg.t,{inst:{mats,cols,n:arr.length},wind:1}));
    TREES.push(mkMesh(tg.l,{inst:{mats,cols,n:arr.length},tex:TEX[tg.tex],ds:true,at:.42,leaf:1,wind:1}))}}

/* ---------- people on platforms: wait, board, and step off ---------- */
function buildPeople(R){const list=[];const CL=[0xe5392b,0x2f7fd8,0xffc93c,0x2c9c4a,0x9b59b6,0xff8a1e,0xf3f3f3,0x1abc9c,0xe84393,0x34495e];
  for(const st of STN){const np=st.people0??8;st.people=[];const sd=st.side||1,pl=st.pl||[3,5.2,1.95],ph=st.ph??1.0,m=Math.min(6,Math.floor(st.n/3));for(let k=0;k<np;k++){const kk=idx(st.i0+m+(R()*Math.max(1,st.n-2*m)|0));const lat=sd*(pl[0]+R()*(pl[1]-pl[0]));const F=fr(kk,lat,ph);const E=fr(kk,sd*pl[2],ph);
    const p={x:F.at[0],y:F.at[1],z:F.at[2],hx:F.at[0],hz:F.at[2],ex:E.at[0],ez:E.at[2],yaw:Math.atan2(-TR.Rt[kk][0]*sd,-TR.Rt[kk][2]*sd)+(R()-.5)*1.5,s:(R()<.25?.72:1),s0:0,col:lin(CL[R()*CL.length|0]),state:'idle',ph:R()*6,wait:0};p.s0=p.s;list.push(p);st.people.push(p)}}
  for(const w of SC.walkers||[]){const p={x:w[0],y:w[1],z:w[2],hx:w[0],hz:w[2],ex:w[0],ez:w[2],yaw:w[3],s:(R()<.15?.75:1),s0:0,col:lin(CL[R()*CL.length|0]),state:'idle',ph:R()*6,wait:0};p.s0=p.s;list.push(p)}
  if(!list.length){PEOPLE=null;return}
  const[ga,gb]=personGeos();const n=list.length;const mats=new Float32Array(n*16),cols=new Float32Array(n*3),cols2=new Float32Array(n*3);list.forEach((p,k)=>{cols.set(p.col,k*3);const v=.75+hash2(k,5,5)*.5;cols2.set([v,v*.95,v*.9],k*3)});
  PEOPLE={list,mats,a:mkMesh(ga,{inst:{mats,cols,n,dyn:true},c:[0,0,0],r:1e6}),b:mkMesh(gb,{inst:{mats,cols:cols2,n,dyn:true},c:[0,0,0],r:1e6})};updatePeople(0)}
function updatePeople(dt){if(!PEOPLE)return;const M=PEOPLE.mats;PEOPLE.list.forEach((p,k)=>{p.ph+=dt;
  const walk=(tx,tz)=>{const dx=tx-p.x,dz=tz-p.z,d=Math.hypot(dx,dz);if(d>.2){p.x+=dx/d*Math.min(d,dt*1.6);p.z+=dz/d*Math.min(d,dt*1.6);p.yaw=Math.atan2(dx,dz);return false}return true};
  if(p.state==='board'){if(walk(p.ex,p.ez)){p.s-=dt*2.5;if(p.s<=0){p.s=0;p.state='gone'}}}
  else if(p.state==='alight'){p.wait-=dt;if(p.wait>0){p.s=0}else{p.s=Math.min(p.s0,p.s+dt*3);if(walk(p.hx,p.hz)&&p.s>=p.s0)p.state='idle'}}
  else if(p.state==='back'){p.s=Math.min(p.s0,p.s+dt*2);if(p.s>=p.s0)p.state='idle'}
  const bob=(p.state==='board'||p.state==='alight')&&p.s>0?Math.abs(Math.sin(p.ph*9))*.06:0;
  const c=Math.cos(p.yaw)*p.s,sn=Math.sin(p.yaw)*p.s;M.set([c,0,-sn,0,0,p.s,0,0,sn,0,c,0,p.x,p.y+bob,p.z,1],k*16)});
  for(const m of[PEOPLE.a,PEOPLE.b]){gl.bindBuffer(gl.ARRAY_BUFFER,m.ibuf);gl.bufferSubData(gl.ARRAY_BUFFER,0,M)}}

/* ---------- build ---------- */
let FOGB=0;   // the lowest the haze reaches: a little under the lowest rail
function buildWorld(job){freeRL(RL);RL={b:[],v:[],t:[]};STATIC.length=0;TREES=[];STN=[];ANIMS=[];BOATS=[];SNOW=null;WATER=null;TERRAIN=null;PEOPLE=null;SITES={};occupied.length=0;
  SC=SCENES[job.id]();LOC=SC;TR=buildTrack(SC.pts,!!SC.closed);if(SC.flags)SC.flags();const R=rng(job.id.length*977+13);
  FOGB=Math.min(...TR.P.map(p=>p[1]))-8;
  for(const st of SC.stations||[]){if(st.s===undefined)st.s=st.at?nearestS(st.at[0],st.at[1]):st.f*TR.L;if(SC.flatStations)for(let q=-st.len/2;q<=st.len/2;q+=25)for(const[lat,r]of st.flat||[[-14,20],[16,20]]){const F=frS(st.s+q,lat,0);let y=1e9;for(let d=-16;d<=16;d+=4)y=Math.min(y,trackAt(st.s+q+d)[1]);flatSpot(F,r,y-.75)}}   // (the lowest rail nearby: a spot never stands above the track on a hump)
  buildTerrain();
  if(SC.water>-50){const g=new GB();const cx=GX0+GNX*TST/2,cz=GZ0+GNZ*TST/2;const WE=Math.max(9000,GNX*TST/2+2000,GNZ*TST/2+2000);const HL=SC.waterHoles||[],cut=(c,k)=>[...new Set([-WE,WE,...HL.flatMap(h=>[h[k]-c,h[k+1]-c])])].sort((a,b)=>a-b),X=cut(cx,0),Z=cut(cz,2);   // SC.waterHoles [x0,x1,z0,z1]: no water there (a tunnel going down under the sea)
    for(let a=0;a<X.length-1;a++)for(let b=0;b<Z.length-1;b++){const mx=(X[a]+X[a+1])/2+cx,mz=(Z[b]+Z[b+1])/2+cz;if(HL.some(h=>mx>h[0]&&mx<h[1]&&mz>h[2]&&mz<h[3]))continue;g.add({p:[X[a],0,Z[b],X[a+1],0,Z[b],X[a+1],0,Z[b+1],X[a],0,Z[b+1]],n:[0,1,0,0,1,0,0,1,0,0,1,0],i:[0,2,1,0,3,2]},{at:[cx,SC.water,cz]})}WATER=g.mesh({water:true,cast:false,col:lin(SC.water3||0x14404a),sh:lin(SC.wshallow||0x4a8a7a)})}
  for(const st of SC.stations||[])buildStation(st)
  if(SC.decorate)SC.decorate(R);
  if(SC.bed)SC.bed();else buildTrackBed();buildBridges();buildTunnels();WIRES=job.eng==='electric'||job.eng==='class710'||job.eng==='shinkansen'||job.eng==='tgv'||job.eng==='ice3'||job.eng==='e5'||job.eng==='re460';if(WIRES)buildWires();
  if(SC.rocks)buildRocks(SC.rocks,R);buildTrees(SC.trees,R);for(const o of occupied)clearGrassDisc(o[0],o[1],o[2]*.7);
  buildPeople(R);
  const W=GNX+1,hd=new Float32Array(W*(GNZ+1)*4);for(let k=0;k<W*(GNZ+1);k++){hd[k*4]=HF[k];hd[k*4+1]=GRASSW[k];hd[k*4+2]=DTF[k];hd[k*4+3]=0}
  HFTEX=dataTex(W,GNZ+1,hd);HFI=[GX0,GZ0,TST]}

/* ---------- tree and people models ---------- */
function leafTex(kind){return alphaTex(256,(x,S)=>{const R=rng(kind.length*31+7);
  if(kind==='broad'){x.lineCap='round';x.strokeStyle='#3e3022';
    const cl=[];for(let k=0;k<9;k++){const a=R()*6.28,rr=25+R()*70;cl.push([128+Math.cos(a)*rr,128+Math.sin(a)*rr,22+R()*22])}
    for(const[cx,cy]of cl){x.lineWidth=3;x.beginPath();x.moveTo(128,128);x.lineTo(cx,cy);x.stroke()}
    for(const[cx,cy,cr]of cl)for(let k=0;k<55;k++){const a=R()*6.283,rr=Math.sqrt(R())*cr;const px=cx+Math.cos(a)*rr,py=cy+Math.sin(a)*rr;const l=6+R()*5,wd=3+R()*2;
      const g=80+R()*80|0,sh=(R()-.5)*20;x.fillStyle=`rgb(${g*.55+sh|0},${g*.88|0},${g*.36|0})`;x.save();x.translate(px,py);x.rotate(R()*6.28);x.beginPath();x.ellipse(0,0,l,wd,0,0,6.283);x.fill();
      x.fillStyle=`rgba(255,255,230,${.12+R()*.1})`;x.beginPath();x.ellipse(-l*.2,-wd*.3,l*.5,wd*.35,0,0,6.283);x.fill();x.restore()}}
  else if(kind==='gum'){x.lineCap='round';x.strokeStyle='#8a7a66';x.lineWidth=2;for(let k=0;k<9;k++){const a=R()*6.28;x.beginPath();x.moveTo(128,128);x.lineTo(128+Math.cos(a)*100,128+Math.sin(a)*100);x.stroke()}
    for(let k=0;k<420;k++){const a=R()*6.283,rr=Math.sqrt(R())*112;const px=128+Math.cos(a)*rr,py=128+Math.sin(a)*rr;const g=90+R()*60|0;x.fillStyle=`rgb(${g*.78|0},${g*.92|0},${g*.62|0})`;x.save();x.translate(px,py);x.rotate(1.4+(R()-.5)*.8);x.beginPath();x.ellipse(0,0,11+R()*6,2.2+R(),0,0,6.283);x.fill();x.restore()}}
  else if(kind==='spin'){for(let k=0;k<520;k++){const a=-Math.PI*R();const l=40+R()*80;const g=150+R()*70|0;x.strokeStyle=`rgb(${g|0},${g*.88|0},${g*.42|0})`;x.lineWidth=1.4+R()*1.2;x.beginPath();x.moveTo(128+(R()-.5)*30,250);x.lineTo(128+Math.cos(a)*l*1.2,250+Math.sin(a)*l*2);x.stroke()}}
  else if(kind==='pine'||kind==='snowpine'){x.lineCap='round';x.strokeStyle='#4a3626';x.lineWidth=5;x.beginPath();x.moveTo(0,128);x.lineTo(250,128);x.stroke();
    for(let k=0;k<1500;k++){const t=R();const px=t*248;const side=R()<.5?-1:1;const len=(1-t*.55)*(30+R()*40);const ang=side*(.35+R()*1.0);const py=128+(R()-.5)*6;
      const g=60+R()*55|0;x.strokeStyle=`rgb(${g*.38|0},${g},${g*.45|0})`;x.lineWidth=1.6+R();x.beginPath();x.moveTo(px,py);x.lineTo(px+Math.cos(ang)*len*.55+len*.2,py+Math.sin(ang)*len);x.stroke()}
    if(kind==='snowpine'){for(let k=0;k<170;k++){const t=R();x.fillStyle=`rgba(${240+R()*15|0},${245+R()*10|0},255,1)`;x.beginPath();x.ellipse(t*235+8,128-R()*34*(1-t*.5)+4,7+R()*10,4+R()*6,0,0,6.283);x.fill()}}}
  else{x.lineCap='round';x.strokeStyle='#6b7a2f';x.lineWidth=6;x.beginPath();x.moveTo(0,128);x.lineTo(254,128);x.stroke();
    for(let k=0;k<110;k++){const t=k/110;const px=t*250;for(const side of[-1,1]){const len=(1-t*.6)*(85+R()*20);const g=90+R()*70|0;x.strokeStyle=`rgb(${g*.45|0},${g},${g*.3|0})`;x.lineWidth=3.5*(1-t*.5)+1;
      x.beginPath();x.moveTo(px,128);x.quadraticCurveTo(px+len*.3,128+side*len*.5,px+len*.55,128+side*len*.95);x.stroke()}}}})}
function cardBT(g,b,t,side,w0,w1,nrm,o,u0=0,u1=1){const p=[],n=[],u=[];const q=[sub3(b,sc3(side,w0/2)),add3(b,sc3(side,w0/2)),add3(t,sc3(side,w1/2)),sub3(t,sc3(side,w1/2))];const uv=[[u0,0],[u0,1],[u1,1],[u1,0]];
  q.forEach((v,k)=>{p.push(...v);n.push(...(typeof nrm==='function'?nrm(v):nrm));u.push(...uv[k])});g.add({p,n,u,i:[0,1,2,0,2,3]},o)}
function crown(l,R,C,RX,RY,cnt,s0,s1,o){for(let k=0;k<cnt;k++){const d=nrm3([R()*2-1,(R()*2-1)*.9,R()*2-1]);const r=.5+.5*Math.sqrt(R());const pos=[C[0]+d[0]*RX*r,C[1]+d[1]*RY*r,C[2]+d[2]*RX*r];
    const nn=nrm3([R()*2-1,R()*2-1,R()*2-1]);let U=cross3(nn,[0,1,0]);if(Math.hypot(...U)<.1)U=[1,0,0];U=nrm3(U);const V=cross3(nn,U);const sz=s0+R()*(s1-s0);
    const v=.85+R()*.3;cardBT(l,sub3(pos,sc3(V,sz/2)),add3(pos,sc3(V,sz/2)),U,sz,sz,q=>nrm3(lerp3(nrm3(sub3(q,C)),[0,1,0],.25)),Object.assign({c:[v,v,v*.95]},o))}}
function treeGeos(){const out={};let R;
  {R=rng(11);const t=new GB(),l=new GB();t.add(cylP(.2,.36,5.2,8),{c:0x55432f,r:.95,mode:2,at:[0,2.6,0]});
    for(let k=0;k<6;k++){const a=k*1.05+R(),y=2.7+k*.45;t.tube([0,y,0],[Math.cos(a)*2,y+1.3+R()*.6,Math.sin(a)*2],.12,.05,{c:0x55432f,r:.95,mode:2})}
    crown(l,R,[0,5.5,0],2.9,2.4,70,1.5,2.4,{r:.7});out.round={t:t.geo(),l:l.geo(),tex:'broad'}}
  {R=rng(12);const l=new GB();crown(l,R,[0,.95,0],1.5,.95,30,.9,1.4,{r:.75});out.bush={t:null,l:l.geo(),tex:'broad'}}
  for(const kind of['pine','snowpine']){R=rng(13);const t=new GB(),l=new GB();t.add(cylP(.14,.32,10.5,8),{c:0x4b3a2b,r:.95,mode:2,at:[0,5.25,0]});
    for(let k=0;k<11;k++){const y=1.2+k*.85,Rr=3.0*(1-k/11.5)+.3;for(const[nb,dr,sc]of[[7,.3,1],[5,.65,.75]]){for(let j=0;j<nb;j++){const a=j/nb*6.283+k*.7+R()*.35+dr;const dir=[Math.cos(a),0,Math.sin(a)];const side=[-Math.sin(a),0,Math.cos(a)];
      const L=Rr*sc;cardBT(l,[dir[0]*.12,y,dir[2]*.12],[dir[0]*L,y-L*dr+R()*.2,dir[2]*L],side,.45,1.0+L*.38,nrm3(lerp3(dir,[0,1,0],.65)),{c:[1,1,1],r:.8})}}}
    const yt=1.2+11*.85;for(const sd of[[1,0,0],[0,0,1]])cardBT(l,[0,yt-.6,0],[0,yt+1.3,0],sd,.9,.25,[0,1,0],{c:[1,1,1],r:.8},0,1);
    out[kind]={t:t.geo(),l:l.geo(),tex:kind}}
  {R=rng(14);const t=new GB(),l=new GB();let pp=[0,0,0];for(let k=0;k<8;k++){const np=[k*k*.045+k*.05,(k+1)*1.2,0];t.tube(pp,np,.27-.012*k,.26-.012*k,{c:0x8a6f4f,r:.95,mode:2});pp=np}
    for(let j=0;j<11;j++){const a=j/11*6.283+R()*.25;const dir=[Math.cos(a),0,Math.sin(a)],side=[-Math.sin(a),.15,Math.cos(a)];const up=.35+R()*.4;
      const p1=add3(pp,[dir[0]*1.7,.5+up,dir[2]*1.7]),p2=add3(pp,[dir[0]*3.3,-.2+up,dir[2]*3.3]),p3=add3(pp,[dir[0]*4.1,-1.5+up,dir[2]*4.1]);const nr=nrm3([dir[0]*.3,1,dir[2]*.3]);
      cardBT(l,pp,p1,side,.5,1.3,nr,{c:[1,1,1],r:.75},0,.42);cardBT(l,p1,p2,side,1.3,1.1,nr,{c:[1,1,1],r:.75},.42,.8);cardBT(l,p2,p3,side,1.1,.25,nr,{c:[1,1,1],r:.75},.8,1)}
    for(let k=0;k<4;k++)t.sph(.2,{c:0x5a3d22,r:.6,at:add3(pp,[Math.cos(k*1.6)*.35,-.35,Math.sin(k*1.6)*.35])},8,6);out.palm={t:t.geo(),l:l.geo(),tex:'palm'}}
  {R=rng(15);const t=new GB(),l=new GB();const W={c:0xddd6c8,r:.8,mode:2};t.tube([0,0,0],[.3,6,0],.38,.26,W,8);t.tube([.3,6,0],[2.2,10,.6],.22,.12,W,6);t.tube([.3,6,0],[-1.6,10.5,-.4],.2,.12,W,6);t.tube([.3,6,0],[.6,11.5,1.6],.18,.1,W,6);
    for(const c of[[2.2,10.6,.6],[-1.6,11,-.4],[.6,12,1.6],[.2,9,-1.2]])crown(l,R,c,2.2,1.6,16,1.6,2.4,{r:.8});out.gum={t:t.geo(),l:l.geo(),tex:'gum'}}
  {R=rng(16);const l=new GB();for(let k=0;k<14;k++){const a=k/14*6.283+R()*.3,s=.9+R()*.5;const dir=[Math.cos(a),0,Math.sin(a)];cardBT(l,[0,0,0],[dir[0]*.5,s*.75,dir[2]*.5],[-dir[2],0,dir[0]],1.2,1.6,[0,1,0],{c:[1,1,1],r:.85})}out.spin={t:null,l:l.geo(),tex:'spin'}}
  return out}
function personGeos(){const a=new GB();a.cyl(.21,.25,.72,10,{c:0xffffff,r:.8,at:[0,1.12,0]});a.box(.12,.62,.14,{c:0xffffff,r:.8,at:[.3,1.15,0],rot:[0,0,.12]});a.box(.12,.62,.14,{c:0xffffff,r:.8,at:[-.3,1.15,0],rot:[0,0,-.12]});
  const b=new GB();b.sph(.17,{c:0xe0b090,r:.7,at:[0,1.68,0]},10,8);b.sph(.18,{c:0x3a2a1e,r:.9,s:[1,.6,1],at:[0,1.78,-.02]},10,6);b.box(.15,.78,.17,{c:0x2c3a5a,r:.8,at:[.1,.39,0]});b.box(.15,.78,.17,{c:0x2c3a5a,r:.8,at:[-.1,.39,0]});return[a.geo(),b.geo()]}
