# Recipes

Run from the repository root unless a block says otherwise. The shell is zsh: in your own variants write `${H}`, never `$H:` or `$H[` (zsh reads those as something else). Shell variables do not live on between separate calls: note the printed work folder.

## 1. Film in a copy

```bash
REPO=$(git rev-parse --show-toplevel); WORK=$(mktemp -d "${TMPDIR:-/tmp}/doodle-promo.XXXXXX"); echo "$WORK"
mkdir -p "$WORK/prototype"
rsync -a --exclude out --exclude prof --exclude node_modules "$REPO/prototype/" "$WORK/prototype/"
ln -s "$REPO/prototype/node_modules" "$WORK/prototype/node_modules"
cd "$WORK/prototype" && ./build.sh && DEV=phone store/film.sh out/store/film en
```

Give the out folder before the languages. A run that was cut short goes on when started again in the same folder; after a change to the game, start a new one.

Tested on the Mac, 2026-12-28: all shots `ok`; `out/store/film/en-phone.mp4`, 886 x 1920, 30 pictures a second, 774 pictures, 25.8 s, AAC stereo 48 kHz.

## Count the material

In the work copy:

```bash
node -e "const f=require('fs');let n=0;for(const d of f.readdirSync('out/film')){const p='out/film/'+d+'/shot.json';if(d!=='music'&&(!d.startsWith('task-')||d==='task-en')&&f.existsSync(p))n+=JSON.parse(f.readFileSync(p)).frames}console.log(n,'pictures',(n/30).toFixed(1),'s')"
```

2026-12-28: cat 143, feed 137, swing 120, hatch 190, dress 140, xmas 151, task 121 = 1002.

## 2. Cut the clips

In the work copy, after recipe 1. Each shot is `shot:from:to:label`; `0.55 1` are the music and sound levels of `film.sh`. Length: sum of (to - from), less 6 pictures at each joint, divided by 30. For German use `de-buy`, `de-free`, `task-de` and film with `de`.

```bash
out/film/join out/film out/clip1-en.mp4 0.55 1 cat:0:143:en-buy hatch:0:190:en-buy xmas:0:151:en-free
out/film/join out/film out/clip2-en.mp4 0.55 1 feed:0:137:en-buy swing:0:120:en-buy dress:0:140:en-buy task-en:0:121:en-free
```

Tested on the Mac, 2026-12-28: 472 pictures (15.7 s) and 500 pictures (16.7 s), 886 x 1920. These use every recorded picture of each shot, also the ones `CUT` trims; look at the contact sheet (`out/film/join sheet out/clip1-en.mp4 out/clip1-en.jpg 15`) before going on.

The label follows the shot: `buy` for a shot of a world that is bought, `free` for Christmas and the task, as in `CUT`.

## 3. Cards

One HTML file per clip and language. Tested on the Mac, 2026-12-28, in the work copy:

```bash
cat > out/card-clip1-en.html <<'HTML'
<!doctype html><meta charset="utf-8"><html lang="en"><style>html,body{margin:0;width:1080px;height:1920px;background:transparent}p{position:absolute;left:90px;width:840px;top:330px;margin:0;padding:24px 30px;border-radius:40px;background:rgba(255,253,246,.94);color:#1b2a63;font:600 56px/1.25 -apple-system,sans-serif;text-align:center}</style><p>For parents: your child's drawing comes to life.</p>
HTML
"/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" --headless=new --disable-gpu --hide-scrollbars \
  --default-background-color=00000000 --window-size=1080,1920 --screenshot="$PWD/out/card-clip1-en.png" "file://$PWD/out/card-clip1-en.html"
```

For the trailer, name the files `card-trailer-en` and use `width:1920px;height:1080px`, the `p` at `left:60px;width:590px;top:400px`, and `--window-size=1920,1080`.

The side padding of the portrait card (30 px) was widened after the test frame; look at your frame.

## 4. Vertical master (Short and Reel)

