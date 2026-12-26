import CoreGraphics
import CoreImage
import Foundation
import simd

var bad = 0
func check(_ ok: Bool, _ what: String) { if !ok { bad += 1; print("  FAULT", what) } }
func f2(_ v: Double) -> String { String(format: "%.2f", v) }
func f1(_ v: Double) -> String { String(format: "%5.1f", v) }
func pad(_ s: String, _ n: Int) -> String { s.padding(toLength: n, withPad: " ", startingAt: 0) }
func see(_ k: Kid) -> FaceLook { let d = draw(k); return faceLook(d.pix, person: d.person, marks: d.marks)! }

// The Monk Skin Tone scale, ten tones from very light to very dark (Ellis Monk, skintone.google), and hair a child can have.
let tones = ["#f6ede4", "#f3e7db", "#f7ead0", "#eadaba", "#d7bd96", "#a07e56", "#825c43", "#604134", "#3a312a", "#292420"]
let hairs = ["black": "#15110f", "dark brown": "#3b2417", "brown": "#6b4226", "red": "#8f4420", "blond": "#c9a467", "grey": "#9a9692"]
let lights: [(String, RGB, Double, Double)] = [("neutral", RGB(1, 1, 1), 1, 0), ("warm lamp", RGB(1.18, 1, 0.68), 0.9, 0), ("cool sky", RGB(0.86, 1, 1.2), 0.85, 0), ("greenish", RGB(0.94, 1.05, 0.9), 0.9, 0),
                                               ("from a side", RGB(1, 1, 1), 1, 0.55), ("dim room", RGB(1.08, 1, 0.85), 0.4, 0)]

print("SKIN: distance (CIEDE2000) of the measured from the drawn skin; in brackets without the correction of the light")
print("tone      " + lights.map { pad($0.0, 15) }.joined() + "light: neutral, dim")
var perLight = lights.map { _ in [Double]() }, trust = [[Double]]()
for t in tones {
    var row = pad(t, 10), l: [Double] = []
    for (i, (_, c, p, s)) in lights.enumerated() {
        var k = Kid(); k.skin = t; k.hair = "#15110f"; k.light = c; k.power = p; k.side = s
        let o = see(k), want = linear(t) * (i == 5 ? p : 1), d = deltaE(o.skin, want), none = deltaE(linear(t) * c * p, want)
        perLight[i].append(d); l.append(o.light)
        row += pad(f1(d) + " (" + f1(none).trimmingCharacters(in: .whitespaces) + ")", 15)
        check(d < (i == 0 ? 4 : i == 4 ? 7 : none + 3.5), "skin \(t) in \(lights[i].0): \(f1(d))")
    }
    trust.append(l)
    print(row + f2(l[0]) + " " + f2(l[5]))
}
for (i, l) in lights.enumerated() {
    let a = perLight[i][0..<5].reduce(0, +) / 5, b = perLight[i][5...].reduce(0, +) / 5
    print("  \(pad(l.0, 12)) five light tones \(f1(a)), five dark tones \(f1(b))")
    // The same coloured light is a bigger distance on light skin than on dark skin, so what is left is compared with what was there.
    func share(_ r: Range<Int>) -> Double { r.map { perLight[i][$0] / max(deltaE(linear(tones[$0]) * l.1 * l.2, linear(tones[$0]) * (i == 5 ? l.2 : 1)), 0.01) }.reduce(0, +) / 5 }
    if i != 0, i != 4 { print("               left of the wrong colour: light tones \(f2(share(0..<5))), dark tones \(f2(share(5..<10)))"); check(abs(share(0..<5) - share(5..<10)) < 0.2, "not the same quality for light and dark skin in \(l.0)") }
    check(b < a + 1, "dark skin measured worse in \(l.0)")
    // tones that this light makes too bright for the camera are honestly less sure
    let ok = tones.indices.filter { let c = linear(tones[$0]) * l.1 * l.2; return c.max() < 0.9 }.map { trust[$0][i] }
    check(ok.max()! - ok.min()! < 0.05, "the light is judged by the skin in \(l.0): \(f2(ok.min()!)) .. \(f2(ok.max()!))")
}
print("  neutral light, but a painted wall:")
for (n, c) in [("orange", "#c98a4a"), ("blue", "#5a7fb0"), ("green", "#6f9a5a"), ("pink", "#d79ab0")] {
    let d = tones.map { t -> Double in var k = Kid(); k.skin = t; k.wall = c; return deltaE(see(k).skin, linear(t)) }
    print("    \(pad(n, 8)) five light tones \(f1(d[0..<5].reduce(0, +) / 5)), five dark tones \(f1(d[5...].reduce(0, +) / 5)), worst \(f1(d.max()!))"); check(d.max()! < 9, "a \(n) wall colours the skin")
}
do { var k = Kid(); k.power = 0.06; let o = see(k).light; print("  almost dark: light \(f2(o))"); check(o < 0.5, "trusts the dark") }
// brightness must not be touched
for t in tones { var k = Kid(); k.skin = t; k.light = RGB(1.18, 1, 0.68); k.noise = 0; let a = see(k); var n = k; n.light = RGB(1, 1, 1); let b = see(n)
    func y(_ c: RGB) -> Double { 0.2126 * c.x + 0.7152 * c.y + 0.0722 * c.z }
    let was = y(linear(t) * k.light) / y(linear(t)), now = y(a.skin) / y(b.skin); check(abs(now / was - 1) < 0.06, "skin \(t) made lighter or darker: \(f2(now / was))") }

