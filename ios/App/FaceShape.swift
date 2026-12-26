import CoreGraphics
import Foundation
import simd

// What makes a person recognisable, in numbers: how far each part of the face is from the average, brows, beard, the outline of the hair, the frame of
// the glasses. Pictures, points and a mesh in, a few coarse numbers out, nothing is kept. No camera here either: ios/face-test runs it on the Mac.

private func clamp(_ v: Double, _ a: Double = 0, _ b: Double = 1) -> Double { v.isFinite ? min(max(v, a), b) : a }
private func ramp(_ v: Double, _ a: Double, _ b: Double) -> Double { let t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t) }
private func median(_ v: [Double]) -> Double { if v.isEmpty { return 0 }; let s = v.sorted(), n = s.count; return n % 2 == 1 ? s[n / 2] : (s[n / 2 - 1] + s[n / 2]) / 2 }
private func luma(_ c: RGB) -> Double { 0.2126 * c.x + 0.7152 * c.y + 0.0722 * c.z }
private func dark(_ c: RGB) -> Double { log(luma(c) + 0.004) }

// MARK: - The average face

/// Sizes in millimetres. Adults: Zhuang, Landsittel, Benson, Roberge, Shaffer 2010 (Ann Occup Hyg 54:391, 3997 people), women and men and the four groups of
/// that study weighted equally, so that no people is "the average"; eyes: Vasanthakumar, Kumar, Rao 2013 (Oman Med J 28:26, 200 adults). Children: Goto et al. 2021 (Appl Sci 11:6843, 302
/// children), the group of six years, the middle of 3 to 10; length of their eyes: "24 mm at 2, 27 mm at 14 years" from a table of normal values.
/// The spread is the standard deviation divided by the mean, from the children's table, which has it for every size; for the nose the difference between the groups
/// of adults is added. Not published there and only estimated here: jaw and chin of children (as wide against the face as in adults) and the spreads of jaw and chin.
enum FaceNorm {
    static let all: [String: (adult: Double, child: Double, spread: Double)] = [
        "face": (140.9, 109.7, 0.057), "long": (117, 96.2, 0.048), "jaw": (117.6, 91.6, 0.065), "chin": (62, 48.3, 0.08), "gap": (33.8, 32.5, 0.074), "eye": (30.5, 25, 0.06),
        "ipd": (63.8, 56, 0.052), "nose": (36.3, 28.7, 0.095), "noseLong": (49.2, 37.6, 0.066), "mouth": (48.9, 39.2, 0.084),
        "out": (19.3, 15, 0.09), // how far the nose stands out
    ]
    // `d` = how the sizes of somebody differ from the adult average, as logarithms and up to one common factor: the size itself does not count, a near child is no big one.
    // Out come standard deviations from the average of the age. Which average, that is guessed from the proportions alone (the eyes of children are further apart
    // against the width of the face, their noses shorter); the page is told only child, in between or grown-up, for the size of the doll's nose.
    private static func young(_ k: String) -> Double { log(all[k]!.child / all[k]!.adult) }
    /// 0..1, only to pick the average and to doubt a shadow on a child's lip
    static func child(_ d: [String: Double]) -> Double {
        var say = 0.0
        for (p, q, spread) in [("ipd", "face", 0.062), ("noseLong", "long", 0.06), ("mouth", "ipd", 0.095)] {
            guard let a = d[p], let b = d[q] else { continue }
            let child = young(p) - young(q)
            say += (a - b - child / 2) * child / (spread * spread)
        }
        return 1 / (1 + exp(-say))
    }
    static func apart(_ d: [String: Double], child: Double) -> [String: Double] {
        var size = 0.0, n = 0.0
        for (k, w) in [("face", 0.3), ("long", 0.3), ("ipd", 0.4)] { if let v = d[k] { size += w * (v - child * young(k)); n += w } }
        guard n > 0.5 else { return [:] }
        size /= n
        return d.reduce(into: [:]) { o, e in if let m = all[e.key], e.value.isFinite { o[e.key] = clamp((e.value - child * young(e.key) - size) / m.spread, -4, 4) } }
    }
    /// Vision puts its points a little beside the places the tables mean: half of what it told about an average drawn face (ios/face-test, FAIR). Only half, because
    /// a drawing is no face; with real faces this is not checked.
    static let vision = ["nose": -1.05, "eye": -0.7, "gap": 0.6, "long": -0.4, "noseLong": 0.3, "chin": 0.3]
    /// the names of the seam (docs/design/level-up.md, E)
    static let names = ["face": "wide", "long": "long", "jaw": "jaw", "chin": "chin", "gap": "eyeGap", "eye": "eyeBig", "nose": "noseWide", "noseLong": "noseLong", "mouth": "mouthWide"]
}

// MARK: - The face as a mesh (ARKit)

/// Finds its places in a mesh of a face by its form, not by numbers of points somebody wrote down: the holes are eyes and mouth (ARKit leaves them open), the
/// rest follows from them. x to the person's left, y up, z out of the face, in metres. The places are looked for once, in the average face, and stay the same points:
/// the mesh of ARKit always has the same ones.
struct FaceMesh {
    typealias P = SIMD3<Float>
    private var ends: [(Int, Int)] = [], eyes: [[Int]] = [], mouth: [Int] = [], rim: [Int] = [], bridge: [Int] = [], chin = 0, root = 0, base = 0, tip = 0, wide = (0, 0), jaw = (0, 0), low = (0, 0), wings = (0, 0), cheeks = (0, 0)