`-t` is the length of the source (`ffprobe -v error -show_entries format=duration -of csv=p=0 SOURCE`). The source already has its music, so the third input is silence.

```bash
ffmpeg -y -i out/clip1-en.mp4 -loop 1 -t 15.733 -i out/card-clip1-en.png -f lavfi -t 15.733 -i anullsrc=r=48000:cl=stereo -filter_complex "
[0:v]fps=30,split[a][b];
[a]scale=1080:1920:force_original_aspect_ratio=increase,crop=1080:1920,gblur=sigma=30,eq=brightness=-0.08[bg];
[b]scale=-2:1920[fg];
[bg][fg]overlay=(W-w)/2:(H-h)/2[v0];
[1:v]format=rgba,fade=t=in:st=0.5:d=0.3:alpha=1,fade=t=out:st=3.7:d=0.3:alpha=1[card];
[v0][card]overlay=0:0:enable='between(t,0.5,4)',format=yuv420p[v];
[0:a]volume=1.0[g];[2:a]volume=0.35[m];[g][m]amix=inputs=2:duration=first:normalize=0,loudnorm=I=-14:TP=-1.5:LRA=11,aresample=48000[a]" \
  -map "[v]" -map "[a]" -c:v libx264 -profile:v high -level 4.0 -preset medium -crf 18 -maxrate 12M -bufsize 24M \
  -g 60 -keyint_min 60 -sc_threshold 0 -flags +cgop -pix_fmt yuv420p -r 30 -c:a aac -b:a 128k -ac 2 -movflags +faststart out/short1.mp4
```

Tested on the Mac on the real `en` cuts, 2026-12-28:

| File | Size | Duration | Loudness | True peak | First box |
|---|---|---|---|---|---|
| short1 | 1080 x 1920, High 4.0, 30 fps, yuv420p, progressive, AAC 48 kHz stereo | 15.8 s | -14.6 LUFS | -1.6 dBFS | `moov` |
| short2 | the same | 16.7 s | -13.8 LUFS | -1.5 dBFS | `moov` |

Cover for the Reel (second 6, after the card has gone):

```bash
ffmpeg -y -ss 6 -i out/short1.mp4 -frames:v 1 -q:v 2 out/cover1.jpg
```

Tested on the Mac, 2026-12-28, on short1: the command ran and wrote the file.

### The recipe as first tested, for a wide source

This is the fact sheet's recipe, verbatim. Tested on this Mac on 2026-12-28 on a synthetic 1194 x 834 source with sound and a card with German, Russian and Chinese text.

```bash
# the card: a page of 1080 x 1920 with a transparent background, photographed by Chrome
"/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" --headless=new --disable-gpu --hide-scrollbars \
  --default-background-color=00000000 --window-size=1080,1920 --screenshot="$PWD/card.png" "file://$PWD/card.html"

# the clip: blurred fill behind, the game's picture in the middle, the card from 0.5 s to 4 s, game sound and music, -14 LUFS
ffmpeg -y -ss 1 -t 9 -i src.mp4 -loop 1 -t 9 -i card.png -stream_loop -1 -t 9 -i music.m4a -filter_complex "
[0:v]fps=30,split[a][b];
[a]scale=1080:1920:force_original_aspect_ratio=increase,crop=1080:1920,gblur=sigma=30,eq=brightness=-0.08[bg];
[b]scale=1080:-2[fg];
[bg][fg]overlay=(W-w)/2:(H-h)/2[v0];
[1:v]format=rgba,fade=t=in:st=0.5:d=0.3:alpha=1,fade=t=out:st=3.7:d=0.3:alpha=1[card];
[v0][card]overlay=0:0:enable='between(t,0.5,4)',format=yuv420p[v];
[0:a]volume=1.0[g];[2:a]volume=0.35[m];[g][m]amix=inputs=2:duration=first:normalize=0,loudnorm=I=-14:TP=-1.5:LRA=11,aresample=48000[a]" \
  -map "[v]" -map "[a]" -c:v libx264 -profile:v high -level 4.0 -preset medium -crf 18 -maxrate 12M -bufsize 24M \
  -g 60 -keyint_min 60 -sc_threshold 0 -flags +cgop -pix_fmt yuv420p -r 30 -c:a aac -b:a 128k -ac 2 -movflags +faststart short.mp4

# the checks
ffprobe -v error -show_entries stream=codec_name,profile,level,width,height,r_frame_rate,pix_fmt,sample_rate,channels -show_entries format=duration,size -of default=nw=1 short.mp4
ffmpeg -hide_banner -nostats -i short.mp4 -af ebur128=peak=true -f null - 2>&1 | tail -14
```

