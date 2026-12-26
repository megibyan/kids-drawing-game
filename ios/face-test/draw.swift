import CoreGraphics
import CoreImage
import CoreVideo
import Foundation
import ImageIO

/// Always the same dice, so that a result can be repeated.
struct Dice: RandomNumberGenerator {
    var s: UInt64
    mutating func next() -> UInt64 { s &+= 0x9E37_79B9_7F4A_7C15; var z = s; z = (z ^ (z >> 30)) &* 0xBF58_476D_1CE4_E5B9; z = (z ^ (z >> 27)) &* 0x94D0_49BB_1331_11EB; return z ^ (z >> 31) }
}
func linear(_ hex: String) -> RGB { let n = Int(hex.dropFirst(), radix: 16)!; return RGB(FacePix.line[n >> 16 & 255], FacePix.line[n >> 8 & 255], FacePix.line[n & 255]) }
func coded(_ v: Double) -> Double { let u = min(max(v, 0), 1); return u <= 0.0031308 ? 12.92 * u : 1.055 * pow(u, 1 / 2.4) - 0.055 }

enum Hair: String, CaseIterable { case short, chin, long, curly, afro, bun, bald }

/// A drawn child: what is true about it, and the light it stands in.
struct Kid {
    var skin = "#d7bd96", hair = "#3b2417", style = Hair.short, glasses = false, fringe = false, iris = "#5a3a22", shirt = "#3f6f9f", wall = "#b9b6ae"
    /// colour of the light (linear), its strength, how much darker the right side is (0..1), and the noise of the camera
    var light = RGB(1, 1, 1), power = 1.0, side = 0.0, noise = 0.012
    var roll = 0.0, scale = 1.0, open = 0.36
    static let w = 640, h = 900
}

struct Drawn { var pix: FacePix, person: [UInt8], marks: FaceMarks, image: CGImage }

