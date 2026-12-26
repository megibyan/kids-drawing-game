import CoreGraphics
import CoreImage
import CoreVideo
import Foundation
import ImageIO
import Vision

// The magic mirror, asked for by the game: what the front camera sees, as small pictures and a few numbers. Everything stays on this device and in memory:
// no picture, no point of a face is written, logged or sent, nobody is recognised. The camera runs only between "start" and "stop".

/// The numbers of one face in the mirrored square: places and sizes 0..1, y down, angles in radians.
struct FaceNow {
    var x = 0.5, y = 0.5, w = 0.4, h = 0.4
    var roll = 0.0, yaw = 0.0, pitch = 0.0
    var smile = 0.0, open = 0.0, pucker = 0.0, blinkL = 0.0, blinkR = 0.0, brow = 0.0
    static let keys = ["x", "y", "w", "h", "roll", "yaw", "pitch", "smile", "open", "pucker", "blinkL", "blinkR", "brow"]
    var list: [Double] {
        get { [x, y, w, h, roll, yaw, pitch, smile, open, pucker, blinkL, blinkR, brow] }
        set { (x, y, w, h, roll, yaw, pitch) = (newValue[0], newValue[1], newValue[2], newValue[3], newValue[4], newValue[5], newValue[6])
            (smile, open, pucker, blinkL, blinkR, brow) = (newValue[7], newValue[8], newValue[9], newValue[10], newValue[11], newValue[12]) }
    }
    var page: [String: Double] { Dictionary(uniqueKeysWithValues: zip(Self.keys, list.map { ($0 * 1000).rounded() / 1000 })) }
}

// MARK: - Measuring: pictures and points in, numbers out. Nothing here knows a camera, so ios/face-test runs it on the Mac.

typealias RGB = SIMD3<Double> // linear light, 0..1

/// A picture in sRGB, four bytes for each point (red, green, blue, unused), top row first.
struct FacePix {
    let w: Int, h: Int
    let p: [UInt8]
    static let line: [Double] = (0...255).map { let v = Double($0) / 255; return v <= 0.04045 ? v / 12.92 : pow((v + 0.055) / 1.055, 2.4) }
    func holds(_ x: Int, _ y: Int) -> Bool { x >= 0 && y >= 0 && x < w && y < h }
    func at(_ x: Int, _ y: Int) -> RGB { let i = (y * w + x) * 4; return RGB(Self.line[Int(p[i])], Self.line[Int(p[i + 1])], Self.line[Int(p[i + 2])]) }
    func clipped(_ x: Int, _ y: Int) -> Bool { let i = (y * w + x) * 4; return max(p[i], p[i + 1], p[i + 2]) >= 252 }
}

/// Points of a face in a mirrored upright picture, in its pixels, y down. L is the left of the picture.
struct FaceMarks: Codable {
    var jaw: [CGPoint], eyeL: [CGPoint], eyeR: [CGPoint], browL: [CGPoint], browR: [CGPoint], nose: [CGPoint], lips: [CGPoint], inner: [CGPoint]
    var pupilL: CGPoint?, pupilR: CGPoint?
    /// lips and brows are only about there (points of a mesh)
    var rough: Bool?
    func moved(_ f: (CGPoint) -> CGPoint) -> FaceMarks {
        FaceMarks(jaw: jaw.map(f), eyeL: eyeL.map(f), eyeR: eyeR.map(f), browL: browL.map(f), browR: browR.map(f), nose: nose.map(f), lips: lips.map(f), inner: inner.map(f), pupilL: pupilL.map(f), pupilR: pupilR.map(f), rough: rough)
    }
}

private func mid(_ p: [CGPoint]) -> CGPoint { let n = CGFloat(max(p.count, 1)); return CGPoint(x: p.reduce(0) { $0 + $1.x } / n, y: p.reduce(0) { $0 + $1.y } / n) }
private func clamp(_ v: Double, _ a: Double = 0, _ b: Double = 1) -> Double { v.isFinite ? min(max(v, a), b) : a }
private func ramp(_ v: Double, _ a: Double, _ b: Double) -> Double { let t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t) }
private func median(_ v: [Double]) -> Double { if v.isEmpty { return 0 }; let s = v.sorted(), n = s.count; return n % 2 == 1 ? s[n / 2] : (s[n / 2 - 1] + s[n / 2]) / 2 }
private func luma(_ c: RGB) -> Double { 0.2126 * c.x + 0.7152 * c.y + 0.0722 * c.z }

/// The face's own axes in the picture: `a` to the right along the eyes, `b` down from the brows to the chin.
struct FaceAxes {
    let brow: CGPoint, right: CGPoint, wide: Double, high: Double, eyes: Double, eyeL: CGPoint, eyeR: CGPoint, mouth: CGPoint
    /// nil when the points are no face
    init?(_ m: FaceMarks) {
        guard m.jaw.count > 4, m.eyeL.count > 3, m.eyeR.count > 3, m.browL.count > 1, m.browR.count > 1, m.lips.count > 3 else { return nil }
        eyeL = mid(m.eyeL); eyeR = mid(m.eyeR); mouth = mid(m.lips)
        let dx = Double(eyeR.x - eyeL.x), dy = Double(eyeR.y - eyeL.y), e = hypot(dx, dy)
        guard e > 6 else { return nil }
        let r = CGPoint(x: dx / e, y: dy / e), b = mid(m.browL + m.browR)
        func across(_ p: CGPoint) -> Double { Double((p.x - b.x) * r.x + (p.y - b.y) * r.y) }
        func down(_ p: CGPoint) -> Double { Double((p.y - b.y) * r.x - (p.x - b.x) * r.y) }
        let s = m.jaw.map(across), chin = m.jaw.map(down).max()!
        wide = s.max()! - s.min()!; high = chin; eyes = e; right = r
        guard high > e * 0.8, high < e * 4, wide > e, wide < e * 5 else { return nil }
        // the middle between the ears, at the height of the brows
        let c = (s.max()! + s.min()!) / 2
        brow = CGPoint(x: b.x + r.x * c, y: b.y + r.y * c)
    }
    func place(_ a: Double, _ b: Double) -> (Double, Double) { (Double(brow.x) + a * Double(right.x) - b * Double(right.y), Double(brow.y) + a * Double(right.y) + b * Double(right.x)) }
    func of(_ p: CGPoint) -> (Double, Double) {
        let x = Double(p.x - brow.x), y = Double(p.y - brow.y), rx = Double(right.x), ry = Double(right.y)
        return (x * rx + y * ry, y * rx - x * ry)
    }
}

/// How this face looks at rest, learned while it is seen, so that a small eye is no closed eye and a high brow no surprise.
struct FaceHabit {
    var eye = 0.28, mouth = 0.8, brow = 0.36, tip = 0.58
    private var seen = 0.0
    mutating func learn(eye e: Double, mouth m: Double, brow b: Double, tip t: Double, dt: Double) {
        seen += dt
        let k = min(dt / (seen < 1.5 ? 0.5 : 8), 1) // quickly at first, then very slowly
        eye = clamp(eye + (e - eye) * (e > eye ? min(k * 4, 1) : k * 0.3), 0.14, 0.5) // follows the open eye, not the blink
        mouth = clamp(mouth + (m - mouth) * k, 0.68, 0.95)
        brow = clamp(brow + (b - brow) * k, 0.2, 0.55)
        tip = clamp(tip + (t - tip) * k, 0.48, 0.7)
    }
}

/// The live numbers from points alone, for devices without face tracking.
func faceNow(_ m: FaceMarks, w: Double, h: Double, habit: inout FaceHabit, dt: Double) -> FaceNow? {
    guard let f = FaceAxes(m) else { return nil }
    let e = f.eyes, side = min(w, h)
    var o = FaceNow()
    func open(_ p: [CGPoint]) -> Double { let q = p.map(f.of), a = q.map(\.0), b = q.map(\.1); return (b.max()! - b.min()!) / max(a.max()! - a.min()!, 1) }
    let l = open(m.eyeL), r = open(m.eyeR)
    let lips = m.lips.map(f.of), left = lips.min { $0.0 < $1.0 }!, right = lips.max { $0.0 < $1.0 }!, wide = (right.0 - left.0) / e
    let inner = m.inner.map(f.of), gap = inner.isEmpty ? 0 : (inner.map(\.1).max()! - inner.map(\.1).min()!) / e
    let mouth = f.of(f.mouth), eyeL = f.of(f.eyeL), eyeR = f.of(f.eyeR), middleLips = lips.filter { abs($0.0 - mouth.0) < 0.3 * (right.0 - left.0) }.map(\.1), lift = middleLips.isEmpty ? 0 : ((middleLips.max()! + middleLips.min()!) / 2 - (left.1 + right.1) / 2) / e
    let brow = ((eyeL.1 + eyeR.1) / 2 - (f.of(mid(m.browL)).1 + f.of(mid(m.browR)).1) / 2) / e
    // The tip of the nose stands out in front of the line from the eyes to the mouth by about 0.45 of the distance of the eyes: it moves most when the head turns.
    let nose = m.nose.map(f.of), low = nose.map(\.1).max() ?? 0, tipPoints = nose.filter { $0.1 > low - 0.22 * e }
    let tip = tipPoints.isEmpty ? (0, low) : (tipPoints.reduce(0) { $0 + $1.0 } / Double(tipPoints.count), tipPoints.reduce(0) { $0 + $1.1 } / Double(tipPoints.count))
    let eyesB = (eyeL.1 + eyeR.1) / 2, down = max(mouth.1 - eyesB, 1), t = clamp((tip.1 - eyesB) / down), line = (eyeL.0 + eyeR.0) / 2 * (1 - t) + mouth.0 * t
    o.yaw = nose.isEmpty ? 0 : clamp(atan((tip.0 - line) / (0.45 * e)), -1.2, 1.2)
    let front = abs(o.yaw) < 0.35
    if front { habit.learn(eye: (l + r) / 2, mouth: wide, brow: brow, tip: t, dt: dt) }
    o.pitch = nose.isEmpty ? 0 : clamp(atan((t - habit.tip) * down / (0.45 * e)), -1, 1)
    o.roll = atan2(Double(f.right.y), Double(f.right.x))
    let c = f.place(0, f.high / 2)
    o.x = (c.0 - (w - side) / 2) / side; o.y = (c.1 - (h - side) / 2) / side
    o.w = f.wide / side; o.h = f.high / side
    func shut(_ v: Double) -> Double { clamp((0.72 * habit.eye - v) / (0.42 * habit.eye)) }
    o.blinkL = shut(l); o.blinkR = shut(r)
    let turned = max(cos(o.yaw), 0.5)
    o.open = clamp((gap - 0.05) / 0.45)
    o.smile = clamp((wide / turned - habit.mouth) / 0.25 * 0.6 + (lift - 0.02) / 0.12 * 0.5) * (1 - 0.3 * o.open)
    o.pucker = clamp((habit.mouth - 0.06 - wide / turned) / 0.25) * (1 - o.smile)
    o.brow = clamp((brow - habit.brow) / 0.11, -1, 1)
    return o
}

