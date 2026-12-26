import CoreGraphics
import Foundation

/// A drawn grown-up or child with known sizes in millimetres, drawn softer and richer than `Kid`: what is true about it is what the measuring has to find.
struct Person {
    var child = false
    /// deviations from the average of the age, in standard deviations, for the names of FaceNorm
    var z: [String: Double] = [:]
    var skin = "#d7bd96", hair = "#3b2417", iris = "#5a3a22", browC = "#2a1a12", beardC = "#2a1a12", wall = "#b9b6ae", shirt = "#3f6f9f"
    var open = 0.36, tilt = 5.0, lips = 0.26, browUp = 0.32, browThick = 0.118, browArch = 0.05
    var beard = 0 // as in the seam
    var hairLine = 0.5, fringe = false, part = 0, vol = 0.0, lenL = 0.0, lenR = 0.0, curls = false, bald = false, ears = 1.14
    var frame = "" // round, square, large
    var yaw = 0.0, roll = 0.0, scale = 2.1
    /// the light: colour, strength, darker on the right by `side`, a bright window behind, noise, and how bright the lit white of the eye is (part of the light)
    var light = RGB(1, 1, 1), power = 1.0, side = 0.0, window = false, noise = 0.01, white = 0.3, yellow = 0.0
    static let w = 640, h = 900

    func mm(_ k: String) -> Double { let n = FaceNorm.all[k]!; return (child ? n.child : n.adult) * exp((z[k] ?? 0) * n.spread) }
    var ipd: Double { mm("gap") + mm("eye") } // the eyes are drawn from gap and length
    /// true sizes as logarithms against the adult average
    var sizes: [String: Double] { FaceNorm.all.keys.filter { $0 != "out" }.reduce(into: [:]) { $0[$1] = log(($1 == "ipd" ? ipd : mm($1)) / FaceNorm.all[$1]!.adult) } }
}