print("\nHAIR: distance of the colour / hairSure (- = none found). Rows are the skins, neutral light, short hair")
let names = ["black", "dark brown", "brown", "red", "blond", "grey"]
print("tone      " + names.map { pad($0, 14) }.joined())
for t in tones {
    var row = pad(t, 10)
    for n in names {
        var k = Kid(); k.skin = t; k.hair = hairs[n]!
        let o = see(k), same = deltaE(linear(t), linear(hairs[n]!)) < 12
        row += pad(o.hair.map { f1(deltaE($0, linear(hairs[n]!))) + " / " + f2(o.hairSure) } ?? "  -", 14)
        check(o.bald < 0.5, "\(n) hair on \(t) taken for bald: \(f2(o.bald))")
        if !same { check(o.hair != nil && deltaE(o.hair!, linear(hairs[n]!)) < 9, "\(n) hair on \(t)"); check(o.hairSure > 0.25, "\(n) hair on \(t) not sure: \(f2(o.hairSure))") }
    }
    print(row)
}

print("\nSTYLES: smallest .. largest over the ten skins, black hair (and brown on the light ones)")
print("style   len          curl         up           bald         glasses without / with")
for s in Hair.allCases {
    var l: [FaceLook] = [], g: [Double] = []
    for (i, t) in tones.enumerated() { for h in i < 6 ? ["black", "brown"] : ["black"] {
        var k = Kid(); k.skin = t; k.style = s; k.hair = hairs[h]!; l.append(see(k)); k.glasses = true; g.append(see(k).glasses) } }
    func span(_ v: [Double]) -> String { pad(f2(v.min()!) + " .. " + f2(v.max()!), 13) }
    print(pad(s.rawValue, 8) + span(l.map(\.len)) + span(l.map(\.curl)) + span(l.map(\.up)) + span(l.map(\.bald)) + span(l.map(\.glasses)) + "/ " + span(g))
    let len: ClosedRange<Double> = s == .long ? 0.8...1 : s == .chin ? 0.27...0.61 : s == .curly || s == .afro ? 0...0.6 : 0...0.25
    check(l.allSatisfy { len.contains($0.len) }, "length of \(s)")
    check(l.allSatisfy { s == .curly || s == .afro ? $0.curl > 0.6 : $0.curl < 0.35 }, "curls of \(s)")
    check(l.allSatisfy { s == .bun || s == .afro ? $0.up > 0.5 : $0.up < 0.3 }, "top of \(s)")
    check(l.allSatisfy { s == .bald ? $0.bald > 0.8 : $0.bald < 0.3 }, "bald of \(s)")
    check(l.allSatisfy { $0.glasses < 0.3 } && g.allSatisfy { $0 > 0.5 }, "glasses with \(s)")
}

for t in tones { // hair on the forehead, clothes in the colour of the hair
    var k = Kid(); k.skin = t; k.hair = "#15110f"; k.fringe = true; var o = see(k)
    check(deltaE(o.skin, linear(t)) < 4 && o.bald == 0 && o.hair != nil && o.glasses < 0.3, "fringe on \(t): skin \(f1(deltaE(o.skin, linear(t)))) glasses \(f2(o.glasses))")
    k.fringe = false; k.shirt = "#15110f"; o = see(k); check(o.len < 0.26, "black shirt taken for long hair on \(t): \(f2(o.len))")
    k.style = .long; o = see(k); check(o.len > 0.45, "long hair over a black shirt on \(t): \(f2(o.len))")
    k.style = .bald; o = see(k); check(o.bald > 0.8 && o.len < 0.2, "bald with a black shirt on \(t): \(f2(o.bald)) \(f2(o.len))")
}