/// The live angles from where the middle of a head and a small step along each of its own axes land in the mirrored picture (y down).
/// `x` = to its own left, `y` = up, `z` = out of the face. Works with any camera, because only the picture counts.
func faceTurn(o: CGPoint, x: CGPoint, y: CGPoint, z: CGPoint) -> (roll: Double, yaw: Double, pitch: Double, scale: Double) {
    func d(_ p: CGPoint) -> (Double, Double) { (Double(p.x - o.x), Double(p.y - o.y)) }
    let a = d(x), b = d(y), c = d(z)
    // the rows of a turning have the length 1, so this is how long a step is in the picture
    let s = max(((a.0 * a.0 + b.0 * b.0 + c.0 * c.0 + a.1 * a.1 + b.1 * b.1 + c.1 * c.1) / 2).squareRoot(), 1e-9)
    let nx = c.0 / s, ny = c.1 / s
    // its own left is at the left of a mirror, so the line of the eyes runs against x
    return (atan2(-a.1, -a.0), atan2(nx, max(1 - nx * nx - ny * ny, 0).squareRoot()), asin(clamp(ny, -1, 1)), s)
}

/// Takes the shiver out of the numbers: slow changes are smoothed, quick ones pass (the "1 euro" filter: Casiez, Roussel, Vogel 2012).
struct FaceCalm {
    private var last: [Double]?, speed: [Double] = []
    mutating func forget() { last = nil }
    mutating func calm(_ f: FaceNow, dt: Double) -> FaceNow {
        let v = f.list
        guard let l = last, dt > 0, dt < 0.5 else { last = v; speed = v.map { _ in 0 }; return f }
        func part(_ hz: Double) -> Double { let r = 2 * .pi * hz * dt; return r / (r + 1) }
        var o = v
        for i in v.indices {
            speed[i] += ((v[i] - l[i]) / dt - speed[i]) * part(2)
            o[i] = l[i] + (v[i] - l[i]) * part(3 + 6 * abs(speed[i]))
        }
        last = o
        var g = f; g.list = o
        return g
    }
}

/// How a camera picture has to be turned. Both sources say it as the map of its axes (y down) to the upright picture; the result is always mirrored.
func faceWay(_ t: CGAffineTransform) -> CGImagePropertyOrientation {
    var t = t
    if t.a * t.d - t.b * t.c > 0 { t.a = -t.a; t.c = -t.c } // not mirrored yet
    if abs(t.a) + abs(t.d) > abs(t.b) + abs(t.c) { return t.a < 0 ? .upMirrored : .downMirrored }
    return t.b > 0 ? .leftMirrored : .rightMirrored
}

/// What one picture (or the middle of several) says about a face. Colours are linear and already freed from a part of the colour of the light.
struct FaceLook {
    var skin = RGB(), hair: RGB?, hairSure = 0.0, bald = 0.0, len = 0.0, curl = 0.0, up = 0.0, glasses = 0.0, iris: RGB?
    var faceRatio = 1.0, eyeRatio = 0.35, eyeSize = 0.2, light = 0.0, tags: [String: Double] = [:]
    // from FaceShape.swift: sizes against the average, the places of a beard, the frame of the glasses, the outline of the hair
    var sizes: [String: Double] = [:], beard: [String: Double] = [:], frame: [String: Double] = [:], browC: RGB?, beardC: RGB?
    var vol: Double?, knots = 0.0, fringe: Double?, forehead: Double?, part: Double?, lenL = 0.0, lenR = 0.0
    /// skin and hair as the camera saw them, and what frees a colour from the light
    var raw = RGB(), hairRaw: RGB?, gain = RGB(1, 1, 1), hat = false
    /// of many meshes (ARKit), added at the end
    var mesh: [String: Double]?
    /// false: the light allows no answer about the skin
    var skinSure = true
    /// false: without the outline of the person nothing is known about the hair
    var whole = true, exact = false, front = 0.0, at = 0.0

    static func hex(_ c: RGB) -> String {
        func b(_ v: Double) -> Int { let u = clamp(v); return Int((255 * (u <= 0.0031308 ? 12.92 * u : 1.055 * pow(u, 1 / 2.4) - 0.055)).rounded()) }
        return "#" + [b(c.x), b(c.y), b(c.z)].map { ($0 < 16 ? "0" : "") + String($0, radix: 16) }.joined()
    }
    var page: [String: Any] {
        func r(_ v: Double) -> Double { (v * 100).rounded() / 100 }
        return ["skin": skinSure ? Self.hex(skin) : NSNull(), "hair": hair.map { Self.hex($0) } ?? NSNull(), "hairSure": r(hairSure), "bald": r(bald), "len": r(len), "curl": r(curl), "up": r(up),
                "glasses": r(glasses), "iris": iris.map { Self.hex($0) } ?? NSNull(), "faceRatio": r(faceRatio), "eyeRatio": r(eyeRatio), "eyeSize": r(eyeSize), "light": r(light),
                "tags": tags.mapValues(r)].merging(more) { $1 }
    }
    /// What an older page does not know. What was not seen is not there.
    private var more: [String: Any] {
        func r(_ v: Double) -> Double { (v * 10).rounded() / 10 } // coarse on purpose
        var o: [String: Any] = ["shape": shape(mesh: mesh).mapValues(r), "knots": Int(knots.rounded()), "lenL": r(lenL), "lenR": r(lenR)]
        if let c = browC { o["browC"] = Self.hex(c) }
        if !whole { for k in ["hair", "bald", "len", "curl", "up", "lenL", "lenR", "knots"] { o[k] = NSNull() } }
        if !beard.isEmpty { let k = beardKind(FaceNorm.child(mesh ?? sizes)); o["beard"] = k; if k > 1, let c = beardC { o["beardC"] = Self.hex(c) } }
        if let v = vol { o["vol"] = r(v) }
        if let v = fringe { o["fringe"] = r(v) }
        if let v = topKind { o["top"] = v }
        let from = mesh ?? sizes.filter { FaceNorm.all[$0.key] != nil }
        if from.count > 3 { o["grown"] = ((1 - FaceNorm.child(from)) * 2).rounded() / 2 } // for the size of the doll's nose, no age
        if let v = frameKind { o["frame"] = v }
        return o
    }
    /// The middle of several pictures. A colour that most of them did not find is not known.
    static func middle(_ all: [FaceLook]) -> FaceLook? {
        guard !all.isEmpty else { return nil }
        func m(_ k: (FaceLook) -> Double) -> Double { median(all.map(k)) }
        func c(_ v: [RGB]) -> RGB? { v.count * 2 < all.count || v.isEmpty ? nil : RGB(median(v.map(\.x)), median(v.map(\.y)), median(v.map(\.z))) }
        var o = FaceLook()
        o.skin = c(all.map(\.skin))!; o.hair = c(all.compactMap(\.hair)); o.iris = c(all.compactMap(\.iris))
        o.hairSure = o.hair == nil ? 0 : m(\.hairSure); o.bald = m(\.bald); o.len = m(\.len); o.curl = m(\.curl); o.up = m(\.up); o.glasses = m(\.glasses)
        o.faceRatio = m(\.faceRatio); o.eyeRatio = m(\.eyeRatio); o.eyeSize = m(\.eyeSize); o.light = m(\.light)
        for t in all { for (k, v) in t.tags { o.tags[k] = max(o.tags[k] ?? 0, v) } }
        func some(_ v: [Double]) -> Double? { v.count * 2 < all.count || v.isEmpty ? nil : median(v) }
        func each(_ v: [[String: Double]]) -> [String: Double] { Set(v.flatMap(\.keys)).reduce(into: [:]) { o, k in o[k] = some(v.compactMap { $0[k] }) } }
        o.sizes = each(all.map(\.sizes)); o.beard = each(all.map(\.beard)); o.frame = each(all.map(\.frame)); o.browC = c(all.compactMap(\.browC)); o.beardC = c(all.compactMap(\.beardC))
        o.vol = some(all.compactMap(\.vol)); o.knots = m(\.knots).rounded(); o.fringe = some(all.compactMap(\.fringe)); o.forehead = some(all.compactMap(\.forehead)); o.part = some(all.compactMap(\.part))
        o.exact = all.allSatisfy(\.exact)
        o.whole = all.contains(where: \.whole)
        o.skinSure = all.filter(\.skinSure).count * 2 >= all.count
        o.lenL = m(\.lenL); o.lenR = m(\.lenR)
        return o
    }
}

/// How different two colours are, 1 = clearly. The ratio of the brightness counts, not its difference: black hair on dark skin is as different as on light skin.
private func apart(_ a: RGB, _ b: RGB) -> Double {
    func f(_ t: Double) -> Double { t > 0.008856 ? cbrt(t) : 7.787 * t + 16 / 116 }
    func ab(_ c: RGB) -> (Double, Double) {
        let x = f((0.4124 * c.x + 0.3576 * c.y + 0.1805 * c.z) / 0.9505), y = f(luma(c)), z = f((0.0193 * c.x + 0.1192 * c.y + 0.9505 * c.z) / 1.089)
        return (500 * (x - y), 200 * (y - z))
    }
    let p = ab(a), q = ab(b)
    return hypot(log((luma(a) + 0.004) / (luma(b) + 0.004)) / 0.5, hypot(p.0 - q.0, p.1 - q.1) / 12)
}
/// The mean of the part of the colours between two places in the order of brightness: neither shadow nor shine.
private func core(_ c: [RGB], _ from: Double, _ to: Double) -> RGB? {
    guard c.count >= 8 else { return nil }
    let s = c.sorted { luma($0) < luma($1) }, a = Int(Double(s.count) * from), b = max(Int(Double(s.count) * to), a + 1)
    return s[a..<b].reduce(RGB(), +) / Double(b - a)
}