func draw(_ k: Person, seed: UInt64 = 7) -> Drawn {
    let W = Person.w, H = Person.h, space = CGColorSpace(name: CGColorSpace.sRGB)!, S = k.scale
    var dice = Dice(s: seed)
    func rnd(_ a: Double, _ b: Double) -> Double { Double.random(in: a...b, using: &dice) }
    let place = CGAffineTransform(translationX: 320, y: 400).rotated(by: k.roll).scaledBy(x: S, y: S) // in millimetres, from the middle between the eyes, y down
    func board() -> CGContext {
        let g = CGContext(data: nil, width: W, height: H, bitsPerComponent: 8, bytesPerRow: W * 4, space: space, bitmapInfo: CGImageAlphaInfo.noneSkipLast.rawValue)!
        g.translateBy(x: 0, y: Double(H)); g.scaleBy(x: 1, y: -1); return g
    }
    func col(_ c: RGB, _ m: Double = 1, _ alpha: Double = 1) -> CGColor { let l = c * m; return CGColor(colorSpace: space, components: [coded(l.x), coded(l.y), coded(l.z), alpha])! }
    func ink(_ c: String, _ m: Double = 1, _ alpha: Double = 1) -> CGColor { col(linear(c), m, alpha) }
    let c = board(), m = board()
    func both(_ v: CGColor, _ f: (CGContext) -> Void) { c.setFillColor(v); f(c); m.setFillColor(CGColor(gray: 1, alpha: 1)); f(m) }
    func oval(_ x: Double, _ y: Double, _ rx: Double, _ ry: Double) -> CGRect { CGRect(x: x - rx, y: y - ry, width: 2 * rx, height: 2 * ry) }
    c.setFillColor(ink(k.wall)); c.fill(CGRect(x: 0, y: 0, width: W, height: H))
    for (x, y, w, h, v) in [(20, 60, 110, 160, "#7a8f6a"), (520, 40, 90, 220, "#8a5a3a"), (30, 420, 80, 120, "#e9e6df"), (560, 380, 70, 90, "#2f3640")] { c.setFillColor(ink(v)); c.fill(CGRect(x: x, y: y, width: w, height: h)) }
    if k.window { c.setFillColor(CGColor(gray: 1, alpha: 1)); c.fill(CGRect(x: 0, y: 0, width: W, height: 640)) }
    c.concatenate(place); m.concatenate(place)

    let half = k.mm("face") / 2, long = k.mm("long"), E = k.ipd, base = k.mm("noseLong"), mouthY = base + (long - base) * 0.33, brow = -k.browUp * E, high = long - brow
    // the outline: width at the eyes, the mouth and above the chin
    let chinY = long - 0.3 * (long - mouthY), jw = k.mm("jaw") / 2, cw = k.mm("chin") / 2
    let side: [(Double, Double)] = [(half * 0.985, brow), (half, 0.02 * long), (half * 0.985, base * 0.6), (jw, mouthY), (cw, chinY), (cw * 0.55, long - 0.075 * (long - mouthY)), (0, long)]
    func along(_ n: Int) -> [CGPoint] { // from the brow at the left of the picture round the chin to the right, a curve through the points
        let q = side.map { CGPoint(x: -$0.0, y: $0.1) } + side.dropLast().reversed().map { CGPoint(x: $0.0, y: $0.1) }
        var o: [CGPoint] = []
        for i in 0..<q.count - 1 { let a = q[max(i - 1, 0)], b = q[i], d = q[i + 1], e = q[min(i + 2, q.count - 1)]
            for j in 0..<n { let t = Double(j) / Double(n), t2 = t * t, t3 = t2 * t
                func f(_ g: (CGPoint) -> CGFloat) -> Double { 0.5 * (2 * Double(g(b)) + Double(g(d) - g(a)) * t + Double(2 * g(a) - 5 * g(b) + 4 * g(d) - g(e)) * t2 + Double(3 * g(b) - g(a) - 3 * g(d) + g(e)) * t3) }
                o.append(CGPoint(x: f(\.x), y: f(\.y))) } }
        return o + [q.last!]
    }
    let edge = along(6), face = CGMutablePath(), topSkull = brow - 0.78 * high
    face.addLines(between: edge); face.addCurve(to: edge[0], control1: CGPoint(x: half * 1.08, y: topSkull - 0.02 * high), control2: CGPoint(x: -half * 1.08, y: topSkull - 0.02 * high)); face.closeSubpath()
    func strands(_ clip: CGPath, _ colour: String, _ box: CGRect, _ n: Int, rings: Bool = false, length: Double = 22, width: Double = 0.8, alpha: Double = 1) {
        c.saveGState(); c.addPath(clip); c.clip()
        for _ in 0..<n { let x = rnd(box.minX, box.maxX), y = rnd(box.minY, box.maxY)
            c.setStrokeColor(ink(colour, exp(rnd(-0.55, 0.45)), alpha)); c.setLineWidth(rnd(width * 0.6, width * 1.5))
            if rings { c.strokeEllipse(in: oval(x, y, rnd(2, 4.5), rnd(2, 4.5))) } else { c.move(to: CGPoint(x: x, y: y)); c.addLine(to: CGPoint(x: x + rnd(-1, 1), y: y + length)); c.strokePath() } }
        c.restoreGState()
    }
    // hair behind the head
    let puff = (k.vol + 0.9) / 2.2, top = brow - (0.78 + 0.45 * puff) * high, wide = half * (1.05 + 0.5 * puff), hairArea = CGMutablePath()
    if !k.bald {
        hairArea.addEllipse(in: CGRect(x: -wide, y: top, width: 2 * wide, height: (brow - 0.05 * high - top) * 2))
        for (s, l) in [(-1.0, k.lenL), (1.0, k.lenR)] where l > 0 { let deep = brow + high * (l < 0.5 ? 0.55 + 1.2 * l : 1.15 + 2.1 * (l - 0.5)); hairArea.addRect(CGRect(x: s < 0 ? -wide : 0, y: brow - 0.3 * high, width: wide, height: deep - brow + 0.3 * high)) }
        both(ink(k.hair)) { $0.addPath(hairArea); $0.fillPath() }
        strands(hairArea, k.hair, hairArea.boundingBox, k.curls ? 5200 : 3200, rings: k.curls)
    }
    both(ink(k.skin, 0.5)) { $0.fill(CGRect(x: -half * 0.55, y: 0.6 * long, width: half * 1.1, height: long)) } // the neck in the shadow of the chin
    both(ink(k.shirt)) { $0.fillEllipse(in: oval(0, long * 2.5, half * 2.3, long * 1.1)) }
    if max(k.lenL, k.lenR) > 0.6 { for (s, l) in [(-1.0, k.lenL), (1.0, k.lenR)] where l > 0.6 { let p = CGPath(rect: CGRect(x: s > 0 ? half * 0.85 : -wide, y: 0.5 * long, width: wide - half * 0.85, height: brow + high * (1.15 + 2.1 * (l - 0.5)) - 0.5 * long), transform: nil); both(ink(k.hair)) { $0.addPath(p); $0.fillPath() }; strands(p, k.hair, p.boundingBox, 900, rings: k.curls) } }
    if k.lenL < 0.2, k.lenR < 0.2, k.vol < 0.2 { both(ink(k.skin, 0.88)) { g in for s in [-1.0, 1.0] { g.fillEllipse(in: oval(s * half * (k.ears - 0.11), base * 0.35, half * 0.11, high * 0.17)) } } }
    both(ink(k.skin)) { $0.addPath(face); $0.fillPath() }
    // the form of the head: soft shade towards the edge, beside the nose, under brows and lip, blush
    c.saveGState(); c.addPath(face); c.clip()
    func blob(_ x: Double, _ y: Double, _ rx: Double, _ ry: Double, _ a: CGColor) { for i in 0..<10 { let t = 1 - Double(i) / 10; c.setFillColor(a.copy(alpha: a.alpha / 10)!); c.fillEllipse(in: oval(x, y, rx * t, ry * t)) } }
    for i in 0..<16 { let t = Double(i) / 16; c.setStrokeColor(CGColor(gray: 0, alpha: 0.07 * (1 - t))); c.setLineWidth(14 * (1 - t)); c.addPath(face); c.strokePath() }
    for s in [-1.0, 1.0] { blob(s * half * 0.55, base, half * 0.35, half * 0.3, CGColor(srgbRed: 0.8, green: 0.3, blue: 0.25, alpha: 0.12)); blob(s * E / 2, 0, E * 0.32, E * 0.2, CGColor(gray: 0, alpha: 0.22)); blob(s * k.mm("nose") * 0.42, base * 0.55, 4, base * 0.45, CGColor(gray: 0, alpha: 0.16)) }
    blob(0, mouthY + 0.2 * (long - mouthY) + k.lips * k.mm("mouth") * 0.5, k.mm("mouth") * 0.3, 4, CGColor(gray: 0, alpha: 0.2))
    c.restoreGState()

    // hair over the forehead: its line, a parting, a fringe
    let line = brow - k.hairLine * high
    if !k.bald {
        let p = CGMutablePath(), n = 24
        p.move(to: CGPoint(x: -half * 1.03, y: brow + 0.02 * high))
        for i in 0...n { let u = -1 + 2 * Double(i) / Double(n)
            var y = line + (brow - line) * pow(abs(u), 5)
            if k.part != 0 { let a = Double(k.part) * 0.35; y = line - 0.05 * high + min(abs(u - a) * 0.28, 0.42) * high * (abs(u - a) < 0.02 ? 0 : 1) }
            if k.fringe { y = brow - 0.1 * high }
            p.addLine(to: CGPoint(x: u * half * 1.03, y: min(y, brow + 0.02 * high))) }
        p.addLine(to: CGPoint(x: half * 1.03, y: brow + 0.02 * high)); p.addLine(to: CGPoint(x: wide * 0.9, y: brow - 0.3 * high)); p.addLine(to: CGPoint(x: half * 0.7, y: top + 0.1 * high)); p.addLine(to: CGPoint(x: -half * 0.7, y: top + 0.1 * high)); p.addLine(to: CGPoint(x: -wide * 0.9, y: brow - 0.3 * high)); p.closeSubpath()
        c.setFillColor(ink(k.hair)); c.addPath(p); c.fillPath(); strands(p, k.hair, p.boundingBox, k.curls ? 2600 : 1600, rings: k.curls)
    }
    // eyes
    let ew = k.mm("eye") / 2, eh = ew * k.open
    func lens(_ s: Double, _ n: Int, _ grow: Double = 1) -> [CGPoint] { (0..<n).map { let a = Double($0) / Double(n) * 2 * .pi, x = -ew * cos(a) * grow, y = -eh * sin(a) * grow, r = s * -k.tilt * .pi / 180; return CGPoint(x: s * E / 2 + x * cos(r) - y * sin(r), y: x * sin(r) + y * cos(r)) } }
    for s in [-1.0, 1.0] {
        let eye = CGMutablePath(); eye.addLines(between: lens(s, 40)); eye.closeSubpath()
        c.setStrokeColor(ink(k.skin, 0.3)); c.setLineWidth(1.6); c.addPath(eye); c.strokePath()
        c.saveGState(); c.addPath(eye); c.clip()
        let x = s * E / 2
        c.setFillColor(col(RGB(1.252 * exp(k.yellow), 0.951, 0.75 * exp(-k.yellow)) * k.white)); c.fill(oval(x, 0, ew * 1.2, ew)) // L* 47 a* 4 b* 9 made brighter
        c.setFillColor(CGColor(gray: 0, alpha: 0.4)); c.fill(CGRect(x: x - ew * 1.2, y: -eh * 1.2, width: ew * 2.4, height: eh * 0.6)) // shadow of the lid
        c.setFillColor(ink(k.iris)); c.fillEllipse(in: oval(x, 0, 5.9, 5.9)); c.setFillColor(ink("#080808")); c.fillEllipse(in: oval(x, 0, 2.2, 2.2)); c.setFillColor(ink("#ffffff")); c.fillEllipse(in: oval(x - 1.8, -1.8, 0.9, 0.9))
        c.restoreGState()
        // brow
        let bt = k.browThick * E, bw = ew * 1.35, p = CGMutablePath(), dy = { (u: Double) in -k.browUp * E - k.browArch * E * (1.5 * (1 - pow((u - 0.25) / 1.05, 2)) - 0.75) }
        let us = stride(from: -1.0, through: 1.0, by: 0.1).map { $0 }
        p.addLines(between: us.map { CGPoint(x: x + s * $0 * bw, y: dy($0) - bt / 2) } + us.reversed().map { CGPoint(x: x + s * $0 * bw, y: dy($0) + bt / 2) }); p.closeSubpath()
        c.setFillColor(ink(k.browC)); c.addPath(p); c.fillPath(); strands(p, k.browC, p.boundingBox, 60, length: 3, width: 0.5)
    }
    // nose and mouth
    let nw = k.mm("nose") / 2, mw = k.mm("mouth") / 2, lh = k.lips * mw
    c.setFillColor(ink(k.skin, 0.62)); for s in [-1.0, 1.0] { c.fillEllipse(in: oval(s * nw * 0.42, base - 2, nw * 0.24, 1.8)) }
    c.setStrokeColor(ink(k.skin, 0.62)); c.setLineWidth(1.2); for s in [-1.0, 1.0] { c.addArc(center: CGPoint(x: s * (nw - 4.5), y: base - 5), radius: 4.5, startAngle: s > 0 ? -1 : .pi + 1, endAngle: s > 0 ? 1.3 : .pi - 1.3, clockwise: s < 0); c.strokePath() }
    // beard, before the lips
    func zone(_ p: CGPath, _ n: Int) {
        c.saveGState(); c.addPath(face); c.clip()
        if k.beard == 1 { strands(p, k.beardC, p.boundingBox, n * 5, length: 0.9, width: 0.45, alpha: 0.5) } else { c.setFillColor(ink(k.beardC, 1, 0.8)); c.addPath(p); c.fillPath(); strands(p, k.beardC, p.boundingBox, n, length: 6, width: 0.6) }
        c.restoreGState()
    }
    if k.beard > 0 {
        if k.beard != 3 || k.z.isEmpty { zone(CGPath(rect: CGRect(x: -mw * 1.1, y: base + 2, width: 2.2 * mw, height: mouthY - lh * 0.8 - base - 2), transform: nil), 260) }
        if k.beard != 2 { zone(CGPath(rect: CGRect(x: -mw * 0.8, y: mouthY + lh, width: 1.6 * mw, height: long - mouthY), transform: nil), 420) }
        if k.beard == 1 || k.beard > 3 { let p = CGMutablePath(); for s in [-1.0, 1.0] { p.addLines(between: [CGPoint(x: s * half * 1.1, y: base * 0.7), CGPoint(x: s * half * 0.86, y: base * 0.8), CGPoint(x: s * mw * 1.15, y: mouthY - 5), CGPoint(x: s * mw * 0.7, y: mouthY + lh), CGPoint(x: s * mw * 0.7, y: long * 1.1), CGPoint(x: s * half * 1.1, y: long * 1.1)]); p.closeSubpath() }; zone(p, 1500) }
        if k.beard == 5 { let p = CGPath(ellipseIn: oval(0, long * 0.98, cw * 1.1, long * 0.42), transform: nil), q = CGMutablePath(); q.addRect(CGRect(x: -80, y: long * 0.95, width: 160, height: 90)); c.saveGState(); c.addPath(q); c.clip(); both(ink(k.beardC)) { $0.addPath(p); $0.fillPath() }; strands(p, k.beardC, p.boundingBox, 1500, length: 8); c.restoreGState() }
    }
    c.setFillColor(col(linear(k.skin) * RGB(0.72, 0.42, 0.45))); c.fillEllipse(in: oval(0, mouthY, mw, lh))
    c.setStrokeColor(ink(k.skin, 0.2)); c.setLineWidth(0.8); c.move(to: CGPoint(x: -mw, y: mouthY)); c.addLine(to: CGPoint(x: mw, y: mouthY)); c.strokePath()
    if !k.frame.isEmpty {
        let r = k.frame == "large" ? 0.52 * E : 0.39 * E, p = CGMutablePath(), e = k.frame == "square" ? 0.4 : 1.0
        for s in [-1.0, 1.0] { p.addLines(between: (0...60).map { let a = Double($0) / 60 * 2 * .pi; func q(_ v: Double) -> Double { v < 0 ? -pow(-v, e) : pow(v, e) }; return CGPoint(x: s * E / 2 + min(q(cos(a)) * r, s < 0 ? E / 2 - 2 : 99) , y: 1 + q(sin(a)) * r * 0.86) }) }
        p.move(to: CGPoint(x: -5, y: 0)); p.addLine(to: CGPoint(x: 5, y: 0))
        c.setStrokeColor(ink(linear(k.skin).y < 0.08 ? "#b8b2a4" : "#22201f")); c.setLineWidth(2.6); c.addPath(p); c.strokePath()
    }

    // the turn: a round head, each point goes round its axis; then the light and the camera
    let from = c.data!.assumingMemoryBound(to: UInt8.self), mask = m.data!.assumingMemoryBound(to: UInt8.self), R = half * 1.25 * S
    func turned(_ x: Double) -> Double { let u = (x - 320) / R; return abs(u) >= 1 ? x : 320 + R * (sin(asin(u) + k.yaw) - sin(k.yaw)) }
    func back(_ x: Double) -> Double { let u = (x - 320) / R + sin(k.yaw); return abs(u) >= 1 ? x : 320 + R * sin(asin(u) - k.yaw) }
    var out = [UInt8](repeating: 255, count: W * H * 4), person = [UInt8](repeating: 0, count: W * H)
    for y in 0..<H { for x in 0..<W {
        let sx = min(max(Int((k.yaw == 0 ? Double(x) : back(Double(x))).rounded()), 0), W - 1), i = (y * W + sx) * 4, o = (y * W + x) * 4
        let own = mask[i] > 127, fall = k.power * (own ? 1 - k.side * min(max((Double(x) - 220) / 200, 0), 1) : k.window ? 6 / max(k.power, 0.05) : 1)
        person[y * W + x] = mask[i]
        for j in 0..<3 { out[o + j] = UInt8(min(max(coded(FacePix.line[Int(from[i + j])] * k.light[j] * fall) + k.noise * (rnd(-1, 1) + rnd(-1, 1)), 0), 1) * 255) }
    } }
    func put(_ p: [CGPoint]) -> [CGPoint] { p.map { let q = $0.applying(place); return CGPoint(x: turned(Double(q.x)), y: Double(q.y)) } }
    // the tip of the nose stands out, so it moves more than the skin beside it
    let tipX = sin(k.yaw) * 0.45 * E, nose = [CGPoint(x: 0, y: 0), CGPoint(x: tipX, y: base * 0.75), CGPoint(x: -nw + tipX * 0.6, y: base - 4), CGPoint(x: tipX, y: base), CGPoint(x: nw + tipX * 0.6, y: base - 4)]
    func ring(_ rx: Double, _ ry: Double, _ n: Int) -> [CGPoint] { (0..<n).map { let a = Double($0) / Double(n) * 2 * .pi; return CGPoint(x: -rx * cos(a), y: mouthY - ry * sin(a)) } }
    func browLine(_ s: Double) -> [CGPoint] { [-0.9, -0.4, 0.1, 0.6, 0.95].map { CGPoint(x: s * E / 2 + s * $0 * ew * 1.35, y: brow) } }
    let marks = FaceMarks(jaw: put(edge), eyeL: put(lens(-1, 12)), eyeR: put(lens(1, 12)), browL: put(browLine(-1)), browR: put(browLine(1)), nose: put(nose), lips: put(ring(mw, lh, 16)), inner: put(ring(mw * 0.8, 0.3, 8)),
                          pupilL: put([CGPoint(x: -E / 2, y: 0)])[0], pupilR: put([CGPoint(x: E / 2, y: 0)])[0])
    let image = CGImage(width: W, height: H, bitsPerComponent: 8, bitsPerPixel: 32, bytesPerRow: W * 4, space: space, bitmapInfo: CGBitmapInfo(rawValue: CGImageAlphaInfo.noneSkipLast.rawValue), provider: CGDataProvider(data: Data(out) as CFData)!, decode: nil, shouldInterpolate: false, intent: .defaultIntent)!
    return Drawn(pix: FacePix(w: W, h: H, p: out), person: person, marks: marks, image: image)
}
