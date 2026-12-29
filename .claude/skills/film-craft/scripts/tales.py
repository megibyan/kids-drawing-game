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
}
