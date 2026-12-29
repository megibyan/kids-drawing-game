# check.sh name : format, decode, loudness, order of the file, black or frozen pictures, contact sheet
f=$OUT/$1.mp4
{ echo "== $1"; ffprobe -v error -show_entries stream=codec_name,profile,level,width,height,r_frame_rate,pix_fmt,color_space,sample_rate,channels:format=duration -of compact=p=0 $f
echo "decode errors $(ffmpeg -v error -i $f -f null - 2>&1 | wc -l | xargs)"
ffmpeg -hide_banner -i $f -af ebur128=peak=true -vn -f null - 2>&1 | grep -E "^ +(I|Peak):" | xargs
python3 -I -c "
import sys,struct
f=open(sys.argv[1],'rb');o=[]
while (h:=f.read(8)) and len(h)==8:
    n,t=struct.unpack('>I4s',h);s=8
    if n==1: n=struct.unpack('>Q',f.read(8))[0];s=16
    o.append(t.decode('latin1'));f.seek(n-s,1)
print('order',o)" $f
# -v info: with -v error these two filters say nothing, whatever they find
b=$(ffmpeg -hide_banner -v info -i $f -vf blackdetect=d=0.1,freezedetect=n=0.0005:d=1 -an -f null - 2>&1 | grep -oE "black_start.*|freeze_(start|duration): [0-9.]+" | xargs); echo "black or frozen: ${b:-none}"
ffmpeg -v error -y -i $f -vf "fps=1.4,scale=180:-1,tile=13x5" -frames:v 1 $OUT/sheet-$1.png; } > $OUT/check-$1.txt 2>&1