/// Measures one picture. `person` is a mask of the same size (255 = person); without it nothing is said about hair. `tags` are labels of a classifier.
func faceLook(_ pix: FacePix, person: [UInt8]?, marks m: FaceMarks, tags: [String: Double] = [:]) -> FaceLook? {
    guard let f = FaceAxes(m), var o = faceColours(pix, person: person, marks: m, axes: f, tags: tags) else { return nil }
    faceMore(pix, person: person, marks: m, axes: f, into: &o)
    return o
}
private func faceColours(_ pix: FacePix, person: [UInt8]?, marks m: FaceMarks, axes f: FaceAxes, tags: [String: Double]) -> FaceLook? {
    let H = f.high, E = f.eyes, half = f.wide / 2, step = max(H / 120, 1)
    var o = FaceLook()
    o.tags = tags
    func inside(_ x: Int, _ y: Int) -> Bool { person.map { $0[y * pix.w + x] > 127 } ?? true }
    /// every point of a box in the axes of the face
    func box(_ a0: Double, _ a1: Double, _ b0: Double, _ b1: Double, _ s: Double, _ use: (Double, Double, Int, Int) -> Void) {
        var b = b0
        while b <= b1 { var a = a0; while a <= a1 { let q = f.place(a, b), x = Int(q.0.rounded()), y = Int(q.1.rounded()); if pix.holds(x, y) { use(a, b, x, y) }; a += s }; b += s }
    }

    // --- skin: both cheeks and the forehead
    let mouth = f.of(f.mouth), eyes = [f.of(f.eyeL), f.of(f.eyeR)]
    var lost = 0, taken = 0
    func patch(_ a: Double, _ b: Double, _ r: Double) -> RGB? {
        var c: [RGB] = [], all: [RGB] = []
        box(a - r, a + r, b - r, b + r, max(r / 10, 1)) { p, q, x, y in
            guard hypot(p - a, q - b) < r else { return }
            taken += 1; all.append(pix.at(x, y))
            if pix.clipped(x, y) { lost += 1 } else { c.append(pix.at(x, y)) }
        }
        return core(c.count * 3 > all.count ? c : all, 0.35, 0.75)
    }
    let cheeks = eyes.enumerated().compactMap { i, e in patch(e.0 + (i == 0 ? -0.08 : 0.08) * E, e.1 + 0.62 * (mouth.1 - e.1), 0.17 * E) }
    guard !cheeks.isEmpty else { return nil }
    let bright = cheeks.max { luma($0) < luma($1) }!, dim = cheeks.min { luma($0) < luma($1) }!, sides = log((luma(bright) + 0.004) / (luma(dim) + 0.004))
    // with light from one side the lit cheek is nearer to the truth
    var skin = bright * (sides > 0.25 ? 0.75 : 0.5) + dim * (sides > 0.25 ? 0.25 : 0.5)
    if let top = patch(0, -0.2 * H, 0.15 * E), apart(top, skin) < 0.8 { skin = skin * 0.7 + top * 0.3 } // not when hair hangs there
    let raw = skin

    // --- the colour of the light, from everything that is not the person
    var sum = RGB(), n = 0.0, around: [Double] = [], all: [RGB] = [], burnt = 0.0
    let far = max(Int(Double(min(pix.w, pix.h)) / 120), 1)
    func survey(_ whole: Bool) {
        for y in stride(from: 0, to: pix.h, by: far) { for x in stride(from: 0, to: pix.w, by: far) where whole || !inside(x, y) {
            if pix.clipped(x, y) { burnt += 1; continue }
            let c = pix.at(x, y), q = c * c * c
            sum += q * q; n += 1; around.append(luma(c)); all.append(c)
        } }
    }
    let whole = Double((pix.w / far) * (pix.h / far))
    if person != nil { survey(false) }
    if n < whole * 0.12 { sum = RGB(); n = 0; burnt = 0; around = []; all = []; survey(true) }
    var warm = 0.0, tint = 0.0
    if n > 0 {
        func cast(_ c: RGB) -> (Double, Double) { let r = log(max(c.x, 1e-4)), g = log(max(c.y, 1e-4)), b = log(max(c.z, 1e-4)); return ((r - b) / 2, (r + b) / 2 - g) }
        /// where two ways to guess agree, the smaller guess; else nothing
        func both(_ p: Double, _ q: Double) -> Double { p * q <= 0 ? 0 : abs(p) < abs(q) ? p : q }
        // "shades of grey" (Finlayson, Trezzi 2004) and the brightest places: a painted wall fools the first, a white thing in the room then tells
        let s = cast(RGB(pow(sum.x / n, 1 / 6), pow(sum.y / n, 1 / 6), pow(sum.z / n, 1 / 6))), w = core(all, 0.98, 1).map(cast) ?? s
        warm = both(s.0, w.0); tint = both(s.1, w.1)
    }
    let shine = core(all, 0.97, 1).map(luma) ?? 0, whites = FaceLight.white(pix, m, f), lit = whites.compactMap { $0 }.sorted { luma($0) < luma($1) }
    // the same mixture of both sides as for the skin
    let white = lit.isEmpty ? nil : lit.count == 1 ? lit[0] : lit[1] * (sides > 0.25 ? 0.75 : 0.5) + lit[0] * (sides > 0.25 ? 0.25 : 0.5), power = FaceLight(white: white, room: shine, burnt: burnt / max(n + burnt, 1))
    // Lamps and sky lie on the line from red to blue, so green or violet is more likely a painted wall: that part is trusted less. Never more than a part is taken away.
    // And a very strong colour is a wall too: the camera itself would not have left so much of a lamp.
    var w = clamp(warm * 0.6, -0.16, 0.16) * (1 - 0.6 * ramp(abs(warm), 0.3, 0.6)), t = clamp(tint * 0.4, -0.06, 0.06)
    if let ew = power.warm, let et = power.tint { // the white of the eyes is under the same light as the skin
        w = clamp(0.6 * ew + 0.3 * warm, -0.3, 0.3); t = clamp(0.4 * et + 0.2 * tint, -0.08, 0.08)
    }
    var gain = RGB(exp(-w - t / 2), exp(t / 2), exp(w - t / 2))
    gain *= luma(raw) / max(luma(raw * gain), 1e-6) // this step changes the colour only
    // the brightness: against the light on the face. Nobody's skin gives back less than a hundredth or more than three quarters of it
    gain *= clamp(luma(raw) / power.power, 0.01, 0.75) / max(luma(raw), 1e-6)
    skin = raw * gain
    o.skinSure = power.sure && luma(raw) > 0.0015 && (lost * 2 < taken || white != nil && luma(skin) > 0.4) // too dark; or burnt out, then it is at least this light
    o.skin = skin; o.raw = raw; o.gain = gain

    // --- how good the light is. Nothing here depends on the skin: surroundings and the white of the eyes, not the face
    var pale: [Double] = []
    for e in [m.eyeL, m.eyeR] { let xs = e.map(\.x), ys = e.map(\.y)
        for y in Int(ys.min()!)...Int(ys.max()!) { for x in Int(xs.min()!)...Int(xs.max()!) where pix.holds(x, y) { pale.append(luma(pix.at(x, y))) } } }
    func high(_ v: [Double]) -> Double { v.isEmpty ? 0 : v.sorted()[min(Int(Double(v.count) * 0.92), v.count - 1)] }
    let day = max(high(around), high(pale))
    o.light = ramp(day, 0.012, 0.16) * (1 - 0.8 * clamp(Double(lost) / Double(max(taken, 1)))) * (1 - 0.5 * ramp(sides, 0.25, 1.4)) * (1 - 0.6 * ramp(max(abs(warm), abs(tint)), 0.18, 0.7))

    // --- shape of face and eyes
    func size(_ p: [CGPoint]) -> (Double, Double) { let q = p.map(f.of), a = q.map(\.0), b = q.map(\.1); return (a.max()! - a.min()!, b.max()! - b.min()!) }
    let l = size(m.eyeL), r = size(m.eyeR), wideEye = (l.0 + r.0) / 2
    o.faceRatio = f.wide / H
    let open = max(l.1 / max(l.0, 1), r.1 / max(r.0, 1))
    o.eyeRatio = open; o.eyeSize = wideEye / f.wide

    // --- iris: the ring between the pupil and the white, without the shine
    let ring = 0.1 * E // an iris is about 12 mm wide, the pupils are about 60 mm apart
    if ring >= 3, open > 0.15 {
        var c: [RGB] = [], pupil: [RGB] = []
        for (e, p) in [(m.eyeL, m.pupilL), (m.eyeR, m.pupilR)] {
            let k = p ?? mid(e), top = e.map(\.y).min()! + 1, low = e.map(\.y).max()! - 1
            for y in Int(Double(k.y) - ring)...Int(Double(k.y) + ring) { for x in Int(Double(k.x) - ring)...Int(Double(k.x) + ring) where pix.holds(x, y) && Double(y) > Double(top) && Double(y) < Double(low) {
                let d = hypot(Double(x) - Double(k.x), Double(y) - Double(k.y)) / ring
                if d > 0.5, d < 0.8 { c.append(pix.at(x, y)) } else if d < 0.3 { pupil.append(pix.at(x, y)) }
            } }
        }
        if c.count >= 24, let i = core(c, 0.15, 0.5), let k = core(pupil, 0.2, 0.6), max(apart(i, raw), apart(k, raw)) > 0.7 { o.iris = i * gain } // all like the skin: the points missed the eye
    }

    // --- glasses: a frame crosses the skin on the bridge of the nose and below the eyes, where bare skin is smooth
    func bar(_ a0: Double, _ a1: Double, _ b0: Double, _ b1: Double) -> Double {
        // for each height the middle brightness along the bar; only something that crosses all of it counts
        var rows: [Double] = [], b = b0
        while b <= b1 {
            var v: [Double] = [], a = a0
            while a <= a1 { let q = f.place(a, b), x = Int(q.0.rounded()), y = Int(q.1.rounded()); if pix.holds(x, y) { v.append(log(luma(pix.at(x, y)) + 0.004)) }; a += max((a1 - a0) / 8, 0.5) }
            if !v.isEmpty { rows.append(median(v)) }
            b += max(E / 60, 0.5)
        }
        guard rows.count > 6 else { return 0 }
        let rest = median(rows), k = max(rows.count / 5, 2)
        var best = 0.0
        for i in rows.indices { // a thin line: different from both sides of it
            let up = rows[max(i - k, 0)], down = rows[min(i + k, rows.count - 1)], v = rows[i]
            let line = i < k / 2 || i >= rows.count - k / 2 ? 0 : min(abs(v - up), abs(v - down), (v - up) * (v - down) > 0 ? .infinity : 0)
            best = max(best, min(line, abs(v - rest) + 0.1))
        }
        return best
    }
    let eyeB = (eyes[0].1 + eyes[1].1) / 2, midA = (eyes[0].0 + eyes[1].0) / 2
    let bridge = bar(midA - 0.1 * E, midA + 0.1 * E, eyeB - 0.3 * E, eyeB + 0.3 * E)
    let under = eyes.map { bar($0.0 - 0.12 * E, $0.0 + 0.12 * E, $0.1 + 0.2 * E, $0.1 + 0.62 * E) }
    let frame = ramp(bridge, 0.15, 0.4) * 0.45 + ramp(min(under[0], under[1]), 0.12, 0.35) * 0.55
    o.glasses = 1 - (1 - 0.9 * ramp(frame, 0.3, 1)) * (1 - clamp(max(tags["eyeglasses"] ?? 0, tags["sunglasses"] ?? 0) * 1.2))

    // --- hair
    guard person != nil else { return o }
    let hat = clamp(["hat", "baseball_hat", "sunhat", "cowboy_hat", "headgear", "helmet", "hoodie"].map { tags[$0] ?? 0 }.max()! * 1.5) > 0.6
    o.hat = hat
    // how high the person reaches above the brows, over the middle of the face
    var tops: [Double] = [], a = -0.3 * f.wide
    while a <= 0.3 * f.wide {
        var b = -0.3 * H, gap = 0.0
        var top = 0.0
        while b > -2.6 * H { let q = f.place(a, b), x = Int(q.0.rounded()), y = Int(q.1.rounded()); guard pix.holds(x, y) else { break }
            if inside(x, y) { top = -b; gap = 0 } else { gap += step; if gap > 0.06 * H { break } }
            b -= step }
        tops.append(top); a += step * 2
    }
    let top = median(tops) / H, peak = (tops.sorted()[min(Int(Double(tops.count) * 0.85), tops.count - 1)]) / H
    var crown: [RGB] = [], beside: [RGB] = []
    if top > 0.56 { box(-0.28 * f.wide, 0.28 * f.wide, -(top - 0.04) * H, -max(0.5, top - 0.4) * H, step) { _, _, x, y in if inside(x, y) { crown.append(pix.at(x, y)) } } }
    box(-1.7 * half, 1.7 * half, -0.35 * H, 0.95 * H, step * 1.5) { a, _, x, y in if abs(a) > 1.04 * half, inside(x, y) { beside.append(pix.at(x, y)) } }
    let onTop = crown.filter { apart($0, raw) > 1 }, atSide = beside.filter { apart($0, raw) > 1 }
    let bare = crown.isEmpty ? 0 : 1 - Double(onTop.count) / Double(crown.count)
    let need = Int(0.02 * H * H / (step * step))
    let found: [RGB] = hat ? atSide : onTop.count > need ? onTop : atSide
    /// brightness around a point, so that the noise of the camera is no strand of hair
    func soft(_ x: Int, _ y: Int) -> Double {
        var s = 0.0, n = 0.0
        for j in y - 1...y + 1 { for i in x - 1...x + 1 where pix.holds(i, j) { s += luma(pix.at(i, j)); n += 1 } }
        return log(s / max(n, 1) + 0.01)
    }
    /// strands give skin-coloured hair away: how rough a piece of the picture is
    func rough(_ a0: Double, _ a1: Double, _ b0: Double, _ b1: Double) -> Double {
        var v: [Double] = []
        let s = max(H / 90, 1.5)
        box(a0, a1, b0, b1, s) { a, b, x, y in let q = f.place(a + s, b), z = f.place(a, b + s), i = Int(q.0.rounded()), j = Int(q.1.rounded()), k = Int(z.0.rounded()), h = Int(z.1.rounded())
            guard pix.holds(i, j), pix.holds(k, h), inside(x, y), inside(i, j), inside(k, h) else { return }
            let c = soft(x, y)
            v.append(abs(soft(i, j) - c) + abs(soft(k, h) - c)) }
        return median(v)
    }
    if !crown.isEmpty, !hat {
        let strands = rough(-0.28 * f.wide, 0.28 * f.wide, -(top - 0.06) * H, -max(0.5, top - 0.4) * H)
        let calm = eyes.map { rough($0.0 - 0.15 * E, $0.0 + 0.15 * E, $0.1 + 0.45 * (mouth.1 - $0.1), $0.1 + 0.8 * (mouth.1 - $0.1)) }.min()!
        o.bald = ramp(bare, 0.4, 0.75) * (1 - ramp(strands - 1.5 * calm, 0.03, 0.09))
    }
    guard found.count > need / 2, let seen = core(found, 0.15, 0.75) else {
        // no colour that differs from the skin: hair in the colour of the skin, or none
        if o.bald < 0.5, !crown.isEmpty, !hat, let c = core(crown, 0.15, 0.75) { o.hairRaw = c; o.hair = c * gain; o.hairSure = 0.25 * o.light }
        return o
    }
    o.hairRaw = seen; o.hair = seen * gain
    let even = 1 - ramp(median(found.map { apart($0, seen) }), 0.8, 2.5)
    o.hairSure = clamp(ramp(Double(found.count) / Double(max(need, 1)), 0.5, 3) * (0.4 + 0.6 * ramp(apart(seen, raw), 0.8, 2)) * (0.4 + 0.6 * even) * (0.35 + 0.65 * o.light) * (1 - 0.8 * o.bald) * (hat ? 0.5 : 1))
    func hairy(_ x: Int, _ y: Int) -> Bool { guard inside(x, y) else { return false }; let c = pix.at(x, y), d = apart(c, seen); return d < 1.5 && d < apart(c, raw) }

    // --- length: how far down hair goes on at the sides of the face and the neck
    var deep = 0.0, cut = false
    func long(_ d: Double) -> Double { d < 0.55 ? 0 : d < 1.15 ? 0.5 * (d - 0.55) / 0.6 : clamp(0.5 + 0.5 * (d - 1.15) / 1.05) }
    for side in [-1.0, 1.0] {
        var b = 0.3 * H, last = 0.0
        while b < 3 * H, b - max(last, 0.55 * H) < 0.16 * H {
            var n = 0.0, seenAny = false, a = 0.9 * half
            while a < 2.1 * half { let q = f.place(side * a, b), x = Int(q.0.rounded()), y = Int(q.1.rounded()); if pix.holds(x, y) { seenAny = true; if hairy(x, y) { n += step } }; a += step }
            if !seenAny { cut = cut || last > b - 0.1 * H; break }
            if b > 1.3 * H { // clothes in the colour of the hair: then nobody can tell
                var c = 0, k = 0, a = -0.35 * half
                while a < 0.35 * half { let q = f.place(a, b), x = Int(q.0.rounded()), y = Int(q.1.rounded()); if pix.holds(x, y) { k += 1; if hairy(x, y) { c += 1 } }; a += step }
                if k > 0, Double(c) > 0.6 * Double(k) { break }
            }
            if n > 0.07 * H { last = b }
            b += step
        }
        deep = max(deep, last / H)
        if side < 0 { o.lenL = long(last / H) } else { o.lenR = long(last / H) }
    }
    o.len = long(deep)
    if cut, deep > 0.9 { o.len = max(o.len, 0.6) } // it goes on below the picture

    // --- curls: strands of straight hair run the same way within a small piece, curls run every way
    let s = max(H / 110, 1), cell = 0.13 * H
    var turns: [Double] = [], force: [Double] = []
    var b0 = -top * H
    while b0 < 1.6 * H {
        var a0 = -1.9 * half
        while a0 < 1.9 * half {
            var xx = 0.0, yy = 0.0, xy = 0.0, k = 0.0, all = 0.0
            box(a0, a0 + cell, b0, b0 + cell, s) { a, b, x, y in
                all += 1
                let q = f.place(a + s, b), z = f.place(a, b + s), i = Int(q.0.rounded()), j = Int(q.1.rounded()), p = Int(z.0.rounded()), h = Int(z.1.rounded())
                guard hairy(x, y), pix.holds(i, j), pix.holds(p, h), hairy(i, j), hairy(p, h) else { return }
                let c = soft(x, y), u = soft(i, j) - c, v = soft(p, h) - c
                xx += u * u; yy += v * v; xy += u * v; k += 1
            }
            if all > 20, k > 0.7 * all, xx + yy > 0 { turns.append(1 - hypot(xx - yy, 2 * xy) / (xx + yy)); force.append(((xx + yy) / k).squareRoot()) }
            a0 += cell
        }
        b0 += cell
    }
    if turns.count >= 3 { o.curl = ramp(median(turns), 0.3, 0.65) * ramp(median(force), 0.03, 0.09) }

    // --- a bun, a high tail or much hair on top
    if !hat { o.up = ramp(max(top, peak), 1.12, 1.75) * (1 - o.bald) }
    return o
}