    init?(_ v: [P], _ t: [Int]) {
        guard v.count > 100, t.count > 300, t.count % 3 == 0, t.allSatisfy({ $0 >= 0 && $0 < v.count }) else { return nil }
        // an edge of only one triangle belongs to a border
        var edges: [Int: (Int, Int, Int)] = [:]
        for i in stride(from: 0, to: t.count, by: 3) { for (a, b) in [(t[i], t[i + 1]), (t[i + 1], t[i + 2]), (t[i + 2], t[i])] { let k = min(a, b) * v.count + max(a, b); edges[k] = (a, b, (edges[k]?.2 ?? 0) + 1) } }
        var near: [Int: [Int]] = [:]
        for (a, b, n) in edges.values where n == 1 { near[a, default: []].append(b); near[b, default: []].append(a) }
        var loops: [[Int]] = [], seen = Set<Int>()
        for s in near.keys.sorted() where !seen.contains(s) {
            var l: [Int] = [], open = [s]
            while let p = open.popLast() { if seen.insert(p).inserted { l.append(p); open += near[p]! } }
            loops.append(l)
        }
        func span(_ l: [Int]) -> Float { l.map { v[$0].x }.max()! - l.map { v[$0].x }.min()! }
        func middle(_ l: [Int]) -> P { l.reduce(P()) { $0 + v[$1] } / Float(l.count) }
        guard loops.count >= 4 else { return nil }
        loops.sort { span($0) > span($1) }
        rim = loops[0]
        let holes = loops[1...].filter { $0.count >= 6 && span($0) > 0.012 }
        guard let m = holes.min(by: { middle($0).y < middle($1).y }), abs(middle(m).x) < 0.01 else { return nil }
        let e = holes.filter { middle($0).y > middle(m).y + 0.03 && abs(middle($0).x) > 0.015 }.sorted { middle($0).x < middle($1).x }
        guard e.count == 2, middle(e[0]).x < 0, middle(e[1]).x > 0 else { return nil }
        eyes = e; mouth = m
        ends = [e[0], e[1], m].map { l in (l.min { v[$0].x < v[$1].x }!, l.max { v[$0].x < v[$1].x }!) }
        let eyeY = (middle(e[0]).y + middle(e[1]).y) / 2, mouthY = middle(m).y
        // the line down the middle
        let line = v.indices.filter { abs(v[$0].x) < 0.003 }
        func best(_ from: Float, _ to: Float, _ f: (P) -> Float) -> Int? { line.filter { v[$0].y >= from && v[$0].y <= to }.max { f(v[$0]) < f(v[$1]) } }
        guard let c = rim.min(by: { v[$0].y + abs(v[$0].x) * 0.3 < v[$1].y + abs(v[$1].x) * 0.3 }), let r = best(eyeY - 0.006, eyeY + 0.012, { -$0.z }),
              let n = best(mouthY + 0.008, eyeY - 0.01, { $0.z }), let b = best(mouthY + 0.004, v[n].y - 0.004, { -$0.z }) else { return nil }
        chin = c; root = r; base = b; tip = n
        let up = v[r].y - v[n].y
        bridge = line.filter { v[$0].y < v[r].y - 0.2 * up && v[$0].y > v[n].y + 0.25 * up }
        func pair(_ i: Int) -> (Int, Int) { let q = P(-v[i].x, v[i].y, v[i].z); return (i, v.indices.min { simd_distance(v[$0], q) < simd_distance(v[$1], q) }!) }
        func widest(_ y: Float, _ by: Float) -> (Int, Int)? { v.indices.filter { abs(v[$0].y - y) < by }.max { v[$0].x < v[$1].x }.map(pair) }
        let chinY = v[c].y
        guard let w = widest((eyeY + v[b].y) / 2, (eyeY - v[b].y) / 2), let j = widest(mouthY, 0.005), let l = widest(chinY + 0.3 * (mouthY - chinY), 0.005) else { return nil }
        wide = w; jaw = j; low = l
        // the wing of the nose: where the way outwards falls back most steeply
        let part = edges.values.map { v[$0.0].x < v[$0.1].x ? ($0.0, $0.1) : ($0.1, $0.0) }.filter {
            let p = v[$0.0], q = v[$0.1]; return p.x > 0.007 && q.x < 0.032 && min(p.y, q.y) > v[b].y - 0.002 && max(p.y, q.y) < v[n].y + 0.004 && q.x - p.x > abs(q.y - p.y) }
        guard let wing = part.max(by: { (v[$0.0].z - v[$0.1].z) / (v[$0.1].x - v[$0.0].x) < (v[$1.0].z - v[$1.1].z) / (v[$1.1].x - v[$1.0].x) }) else { return nil }
        wings = pair(wing.0)
        let ck = P(v[w.0].x * 0.62, (v[b].y + mouthY) / 2, 0)
        cheeks = pair(v.indices.min { hypot(v[$0].x - ck.x, v[$0].y - ck.y) < hypot(v[$1].x - ck.x, v[$1].y - ck.y) }!)
    }