Measured: h264 High 4.0, 1080 x 1920, 30 fps, yuv420p, AAC 48 kHz stereo, 9.0 s, -13.9 LUFS, `moov` before `mdat`, all three scripts drawn. True peak was not read [T, Mac].

**Do not use it on the 886 x 1920 film:** `scale=1080:-2` makes that 1080 x 2340, so 210 pixels are cut off at the top and at the bottom, with the purchase label. Recipe 4 uses `scale=-2:1920` instead.

## 5. Trailer

```bash
D=$(ffprobe -v error -show_entries format=duration -of csv=p=0 out/store/film/en-phone.mp4)
ffmpeg -y -i out/store/film/en-phone.mp4 -loop 1 -t "${D}" -i out/card-trailer-en.png -f lavfi -t "${D}" -i anullsrc=r=48000:cl=stereo -filter_complex "
[0:v]fps=30,split[a][b];
[a]scale=1920:1080:force_original_aspect_ratio=increase,crop=1920:1080,gblur=sigma=30,eq=brightness=-0.08[bg];
[b]scale=-2:1080[fg];
[bg][fg]overlay=(W-w)/2:(H-h)/2[v0];
[1:v]format=rgba,fade=t=in:st=0.5:d=0.3:alpha=1,fade=t=out:st=3.7:d=0.3:alpha=1[card];
[v0][card]overlay=0:0:enable='between(t,0.5,4)',format=yuv420p[v];
[0:a]volume=1.0[g];[2:a]volume=0.35[m];[g][m]amix=inputs=2:duration=first:normalize=0,loudnorm=I=-14:TP=-1.5:LRA=11,aresample=48000[a]" \
  -map "[v]" -map "[a]" -c:v libx264 -profile:v high -level 4.0 -preset medium -crf 18 -maxrate 12M -bufsize 24M \
  -g 60 -keyint_min 60 -sc_threshold 0 -flags +cgop -pix_fmt yuv420p -r 30 -c:a aac -b:a 128k -ac 2 -movflags +faststart out/trailer.mp4
```

Tested on the Mac, 2026-12-28: 1920 x 1080, High 4.0, 30 fps, 25.8 s, -14.2 LUFS, true peak -1.3 dBFS, `moov` first.

## 6. Checks

```bash
F=out/short1.mp4
ffprobe -v error -show_entries stream=codec_name,profile,level,width,height,r_frame_rate,pix_fmt,field_order,sample_rate,channels -show_entries format=duration,size -of default=nw=1 "$F"
ffmpeg -hide_banner -nostats -i "$F" -af ebur128=peak=true -f null - 2>&1 | tail -14
ffprobe -v trace "$F" 2>&1 | grep -oE "type:'(moov|mdat)'" | head -1
ffmpeg -y -ss 2 -i "$F" -frames:v 1 out/frame.png   # then open it and look
```

The audio stream prints `r_frame_rate=0/0` and `level=-99`; that is normal.

## 7. Keep the files

In the work copy. The work copy is temporary; only these copies last.

```bash
DEST="<repository root>/prototype/out/promo/$(date +%F)"; mkdir -p "$DEST"
cp out/short*.mp4 out/cover*.jpg out/trailer.mp4 "$DEST/"
```