// MARK: - What Vision sees

enum FaceVision {
    private static func ask(_ r: VNRequest, _ b: CVPixelBuffer) {
        #if targetEnvironment(simulator)
        // without this Vision answers "Could not create inference context" there
        for (stage, all) in (try? r.supportedComputeStageDevices) ?? [:] { for d in all { if case .cpu = d { r.setComputeDevice(d, for: stage) } } }
        #endif
        try? VNImageRequestHandler(cvPixelBuffer: b, orientation: .up).perform([r])
    }
    /// the labels of the classifier (revision 2) that say something about how a doll should look
    static let useful: Set<String> = ["eyeglasses", "sunglasses", "hat", "baseball_hat", "sunhat", "cowboy_hat", "headgear", "helmet", "hoodie", "tiara", "headphones", "earmuffs", "scarf", "mask"]

    /// The points of the biggest face.
    static func marks(_ b: CVPixelBuffer) -> FaceMarks? {
        let r = VNDetectFaceLandmarksRequest()
        ask(r, b)
        guard let f = r.results?.max(by: { $0.boundingBox.width * $0.boundingBox.height < $1.boundingBox.width * $1.boundingBox.height }), let l = f.landmarks else { return nil }
        let size = CGSize(width: CVPixelBufferGetWidth(b), height: CVPixelBufferGetHeight(b))
        func p(_ g: VNFaceLandmarkRegion2D?) -> [CGPoint] { g?.pointsInImage(imageSize: size).map { CGPoint(x: $0.x, y: size.height - $0.y) } ?? [] }
        // whatever Vision calls left: here the left is the left of the picture
        func pair(_ a: [CGPoint], _ b: [CGPoint]) -> ([CGPoint], [CGPoint]) { mid(a).x <= mid(b).x ? (a, b) : (b, a) }
        let e = pair(p(l.leftEye), p(l.rightEye)), w = pair(p(l.leftEyebrow), p(l.rightEyebrow)), u = pair(p(l.leftPupil), p(l.rightPupil))
        return FaceMarks(jaw: p(l.faceContour), eyeL: e.0, eyeR: e.1, browL: w.0, browR: w.1, nose: p(l.nose), lips: p(l.outerLips), inner: p(l.innerLips), pupilL: u.0.first, pupilR: u.1.first)
    }
    /// The person as a mask in the size of the picture.
    static func person(_ b: CVPixelBuffer) -> [UInt8]? {
        let r = VNGeneratePersonSegmentationRequest()
        r.qualityLevel = .balanced; r.outputPixelFormat = kCVPixelFormatType_OneComponent8
        ask(r, b)
        guard let m = r.results?.first?.pixelBuffer else { return nil }
        CVPixelBufferLockBaseAddress(m, .readOnly); defer { CVPixelBufferUnlockBaseAddress(m, .readOnly) }
        guard let from = CVPixelBufferGetBaseAddress(m)?.assumingMemoryBound(to: UInt8.self) else { return nil }
        let w = CVPixelBufferGetWidth(b), h = CVPixelBufferGetHeight(b), mw = CVPixelBufferGetWidth(m), mh = CVPixelBufferGetHeight(m), row = CVPixelBufferGetBytesPerRow(m)
        var o = [UInt8](repeating: 0, count: w * h)
        for y in 0..<h { let l = y * mh / h * row; for x in 0..<w { o[y * w + x] = from[l + x * mw / w] } }
        return o
    }
    static func tags(_ b: CVPixelBuffer) -> [String: Double] {
        let r = VNClassifyImageRequest()
        ask(r, b)
        return (r.results ?? []).reduce(into: [:]) { if useful.contains($1.identifier), $1.confidence >= 0.1 { $0[$1.identifier] = Double($1.confidence) } }
    }
    /// The bytes of a BGRA picture as the measuring wants them.
    static func pix(_ b: CVPixelBuffer) -> FacePix? {
        CVPixelBufferLockBaseAddress(b, .readOnly); defer { CVPixelBufferUnlockBaseAddress(b, .readOnly) }
        guard let from = CVPixelBufferGetBaseAddress(b)?.assumingMemoryBound(to: UInt8.self) else { return nil }
        let w = CVPixelBufferGetWidth(b), h = CVPixelBufferGetHeight(b), row = CVPixelBufferGetBytesPerRow(b)
        var o = [UInt8](repeating: 255, count: w * h * 4)
        for y in 0..<h { for x in 0..<w { let i = y * row + x * 4, j = (y * w + x) * 4; o[j] = from[i + 2]; o[j + 1] = from[i + 1]; o[j + 2] = from[i] } }
        return FacePix(w: w, h: h, p: o)
    }
    /// Vision's points make the same eye flatter on dark skin than on light skin (0.22 to 0.45 for one drawn eye, ios/face-test). So only a hint of it is told:
    /// the shape of a child's eyes must not come from the colour of the skin.
    static func fair(_ eyeRatio: Double) -> Double { 0.36 + 0.3 * (eyeRatio - 0.36) }
    /// The points of ARKit are always there. Vision's know lips and brows better, but count only when they lie on the same eyes.
    static func best(_ found: FaceMarks?, _ known: FaceMarks?) -> FaceMarks? {
        guard let k = known else { return found }
        guard k.rough == true, let v = found, let a = FaceAxes(k), let b = FaceAxes(v) else { return k }
        func off(_ p: CGPoint, _ q: CGPoint) -> Double { Double(hypot(p.x - q.x, p.y - q.y)) / a.eyes }
        return off(a.eyeL, b.eyeL) < 0.2 && off(a.eyeR, b.eyeR) < 0.2 && off(a.mouth, b.mouth) < 0.35 ? v : k
    }
    /// Everything about one picture; nil when there is no face in it. `quick`: only what the points of ARKit allow at once: colours, brows, beard, no hair.
    static func look(_ b: CVPixelBuffer, tags: [String: Double], known: FaceMarks? = nil, quick: Bool = false) -> FaceLook? {
        guard let m = quick ? known : best(known == nil || known!.rough == true ? marks(b) : nil, known), let p = pix(b) else { return nil }
        let who = quick ? nil : person(b)
        guard var l = faceLook(p, person: who, marks: m, tags: tags) else { return nil }
        l.eyeRatio = fair(l.eyeRatio); l.whole = who != nil
        return l
    }
}