    /// The sizes in metres, the eyes also as they are open (part of their length) and tilted (radians, the outer corner higher = more).
    func sizes(_ v: [P]) -> [String: Double] {
        func d(_ p: (Int, Int)) -> Double { Double(simd_distance(v[p.0], v[p.1])) }
        func flat(_ p: (Int, Int)) -> Double { let q = v[p.0] - v[p.1]; return Double(hypot(q.x, q.y)) } // as from the front: how round the head is does not count
        let r = ends[0], l = ends[1] // the person's right eye has x < 0
        func open(_ e: [Int], _ c: (Int, Int)) -> Double { let a = v[c.0], b = v[c.1], n = simd_normalize(b - a), off = e.map { i -> Float in let q = v[i] - a; return (q - n * simd_dot(q, n)).y }; return Double(off.max()! - off.min()!) / d(c) }
        func tilt(_ inner: Int, _ outer: Int) -> Double { Double(atan2(v[outer].y - v[inner].y, abs(v[outer].x - v[inner].x))) }
        let cheek = (v[cheeks.0].z + v[cheeks.1].z) / 2 - (v[wide.0].z + v[wide.1].z) / 2
        func mid(_ e: (Int, Int)) -> P { (v[e.0] + v[e.1]) / 2 }
        return ["face": d(wide), "jaw": d(jaw), "chin": d(low), "long": d((root, chin)), "gap": d((r.1, l.0)), "eye": (flat(r) + flat(l)) / 2, "ipd": Double(simd_distance(mid(r), mid(l))),
                "nose": d(wings), "noseLong": d((root, base)), "mouth": flat(ends[2]), "open": (open(eyes[0], r) + open(eyes[1], l)) / 2, "tilt": (tilt(r.1, r.0) + tilt(l.0, l.1)) / 2, "cheek": Double(cheek),
                "out": Double(v[tip].z - (v[wings.0].z + v[wings.1].z) / 2), "tip": Double(atan2(v[tip].y - v[base].y, v[tip].z - v[base].z))]
    }
    /// The bridge of the nose from the side: how far each point stands out of the straight line from root to tip, and how far to the person's left, as parts of the length.
    private func ridge(_ v: [P]) -> [(out: Double, side: Double)] {
        let a = v[root], b = v[tip], len = simd_distance(a, b), n = (b - a) / len, front = simd_normalize(P(0, 0, 1) - n * n.z)
        return bridge.map { i in let q = v[i] - a, o = q - n * simd_dot(q, n); return (Double(simd_dot(o, front) / len), Double(o.x / len)) }
    }
    /// The same places as points in the picture, so that nothing has to be searched there again. `at` is the way from the mesh to the mirrored picture.
    /// Of the lips the mesh knows only the inner line, of the brows nothing: those are put where they usually are, `rough` says so.
    func marks(_ v: [P], _ at: (P) -> CGPoint) -> FaceMarks {
        let eyeY = eyes.flatMap { $0 }.map { v[$0].y }.reduce(0, +) / Float(eyes[0].count + eyes[1].count), m = mouth.map { v[$0] }, mc = m.reduce(P(), +) / Float(m.count)
        func loop(_ l: [P]) -> [P] { let c = l.reduce(P(), +) / Float(l.count); return l.sorted { atan2($0.y - c.y, $0.x - c.x) < atan2($1.y - c.y, $1.x - c.x) } }
        func brow(_ e: [Int]) -> [CGPoint] {
            let p = e.map { v[$0] }, c = p.reduce(P(), +) / Float(p.count), w = p.map(\.x).max()! - p.map(\.x).min()!
            return [-0.65, -0.3, 0, 0.3, 0.65].map { at(P(c.x + Float($0) * w, c.y + 0.02 - 0.003 * Float(abs($0)), c.z + 0.008)) }
        }
        let jaw = rim.map { v[$0] }.filter { $0.y < eyeY + 0.005 }.sorted { atan2($0.x, eyeY + 0.02 - $0.y) > atan2($1.x, eyeY + 0.02 - $1.y) } // its own left is at the left of a mirror
        let half = (m.map(\.x).max()! - m.map(\.x).min()!) / 2
        let lips = loop(m).map { q -> P in let k = max(0, 1 - pow((q.x - mc.x) / max(half, 0.001), 2)); return P(q.x, q.y + (q.y >= mc.y ? 0.007 : -0.009) * k.squareRoot(), q.z) }
        let nose = [root, tip, wings.0, base, wings.1].map { at(v[$0]) }
        return FaceMarks(jaw: jaw.map(at), eyeL: loop(eyes[1].map { v[$0] }).map(at), eyeR: loop(eyes[0].map { v[$0] }).map(at), browL: brow(eyes[1]), browR: brow(eyes[0]), nose: nose, lips: lips.map(at), inner: loop(m).map(at), rough: true)
    }
    /// One look at a face against the average face that makes the same expression: so a smile or an open mouth goes out by itself.
    func apart(_ face: [P], from usual: [P]) -> [String: Double] {
        let a = sizes(face), b = sizes(usual)
        var o: [String: Double] = [:]
        for k in FaceNorm.all.keys { if let p = a[k], let q = b[k], p > 0, q > 0 { o[k] = log(p / q) } }
        o["open"] = log(max(a["open"]!, 0.02) / max(b["open"]!, 0.02)); o["tilt"] = a["tilt"]! - b["tilt"]!
        o["cheek"] = a["cheek"]! / a["face"]! - b["cheek"]! / b["face"]!
        o["tip"] = a["tip"]! - b["tip"]!
        let p = ridge(face), q = ridge(usual)
        o["hump"] = zip(p, q).map { $0.out - $1.out }.max { abs($0) < abs($1) }; o["bend"] = zip(p, q).map { $0.side - $1.side }.max { abs($0) < abs($1) }
        // the whole nose aside: the tip against the middle of its foot
        let lean = Double((face[tip].x - face[base].x) - (usual[tip].x - usual[base].x)) / b["noseLong"]!
        if abs(lean) > abs(o["bend"] ?? 0) { o["bend"] = lean }
        return o
    }
}

