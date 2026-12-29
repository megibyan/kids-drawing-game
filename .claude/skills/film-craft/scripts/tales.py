# (first source picture, pictures in the film, join, {s speed, t [[from,to,"words, *key* word", y]], bed sound, g grade}); film time in pictures, 15 = one beat
C={'dinos':dict(w='wild',take='dinos',clips=[
 (4,270,0,{'bed':'glade','t':[[3,64,'One day, somebody drew a *dino.*',1350],[182,262,'It went to look for a *friend.*',150]]}),
 (293,90,0,{'bed':'river','t':[[8,72,'But the river was *wide.*',1350]]}),
 (383,105,0,{'s':1.7,'bed':'river','t':[[4,98,'So a line became a *bridge.*',1350]]}),
 (618,135,0,{'bed':'glade','t':[[10,112,'Then the rock was *high.*',1350]]}),
 (753,105,0,{'s':2.1,'bed':'glade','t':[[4,98,'So a zigzag became *stairs.*',1350]]}),
 (1078,135,0,{'bed':'cave','dusk':(1192,1206),'t':[[10,108,'And the cave was *dark.*',1350]]}),
 (1213,105,0,{'s':1.48,'bed':'cave','lit':1,'t':[[4,98,'So a star became a *lamp.*',1350]]}),
 (1482,40,0,{'bed':'glade','t':[[5,72,'And there, at the very end…',1350]]}),
 (1524,92,0,{'bed':'glade'}),(1631,48,0,{'bed':'glade'}),
 (1679,270,0,{'bed':'glade','t':[[12,104,'…was a *friend.*',150]]})],
 drops=[165,345,585,825,1125],breaks=[(270,345),(465,585),(705,825),(945,1125)],stops=[(1065,1125)],title=1245,magic=[66,1572],drips=1),
'garden':dict(w='garden',take='garden',clips=[
 (4,150,0,{'bed':'glade','t':[[3,55,'Somebody drew a *cat.*',1350],[68,146,'It woke up *hungry.*',1350]]}),
 (174,150,0,{'bed':'glade','t':[[4,82,'So somebody drew a *tree.*',1350],[92,148,'With *apples!*',1350]]}),
 (360,78,0,{'bed':'glade','nopen':1}),
 (499,192,0,{'bed':'glade','t':[[3,64,'Then it wanted to *play.*',1350],[86,176,'So a line became a *swing.*',1350]]}),
 (691,44,0,{'bed':'glade','t':[[3,84,'But a swing is more fun with *two.*',1350]]}),
 (743,166,0,{'bed':'glade'}),
 (947,213,0,{'bed':'night','t':[[12,110,'Good night, *cat.* Good night, *dog.*',1350]]})],
 drops=[60,240,420,660],breaks=[(150,240),(378,420),(570,660),(780,900)],stops=[(750,780)],title=900,magic=[55,217,533]),
'xmas':dict(w='xmas',take='xmas',clips=[
 (5,165,0,{'bed':'winter','t':[[4,92,'One night, somebody drew a *tree.*',1350],[108,163,'Only a robin came to *look.*',1350]]}),
 (214,105,0,{'bed':'winter','t':[[4,100,'Then a *ball.* And a bunny came.',1350]]}),
 (333,105,0,{'bed':'winter','t':[[4,100,'A *heart.* And a fox came.',1350]]}),
 (452,150,0,{'bed':'winter','t':[[46,145,'A *smile.* And a bear came.',1350]]}),
 (611,90,0,{'bed':'winter','t':[[4,86,'Then *lights,* all the way up.',1350]]}),
 (738,90,0,{'bed':'winter','t':[[6,86,'And on the very top, a *star.*',1350]]}),
 (832,255,0,{'bed':'winter','t':[[12,112,'And every drawing lit up the *sky.*',1350]]})],
 drops=[105,405,525,705],breaks=[(165,225),(375,405),(615,705)],stops=[(645,705)],title=825,magic=[78,241,361,493,765]),
'dress':dict(w='dress',take='dress',clips=[
 (0,212,0,{'bed':'hall','t':[[3,56,'Tonight was the big *show.*',1400],[63,117,'But not in *pyjamas!*',1400],[126,204,'So, a *dress.*',1400]]}),
 (215,153,0,{'bed':'hall','t':[[62,144,'Then *wings.*',1400]]}),
 (368,115,0,{'bed':'hall','t':[[52,112,'And a *crown.*',1400]]}),
 (511,555,0,{'bed':'hall','t':[[42,108,'Curtain *up!*',90],[150,226,'Everybody held their *breath.*',90],[246,350,'And the wings really *worked!*',90]]})],
 drops=[120,420,720],breaks=[(212,270),(365,420),(480,720)],stops=[(660,720)],title=900,magic=[110,263,405]),
# five takes in one folder (mum 0, dad 281, dog 558, baby 895, family 1248). The game shows a new friend at full size for four pictures before it grows: they are cut out
'fam':dict(w='wild',take='fam',clips=[
 (36,36,0,{'bed':'glade','t':[[-20,58,'This is my *mum.*',190]]}),(148,24,0,{'bed':'glade','nopen':1}),
 (176,60,0,{'bed':'glade','t':[[10,58,'She did her *hair.*',190]]}),
 (286,36,0,{'s':1.72,'bed':'glade','t':[[1,58,'This is my *dad.*',190]]}),(425,24,0,{'bed':'glade'}),
 (453,60,0,{'bed':'glade','t':[[12,58,'He is *happy.*',190]]}),
 (563,36,0,{'s':1.72,'bed':'glade','t':[[1,58,'This is our *dog.*',190]]}),(702,24,0,{'bed':'glade'}),
 (730,60,0,{'bed':'glade','t':[[12,58,'Or a *cat.*',190]]}),
 (897,60,0,{'s':1.35,'bed':'glade','t':[[1,112,'And this is my baby *sister.*',110]]}),(1019,60,0,{'bed':'glade'}),
 (1083,60,0,{'bed':'glade','t':[[10,58,'She is still *small.*',190]]}),
 (1281,345,0,{'bed':'glade','t':[[2,46,'But she is *growing.*',1500],[96,156,'She is a bit *loud.*',1500],[158,232,'I love my *family.*',1500]]})],
 drops=[60,180,300,480,600,720],breaks=[(120,180),(240,300),(360,480),(540,600),(750,780)],stops=[(450,480),(570,600),(750,780)],title=780,magic=[176,453,730,1083],thud=[1341,1514]),
# --- smooth films: every join melts or blooms while both scenes go on, the score never stops ('soft' = from the next room). Take folder: s3
'wow':dict(w='xmas',take='xmas',clips=[
 # the line on the frozen window; the window opens by itself. Then four times: drawing, the real thing close up, the thing on the tree
 (4,154,0,{'map':[(0,4),(52,80),(66,92),(154,196)],'lim':202,'bed':'winter'}),
 (215,26,14,{'bed':'winter'}),(244,38,20,{'tr':'bloom','at':(.5,.40),'bed':'winter','nopen':1}),(307,56,16,{'s':1.45,'bed':'winter'}),
 (392,26,14,{'bed':'winter'}),(421,38,20,{'tr':'bloom','at':(.5,.40),'bed':'winter','nopen':1}),(484,56,16,{'s':1.45,'bed':'winter'}),
 (569,26,14,{'bed':'winter'}),(598,38,20,{'tr':'bloom','at':(.5,.40),'bed':'winter','nopen':1}),(661,56,16,{'s':1.45,'bed':'winter'}),
 (746,60,14,{'s':2,'bed':'winter'}),
 (873,26,14,{'bed':'winter'}),(902,38,20,{'tr':'bloom','at':(.5,.40),'bed':'winter','nopen':1}),(965,52,16,{'bed':'winter'}),
 (1026,230,18,{'tr':'bloom','at':(.5,.22),'bed':'winter'})],
 drops=[60,180,300,420,600,690],breaks=[],stops=[],soft=[(140,180),(262,300),(382,420),(556,600),(640,690)],title=810,magic=[84,245,422,599,903,1027]),
# 'lim' = last clean picture of a scene: the hand-over pictures after it show the paper from behind, with black edges
'duck':dict(w='garden',take='duckling',clips=[
 (0,60,0,{'s':.86,'lim':51,'bed':'glade','t':[[-20,56,'Hello, *you.*',130]]}),(61,134,20,{'s':.95,'lim':190,'tr':'bloom','at':(.5,.42),'bed':'glade'}),
 (202,46,16,{'s':.77,'lim':237,'bed':'glade','t':[[4,60,'Somebody to *play* with…',130]]}),
 (247,252,20,{'s':1.2,'lim':556,'tr':'bloom','at':(.5,.42),'bed':'glade'}),
 (568,48,18,{'s':.94,'lim':613,'bed':'night','gain':1.12,'t':[[4,72,'…and somebody to *cuddle.*',130]]}),
 (623,300,24,{'tr':'bloom','at':(.5,.42),'bed':'night','gain':1.2})],
 drops=[60,240],breaks=[],stops=[],soft=[(196,240),(392,900)],title=720,magic=[62,249,625]),
'race':dict(w='wild',take='ride',clips=[
 (0,653,0,{'map':[(0,0),(34,43),(60,74),(74,122),(116,300),(140,400),(158,450),(180,481),(194,520),(240,640),(282,800),(312,920),(334,957),(360,986),(374,1020),(420,1180),(456,1300),(480,1350),(506,1372),(653,1519)],'bed':'glade','t':[[-20,64,'Who gets there *first?*',1500],[486,560,'*Both!*',1500]]})],
 drops=[60,180,360,480],breaks=[],stops=[],soft=[(140,180),(318,360)],title=570,magic=[74,481,986]),
# the friend that was drawn asks: the game's own tasks and voices, so everything that is spoken runs at its own speed
'asks':dict(w='wild',take='asksv',clips=[
 (0,52,0,{'s':1.1,'lim':57,'bed':'glade','t':[[-20,48,'A child draws a *dinosaur…*',130]]}),(59,20,10,{'s':.4,'lim':67,'bed':'glade'}),
 # the game closes a finished task in two pictures; here every closing is a melt
 (68,458,18,{'map':[(0,68),(48,157),(122,262),(148,300),(172,338),(180,346),(411,577),(458,624)],'lim':626,'tr':'bloom','at':(.5,.45),'bed':'glade','t':[[56,116,'…and the dinosaur has *questions.*',1500],[262,372,'Not quite? They count *together.*',1500]]}),
 (636,198,14,{'map':[(0,636),(54,690),(82,735),(92,745),(189,842),(198,851)],'lim':851,'bed':'glade'}),
 (860,254,14,{'map':[(0,860),(44,905),(70,948),(82,960),(248,1126),(254,1132)],'lim':1130,'bed':'glade'}),
 (1140,200,14,{'map':[(0,1140),(200,1332)],'bed':'glade','t':[[14,48,'*Yes!*',1500]]})],
 drops=[120,540,735,990],breaks=[],stops=[],soft=[(0,120),(196,535),(588,730),(785,985)],title=1035,magic=[69,157]),
# the long one, wide: the game as it is, with its buttons and a white finger. Several takes joined into one (merge.py); the words stand under the picture
'long':dict(w='garden',take='long',size=(1920,1080),page=(62,128,74),dot=1,clips=[
 (0,60,0,{'s':.8,'bed':'glade','t':[[0,58,'A drawing…',0]]}),(53,24,10,{'s':.5,'bed':'glade'}),(67,70,12,{'bed':'glade','t':[[4,66,'…wakes *up.*',0]]}),
 (143,120,14,{'bed':'glade','t':[[10,112,'An apple for the *cat*',0]]}),(280,105,14,{'bed':'glade','t':[[10,98,'A turn on the *swing*',0]]}),
 (405,80,14,{'s':1.15,'col':(38,46,110),'t':[[12,76,'*Four* worlds to play in',0]]}),
 (552,100,14,{'s':1.08,'col':(36,112,118),'bed':'glade','t':[[10,94,'Every egg holds a *drawing*',0]]}),(662,68,10,{'s':1.4,'lim':757,'col':(36,112,118),'bed':'glade'}),(762,34,10,{'s':.8,'lim':789,'col':(36,112,118),'bed':'glade'}),
 (794,190,12,{'s':1.15,'col':(36,112,118),'bed':'glade','t':[[96,182,'Hello, *unicorn!*',0]]}),
 (1021,170,16,{'s':1.3,'col':(36,112,118),'bed':'river','t':[[10,150,'A bridge, drawn and *walked* on',0]]}),
 (1260,50,16,{'s':.75,'col':(128,38,72),'bed':'hall','t':[[8,70,'A dress of their *own*',0]]}),(1304,24,10,{'s':.5,'col':(128,38,72),'bed':'hall'}),(1322,78,12,{'lim':1399,'col':(128,38,72),'bed':'hall'}),
 (1405,240,14,{'s':1.6,'col':(128,38,72),'bed':'hall','t':[[10,220,'…and a *show* for everybody',0]]}),
 (1832,155,16,{'s':1.6,'col':(34,44,112),'bed':'winter','t':[[12,146,'A smiling star for the *tree*',0]]}),(2097,115,14,{'s':1.2,'col':(34,44,112),'bed':'winter','t':[[8,108,'Lights, *wound* around it',0]]}),
 (2285,150,14,{'s':1.3,'col':(34,44,112),'bed':'winter','t':[[10,140,'Fireworks in *any* shape',0]]}),
 (2579,524,16,{'map':[(0,2589),(36,2621),(92,2677),(112,2705),(302,2895),(342,2935),(362,3009),(524,3171)],'bed':'glade','t':[[10,100,'Little tasks, with *their* drawings',0],[112,296,'A miss? They count *together.*',0]]}),
 (3228,180,14,{'map':[(0,3228),(14,3246),(60,3282),(100,3322),(180,3396)],'t':[[20,172,'Grown-ups choose the *age* and how often',0]]}),
 (2482,96,18,{'col':(34,44,112),'bed':'winter'})],
 scores=[('garden',0,[84]),('wild',459,[767]),('dress',1021,[1095,1233]),('xmas',1413,[1568,1683]),('garden',1833,[1851,2357])],
 drops=[84,459,767,1021,1413,1833,2357],breaks=[],stops=[],soft=[(1836,2354)],far=.2,flow=[413,595,635,1900,2613,2938,3004,3153,3233],title=2554,magic=[53,762,1304]),
}