func draw(_ k: Kid, seed: UInt64 = 7) -> Drawn {
    let W = Kid.w, H = Kid.h, space = CGColorSpace(name: CGColorSpace.sRGB)!
    let hi = 200 * k.scale, half = 118 * k.scale, e = 108 * k.scale // brows to chin, half the width between the ears, between the eyes
    var dice = Dice(s: seed)
    let place = CGAffineTransform(translationX: 320, y: 360).rotated(by: k.roll)
    func board() -> CGContext {
        let g = CGContext(data: nil, width: W, height: H, bitsPerComponent: 8, bytesPerRow: W * 4, space: space, bitmapInfo: CGImageAlphaInfo.noneSkipLast.rawValue)!
        g.translateBy(x: 0, y: Double(H)); g.scaleBy(x: 1, y: -1)
        return g
    }
    func shade(_ c: String, _ m: Double = 1) -> CGColor { let l = linear(c) * m; return CGColor(colorSpace: space, components: [coded(l.x), coded(l.y), coded(l.z), 1])! }
    let c = board(), m = board()
    // body and hair into both boards; the second one is the mask
    func both(_ col: CGColor, _ f: (CGContext) -> Void) { c.setFillColor(col); f(c); m.setFillColor(CGColor(gray: 1, alpha: 1)); f(m) }
    func oval(_ x: Double, _ y: Double, _ rx: Double, _ ry: Double) -> CGRect { CGRect(x: x - rx, y: y - ry, width: 2 * rx, height: 2 * ry) }
    c.setFillColor(shade(k.wall)); c.fill(CGRect(x: 0, y: 0, width: W, height: H))
    for (x, y, w, h, col) in [(20, 60, 110, 160, "#7a8f6a"), (520, 40, 90, 220, "#8a5a3a"), (30, 420, 80, 120, "#e9e6df"), (560, 380, 70, 90, "#2f3640")] { c.setFillColor(shade(col)); c.fill(CGRect(x: x, y: y, width: w, height: h)) }
    c.concatenate(place); m.concatenate(place)

    // hair: a base and strands of other brightness, straight ones or rings
    let skull = oval(0, -0.02 * hi, half * 1.02, hi * 0.9), hairArea = CGMutablePath()
    switch k.style {
    case .bald: break
    case .short: hairArea.addEllipse(in: oval(0, -0.1 * hi, half * 1.08, hi * 0.86))
    case .chin: hairArea.addEllipse(in: oval(0, -0.1 * hi, half * 1.1, hi * 0.86)); hairArea.addRect(CGRect(x: -half * 1.3, y: -0.2 * hi, width: half * 2.6, height: 1.2 * hi))
    case .long: hairArea.addEllipse(in: oval(0, -0.1 * hi, half * 1.12, hi * 0.88)); hairArea.addRect(CGRect(x: -half * 1.35, y: -0.2 * hi, width: half * 2.7, height: 2.45 * hi))
    case .curly: hairArea.addEllipse(in: oval(0, 0, half * 1.4, hi * 1.02))
    case .afro: hairArea.addEllipse(in: oval(0, -0.35 * hi, half * 1.65, hi * 1.25))
    case .bun: hairArea.addEllipse(in: oval(0, -0.1 * hi, half * 1.08, hi * 0.86)); hairArea.addEllipse(in: oval(0, -1.25 * hi, half * 0.62, hi * 0.42))
    }
    let rings = k.style == .curly || k.style == .afro
    func strands(_ clip: CGPath) {
        c.saveGState(); c.addPath(clip); c.clip()
        for _ in 0..<(rings ? 5200 : 2600) {
            let x = Double.random(in: -1.7...1.7, using: &dice) * half, y = Double.random(in: -1.8...2.4, using: &dice) * hi
            c.setStrokeColor(shade(k.hair, exp(Double.random(in: -0.55...0.45, using: &dice)))); c.setLineWidth(Double.random(in: 1.2...3, using: &dice))
            if rings { c.strokeEllipse(in: oval(x, y, Double.random(in: 4...9, using: &dice), Double.random(in: 4...9, using: &dice))) }
            else { c.move(to: CGPoint(x: x, y: y)); c.addQuadCurve(to: CGPoint(x: x * 1.04, y: y + 90), control: CGPoint(x: x + Double.random(in: -4...4, using: &dice), y: y + 45)); c.strokePath() }
        }
        c.restoreGState()
    }
    if !hairArea.isEmpty { both(shade(k.hair)) { $0.addPath(hairArea); $0.fillPath() }; strands(hairArea) }
    // neck, shirt, ears, head
    both(shade(k.skin, 0.8)) { $0.fill(CGRect(x: -half * 0.52, y: 0.7 * hi, width: half * 1.04, height: 0.8 * hi)) }
    both(shade(k.shirt)) { $0.fillEllipse(in: oval(0, 2.6 * hi, half * 2.1, hi * 1.3)) }
    if k.style == .long { // in front of the shoulders
        for s in [-1.0, 1.0] { let p = CGPath(rect: CGRect(x: s > 0 ? half * 0.78 : -half * 1.35, y: 0.7 * hi, width: half * 0.57, height: 1.55 * hi), transform: nil); both(shade(k.hair)) { $0.addPath(p); $0.fillPath() }; strands(p) }
    }
    if [.short, .bald, .bun].contains(k.style) { both(shade(k.skin, 0.9)) { g in for s in [-1.0, 1.0] { g.fillEllipse(in: oval(s * half * 1.02, 0.35 * hi, half * 0.13, hi * 0.2)) } } }
    both(shade(k.skin)) { if k.style == .bald { $0.fillEllipse(in: skull) }; $0.fillEllipse(in: oval(0, 0.23 * hi, half, hi * 0.77)) }
    // round shade of the head, then what the face is made of
    for i in 0..<14 { let t = Double(i) / 14; c.setStrokeColor(CGColor(gray: 0, alpha: 0.12 * (1 - t))); c.setLineWidth(3); c.strokeEllipse(in: oval(0, 0.23 * hi, half * (1 - t * 0.3), hi * 0.77 * (1 - t * 0.3))) }
    let eyeB = 0.2 * hi, mouthB = 0.72 * hi
    func ring(_ x: Double, _ y: Double, _ rx: Double, _ ry: Double, _ n: Int) -> [CGPoint] { (0..<n).map { let a = Double($0) / Double(n) * 2 * .pi; return CGPoint(x: x - rx * cos(a), y: y - ry * sin(a)) } }
    let ew = 0.24 * half, eh = ew * k.open
    for s in [-1.0, 1.0] {
        let x = s * e / 2
        c.setFillColor(shade(k.hair, 0.8)); c.fill(CGRect(x: x - 0.24 * half, y: -0.03 * hi, width: 0.48 * half, height: 0.06 * hi))
        c.setFillColor(shade(k.skin, 0.55)); c.fillEllipse(in: oval(x, eyeB, ew * 1.1, eh * 1.25))
        c.saveGState(); c.addEllipse(in: oval(x, eyeB, ew, eh)); c.clip()
        c.setFillColor(shade("#a59283")); c.fill(oval(x, eyeB, ew, eh)) // the lit part of the white in calibrated photographs, see FaceLight
        c.setFillColor(shade(k.iris)); c.fillEllipse(in: oval(x, eyeB, ew * 0.4, ew * 0.4))
        c.setFillColor(shade("#080808")); c.fillEllipse(in: oval(x, eyeB, ew * 0.17, ew * 0.17))
        c.setFillColor(shade("#ffffff")); c.fillEllipse(in: oval(x - ew * 0.12, eyeB - ew * 0.12, ew * 0.07, ew * 0.07))
        c.restoreGState()
    }
    c.setFillColor(shade(k.skin, 0.75)); c.fillEllipse(in: oval(0, 0.46 * hi, 0.17 * half, 0.05 * hi))
    c.setFillColor(shade(k.skin, 1.5)); c.fillEllipse(in: oval(-4, 0.38 * hi, 0.05 * half, 0.05 * hi)) // shine
    c.setFillColor(shade("#a8524e", max(0.25, min(1, linear(k.skin).x * 1.8)))); c.fillEllipse(in: oval(0, mouthB, 0.42 * half, 0.05 * hi))
    if k.fringe { let p = CGPath(rect: CGRect(x: -half * 0.85, y: -0.62 * hi, width: half * 1.7, height: 0.56 * hi), transform: nil); c.setFillColor(shade(k.hair)); c.addPath(p); c.fillPath(); strands(p) }
    if k.glasses {
        c.setStrokeColor(shade(linear(k.skin).y < 0.08 ? "#b8b2a4" : "#22201f")); c.setLineWidth(6 * k.scale)
        for s in [-1.0, 1.0] { c.strokeEllipse(in: oval(s * e / 2, eyeB + 0.03 * hi, 0.36 * half, 0.19 * hi)) }
        c.move(to: CGPoint(x: -e / 2 + 0.36 * half, y: eyeB)); c.addLine(to: CGPoint(x: e / 2 - 0.36 * half, y: eyeB)); c.strokePath()
    }

    // the light and the camera
    let from = c.data!.assumingMemoryBound(to: UInt8.self), mask = m.data!.assumingMemoryBound(to: UInt8.self)
    var out = [UInt8](repeating: 255, count: W * H * 4), person = [UInt8](repeating: 0, count: W * H)
    for y in 0..<H { for x in 0..<W {
        let i = (y * W + x) * 4, fall = k.power * (1 - k.side * min(max((Double(x) - 220) / 200, 0), 1))
        person[y * W + x] = mask[i]
        for j in 0..<3 { out[i + j] = UInt8(min(max(coded(FacePix.line[Int(from[i + j])] * k.light[j] * fall) + k.noise * (Double.random(in: -1...1, using: &dice) + Double.random(in: -1...1, using: &dice)), 0), 1) * 255) }
    } }
    func put(_ p: [CGPoint]) -> [CGPoint] { p.map { $0.applying(place) } }
    let nose = [CGPoint(x: 0, y: eyeB), CGPoint(x: 0, y: 0.3 * hi), CGPoint(x: -0.17 * half, y: 0.47 * hi), CGPoint(x: 0, y: 0.5 * hi), CGPoint(x: 0.17 * half, y: 0.47 * hi)]
    let jaw = (0...16).map { let a = Double($0) / 16 * .pi; return CGPoint(x: -half * cos(a), y: 0.23 * hi + 0.77 * hi * sin(a)) }
    let marks = FaceMarks(jaw: put(jaw), eyeL: put(ring(-e / 2, eyeB, ew, eh, 8)), eyeR: put(ring(e / 2, eyeB, ew, eh, 8)),
                          browL: put([CGPoint(x: -e / 2 - 20, y: 0), CGPoint(x: -e / 2 + 20, y: 0)]), browR: put([CGPoint(x: e / 2 - 20, y: 0), CGPoint(x: e / 2 + 20, y: 0)]),
                          nose: put(nose), lips: put(ring(0, mouthB, 0.42 * half, 0.05 * hi, 12)), inner: put(ring(0, mouthB, 0.3 * half, 1, 6)),
                          pupilL: put([CGPoint(x: -e / 2, y: eyeB)])[0], pupilR: put([CGPoint(x: e / 2, y: eyeB)])[0])
    let image = CGImage(width: W, height: H, bitsPerComponent: 8, bitsPerPixel: 32, bytesPerRow: W * 4, space: space, bitmapInfo: CGBitmapInfo(rawValue: CGImageAlphaInfo.noneSkipLast.rawValue),
                        provider: CGDataProvider(data: Data(out) as CFData)!, decode: nil, shouldInterpolate: false, intent: .defaultIntent)!
    return Drawn(pix: FacePix(w: W, h: H, p: out), person: person, marks: marks, image: image)
}
func buffer(_ p: FacePix) -> CVPixelBuffer {
    var b: CVPixelBuffer?
    CVPixelBufferCreate(nil, p.w, p.h, kCVPixelFormatType_32BGRA, [kCVPixelBufferIOSurfacePropertiesKey: [:]] as CFDictionary, &b)
    CVPixelBufferLockBaseAddress(b!, []); defer { CVPixelBufferUnlockBaseAddress(b!, []) }
    let to = CVPixelBufferGetBaseAddress(b!)!.assumingMemoryBound(to: UInt8.self), row = CVPixelBufferGetBytesPerRow(b!)
    for y in 0..<p.h { for x in 0..<p.w { let i = y * row + x * 4, j = (y * p.w + x) * 4; to[i] = p.p[j + 2]; to[i + 1] = p.p[j + 1]; to[i + 2] = p.p[j]; to[i + 3] = 255 } }
    return b!
}
/// As soft as a small camera sees it. Vision takes a hard-edged drawing for no face, but this one for a face.
func soften(_ d: Drawn) -> Drawn {
    let r = CGRect(x: 0, y: 0, width: d.pix.w, height: d.pix.h), c = CIContext()
    let i = c.createCGImage(CIImage(cgImage: d.image).clampedToExtent().applyingGaussianBlur(sigma: 2).cropped(to: r), from: r, format: .RGBA8, colorSpace: CGColorSpace(name: CGColorSpace.sRGB)!)!
    var px = [UInt8](repeating: 255, count: d.pix.w * d.pix.h * 4)
    c.render(CIImage(cgImage: i), toBitmap: &px, rowBytes: d.pix.w * 4, bounds: r, format: .RGBA8, colorSpace: CGColorSpace(name: CGColorSpace.sRGB)!)
    var o = d; o.image = i; o.pix = FacePix(w: d.pix.w, h: d.pix.h, p: px)
    return o
}
func save(_ i: CGImage, _ url: URL) { let d = CGImageDestinationCreateWithURL(url as CFURL, "public.png" as CFString, 1, nil)!; CGImageDestinationAddImage(d, i, nil); CGImageDestinationFinalize(d) }