print("\nEYES: colour of the iris, neutral light")
for i in ["#5a3a22", "#2e1a10", "#6f93ad", "#5b7a4a", "#8a6a3a"] {
    let d = tones.map { t -> Double in var k = Kid(); k.skin = t; k.iris = i; return see(k).iris.map { deltaE($0, linear(i)) } ?? 99 }
    print("  \(i): distance \(f1(d.min()!)) .. \(f1(d.max()!))"); check(d.max()! < 9, "iris \(i)")
}
do { var k = Kid(); for o in [0.26, 0.36, 0.46] { k.open = o; let l = see(k); print("  eye drawn \(o): eyeRatio \(f2(l.eyeRatio)), eyeSize \(f2(l.eyeSize)), faceRatio \(f2(l.faceRatio))"); check(abs(l.eyeRatio - o) < 0.04, "eyeRatio \(o)") } }
for (r, s) in [(0.3, 1.0), (-0.3, 1.0), (0, 0.6), (0, 1.25)] { var k = Kid(); k.roll = r; k.scale = s; k.style = .chin; let l = see(k); check(deltaE(l.skin, linear(k.skin)) < 4 && abs(l.len - 0.4) < 0.25 && l.bald < 0.3 && l.hair != nil, "leaning \(r), size \(s): len \(f2(l.len)) bald \(f2(l.bald))") }

print("\nTURNING: the picture of the sensor in all ways")
do {
    // a picture whose upright form is known: red at the top left, green at the top right, blue at the bottom left
    let ctx = CIContext(), up = CIImage(color: .gray).cropped(to: CGRect(x: 0, y: 0, width: 30, height: 60))
    func dot(_ x: Int, _ y: Int, _ c: CIColor) -> CIImage { CIImage(color: c).cropped(to: CGRect(x: x, y: y, width: 10, height: 10)) } // y up here
    let world = dot(0, 50, .red).composited(over: dot(20, 50, .green).composited(over: dot(0, 0, .blue).composited(over: up)))
    func back(_ i: CIImage) -> CIImage { i.transformed(by: CGAffineTransform(translationX: -i.extent.minX, y: -i.extent.minY)) }
    for (deg, undo) in [(0, CGImagePropertyOrientation.up), (90, .left), (180, .down), (270, .right)] {
        let sensor = back(world.oriented(undo)) // so turning it clockwise by `deg` makes it upright
        for flipped in [false, true] { // ARKit may give the mirrored way itself
            var t = CGAffineTransform(rotationAngle: Double(deg) * .pi / 180)
            if flipped { t.a = -t.a; t.c = -t.c }
            let o = back(sensor.oriented(faceWay(t)))
            var px = [UInt8](repeating: 0, count: 30 * 60 * 4)
            let size = o.extent.size
            ctx.render(o, toBitmap: &px, rowBytes: 120, bounds: CGRect(x: 0, y: 0, width: 30, height: 60), format: .RGBA8, colorSpace: CGColorSpace(name: CGColorSpace.sRGB)!)
            func at(_ x: Int, _ y: Int) -> [UInt8] { Array(px[(y * 30 + x) * 4..<(y * 30 + x) * 4 + 3]) }
            // mirrored: red now at the top right, green at the top left, blue at the bottom right
            check(size == CGSize(width: 30, height: 60) && at(25, 5) == [255, 0, 0] && at(5, 5) == [0, 255, 0] && at(25, 55) == [0, 0, 255], "way \(deg) \(flipped): \(size) \(at(25, 5)) \(at(5, 5)) \(at(25, 55))")
        }
    }
    print("  0, 90, 180, 270 degrees, with and without a mirror of ARKit's own: upright and mirrored")
}