#if os(iOS)
import ARKit
import AVFoundation
import UIKit
import WebKit

/// One picture of a source, upright and mirrored, with its numbers when the source knows them.
struct FaceShot {
    var image: CIImage
    var face: FaceNow?
    /// the points still have to be looked for in the picture
    var search = false
    /// or somebody knows them already (0..1 of the picture, y down): test pictures, because Vision finds only nonsense in the simulator
    var known: FaceMarks?
    /// how the face differs from the average one (ARKit)
    var mesh: [String: Double]?
}

/// Where the pictures come from. Everything is called on the queue of `Face`; `shot` is called there too.
protocol FaceSource: AnyObject {
    /// false: this source can give no picture
    func start(_ shot: @escaping (FaceShot) -> Void, lost: @escaping () -> Void) -> Bool
    func stop()
    /// Which way up the game is shown now; called again and again.
    @MainActor func place(_ view: UIView)
}
extension FaceSource { @MainActor func place(_ view: UIView) {} }

final class Face: NSObject, @unchecked Sendable { // everything below is touched on `queue` only, except `web`, which belongs to the main thread
    private static let rate = 24.0, silence = 6.0, patience = 4.0, keep = 6, many = 40
    private let queue = DispatchQueue(label: "face", qos: .userInitiated, autoreleaseFrequency: .workItem) // pictures of the camera go at once
    private let heavy = DispatchQueue(label: "face-look", qos: .userInitiated)
    private let paint = CIContext(options: [.cacheIntermediates: false])
    private let srgb = CGColorSpace(name: CGColorSpace.sRGB)!
    private var source: (any FaceSource)?
    private var size = 256.0, run = 0, busy = false, next = 0.0, heard = 0.0
    private var waiting: [CheckedContinuation<Any, Never>] = []
    private var dog: DispatchSourceTimer?
    private var habit = FaceHabit(), calm = FaceCalm(), before = 0.0
    /// What was measured for "look" while the mirror runs: numbers only, in memory only, gone with "stop". No picture is kept: one is measured, then it is gone.
    private var looks: [FaceLook] = [], quick: FaceLook?, meshes: [[String: Double]] = [], measuring = false, tags: [String: Double]?, why = "none"
    @MainActor private weak var web: WKWebView?
    @MainActor private var shown = false, cover: UIView?