/// How different two colours look: CIEDE2000 (Sharma, Wu, Dalal 2005).
func deltaE(_ p: RGB, _ q: RGB) -> Double {
    func lab(_ c: RGB) -> (Double, Double, Double) {
        func f(_ t: Double) -> Double { t > 0.008856 ? cbrt(t) : 7.787 * t + 16 / 116 }
        let x = f((0.4124 * c.x + 0.3576 * c.y + 0.1805 * c.z) / 0.9505), y = f(0.2126 * c.x + 0.7152 * c.y + 0.0722 * c.z), z = f((0.0193 * c.x + 0.1192 * c.y + 0.9505 * c.z) / 1.089)
        return (116 * y - 16, 500 * (x - y), 200 * (y - z))
    }
    let (l1, a1, b1) = lab(p), (l2, a2, b2) = lab(q), rad = Double.pi / 180
    let cm = pow((hypot(a1, b1) + hypot(a2, b2)) / 2, 7), g = 0.5 * (1 - (cm / (cm + pow(25, 7))).squareRoot())
    let u1 = a1 * (1 + g), u2 = a2 * (1 + g), c1 = hypot(u1, b1), c2 = hypot(u2, b2)
    func hue(_ b: Double, _ a: Double) -> Double { let h = atan2(b, a) / rad; return a == 0 && b == 0 ? 0 : h < 0 ? h + 360 : h }
    let h1 = hue(b1, u1), h2 = hue(b2, u2)
    var dh = h2 - h1; if c1 * c2 == 0 { dh = 0 } else if dh > 180 { dh -= 360 } else if dh < -180 { dh += 360 }
    let dH = 2 * (c1 * c2).squareRoot() * sin(dh / 2 * rad), L = (l1 + l2) / 2, C = (c1 + c2) / 2
    let hm = c1 * c2 == 0 ? h1 + h2 : abs(h1 - h2) <= 180 ? (h1 + h2) / 2 : h1 + h2 < 360 ? (h1 + h2 + 360) / 2 : (h1 + h2 - 360) / 2
    let T = 1 - 0.17 * cos((hm - 30) * rad) + 0.24 * cos(2 * hm * rad) + 0.32 * cos((3 * hm + 6) * rad) - 0.2 * cos((4 * hm - 63) * rad)
    let sl = 1 + 0.015 * pow(L - 50, 2) / (20 + pow(L - 50, 2)).squareRoot(), sc = 1 + 0.045 * C, sh = 1 + 0.015 * C * T, c7 = pow(C, 7)
    let rt = -2 * (c7 / (c7 + pow(25, 7))).squareRoot() * sin(60 * exp(-pow((hm - 275) / 25, 2)) * rad)
    let x = (l2 - l1) / sl, y = (c2 - c1) / sc, z = dH / sh
    return (x * x + y * y + z * z + rt * y * z).squareRoot()
}
