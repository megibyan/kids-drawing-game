// Takes the foreground figure out of one of the game's own renders (Vision foreground-instance mask) and
// writes two pictures: the figure on a transparent ground, and the render with the figure filled in by
// its surroundings ("plate"), so that the website can let the figure step out of the phone.
// Run through site/tools/make-images.sh; the site build does not need Swift.
//   cutout <in> <figure.png> <plate.png> <x> <y> <w> <h>     (crop in source pixels, origin top left)
import CoreGraphics
import CoreImage
import Foundation
import Vision

let a = CommandLine.arguments
guard a.count == 8, let cx = Int(a[4]), let cy = Int(a[5]), let cw = Int(a[6]), let ch = Int(a[7]),
      let ci = CIImage(contentsOf: URL(fileURLWithPath: a[1])) else {
    fputs("usage: cutout in figure.png plate.png x y w h\n", stderr); exit(2)
}
let context = CIContext()
let space = CGColorSpace(name: CGColorSpace.sRGB)!
let W = Int(ci.extent.width), H = Int(ci.extent.height)

func bytes(_ image: CGImage, _ w: Int, _ h: Int) -> [UInt8] {
    var p = [UInt8](repeating: 0, count: w * h * 4)
    let c = CGContext(data: &p, width: w, height: h, bitsPerComponent: 8, bytesPerRow: w * 4, space: space,
                      bitmapInfo: CGImageAlphaInfo.premultipliedLast.rawValue)!
    c.draw(image, in: CGRect(x: 0, y: 0, width: w, height: h))
    return p
}
func write(_ p: [UInt8], _ w: Int, _ h: Int, _ path: String) {
    var copy = p
    let c = CGContext(data: &copy, width: w, height: h, bitsPerComponent: 8, bytesPerRow: w * 4, space: space,
                      bitmapInfo: CGImageAlphaInfo.premultipliedLast.rawValue)!
    try! context.writePNGRepresentation(of: CIImage(cgImage: c.makeImage()!), to: URL(fileURLWithPath: path),
                                        format: .RGBA8, colorSpace: space)
}

guard let whole = context.createCGImage(ci, from: ci.extent),
      let crop = whole.cropping(to: CGRect(x: cx, y: cy, width: cw, height: ch)) else { exit(1) }
let request = VNGenerateForegroundInstanceMaskRequest()
let handler = VNImageRequestHandler(cgImage: crop)
try handler.perform([request])
guard let result = request.results?.first else { fputs("no foreground found\n", stderr); exit(1) }
let buffer = try result.generateScaledMaskForImage(forInstances: result.allInstances, from: handler)
let maskImage = CIImage(cvPixelBuffer: buffer)
var mask = [Float](repeating: 0, count: cw * ch)
CVPixelBufferLockBaseAddress(buffer, .readOnly)
let row = CVPixelBufferGetBytesPerRow(buffer) / 4
let base = CVPixelBufferGetBaseAddress(buffer)!.assumingMemoryBound(to: Float32.self)
precondition(Int(maskImage.extent.width) == cw && Int(maskImage.extent.height) == ch)
for y in 0..<ch { for x in 0..<cw { mask[y * cw + x] = min(1, max(0, base[y * row + x])) } }
CVPixelBufferUnlockBaseAddress(buffer, .readOnly)

// ---------- the figure, cut to its own box ----------
var src = bytes(whole, W, H)
var minX = cw, minY = ch, maxX = 0, maxY = 0
for y in 0..<ch { for x in 0..<cw where mask[y * cw + x] > 0.05 {
    minX = min(minX, x); maxX = max(maxX, x); minY = min(minY, y); maxY = max(maxY, y)
} }
let fw = maxX - minX + 1, fh = maxY - minY + 1
var figure = [UInt8](repeating: 0, count: fw * fh * 4)
for y in 0..<fh { for x in 0..<fw {
    let m = mask[(y + minY) * cw + x + minX], s = ((y + minY + cy) * W + x + minX + cx) * 4, d = (y * fw + x) * 4
    for k in 0..<3 { figure[d + k] = UInt8(Float(src[s + k]) * m) }
    figure[d + 3] = UInt8(255 * m)
} }
write(figure, fw, fh, a[2])
print("figure box in the source: x \(cx + minX) y \(cy + minY) w \(fw) h \(fh), picture \(W)x\(H)")

// ---------- the plate: diffuse the surroundings into the hole, at a quarter of the size ----------
let q = 4, sw = W / q, sh = H / q
var hole = [Bool](repeating: false, count: sw * sh)
let grow = 9 // in quarter pixels: covers the soft fur edge and the glow round it
for y in 0..<ch { for x in 0..<cw where mask[y * cw + x] > 0.02 {
    let px = (x + cx) / q, py = (y + cy) / q
    // further down than up, for the shadow on the grass
    for dy in -grow...(grow * 3) { for dx in -grow...grow {
        let nx = px + dx, ny = py + dy
        if nx >= 0, ny >= 0, nx < sw, ny < sh { hole[ny * sw + nx] = true }
    } }
} }
var small = [Float](repeating: 0, count: sw * sh * 3)
for y in 0..<sh { for x in 0..<sw {
    for k in 0..<3 { small[(y * sw + x) * 3 + k] = Float(src[((y * q) * W + x * q) * 4 + k]) }
} }
// start each hole pixel from the line through its row, then relax
for y in 0..<sh {
    var x = 0
    while x < sw {
        if !hole[y * sw + x] { x += 1; continue }
        var e = x
        while e < sw && hole[y * sw + e] { e += 1 }
        for i in x..<e { for k in 0..<3 {
            let l = x > 0 ? small[(y * sw + x - 1) * 3 + k] : small[(y * sw + e) * 3 + k]
            let r = e < sw ? small[(y * sw + e) * 3 + k] : l
            small[(y * sw + i) * 3 + k] = l + (r - l) * Float(i - x + 1) / Float(e - x + 1)
        } }
        x = e
    }
}
for _ in 0..<1500 {
    for y in 1..<(sh - 1) { for x in 1..<(sw - 1) where hole[y * sw + x] {
        let i = (y * sw + x) * 3
        for k in 0..<3 {
            small[i + k] = (small[i - 3 + k] + small[i + 3 + k] + small[i - sw * 3 + k] + small[i + sw * 3 + k]) / 4
        }
    } }
}
var seed: UInt32 = 7
for y in 0..<H { for x in 0..<W {
    // soft edge: the share of hole around this pixel
    let fx = Float(x) / Float(q), fy = Float(y) / Float(q)
    let x0 = min(sw - 2, Int(fx)), y0 = min(sh - 2, Int(fy))
    let tx = min(1, fx - Float(x0)), ty = min(1, fy - Float(y0))
    let corners = [(x0, y0, (1 - tx) * (1 - ty)), (x0 + 1, y0, tx * (1 - ty)), (x0, y0 + 1, (1 - tx) * ty), (x0 + 1, y0 + 1, tx * ty)]
    var share: Float = 0
    for (i, j, w) in corners where hole[j * sw + i] { share += w }
    if share == 0 { continue }
    seed = seed &* 1103515245 &+ 12345
    let grain = Float(Int((seed >> 16) % 7) - 3) // against banding
    let s = (y * W + x) * 4
    for k in 0..<3 {
        var v: Float = 0
        for (i, j, w) in corners { v += small[(j * sw + i) * 3 + k] * w }
        v = v + grain
        src[s + k] = UInt8(min(255, max(0, Float(src[s + k]) * (1 - share) + v * share)))
    }
} }
write(src, W, H, a[3])