    override init() {
        super.init()
        NotificationCenter.default.addObserver(self, selector: #selector(quiet), name: UIApplication.didEnterBackgroundNotification, object: nil)
        NotificationCenter.default.addObserver(self, selector: #selector(hide), name: UIApplication.willResignActiveNotification, object: nil)
        NotificationCenter.default.addObserver(self, selector: #selector(hide), name: UIApplication.didEnterBackgroundNotification, object: nil) // it began while the game was not active
        NotificationCenter.default.addObserver(self, selector: #selector(unhide), name: UIApplication.didBecomeActiveNotification, object: nil)
    }

    /// The system takes a picture of the screen for the app switcher: no child is in it. From "start" to the page's own "stop", because the last picture
    /// of the camera may still be on the screen when the camera has already ended.
    @MainActor @objc private func hide() {
        guard shown, cover == nil, let window = web?.window else { return }
        let v = UIView(frame: window.bounds)
        v.backgroundColor = UIColor(named: "Launch") ?? .black
        v.autoresizingMask = [.flexibleWidth, .flexibleHeight]
        window.addSubview(v)
        cover = v
    }
    @MainActor @objc private func unhide() { cover?.removeFromSuperview(); cover = nil }

    #if DEBUG
    /// "doll" or a folder of pictures instead of the camera
    private static let test = ProcessInfo.processInfo.environment["FACE_TEST"]
    #else
    private static let test: String? = nil
    #endif

    /// What the starting page is told.
    var possible: Bool {
        if Self.test != nil { return true }
        switch AVCaptureDevice.authorizationStatus(for: .video) {
        case .denied, .restricted: return false
        default: return AVCaptureDevice.default(.builtInWideAngleCamera, for: .video, position: .front) != nil
        }
    }

    @MainActor func answer(_ d: [String: Any], in web: WKWebView) async -> Any {
        self.web = web
        let go = d["go"] as? String ?? ""
        if go == "allow" { return Self.test != nil ? true : possible ? await AVCaptureDevice.requestAccess(for: .video) : false }
        if go == "start" { shown = true } else if go == "stop" { shown = false }
        let size = (d["size"] as? NSNumber)?.doubleValue ?? 256
        return await withCheckedContinuation { (c: CheckedContinuation<Any, Never>) in
            queue.async { [self] in
                heard = Self.now
                switch go {
                case "start": start(size, c)
                case "look": look(c)
                case "beat": c.resume(returning: true)
                case "stop": halt(); c.resume(returning: true)
                default: c.resume(returning: false)
                }
            }
        }
    }

    /// The game is left, the page starts anew: the camera stops.
    @objc func quiet() { queue.async { self.halt() } }

    private static var now: Double { ProcessInfo.processInfo.systemUptime }

    private func start(_ px: Double, _ c: CheckedContinuation<Any, Never>) {
        size = px.isFinite ? min(max(px.rounded(), 64), 512) : 256
        if source != nil {
            if next > 0 { c.resume(returning: true) } else { waiting.append(c) }
            return
        }
        guard Self.test != nil || AVCaptureDevice.authorizationStatus(for: .video) == .authorized else { c.resume(returning: false); return }
        run += 1; busy = false; next = 0
        habit = FaceHabit(); calm.forget(); before = 0; forget()
        let mine = run
        guard open(pick(), mine) else { halt(); c.resume(returning: false); return }
        waiting.append(c)
        awake(true)
        queue.asyncAfter(deadline: .now() + Self.patience) { [weak self] in if let self, run == mine, next == 0 { halt() } } // no picture came
        let t = DispatchSource.makeTimerSource(queue: queue)
        t.schedule(deadline: .now() + 1, repeating: 1)
        t.setEventHandler { [weak self] in if let self, Self.now - heard > Self.silence { halt() } }
        t.resume()
        dog = t
    }
    /// Opens the first of the sources that starts. One that fails before its first picture makes room for the next.
    private func open(_ all: [any FaceSource], _ mine: Int) -> Bool {
        source?.stop(); source = nil
        guard let s = all.first else { return false }
        let rest = Array(all.dropFirst())
        source = s
        note("camera on")
        guard s.start({ [weak self] in self?.take($0, mine) }, lost: { [weak self] in
            guard let self, run == mine else { return }
            if next > 0 || !open(rest, mine) { halt() }
        }) else { return open(rest, mine) }
        Task { @MainActor in if let w = self.web { s.place(w) } }
        return true
    }
    private func note(_ s: String) {
        #if DEBUG
        NSLog("face: %@", s) // only that it runs or not, never what it sees
        #endif
    }
    /// Making faces needs no touch: the screen stays on as long as the camera runs. Always called on `queue`, so the last word is the right one.
    private func awake(_ on: Bool) { DispatchQueue.main.async { UIApplication.shared.isIdleTimerDisabled = on } }
    private func forget() { looks = []; quick = nil; meshes = []; tags = nil; why = "none" }
    private func halt() {
        awake(false)
        if source != nil { note("camera off") }
        source?.stop(); source = nil
        forget()
        dog?.cancel(); dog = nil
        run += 1; busy = false; next = 0
        paint.clearCaches()
        for c in waiting { c.resume(returning: false) }
        waiting = []
    }
    private func pick() -> [any FaceSource] {
        #if DEBUG
        if let t = Self.test { return t == "doll" ? [FaceDoll(queue)] : [FaceFolder(queue, t)] }
        #endif
        return (ARFaceTrackingConfiguration.isSupported ? [FaceTracking(queue)] : []) + [FaceCamera(queue)]
    }

    private func take(_ s: FaceShot, _ mine: Int) {
        let now = Self.now
        guard run == mine, now >= next else { return }
        next = max(next + 1 / Self.rate, now - 1 / Self.rate)
        for c in waiting { c.resume(returning: true) }
        waiting = []
        guard !busy else { return }
        let dt = before == 0 ? 0 : now - before, square = middle(s.image, size)
        before = now
        guard let j = paint.jpegRepresentation(of: square, colorSpace: srgb, options: [kCGImageDestinationLossyCompressionQuality as CIImageRepresentationOption: 0.6]) else { return }
        var f = s.face
        if s.face == nil, let k = s.known { let e = s.image.extent; f = faceNow(k.moved { CGPoint(x: $0.x * e.width, y: $0.y * e.height) }, w: e.width, h: e.height, habit: &habit, dt: dt) }
        else if s.search { f = draw(middle(s.image, 480)).flatMap(FaceVision.marks).flatMap { faceNow($0, w: 480, h: 480, habit: &habit, dt: dt) } }
        if let g = f { if !(source is FaceQuiet) { f = calm.calm(g, dt: dt) } } else { calm.forget() }
        if let g = f, !(source is FaceQuiet) { measure(s, g, now, mine) } else if f == nil {
            why = "none"
            if let l = looks.last?.at ?? quick?.at, now - l > 3 { looks = []; quick = nil; meshes = [] } // the next one may be somebody else
        }
        let text = j.base64EncodedString(), page = f?.page
        busy = true
        Task { @MainActor in self.send(text, page, mine) }
    }
    /// Measures while the glass is still being rubbed, one picture at a time and away from the live ones, so that "look" has its answer ready. The first use of
    /// Vision takes seconds on a phone: asked only then, the answer came too late, and the doll stayed somebody else.
    private func measure(_ s: FaceShot, _ g: FaceNow, _ now: Double, _ mine: Int) {
        if g.w < 0.1 { why = "far"; return }
        if abs(g.yaw) > 0.6 || abs(g.pitch) > 0.85 { why = "turned"; return }
        if why != "dark" { why = "slow" }
        if let m = s.mesh, g.smile < 0.6, g.open < 0.4, g.pucker < 0.4 { meshes.append(m); if meshes.count > Self.many { meshes.removeFirst() } }
        // eyes that look down at the screen are half shut: worse, but no reason to say nothing
        let front = abs(g.yaw) + abs(g.pitch) + g.open * 0.3 + max(g.blinkL, g.blinkR) * 0.5 + abs(g.brow) * 0.2 + g.smile * 0.2
        guard !measuring, looks.count < Self.keep || now - (looks.last?.at ?? 0) > 1.5 else { return }
        if looks.count >= 2, front > (looks.map(\.front).max() ?? 0) + 0.3 { return }
        let e = s.image.extent, k = min(640 / min(e.width, e.height), 1), known = s.known?.moved { CGPoint(x: $0.x * e.width * k, y: $0.y * e.height * k) }, first = looks.isEmpty && quick == nil, names = tags
        guard let b = draw(s.image.transformed(by: CGAffineTransform(translationX: -e.minX, y: -e.minY).concatenating(CGAffineTransform(scaleX: k, y: k)))) else { return }
        measuring = true
        heavy.async { [self] in
            func hand(_ l: FaceLook?, _ then: @escaping (FaceLook) -> Void) { queue.async { if self.run == mine, var l { l.front = front; l.at = now; self.why = l.skinSure ? "slow" : "dark"; then(l) } } }
            if first, known != nil { hand(autoreleasepool { FaceVision.look(b, tags: [:], known: known, quick: true) }) { self.quick = $0 } }
            hand(autoreleasepool { FaceVision.look(b, tags: names ?? [:], known: known) }) { self.looks.append($0); if self.looks.count > Self.keep { self.looks.removeFirst() } }
            let t = names == nil ? autoreleasepool { FaceVision.tags(b) } : nil // last: it only helps to find glasses and hats
            queue.async { if self.run == mine { self.measuring = false; if let t { self.tags = t } } }
        }
    }
    /// The square in the middle of a picture, `px` wide.
    private func middle(_ i: CIImage, _ px: Double) -> CIImage {
        let e = i.extent, side = min(e.width, e.height), k = px / side
        return i.transformed(by: CGAffineTransform(translationX: side / 2 - e.midX, y: side / 2 - e.midY).concatenating(CGAffineTransform(scaleX: k, y: k)))
            .cropped(to: CGRect(x: 0, y: 0, width: px, height: px))
    }
    private func draw(_ i: CIImage) -> CVPixelBuffer? {
        var b: CVPixelBuffer?
        let w = Int(i.extent.width.rounded(.down)), h = Int(i.extent.height.rounded(.down))
        CVPixelBufferCreate(nil, w, h, kCVPixelFormatType_32BGRA, [kCVPixelBufferIOSurfacePropertiesKey: [:]] as CFDictionary, &b)
        if let b { paint.render(i, to: b, bounds: CGRect(x: 0, y: 0, width: w, height: h), colorSpace: srgb) }
        return b
    }
    @MainActor private func send(_ j: String, _ f: [String: Double]?, _ mine: Int) {
        let done: @Sendable () -> Void = { self.queue.async { if self.run == mine { self.busy = false } } }
        guard let web else { done(); return }
        queue.async { if let s = self.source { Task { @MainActor in s.place(web) } } }
        web.callAsyncJavaScript("window.faceIn && window.faceIn({ j, f });", arguments: ["j": j, "f": f ?? NSNull()], in: nil, in: .page) { _ in done() }
    }

    private var asked = 0
    private func look(_ c: CheckedContinuation<Any, Never>) {
        #if DEBUG
        if source is FaceDoll { asked += 1; c.resume(returning: FaceDoll.looks[(asked - 1) % FaceDoll.looks.count]); return }
        #endif
        guard source != nil else { c.resume(returning: NSNull()); return }
        gather(c, run, Self.now + 2.2)
    }
    /// Waits a moment for enough measured pictures; then says what there is, or in one word why there is nothing. The word tells about light and place, never about somebody.
    private func gather(_ c: CheckedContinuation<Any, Never>, _ mine: Int, _ until: Double) {
        let now = Self.now
        guard run == mine else { c.resume(returning: NSNull()); return }
        let good = looks.filter(\.whole)
        if looks.count < 3, now < until { queue.asyncAfter(deadline: .now() + 0.1) { self.gather(c, mine, until) }; return }
        // a picture in which the light tells nothing must not outvote one in which it does
        let use = good.isEmpty ? looks : good, lit = use.filter(\.skinSure)
        guard var l = FaceLook.middle(lit.isEmpty ? use : lit) ?? quick else { c.resume(returning: ["why": why]); return }
        if let t = tags { for (k, v) in t { l.tags[k] = max(l.tags[k] ?? 0, v) } }
        if meshes.count >= 5 { l.mesh = Set(meshes.flatMap(\.keys)).reduce(into: [:]) { o, k in o[k] = median(meshes.compactMap { $0[k] }) } }
        var page = l.page
        if !l.skinSure { page["why"] = "dark" }
        c.resume(returning: page)
    }
}

/// Sources whose numbers are made up: nothing to smooth, nothing to measure.
protocol FaceQuiet {}

/// Face tracking of ARKit. Nothing is drawn here and no light is estimated.
final class FaceTracking: NSObject, FaceSource, ARSessionDelegate, @unchecked Sendable {
    private let queue: DispatchQueue, session = ARSession()
    private var shot: ((FaceShot) -> Void)?, lost: (() -> Void)?
    private var upright = UIInterfaceOrientation.unknown // on `queue`
    private var average: FaceMesh?, tried = false, last = 0.0, apart: [String: Double]?
    init(_ q: DispatchQueue) { queue = q; super.init() }

    func start(_ shot: @escaping (FaceShot) -> Void, lost: @escaping () -> Void) -> Bool {
        self.shot = shot; self.lost = lost
        let c = ARFaceTrackingConfiguration()
        c.isLightEstimationEnabled = false
        c.maximumNumberOfTrackedFaces = 1 // ARKit takes the largest
        c.worldAlignment = .camera // no tracking of the device itself
        // the smallest pictures that are big enough, 30 a second if there are such
        func size(_ f: ARConfiguration.VideoFormat) -> CGFloat { f.imageResolution.width * f.imageResolution.height }
        let enough = ARFaceTrackingConfiguration.supportedVideoFormats.filter { min($0.imageResolution.width, $0.imageResolution.height) >= 640 && $0.framesPerSecond >= 30 }
        if let f = enough.min(by: { (size($0), $0.framesPerSecond) < (size($1), $1.framesPerSecond) }) { c.videoFormat = f }
        session.delegate = self
        session.delegateQueue = queue
        session.run(c, options: [.resetTracking, .removeExistingAnchors])
        return true
    }
    func stop() { shot = nil; lost = nil; session.delegate = nil; session.pause() }

    @MainActor func place(_ view: UIView) {
        if #available(iOS 27.0, *), session.viewLayer !== view.layer { session.viewLayer = view.layer }
        let o = view.window?.windowScene?.effectiveGeometry.interfaceOrientation ?? .unknown
        queue.async { self.upright = o }
    }

    func session(_ s: ARSession, didFailWithError e: any Error) { lost?() }
    func session(_ s: ARSession, didUpdate frame: ARFrame) {
        guard let shot else { return }
        // A square view: ARKit's own way from the picture of the sensor to the screen, already cut to the middle.
        let view = CGSize(width: 1000, height: 1000), turn: CGAffineTransform, point: (simd_float3) -> CGPoint
        var angle: CGFloat?
        if #available(iOS 27.0, *), let a = s.viewRotationAngle, a.isFinite { angle = a }
        if #available(iOS 27.0, *), let angle {
            turn = frame.displayTransform(viewRotationAngle: angle, viewportSize: view)
            point = { frame.camera.projectPoint($0, viewRotationAngle: angle, viewportSize: view) }
        } else {
            guard upright != .unknown else { return }
            let o = upright
            turn = frame.displayTransform(for: o, viewportSize: view)
            point = { frame.camera.projectPoint($0, orientation: o, viewportSize: view) }
        }
        let image = CIImage(cvPixelBuffer: frame.capturedImage).oriented(faceWay(turn))
        let a = frame.anchors.lazy.compactMap { $0 as? ARFaceAnchor }.first { $0.isTracked }
        let face = a.flatMap { Self.numbers($0, point) }
        var known: FaceMarks? // with every picture: whichever is measured needs its own points
        if face == nil { apart = nil }
        if let a, face != nil {
            if !tried, let g = ARFaceGeometry(blendShapes: [:]) { tried = true; average = FaceMesh(g.vertices, g.triangleIndices.map(Int.init)) }
            let v = a.geometry.vertices
            if frame.timestamp - last > 0.08, let mesh = average { // the shape: ten times a second is enough, the last one goes with the pictures between
                last = frame.timestamp
                if let usual = ARFaceGeometry(blendShapes: a.blendShapes) { apart = mesh.apart(v, from: usual.vertices) }
            }
            // the square in the middle, as parts of the whole picture
            let e = image.extent, side = min(e.width, e.height)
            func at(_ p: simd_float3) -> CGPoint { let w = a.transform * simd_float4(p.x, p.y, p.z, 1), q = point(simd_float3(w.x, w.y, w.z)); return CGPoint(x: ((e.width - side) / 2 + q.x / 1000 * side) / e.width, y: ((e.height - side) / 2 + q.y / 1000 * side) / e.height) }
            let l4 = a.leftEyeTransform.columns.3, r4 = a.rightEyeTransform.columns.3, l = simd_float3(l4.x, l4.y, l4.z), r = simd_float3(r4.x, r4.y, r4.z), turned = at(l).x > at(r).x // as in `numbers`
            func mirrored(_ p: simd_float3) -> CGPoint { let q = at(p); return turned ? CGPoint(x: 1 - q.x, y: q.y) : q }
            known = average?.marks(v, mirrored) ?? FaceMesh.plain(v, left: l, right: r, mirrored)
        }
        shot(FaceShot(image: image, face: face, known: known, mesh: apart))
    }

    private static func numbers(_ a: ARFaceAnchor, _ point: (simd_float3) -> CGPoint) -> FaceNow? {
        let l = a.leftEyeTransform.columns.3, r = a.rightEyeTransform.columns.3
        var low = Float.infinity, x0 = Float.infinity, x1 = -Float.infinity
        for v in a.geometry.vertices { low = min(low, v.y); x0 = min(x0, v.x); x1 = max(x1, v.x) }
        guard low.isFinite, x1 > x0 else { return nil }
        let brow = (l.y + r.y) / 2 + 0.3 * abs(l.x - r.x), high = Double(brow - low), wide = Double(x1 - x0)
        func at(_ x: Float, _ y: Float, _ z: Float) -> CGPoint { let w = a.transform * simd_float4(x, y, z, 1), p = point(simd_float3(w.x, w.y, w.z)); return CGPoint(x: p.x / 1000, y: p.y / 1000) }
        let y = (brow + low) / 2, z = (l.z + r.z) / 2, d: Float = 0.01
        var p = [at(0, y, z), at(d, y, z), at(0, y + d, z), at(0, y, z + d)]
        guard p.allSatisfy({ $0.x.isFinite && $0.y.isFinite }) else { return nil }
        // Its own left eye is at the left of a mirror. Were the way to the screen not mirrored, it would be at the right.
        if at(l.x, l.y, l.z).x > at(r.x, r.y, r.z).x { p = p.map { CGPoint(x: 1 - $0.x, y: $0.y) } }
        let t = faceTurn(o: p[0], x: p[1], y: p[2], z: p[3])
        func b(_ k: ARFaceAnchor.BlendShapeLocation) -> Double { a.blendShapes[k]?.doubleValue ?? 0 }
        func part(_ v: Double, _ from: Double, _ to: Double) -> Double { min(max((v - from) / (to - from), 0), 1) }
        var f = FaceNow()
        f.x = p[0].x; f.y = p[0].y; f.w = wide * t.scale / Double(d); f.h = high * t.scale / Double(d)
        f.roll = t.roll; f.yaw = t.yaw; f.pitch = t.pitch
        f.open = part(b(.jawOpen) - 0.5 * b(.mouthClose), 0.04, 0.7)
        f.smile = part((b(.mouthSmileLeft) + b(.mouthSmileRight)) / 2, 0.08, 0.75)
        f.pucker = part(max(b(.mouthPucker), b(.mouthFunnel)), 0.15, 0.8) * (1 - f.smile)
        f.blinkL = part(b(.eyeBlinkLeft), 0.2, 0.75); f.blinkR = part(b(.eyeBlinkRight), 0.2, 0.75) // left and right of the child, so also of the mirror
        let up = max(b(.browInnerUp), (b(.browOuterUpLeft) + b(.browOuterUpRight)) / 2), down = (b(.browDownLeft) + b(.browDownRight)) / 2
        f.brow = part(up, 0.08, 0.7) - part(down, 0.08, 0.6)
        return f
    }
}

/// The plain camera for devices without face tracking; the points are found by Vision.
final class FaceCamera: NSObject, FaceSource, AVCaptureVideoDataOutputSampleBufferDelegate, @unchecked Sendable {
    private let queue: DispatchQueue, session = AVCaptureSession(), output = AVCaptureVideoDataOutput()
    private let device = AVCaptureDevice.default(.builtInWideAngleCamera, for: .video, position: .front)
    private var shot: ((FaceShot) -> Void)?, lost: (() -> Void)?
    private var angle: Double? // on `queue`
    @MainActor private var level: AVCaptureDevice.RotationCoordinator?
    init(_ q: DispatchQueue) { queue = q; super.init() }

    func start(_ shot: @escaping (FaceShot) -> Void, lost: @escaping () -> Void) -> Bool {
        guard let device, let input = try? AVCaptureDeviceInput(device: device) else { return false }
        self.shot = shot; self.lost = lost
        session.beginConfiguration()
        session.automaticallyConfiguresApplicationAudioSession = false // the sound of the game stays as it is
        session.sessionPreset = session.canSetSessionPreset(.hd1280x720) ? .hd1280x720 : .high
        guard session.canAddInput(input), session.canAddOutput(output) else { session.commitConfiguration(); return false }
        session.addInput(input); session.addOutput(output)
        output.alwaysDiscardsLateVideoFrames = true
        output.setSampleBufferDelegate(self, queue: queue)
        if let c = output.connection(with: .video) { // turned and mirrored in one step with the scaling, not here
            if c.isVideoRotationAngleSupported(0) { c.videoRotationAngle = 0 }
            if c.isVideoMirroringSupported { c.automaticallyAdjustsVideoMirroring = false; c.isVideoMirrored = false }
        }
        if session.isMultitaskingCameraAccessSupported { session.isMultitaskingCameraAccessEnabled = true } // two apps side by side on an iPad
        session.commitConfiguration()
        if device.activeFormat.videoSupportedFrameRateRanges.contains(where: { $0.minFrameRate <= 30 && $0.maxFrameRate >= 30 }), (try? device.lockForConfiguration()) != nil {
            device.activeVideoMinFrameDuration = CMTime(value: 1, timescale: 30); device.activeVideoMaxFrameDuration = CMTime(value: 1, timescale: 30)
            device.unlockForConfiguration()
        }
        NotificationCenter.default.addObserver(self, selector: #selector(failed), name: AVCaptureSession.runtimeErrorNotification, object: session)
        session.startRunning()
        return session.isRunning
    }
    func stop() {
        shot = nil; lost = nil
        NotificationCenter.default.removeObserver(self)
        output.setSampleBufferDelegate(nil, queue: nil)
        if session.isRunning { session.stopRunning() }
    }
    @objc private func failed() { queue.async { self.lost?() } }

    @MainActor func place(_ view: UIView) {
        guard let device else { return }
        if level == nil || level?.previewLayer !== view.layer { level = AVCaptureDevice.RotationCoordinator(device: device, previewLayer: view.layer) }
        let a = Double(level!.videoRotationAngleForHorizonLevelPreview)
        queue.async { self.angle = a }
    }
    func captureOutput(_ o: AVCaptureOutput, didOutput b: CMSampleBuffer, from c: AVCaptureConnection) {
        guard let shot, let angle, let p = CMSampleBufferGetImageBuffer(b) else { return }
        shot(FaceShot(image: CIImage(cvPixelBuffer: p).oriented(faceWay(CGAffineTransform(rotationAngle: angle * .pi / 180))), search: true))
    }
}

#if DEBUG
/// A simple moving cartoon face with made-up values, for the simulator.
final class FaceDoll: FaceSource, FaceQuiet {
    private let queue: DispatchQueue
    private var timer: DispatchSourceTimer?
    init(_ q: DispatchQueue) { queue = q }

    static let looks: [[String: Any]] = [
        ["skin": "#e0ac85", "hair": "#6b4226", "hairSure": 0.9, "bald": 0.0, "len": 0.55, "curl": 0.2, "up": 0.0, "glasses": 0.0, "iris": "#5b7a4a",
         "faceRatio": 1.08, "eyeRatio": 0.42, "eyeSize": 0.2, "light": 0.9, "tags": [String: Double](),
         "shape": ["wide": -1.2, "long": 1.1, "jaw": -0.8, "noseBig": 1.6, "noseHump": 1.8, "browThick": 1.2, "eyeGap": -0.9], "browC": "#4a2e1c", "beard": 0, "top": 2, "vol": 0.2, "fringe": 0.0],
        ["skin": "#5a3825", "hair": "#17110e", "hairSure": 0.85, "bald": 0.0, "len": 0.1, "curl": 0.9, "up": 0.4, "glasses": 0.0, "iris": "#2f1c12",
         "faceRatio": 1.12, "eyeRatio": 0.45, "eyeSize": 0.21, "light": 0.8, "tags": [String: Double](),
         "shape": ["wide": 1.3, "cheek": 1.2, "eyeBig": 1.4, "noseWide": 0.8, "lips": 1.0, "mouthWide": 0.9], "browC": "#17110e", "beard": 4, "beardC": "#1c1512", "top": 0, "vol": 0.7, "fringe": 0.0],
        ["skin": "#f3d9c6", "hair": "#d9b36a", "hairSure": 0.8, "bald": 0.0, "len": 1.0, "curl": 0.1, "up": 0.0, "glasses": 0.9, "iris": "#6f93ad",
         "faceRatio": 1.0, "eyeRatio": 0.4, "eyeSize": 0.19, "light": 0.95, "tags": ["eyeglasses": 0.9],
         "shape": ["jaw": 1.5, "chin": 1.2, "browUp": 1.0, "noseTip": 1.4, "eyeTilt": 0.8, "browThick": -1.2], "browC": "#a8854f", "beard": 0, "top": 1, "vol": 0.1, "fringe": 1.0, "frame": "large"],
        ["skin": "#b98056", "hair": NSNull(), "hairSure": 0.0, "bald": 1.0, "len": 0.0, "curl": 0.0, "up": 0.0, "glasses": 0.0, "iris": NSNull(),
         "faceRatio": 1.05, "eyeRatio": 0.38, "eyeSize": 0.2, "light": 0.5, "tags": [String: Double](),
         "shape": ["long": 1.5, "noseLong": 1.2, "noseBend": 1.0, "ears": 1.2, "chin": -0.8], "browC": "#8d8a88", "beard": 5, "beardC": "#b5b1ad"],
    ]

    func start(_ shot: @escaping (FaceShot) -> Void, lost: @escaping () -> Void) -> Bool {
        let from = ProcessInfo.processInfo.systemUptime
        let t = DispatchSource.makeTimerSource(queue: queue)
        t.schedule(deadline: .now(), repeating: 1.0 / 30)
        t.setEventHandler {
            let s = ProcessInfo.processInfo.systemUptime - from
            // every 20 s the face is away for 2 s
            let f = s.truncatingRemainder(dividingBy: 20) > 18 ? nil : Self.face(s)
            guard let c = Self.draw(f, 384) else { return }
            shot(FaceShot(image: CIImage(cgImage: c), face: f))
        }
        t.resume()
        timer = t
        return true
    }
    func stop() { timer?.cancel(); timer = nil }

    static func face(_ s: Double) -> FaceNow {
        func wave(_ every: Double, _ by: Double = 0) -> Double { sin((s / every + by) * 2 * .pi) }
        var f = FaceNow()
        f.x = 0.5 + 0.08 * wave(7); f.y = 0.52 + 0.03 * wave(5); f.w = 0.4 + 0.03 * wave(11); f.h = f.w * 0.95
        f.roll = 0.25 * wave(6); f.yaw = 0.5 * wave(8); f.pitch = 0.25 * wave(9)
        f.smile = max(0, wave(5)); f.open = max(0, wave(4, 0.5)); f.pucker = max(0, wave(5, 0.5)) * (1 - f.open)
        let b = s.truncatingRemainder(dividingBy: 3), wink = s.truncatingRemainder(dividingBy: 12)
        let shut = max(0, 1 - abs(b - 0.15) / 0.15)
        f.blinkL = wink > 9 && wink < 10 ? 1 : shut; f.blinkR = shut // a wink with the left eye of the picture each 12 s
        f.brow = wave(6.5)
        return f
    }

    /// y goes down here, as in the numbers
    static func draw(_ f: FaceNow?, _ n: Int) -> CGImage? {
        guard let g = CGContext(data: nil, width: n, height: n, bitsPerComponent: 8, bytesPerRow: 0, space: CGColorSpace(name: CGColorSpace.sRGB)!, bitmapInfo: CGImageAlphaInfo.noneSkipLast.rawValue) else { return nil }
        func ink(_ r: Double, _ gr: Double, _ b: Double) { let c = CGColor(srgbRed: r, green: gr, blue: b, alpha: 1); g.setFillColor(c); g.setStrokeColor(c) }
        func oval(_ x: Double, _ y: Double, _ rx: Double, _ ry: Double) { g.fillEllipse(in: CGRect(x: x - rx, y: y - ry, width: 2 * rx, height: 2 * ry)) }
        g.translateBy(x: 0, y: Double(n)); g.scaleBy(x: Double(n), y: -Double(n))
        ink(0.62, 0.72, 0.78); g.fill(CGRect(x: 0, y: 0, width: 1, height: 1))
        ink(0.85, 0.6, 0.35); g.fill(CGRect(x: 0, y: 0, width: 0.12, height: 0.35)) // something at the left, so that a wrong mirror is seen
        guard let f else { return g.makeImage() }
        g.translateBy(x: f.x, y: f.y); g.rotate(by: f.roll); g.scaleBy(x: f.w, y: f.h)
        let dx = 0.3 * sin(f.yaw), dy = 0.3 * sin(f.pitch)
        ink(0.8, 0.25, 0.3); oval(0, 1.35, 0.85, 0.75)
        ink(0.42, 0.26, 0.15); oval(0, -0.25, 0.62, 0.75)
        ink(0.88, 0.67, 0.52); oval(0, 0.4, 0.2, 0.3); oval(0, -0.08, 0.5, 0.62)
        for (side, shut) in [(-1.0, f.blinkL), (1.0, f.blinkR)] {
            let x = side * 0.21 + dx, y = -0.22 + dy
            ink(1, 1, 1); oval(x, y, 0.1, max(0.012, 0.07 * (1 - shut)))
            if shut < 0.7 { ink(0.25, 0.4, 0.25); oval(x, y, 0.045, 0.055 * (1 - shut)) }
            ink(0.35, 0.2, 0.12); g.fill(CGRect(x: x - 0.11, y: y - 0.16 - 0.06 * f.brow, width: 0.22, height: 0.03))
        }
        ink(0.8, 0.55, 0.42); oval(dx * 1.5, 0.02 + dy * 1.5, 0.06, 0.07)
        ink(0.6, 0.15, 0.18)
        let w = 0.16 + 0.08 * f.smile - 0.09 * f.pucker, y = 0.26 + dy
        g.setLineWidth(0.04)
        g.move(to: CGPoint(x: dx - w, y: y - 0.06 * f.smile)); g.addQuadCurve(to: CGPoint(x: dx + w, y: y - 0.06 * f.smile), control: CGPoint(x: dx, y: y + 0.08 * f.smile)); g.strokePath()
        if f.open > 0.05 || f.pucker > 0.1 { oval(dx, y + 0.02, w * 0.8, 0.02 + 0.1 * f.open + 0.03 * f.pucker) }
        return g.makeImage()
    }
}

/// The pictures of a folder as the camera, one a second, seen as a camera sees them (they get mirrored). `ios/face-test/run.sh <folder>` draws some,
/// each with a file of its points beside it.
final class FaceFolder: FaceSource {
    private let queue: DispatchQueue, files: [URL]
    private var timer: DispatchSourceTimer?
    init(_ q: DispatchQueue, _ folder: String) {
        queue = q
        files = ((try? FileManager.default.contentsOfDirectory(at: URL(filePath: folder), includingPropertiesForKeys: nil)) ?? [])
            .filter { ["jpg", "jpeg", "png", "heic"].contains($0.pathExtension.lowercased()) }.sorted { $0.lastPathComponent < $1.lastPathComponent }
    }
    func start(_ shot: @escaping (FaceShot) -> Void, lost: @escaping () -> Void) -> Bool {
        let all = files.compactMap { u -> FaceShot? in
            guard let i = CIImage(contentsOf: u, options: [.applyOrientationProperty: true]) else { return nil }
            var k = (try? Data(contentsOf: u.deletingPathExtension().appendingPathExtension("json"))).flatMap { try? JSONDecoder().decode(FaceMarks.self, from: $0) }?.moved { CGPoint(x: 1 - $0.x, y: $0.y) }
            if let m = k { k!.eyeL = m.eyeR; k!.eyeR = m.eyeL; k!.browL = m.browR; k!.browR = m.browL; k!.pupilL = m.pupilR; k!.pupilR = m.pupilL }
            return FaceShot(image: i.oriented(.upMirrored), search: true, known: k)
        }
        guard !all.isEmpty else { return false }
        var n = 0
        let t = DispatchSource.makeTimerSource(queue: queue)
        t.schedule(deadline: .now(), repeating: 1.0 / 30)
        t.setEventHandler { shot(all[n / 30 % all.count]); n += 1 }
        t.resume()
        timer = t
        return true
    }
    func stop() { timer?.cancel(); timer = nil }
}
#endif
#endif