print("\nANGLES: a head turned in space, seen in a mirror")
do {
    var worst = 0.0
    for roll in stride(from: -0.6, through: 0.6, by: 0.3) { for yaw in stride(from: -0.9, through: 0.9, by: 0.3) { for pitch in stride(from: -0.6, through: 0.6, by: 0.3) {
        // the mirrored picture: x right, y down, n towards the one who looks. Nose first to the right, then down, then lean clockwise
        let n = SIMD3(sin(yaw) * cos(pitch), sin(pitch), cos(yaw) * cos(pitch))
        let flat = simd_normalize(SIMD3(cos(yaw), 0, -sin(yaw))) // the line of the eyes, to the right
        let up = -simd_cross(n, flat) * (simd_dot(simd_cross(n, flat), SIMD3(0, 1, 0)) > 0 ? 1 : -1)
        func p(_ v: SIMD3<Double>) -> CGPoint { CGPoint(x: 0.4 + 0.02 * v.x, y: 0.6 + 0.02 * v.y) }
        if roll == 0 { let t = faceTurn(o: p(.zero), x: p(-flat), y: p(up), z: p(n)); worst = max(worst, abs(t.roll), abs(t.yaw - yaw), abs(t.pitch - pitch), abs(t.scale - 0.02) * 10) }
        if yaw == 0, pitch == 0 { let t = faceTurn(o: p(.zero), x: p(-SIMD3(cos(roll), sin(roll), 0)), y: p(SIMD3(sin(roll), -cos(roll), 0)), z: p(n)); worst = max(worst, abs(t.roll - roll)) }
    } } }
    print("  largest error \(String(format: "%.4f", worst)) rad"); check(worst < 0.001, "angles")
}

print("\nLIVE NUMBERS from points")
do {
    var h = FaceHabit(); let d = draw(Kid()).marks
    func now(_ m: FaceMarks) -> FaceNow { var c = h; return faceNow(m, w: 640, h: 900, habit: &c, dt: 1.0 / 24)! }
    for _ in 0..<60 { _ = faceNow(d, w: 640, h: 900, habit: &h, dt: 1.0 / 24) }
    let rest = now(d)
    print("  at rest " + rest.page.sorted { $0.key < $1.key }.map { "\($0.key) \($0.value)" }.joined(separator: ", "))
    check([rest.roll, rest.yaw, rest.pitch, rest.smile, rest.open, rest.pucker, rest.blinkL, rest.blinkR, rest.brow].allSatisfy { abs($0) < 0.12 }, "rest")
    func move(_ p: [CGPoint], _ f: (CGPoint) -> CGPoint) -> [CGPoint] { p.map(f) }
    var m = d; let c = m.eyeL.reduce(0) { $0 + $1.y } / 8
    m.eyeL = m.eyeL.map { CGPoint(x: $0.x, y: c + ($0.y - c) * 0.25) }; check(now(m).blinkL > 0.8 && now(m).blinkR < 0.1, "blink of the left eye of the picture")
    m = d; m.nose = m.nose.enumerated().map { CGPoint(x: $1.x + ($0 > 1 ? 25 : 0), y: $1.y) }; check(now(m).yaw > 0.3, "yaw to the right")
    m = d; m.nose = m.nose.enumerated().map { CGPoint(x: $1.x, y: $1.y + ($0 > 1 ? 18 : 0)) }; check(now(m).pitch > 0.2, "pitch down")
    m = d; m.browL = m.browL.map { CGPoint(x: $0.x, y: $0.y - 12) }; m.browR = m.browR.map { CGPoint(x: $0.x, y: $0.y - 12) }; check(now(m).brow > 0.5, "brow up")
    m = d; m.inner = m.inner.map { CGPoint(x: $0.x, y: $0.y > d.inner[0].y ? $0.y + 50 : $0.y) }; check(now(m).open > 0.6, "mouth open")
    m = d; m.lips = m.lips.map { CGPoint(x: 320 + ($0.x - 320) * 1.25, y: $0.y - abs($0.x - 320) * 0.15) }; check(now(m).smile > 0.6 && now(m).pucker == 0, "smile")
    m = d; m.lips = m.lips.map { CGPoint(x: 320 + ($0.x - 320) * 0.65, y: $0.y) }; check(now(m).pucker > 0.5 && now(m).smile == 0, "pucker")
    var k = Kid(); k.roll = 0.3; check(abs(now(draw(k).marks).roll - 0.3) < 0.01, "roll clockwise")
    // a jump has to arrive quickly
    var calm = FaceCalm(), a = FaceNow(), n = 0; a.open = 0; _ = calm.calm(a, dt: 1.0 / 24); a.open = 1
    while calm.calm(a, dt: 1.0 / 24).open < 0.8 { n += 1 }; print("  a mouth that opens at once is 80 % open after \(n + 1) pictures"); check(n < 3, "smoothing too slow")
}