extension FaceMesh {
    /// When the places cannot be found in a mesh: points from the middles of the eyes and the outline alone. Good enough for the colours, not for any size.
    static func plain(_ v: [P], left: P, right: P, _ at: (P) -> CGPoint) -> FaceMarks? {
        guard let low = v.map(\.y).min(), low < left.y - 0.03 else { return nil }
        let y0 = (left.y + right.y) / 2, front = v.map(\.z).max()!, mouth = y0 + 0.63 * (low - y0)
        func ring(_ x: Float, _ y: Float, _ z: Float, _ a: Float, _ b: Float) -> [CGPoint] { (0..<12).map { let t = Float($0) / 12 * 2 * .pi; return at(P(x + a * cos(t), y + b * sin(t), z)) } }
        var l: [P] = [], r: [P] = []
        for i in 0..<9 { let y = y0 + (low - y0) * Float(i) / 9, row = v.filter { abs($0.y - y) < 0.006 }; if let a = row.max(by: { $0.x < $1.x }), let b = row.min(by: { $0.x < $1.x }) { l.append(a); r.append(b) } }
        guard l.count > 4, let chin = v.min(by: { $0.y < $1.y }) else { return nil }
        let z = front - 0.03
        func brow(_ e: P) -> [CGPoint] { [-0.018, 0, 0.018].map { at(P(e.x + $0, y0 + 0.021, z)) } }
        return FaceMarks(jaw: (l + [chin] + r.reversed()).map(at), eyeL: ring(left.x, left.y, z, 0.014, 0.005), eyeR: ring(right.x, right.y, z, 0.014, 0.005), browL: brow(left), browR: brow(right),
                         nose: [at(P(0, y0, z)), at(P(0, y0 + 0.4 * (low - y0), front))], lips: ring(0, mouth, z, 0.024, 0.008), inner: [], pupilL: at(P(left.x, left.y, z)), pupilR: at(P(right.x, right.y, z)), rough: true)
    }
}

// MARK: - How bright the light on the face is

/// The brightness of a skin in a picture says little: the camera makes a dark room lighter and a face before a window darker. So the light on the face is estimated,
/// from what is about equally bright in everybody and everywhere, and the skin is judged against it. As logarithms, each guess with its likely error:
/// - the white of the eyes, under the same light as the skin. Its lit part is taken as 0.3 (the whole of it, shadow of the lids included, is L* 47 = 0.16, a* 4, b* 9 in
///   calibrated photographs, J Cosmet Sci 73:367, and L* 38 to 57 with age). The eyes of all peoples count the same here; a published comparison was not found.
/// - the camera itself, which aims at a usual brightness; hardly to be trusted with a bright window behind.
/// - the brightest places of the room, as something nearly white (0.8), if nothing is overexposed.
/// Not used: the colour of the skin (it does tell light from brown, but very dark skin can be as grey as light skin and would be made light),
/// ISO and exposure time (they tell how much light comes from the face, not how much falls on it), ARKit's light estimate (it is made from the same picture).
struct FaceLight {
    var power = 1.0
    /// the colour of the white of the eyes against what it is in white light: red against blue, and both against green
    var warm: Double?, tint: Double?
    /// false: it would be guessing
    var sure = false

    init(white: RGB?, room: Double, burnt: Double) {
        var sum = 0.0, all = 0.0
        func say(_ v: Double, _ e: Double) { sum += log(max(v, 1e-4)) / (e * e); all += 1 / (e * e) }
        let window = burnt > 0.04
        say(1, window ? 1.6 : 1.1)
        if !window, room > 0.01 { say(room / 0.8, 0.6) }
        sure = white != nil || (!window && abs(log(max(room, 1e-4) / 0.8)) < 0.5) // without the eyes only in usual light
        if let w = white {
            say(luma(w) / 0.3, 0.32)
            let r = log(max(w.x, 1e-4)), g = log(max(w.y, 1e-4)), b = log(max(w.z, 1e-4))
            warm = (r - b) / 2 - 0.256; tint = (r + b) / 2 - g - 0.02
        }
        power = exp(sum / all)
    }
    /// The white of both eyes: well inside the lids and beside the iris, of that the brighter part. Only the place decides: beside light skin the white is no
    /// brighter than the skin, so a test for "bright and grey" would lose just these eyes (it did: light skin in a dim room came out seven steps too dark).
    /// Each eye for itself, left and right of the picture: with light from a side they are not equally lit.
    static func white(_ pix: FacePix, _ m: FaceMarks, _ f: FaceAxes) -> [RGB?] {
        func mean(_ c: [RGB]) -> RGB? {
            guard c.count >= 10 else { return nil }
            let s = c.sorted { luma($0) < luma($1) }, a = s.count * 6 / 10, z = max(s.count * 95 / 100, a + 1)
            return s[a..<z].reduce(RGB(), +) / Double(z - a)
        }
        return [(m.eyeL, m.pupilL), (m.eyeR, m.pupilR)].map { e, p in
            var c: [RGB] = []
            let q = e.map(f.of), a0 = q.map(\.0).min()!, a1 = q.map(\.0).max()!, b0 = q.map(\.1).min()!, b1 = q.map(\.1).max()!
            guard b1 - b0 > 0.16 * (a1 - a0) else { return nil } // shut
            let iris = p.map(f.of) ?? ((a0 + a1) / 2, (b0 + b1) / 2)
            var b = b0
            while b <= b1 { var a = a0; while a <= a1 {
                let u = (a - (a0 + a1) / 2) / ((a1 - a0) / 2), v = (b - (b0 + b1) / 2) / max((b1 - b0) / 2, 1), k = f.place(a, b), x = Int(k.0.rounded()), y = Int(k.1.rounded())
                if abs(u) < 0.86, abs(v) < 0.75 * max(1 - u * u, 0).squareRoot(), hypot(a - iris.0, b - iris.1) > 0.12 * f.eyes, pix.holds(x, y), !pix.clipped(x, y) { c.append(pix.at(x, y)) }
                a += 1 }; b += 1 }
            return mean(c)
        }
    }
}

// MARK: - More from one picture

