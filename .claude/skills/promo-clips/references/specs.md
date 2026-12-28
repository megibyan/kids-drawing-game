# Output targets

Marks: [P] primary page, [S] secondary, [1] single source, [T] tested. Sources by number below. "not checked" means no page was read for it.

| | YouTube Short | Instagram Reel by API | App Store preview |
|---|---|---|---|
| Shape and size | Square or vertical [P, 1]; we make 1080 x 1920 | 9:16 recommended, at most 1920 wide [P, 2] | iPhone 886 x 1920, iPad 1200 x 1600 [1, 3] |
| Length | Up to 3 min [P, 1] | 3 s to 15 min [P, 2]; over 3 min not recommended to non-followers [S, 4] | 15 to 30 s [1, 3] |
| Container | not checked | MOV or MP4, `moov` at the front [P, 2] | not checked |
| Video codec | not checked | H.264 or HEVC, progressive, closed GOP, 4:2:0 [P, 2] | H.264 High, level 4.0 [1, 3] |
| Frame rate | not checked | 23 to 60 [P, 2] | at most 30 [1, 3] |
| Video bitrate | not checked | at most 25 Mbps [P, 2] | 10 to 12 Mbps [1, 3] |
| Audio | not checked | AAC, at most 48 kHz, mono or stereo, 128 kbps [P, 2] | AAC 256 kbps stereo, 44.1 or 48 kHz [1, 3] |
| File size | not checked | at most 300 MB [P, 2] | at most 500 MB [1, 3] |
| Cover | not checked | JPEG, at most 8 MB, 9:16 recommended [P, 2] | not checked |
| Content | See `promoting-to-parents` | See `promoting-to-parents` | Only footage from the app, no filmed people, hands or devices, touch hotspots allowed, no prices, no seasonal or dated references, purchases disclosed, fit for all ages [P, 5] |
| How many | per plan | per plan | up to three per device size and language [1, 3] |

Uploads by hand in the Instagram app: the limits of the app are not checked; we make the same file as for the API.

The App Store preview is the file `film.sh` writes, not the output of recipes 4 or 5. The App Store column was read through a summarising fetch: confirm on the page before an upload. Whether Apple counts the Christmas world as a "seasonal reference": not checked.

1. https://support.google.com/youtube/answer/15424877?hl=en
2. https://developers.facebook.com/docs/instagram-platform/instagram-graph-api/reference/ig-user/media
3. https://developer.apple.com/help/app-store-connect/reference/app-information/app-preview-specifications
4. https://buffer.com/resources/instagram-reels-length/
5. https://developer.apple.com/app-store/app-previews/
