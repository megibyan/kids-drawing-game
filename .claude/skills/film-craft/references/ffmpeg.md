# ffmpeg on this Mac

Tested 2026-12-29 with Homebrew ffmpeg 9.1 unless marked. Recipe layout after n0an/ffmpeg-skill (MIT).

**Missing in this build:** `drawtext`, `subtitles`, `ass`, `libplacebo`, `vidstabtransform`, `frei0r`, `rubberband`. Words are therefore photographed by Chrome and laid over. Check a filter with `ffmpeg -hide_banner -h filter=NAME`.

| Job | Command | Note |
|---|---|---|
| Exact cut | `ffmpeg -ss 3.3333 -i in.mp4 -t 1 -c:v libx264 …` | `-ss` before `-i` is frame-exact when re-encoding (picture hash compared) |
| Never | `-ss … -c copy` for an exact cut | gave 32 pictures instead of 30 |
| Speed with the same pitch | `-af atempo=1.7` | not by resampling |
| Duck music under effects | `[fx]asplit[k][s];[music][k]sidechaincompress=threshold=0.03:ratio=4:attack=50:release=450[d];[d][s]amix=normalize=0` | the ducking part was measured: about −8.5 dB and back; the mix line was not run |
| Measure loudness | `-af ebur128=peak=true -f null -` | read `I:` and `Peak:` |
| Steady gain | `-af "volume=XdB,alimiter=limit=0.76:level=0"` | X = −14 − measured; measure again after |
| Black, frozen | `-vf blackdetect=d=0.1,freezedetect=n=0.0005:d=1 -an -f null -` | run with `-v info`; with `-v error` it prints nothing |
| Chosen pictures | `-vf "select='eq(n\,30)+eq(n\,60)',scale=270:-1,tile=2x1" -frames:v 1 -fps_mode passthrough x.png` | for looking at hits |
| Raw pictures in | `-f rawvideo -pix_fmt rgb24 -s 1080x1920 -r 30 -i -` | write from Python |
| Right colours | `-vf scale=out_color_matrix=bt709:out_range=tv -colorspace bt709 -color_primaries bt709 -color_trc bt709` | without it RGB input is converted with the old matrix and not labelled |
| Delivery | `-c:v libx264 -profile:v high -level 4.0 -crf 16 -maxrate 20M -bufsize 25M -pix_fmt yuv420p -c:a aac -b:a 256k -ar 48000 -movflags +faststart` | |

## A small copy for a 10 MB upload limit

Measured on the Mac on 2026-12-29 with four upright films of 32 to 47 s: two-pass `libx265` (`-preset medium`, bit rate = 9.9 MB over the length, minus the sound, `-tag:v hvc1`) gives SSIM 0.971 to 0.990 against the finished film, and the frames looked at side by side matched. The Mac's hardware encoder (`hevc_videotoolbox`) at the same size gives 0.910 to 0.970, and fur, knitting and snow smear. Use the original wherever the limit does not apply.