/// Points -> sizes in pixels as logarithms against the adult average, freed from the turn of the head. Empty when the head is turned too far: then nobody can tell.
func faceSizes(_ m: FaceMarks, _ f: FaceAxes) -> [String: Double] {
    var h = FaceHabit()
    guard let n = faceNow(m, w: 1000, h: 1000, habit: &h, dt: 0), abs(n.yaw) < 0.3, abs(n.pitch) < 0.4, n.open < 0.3, n.smile < 0.7, n.pucker < 0.6 else { return [:] }
    let side = cos(n.yaw), E = f.eyes / side
    func q(_ p: [CGPoint]) -> [(Double, Double)] { p.map(f.of) }
    func span(_ p: [(Double, Double)]) -> Double { p.isEmpty ? 0 : p.map(\.0).max()! - p.map(\.0).min()! }
    let jaw = q(m.jaw), lips = q(m.lips), nose = q(m.nose), l = q(m.eyeL), r = q(m.eyeR), mouthB = f.of(f.mouth).1, eyeB = (f.of(f.eyeL).1 + f.of(f.eyeR).1) / 2, chin = jaw.map(\.1).max()!
    /// width of the outline at a height, between its points
    func width(_ b: Double) -> Double? {
        var x: [Double] = []
        for (p, s) in zip(jaw, jaw.dropFirst()) where (p.1 - b) * (s.1 - b) <= 0 && p.1 != s.1 { x.append(p.0 + (s.0 - p.0) * (b - p.1) / (s.1 - p.1)) }
        return x.count < 2 ? nil : x.max()! - x.min()!
    }
    var mm: [String: Double] = ["ipd": E * side, "face": f.wide, "long": (chin - eyeB) * side, "gap": r.map(\.0).min()! - l.map(\.0).max()!, "eye": (span(l) + span(r)) / 2, "mouth": span(lips)]
    // on a round head the far side of the face hides: the outline narrows less than flat things do
    mm["face"]! /= 1 + (side - 1) * 0.3
    if let w = width(mouthB) { mm["jaw"] = w / (1 + (side - 1) * 0.3) }
    if let w = width(chin - 0.3 * (chin - mouthB)) { mm["chin"] = w / (1 + (side - 1) * 0.5) }
    if nose.count > 3 { let low = nose.map(\.1).max()!; mm["noseLong"] = (low - eyeB) * side; mm["nose"] = span(nose.filter { $0.1 > eyeB + 0.55 * (low - eyeB) }) }
    var o: [String: Double] = [:]
    for (k, v) in mm { if let a = FaceNorm.all[k], v > 0 { o[k] = log(v / side / a.adult) } }
    let lip = lips.map(\.1)
    if m.rough != true, span(lips) > 0 { o["lips"] = log(max((lip.max()! - lip.min()!) * side / span(lips), 0.05) / 0.26) }
    return o
}