print("\nVISION finds the points itself (drawn faces, softened; the mask is still the drawn one). Not a proof for real faces")
print("tone      points off   skin   hair   iris   bald  len   curl  glasses without/with  eyeRatio  faceRatio  at rest: yaw pitch smile open blink")
do {
    var found = 0, ratio: [Double] = [], shape: [Double] = [], masks = 0
    for t in tones {
        var k = Kid(); k.skin = t; k.hair = "#15110f"; k.style = .chin
        let d = soften(draw(k)), b = buffer(d.pix)
        guard let m = FaceVision.marks(b), let a = FaceAxes(m), let o = faceLook(d.pix, person: d.person, marks: m) else { print(pad(t, 10) + "no face"); continue }
        found += 1
        let w = FaceAxes(d.marks)!, off = (hypot(a.eyeL.x - w.eyeL.x, a.eyeL.y - w.eyeL.y) + hypot(a.eyeR.x - w.eyeR.x, a.eyeR.y - w.eyeR.y)) / 2 / w.eyes
        k.glasses = true; let g = soften(draw(k)), gm = FaceVision.marks(buffer(g.pix)), go = gm.flatMap { faceLook(g.pix, person: g.person, marks: $0) }
        var h = FaceHabit(); let n = faceNow(m, w: 640, h: 900, habit: &h, dt: 1.0 / 24)!
        ratio.append(o.eyeRatio); shape.append(o.faceRatio); if let q = FaceVision.person(b), q.filter({ $0 > 127 }).count > q.count / 20 { masks += 1 }
        let dSkin = deltaE(o.skin, linear(t)), dHair = o.hair.map { deltaE($0, linear(k.hair)) } ?? 99, dIris = o.iris.map { deltaE($0, linear(k.iris)) } ?? 99
        print(pad(t, 10) + pad(String(format: "%.1f %%", off * 100), 13) + f1(dSkin) + "  " + f1(dHair) + "  " + f1(dIris) + "   " + f2(o.bald) + "  " + f2(o.len) + "  " + f2(o.curl) + "  " + pad(f2(o.glasses) + " / " + (go.map { f2($0.glasses) } ?? "no face"), 23) + pad(f2(o.eyeRatio), 10) + pad(f2(o.faceRatio), 20) + [n.yaw, n.pitch, n.smile, n.open, max(n.blinkL, n.blinkR)].map(f2).joined(separator: "  "))
        check(dSkin < 5 && dHair < 9 && dIris < 15 && o.bald < 0.3 && o.len > 0.26 && o.len < 0.62, "with the points of Vision on \(t)")
    }
    print("  eyeRatio of the same eye: \(f2(ratio.min()!)) .. \(f2(ratio.max()!)), told to the page: \(f2(FaceVision.fair(ratio.min()!))) .. \(f2(FaceVision.fair(ratio.max()!)))"); check(FaceVision.fair(ratio.max()!) - FaceVision.fair(ratio.min()!) < 0.1, "the shape of the eyes follows the skin")
    print("  found \(found) of \(tones.count); Vision's own person mask answered for \(masks)")
    for o in [0.26, 0.31, 0.36, 0.41, 0.46, 0.55] { var k = Kid(); k.open = o; if let m = FaceVision.marks(buffer(soften(draw(k)).pix)), let l = faceLook(draw(k).pix, person: nil, marks: m) { print("  eye drawn \(f2(o)): eyeRatio \(f2(l.eyeRatio))") } else { print("  eye drawn \(f2(o)): no face") } }
}

if CommandLine.arguments.count > 1 {
    let dir = URL(filePath: CommandLine.arguments[1]); try? FileManager.default.createDirectory(at: dir, withIntermediateDirectories: true)
    for (i, s) in Hair.allCases.enumerated() { var k = Kid(); k.style = s; k.skin = tones[(i * 3 + 3) % 10]; k.glasses = i % 3 == 2; k.hair = hairs[names[i % 5]]!; let d = soften(draw(k)); save(d.image, dir.appending(path: "\(i)-\(s.rawValue).png"))
        try! JSONEncoder().encode(d.marks.moved { CGPoint(x: $0.x / Double(Kid.w), y: $0.y / Double(Kid.h)) }).write(to: dir.appending(path: "\(i)-\(s.rawValue).json")) }
}
print(bad == 0 ? "\nALL GOOD" : "\n\(bad) FAULTS"); exit(bad == 0 ? 0 : 1)