/// Everything else that is seen in one picture. `o` holds what faceLook has measured before: `raw` = the skin and `hairRaw` = the hair as the camera saw them.
func faceMore(_ pix: FacePix, person: [UInt8]?, marks m: FaceMarks, axes f: FaceAxes, into o: inout FaceLook) {
    let H = f.high, E = f.eyes, half = f.wide / 2, raw = o.raw, eyes = [f.of(f.eyeL), f.of(f.eyeR)], mouth = f.of(f.mouth), eyeB = (eyes[0].1 + eyes[1].1) / 2
    func inside(_ x: Int, _ y: Int) -> Bool { person.map { $0[y * pix.w + x] > 127 } ?? true }
    func spot(_ a: Double, _ b: Double) -> (Int, Int)? { let q = f.place(a, b), x = Int(q.0.rounded()), y = Int(q.1.rounded()); return pix.holds(x, y) ? (x, y) : nil }
    /// a mean over 3 x 3 points, so that the noise of the camera is no hair
    func soft(_ a: Double, _ b: Double) -> RGB? {
        guard let (x, y) = spot(a, b), x > 0, y > 0, x < pix.w - 1, y < pix.h - 1 else { return nil }
        var s = RGB(); for j in y - 1...y + 1 { for i in x - 1...x + 1 { s += pix.at(i, j) } }
        return s / 9
    }
    func colour(_ c: RGB) -> (Double, Double) { let r = log(c.x + 0.004), g = log(c.y + 0.004), b = log(c.z + 0.004); return (r - g, g - b) }
    o.sizes = faceSizes(m, f)

    // --- brows: in every column the dark band above the eye, measured at half its depth as an eye sees it (not in logarithms: there the edge of a black brow lies further in on light skin), so that it is as thick on dark skin as on light skin
    var thick: [Double] = [], high: [Double] = [], arch: [Double] = [], hair: [RGB] = []
    for (i, w) in [m.browL, m.browR].enumerated() {
        let p = w.map(f.of).sorted { $0.0 < $1.0 }
        guard p.count > 1, let a0 = p.first?.0, let a1 = p.last?.0, a1 - a0 > 0.15 * E else { continue }
        let eyeTop = (i == 0 ? m.eyeL : m.eyeR).map { f.of($0).1 }.min()!
        var line: [(Double, Double, Double)] = [], got: [(Double, RGB)] = [] // a, middle, thickness
        for k in 0..<17 {
            let a = a0 + (a1 - a0) * (0.08 + 0.84 * Double(k) / 16), at = p.min { abs($0.0 - a) < abs($1.0 - a) }!.1
            var v: [(Double, Double, RGB)] = [], b = at - 0.24 * E
            while b < min(at + 0.24 * E, eyeTop - 0.05 * E) { if let c = soft(a, b) { v.append((b, pow(luma(c), 1 / 2.2), c)) }; b += max(E / 90, 0.7) }
            guard v.count > 12 else { continue }
            // the skin above and below; between them it may get darker little by little
            let up = median(v.prefix(v.count / 6).map(\.1)), down = median(v.suffix(v.count / 8).map(\.1)), n = Double(v.count - 1)
            let deep = v.enumerated().map { j, q in max(up, down) == up && down < up * 0.88 ? up - q.1 : up + (down - up) * Double(j) / n - q.1 }
            guard let peak = deep.enumerated().filter({ abs(v[$0.offset].0 - at) < 0.18 * E }).max(by: { $0.element < $1.element }), peak.element > 0.045 * up else { continue }
            var s = peak.offset, e = peak.offset
            while s > 0, deep[s - 1] > peak.element / 2 { s -= 1 }
            while e < deep.count - 1, deep[e + 1] > peak.element / 2 { e += 1 }
            guard s > 0, e < deep.count - 1 else { continue } // it goes on: hair or a frame
            line.append((a, (v[s].0 + v[e].0) / 2, (v[e].0 - v[s].0 + max(E / 90, 0.7)) / E))
            got.append((peak.element, v[peak.offset].2))
        }
        guard line.count >= 8 else { continue }
        thick.append(median(line.map(\.2))); high.append((f.of(i == 0 ? f.eyeL : f.eyeR).1 - median(line.map(\.1))) / E)
        let q = i == 0 ? Array(line.reversed()) : line, n = q.count / 4 // from the nose outwards
        let first = median(q.prefix(n).map(\.1)), last = median(q.suffix(n).map(\.1)), top = median(q[(q.count / 2 - 1)..<min(q.count / 2 + n, q.count)].map(\.1))
        arch.append(((first + last) / 2 - top) / E)
        let strong = median(got.map(\.0)); hair += got.filter { $0.0 > strong * 0.8 }.map(\.1)
    }
    let covered = o.glasses > 0.5
    if !thick.isEmpty {
        let up = high.reduce(0, +) / Double(high.count); o.sizes["browUp"] = up; o.sizes["browArch"] = arch.reduce(0, +) / Double(arch.count)
        if !covered { o.sizes["browThick"] = thick.reduce(0, +) / Double(thick.count) }
        if hair.count > 6 { o.browC = RGB(median(hair.map(\.x)), median(hair.map(\.y)), median(hair.map(\.z))) * o.gain }
    }

    // --- beard: each place against the skin of the same side of the face. A shadow is darker too, but it is smooth and has the colour of the skin;
    // hair is rough or has another colour. Grey and white hair may be lighter than the skin.
    let lips = m.lips.map(f.of), lipT = lips.map(\.1).min()!, lipB = lips.map(\.1).max()!, noseB = m.nose.map { f.of($0).1 }.max() ?? (eyeB + 0.62 * (mouth.1 - eyeB)), jaw = m.jaw.map(f.of)
    func edge(_ b: Double, _ s: Double) -> Double { // how far the outline reaches at this height
        var best = 0.0
        for (p, q) in zip(jaw, jaw.dropFirst()) where (p.1 - b) * (q.1 - b) <= 0 && p.1 != q.1 { best = max(best, s * (p.0 + (q.0 - p.0) * (b - p.1) / (q.1 - p.1))) }
        return best
    }
    struct Bit { var c = RGB(), rough = 0.0, n = 0 }
    let grain = max(E / 45, 1.5)
    func look(_ a0: Double, _ a1: Double, _ b0: Double, _ b1: Double) -> Bit {
        var c: [RGB] = [], r: [Double] = [], b = b0
        while b <= b1 { var a = a0; while a <= a1 {
            if let (x, y) = spot(a, b), inside(x, y), let p = soft(a, b), let q = soft(a + grain, b), let s = soft(a, b + grain) { c.append(p); r.append(abs(dark(p) - dark(q)) + abs(dark(p) - dark(s))) }
            a += grain }; b += grain }
        return c.count < 6 ? Bit() : Bit(c: RGB(median(c.map(\.x)), median(c.map(\.y)), median(c.map(\.z))), rough: median(r), n: c.count)
    }
    let skin = [-1.0, 1.0].map { s -> Bit in let e = eyes[s < 0 ? 0 : 1]; return look(e.0 - 0.16 * E, e.0 + 0.16 * E, e.1 + 0.42 * (noseB - e.1) + 0.1 * E, noseB - 0.02 * E) }
    var tint: [(Double, RGB)] = []
    /// how surely hair, and how much darker (or lighter) than the skin it is
    func hairy(_ z: Bit, _ side: Int?) -> (Double, Double) {
        let s = side.map { skin[$0] } ?? Bit(c: (skin[0].c + skin[1].c) / 2, rough: max(skin[0].rough, skin[1].rough), n: min(skin[0].n, skin[1].n))
        guard z.n > 5, s.n > 5 else { return (0, 0) }
        let d = dark(s.c) - dark(z.c), p = colour(z.c), q = colour(s.c), other = hypot(p.0 - q.0, p.1 - q.1), grainy = z.rough - 1.3 * s.rough
        let sure = ramp(abs(d), 0.08, 0.3) * max(ramp(grainy, 0.015, 0.05), ramp(other, 0.12, 0.3)); tint.append((sure * abs(d), z.c))
        return (sure, abs(d))
    }
    if skin[0].n > 5, skin[1].n > 5, lipT - noseB > 0.05 * E {
        let mw = max(lips.map(\.0).max()! - mouth.0, 0.2 * E), chin = H
        // left and right of the furrow above the lip
        let lip = [-1.0, 1.0].enumerated().map { i, s in hairy(look(mouth.0 + min(s * 0.12 * mw, s * 0.75 * mw), mouth.0 + max(s * 0.12 * mw, s * 0.75 * mw), noseB + 0.25 * (lipT - noseB), lipT - 0.12 * (lipT - noseB)), i) }
        let front = look(mouth.0 - 0.45 * mw, mouth.0 + 0.45 * mw, lipB + 0.3 * (chin - lipB), chin - 0.12 * (chin - lipB)), below = hairy(front, nil)
        let sides = [-1.0, 1.0].enumerated().map { i, s -> (Double, Double) in
            let b = lipB, out = edge(b, s), a0 = max(mw * 1.25, out * 0.66), a1 = out * 0.86
            return a1 - a0 < 0.05 * E ? (0, 0) : hairy(look(min(s * a0, s * a1), max(s * a0, s * a1), mouth.1 - 0.04 * H, b + 0.08 * H), i)
        }
        // long: the same hair goes on below the chin, where otherwise the neck is
        var long = 0.0
        if below.0 > 0.4, person != nil {
            let bc = front.c, under = look(-0.3 * half, 0.3 * half, H * 1.1, H * 1.24)
            if under.n > 5 { let p = colour(under.c), q = colour(bc); long = (1 - ramp(abs(dark(under.c) - dark(bc)), 0.3, 0.6)) * (1 - ramp(hypot(p.0 - q.0, p.1 - q.1), 0.15, 0.4)) * ramp(under.rough - 1.3 * max(skin[0].rough, skin[1].rough), 0.01, 0.04) }
        }
        o.beard = ["lip": min(lip[0].0, lip[1].0), "chin": below.0, "side": min(sides[0].0, sides[1].0), "long": long, "deep": max(below.1 * below.0, min(sides[0].1, sides[1].1) * min(sides[0].0, sides[1].0), min(lip[0].1, lip[1].1) * min(lip[0].0, lip[1].0))]
        if let z = tint.max(by: { $0.0 < $1.0 }), z.0 > 0.1 { o.beardC = z.1 * o.gain }
    }

    // --- glasses: from the middle of each eye downwards and sideways to the frame, the strongest thin line
    if covered {
        var r: [Double: [Double]] = [:]
        for (i, e) in eyes.enumerated() { for deg in stride(from: 0.0, through: 180, by: 15) {
            let c = cos(deg * .pi / 180), s = sin(deg * .pi / 180), d = E / 90
            var v: [Double] = [], t = 0.2 * E
            while t < 0.68 * E { v.append(soft(e.0 + c * t, e.1 + s * t).map(dark) ?? 0); t += d }
            let k = 5
            var best = (0.0, 0.0)
            for j in k..<max(v.count - k, k) { let p = v[j - k], q = v[j + k], line = (v[j] - p) * (v[j] - q) > 0 ? min(abs(v[j] - p), abs(v[j] - q)) : 0; if line > best.0 { best = (line, 0.2 * E + Double(j) * d) } }
            let out = i == 0 ? 180 - deg : deg // 0 = towards the ear
            if best.0 > 0.15 { r[out, default: []].append(best.1 / E) }
        } }
        func at(_ d: [Double]) -> Double? { let v = d.flatMap { r[$0] ?? [] }; return v.count < 2 ? nil : median(v) }
        if let low = at([75, 90, 105]), let out = at([0, 15]) ?? at([165, 180]), let slant = at([45, 60, 120, 135]) {
            // on an ellipse the way to the corner follows from the two half axes; a square reaches further
            let g = 50 * Double.pi / 180, round = 1 / hypot(cos(g) / out, sin(g) / low)
            o.frame = ["square": slant / round, "size": (low * out).squareRoot()]
        }
    }

    // --- the outline of the hair
    guard person != nil, !o.hat else { return }
    func top(_ a: Double) -> Double {
        var b = -0.3 * H, t = 0.0, gap = 0.0
        while b > -2.6 * H { guard let (x, y) = spot(a, b) else { break }; if inside(x, y) { t = -b; gap = 0 } else { gap += H / 120; if gap > 0.06 * H { break } }; b -= H / 120 }
        return t / H
    }
    func reach(_ s: Double, _ b: Double) -> Double { var a = 0.6 * half, t = a; while a < 3 * half { guard let (x, y) = spot(s * a, b), inside(x, y) else { break }; t = a; a += half / 80 }; return t / half }
    let across = stride(from: -0.9, through: 0.9, by: 0.075).map { (a: $0, top: top($0 * half)) }, around = [-0.45, -0.3, -0.15].map { (reach(-1, $0 * H) + reach(1, $0 * H)) / 2 }
    let centre = median(across.filter { abs($0.a) < 0.25 }.map(\.top)), sides = [-1.0, 1.0].map { s in across.filter { $0.a * s > 0.45 && $0.a * s < 0.85 }.map(\.top).max() ?? 0 }
    let shoulders = median(across.filter { abs(abs($0.a) - 0.72) < 0.1 }.map(\.top)), side = median(around)
    // a head without hair reaches about 0.78 of the way from brows to chin above the brows and is 1.04 times as wide as the face
    let one = centre - shoulders > 0.42 && centre > 1.05, two = min(sides[0], sides[1]) - centre > 0.1
    o.knots = one && side < 1.35 ? 1 : two ? 2 : 0
    let v = o.knots > 0 ? (side - 1.05) / 0.5 : ((centre - 0.78) / 0.45 + (side - 1.05) / 0.5) / 2
    o.vol = clamp(2.2 * v - 0.9, -1, 1)
    // hair of the colour of the skin looks like no hair, but it stands out from the head: brown hair on dark skin must not be called bald
    if o.knots == 0 { o.bald *= 1 - ramp(o.vol!, -0.85, -0.55) }

    guard let h = o.hairRaw, o.bald < 0.5 else { return }
    let hd = dark(h), sd = dark(raw), hc = colour(h), sc = colour(raw)
    /// nearer to the hair than to the skin, in brightness and colour together
    func isHair(_ a: Double, _ b: Double) -> Bool? {
        guard let (x, y) = spot(a, b), inside(x, y), let c = soft(a, b) else { return nil }
        let d = dark(c), q = colour(c), toHair = hypot(d - hd, 1.5 * hypot(q.0 - hc.0, q.1 - hc.1)), toSkin = hypot(d - sd, 1.5 * hypot(q.0 - sc.0, q.1 - sc.1))
        return toHair < toSkin
    }
    // the line of the hair over the forehead: from the brows upwards to where hair stays
    var line: [(a: Double, b: Double)] = []
    for a in stride(from: -0.6, through: 0.6, by: 0.06) {
        var b = -0.08 * H, run = 0.0, start = 0.0
        while b > -1.1 * H { guard let y = isHair(a * half, b) else { break }; if y { if run == 0 { start = -b }; run += H / 100; if run > 0.05 * H { break } } else { run = 0 }; b -= H / 100 }
        if run > 0.05 * H { line.append((a, start / H)) }
    }
    if line.count >= 14 {
        let covers = Double(line.filter { $0.b < 0.27 }.count) / Double(line.count), mid = median(line.filter { abs($0.a) < 0.35 }.map(\.b))
        o.fringe = covers; o.forehead = mid
        // a parting: the line is highest there and falls to both sides, one side more than the other
        func part(_ s: Double) -> Double { median(line.filter { $0.a * s > 0.18 && $0.a * s < 0.5 }.map(\.b)) }
        o.part = part(1) - part(-1) // more than 0: higher on the right of the picture
    }
    // ears: bare skin beside the face, at the height between brows and nose, on both sides
    let ear = [-1.0, 1.0].map { s -> Double in
        var far = 0.0
        for b in stride(from: 0.12, through: 0.5, by: 0.04) { var a = 1.0, last = 0.0; while a < 1.5 { guard let y = isHair(s * a * half, b * H) else { break }; if y { break }; last = a; a += 0.012 }; far = max(far, last) }
        return far
    }
    if min(ear[0], ear[1]) > 1.05, o.len < 0.2 { o.sizes["ears"] = (ear[0] + ear[1]) / 2 }
}

// MARK: - The end: numbers for the page

extension FaceLook {
    /// What the page is told, from the middle of several pictures and, with ARKit, of many meshes. All numbers are standard deviations from the average.
    func shape(mesh: [String: Double]?) -> [String: Double] {
        let from = mesh ?? sizes.filter { FaceNorm.all[$0.key] != nil }, trust = mesh == nil ? 0.7 : 1.0
        let young = beardKind(0) > 2 ? 0 : FaceNorm.child(from)
        var o: [String: Double] = [:]
        for (k, v) in FaceNorm.apart(from, child: young) { if let n = FaceNorm.names[k] { o[n] = (v - (mesh == nil && !exact ? FaceNorm.vision[k] ?? 0 : 0)) * trust } }
        if let m = mesh {
            // opening and tilt (Vasanthakumar 2013: 11.4 mm +- 1.7, 5.6 degrees +- 2.7); the fullness of the cheeks has no published spread, 0.03 of the width is a guess
            if let v = m["open"] { o["eyeOpen"] = clamp(v / 0.15, -4, 4) }
            if let v = m["tilt"] { o["eyeTilt"] = clamp(v / (2.7 * .pi / 180), -4, 4) }
            if let v = m["cheek"] { o["cheek"] = clamp(v / 0.03, -4, 4) }
            // the profile: the angle under the nose varies by 10 degrees (116 +- 10, Fitzgerald et al. 1992); hump and bend have no published spread: 1.5 mm is a guess
            if let v = m["hump"] { o["noseHump"] = clamp(v / 0.035, -4, 4) }
            if let v = m["tip"] { o["noseTip"] = clamp(v / (10 * .pi / 180), -4, 4) }
            if let v = m["bend"] { o["noseBend"] = clamp(-v / 0.035, -4, 4) } // its own left is at the left of the mirror
            let z = FaceNorm.apart(from, child: young)
            if let a = z["nose"], let b = z["noseLong"], let c = z["out"] { // a big nose is told once, width and length say only what is left
                let big = (a + b + c) / 3
                o["noseBig"] = big; o["noseWide"] = a - 0.5 * big; o["noseLong"] = b - 0.5 * big
            }
        }
        if let v = sizes["lips"] { o["lips"] = clamp(v / 0.3 - (exact ? 0 : 0.5), -4, 4) } // 0.26 of the width of the mouth, +- 0.08 (Miamoto Dias et al. 2016)
        if let v = sizes["browUp"] { o["browUp"] = clamp((v - 0.35) / 0.045, -4, 4) } // 19.8 mm over the pupil: drawn so, it is measured as 0.35 (and the next two smaller), see ios/face-test
        if let v = sizes["browThick"] { o["browThick"] = clamp((v - 0.107) / 0.03, -4, 4) } // 7.5 mm +- 1.9
        if let v = sizes["browArch"] { o["browArch"] = clamp((v - 0.03) / 0.03, -4, 4) } // a guess
        if let v = sizes["ears"] { o["ears"] = clamp((v - 1.14) / 0.05, -2, 2) } // a guess
        return o
    }
    /// 0 none, 1 stubble, 2 moustache, 3 goatee, 4 short full, 5 long full
    func beardKind(_ child: Double) -> Int {
        guard let l = beard["lip"], let c = beard["chin"], let s = beard["side"], let deep = beard["deep"] else { return 0 }
        let has = (l > 0.5, c > 0.5, s > 0.5)
        if !has.0, !has.1, !has.2 { return 0 }
        if child > 0.7, !has.1 || deep < 0.4 { return 0 } // chocolate or a shadow
        if beard["long"] ?? 0 > 0.5, has.1 { return 5 }
        if deep < 0.4 && (has.1 || has.2) || deep < 0.55 && has.0 && has.1 && s > 0.2 { return 1 }
        if has.2, has.1 { return 4 }
        if has.1 { return 3 }
        return has.0 ? 2 : 0
    }
    /// 0 as the style, 1 fringe, 2 parted at the left of the mirror, 3 at the right, 4 swept back, 5 high forehead
    var topKind: Int? {
        guard let f = fringe, let h = forehead else { return nil }
        if f > 0.55 { return 1 }
        if let p = part, abs(p) > 0.06 { return p < 0 ? 2 : 3 }
        if h > 0.55 { return 5 }
        return f < 0.05 && len < 0.25 && curl < 0.4 && knots == 0 && (vol ?? 0) > -0.6 ? 4 : 0 // short, and not one hair on the forehead: it lies back
    }
    var frameKind: String? { frame["size"].map { $0 > 0.47 ? "large" : (frame["square"] ?? 1) > 1.02 ? "square" : "round" } }
}
