import CoreGraphics
import Foundation

/// The same dice for ever: 48 different people, a third of them children, in different rooms.
func crowd() -> [Person] {
    var d = Dice(s: 11), all: [Person] = []
    func z(_ s: Double = 1) -> Double { let u = Double.random(in: 0.0001...1, using: &d), v = Double.random(in: 0...1, using: &d); return min(max((-2 * log(u)).squareRoot() * cos(2 * .pi * v), -2.5), 2.5) * s }
    let tones = ["#f6ede4", "#f3e7db", "#f7ead0", "#eadaba", "#d7bd96", "#a07e56", "#825c43", "#604134", "#3a312a", "#292420"]
    let dark = ["#15110f", "#3b2417"], light = ["#15110f", "#3b2417", "#6b4226", "#8f4420", "#c9a467", "#9a9692", "#d8d4ce"]
    for i in 0..<48 {
        var k = Person(); k.child = i % 3 == 2; k.skin = tones[(i * 7) % 10]
        for n in FaceNorm.all.keys.sorted() where n != "ipd" { k.z[n] = z() }
        k.hair = (i * 7) % 10 > 5 ? (i % 5 == 0 ? "#9a9692" : dark[i % 2]) : light[(i / 2) % (k.child ? 5 : 7)]
        k.browC = i % 7 == 3 ? k.hair : linear(k.hair).y > 0.3 ? "#7a6248" : k.hair; k.beardC = k.hair
        k.open = 0.36 * exp(z(0.12)); k.tilt = 5 + z(2.5); k.lips = 0.26 * exp(z(0.25)); k.browUp = 0.32 + z(0.03); k.browThick = 0.118 + z(0.025); k.browArch = max(0.05 + z(0.025), 0)
        if !k.child { k.beard = [0, 4, 0, 2, 0, 3, 1, 5][(i / 3) % 8] }
        switch i % 8 { case 0: k.vol = -0.8; case 1: k.fringe = true; k.lenL = 0.35; k.lenR = 0.35; case 2: k.part = -1; k.lenL = 0.9; k.lenR = 0.9; case 3: k.curls = true; k.vol = 0.5
            case 4: k.part = 1; k.vol = -0.4; case 5: k.bald = !k.child; k.vol = -0.9; case 6: k.lenL = 1; k.lenR = 0.45; k.vol = 0.2; default: k.hairLine = 0.68; k.vol = -0.3 }
        k.iris = ["#5a3a22", "#2e1a10", "#6f93ad", "#5b7a4a"][(i / 2) % 4]
        k.frame = i % 6 == 4 ? ["round", "square", "large"][(i / 6) % 3] : ""
        k.yaw = [0, 0, 0.12, -0.12, 0.22, -0.22][i % 6]; k.roll = [0, 0.15, -0.15][i % 3]; k.ears = 1.14 + z(0.03); k.white = 0.3 * exp(z(0.25)); k.yellow = z(0.05); k.scale = [2.1, 1.7, 2.4][(i / 4) % 3]
        (k.light, k.power, k.side) = [(RGB(1, 1, 1), 1, 0), (RGB(1.18, 1, 0.68), 0.9, 0), (RGB(0.86, 1, 1.2), 0.85, 0), (RGB(1, 1, 1), 1, 0.5), (RGB(1.08, 1, 0.85), 0.4, 0)][i % 5]
        all.append(k)
    }
    return all
}
/// where a colour lies on the skins of the doll (SKINS in prototype/dress-body.js), as likeness.js finds it: 0 the lightest, 11 the darkest
func step(_ c: RGB) -> Double {
    func lab(_ c: RGB) -> RGB { let l = cbrt(0.4122214708 * c.x + 0.5363325363 * c.y + 0.0514459929 * c.z), m = cbrt(0.2119034982 * c.x + 0.6806995451 * c.y + 0.1073969566 * c.z), s = cbrt(0.0883024619 * c.x + 0.2817188376 * c.y + 0.6299787005 * c.z)
        return RGB(0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s, 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s, 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s) }
    let p = ["#ffdcc6", "#fac3a0", "#f2b48c", "#e8b47e", "#d99e6a", "#bf8050", "#a3653c", "#8a5230", "#6b3c24", "#50301f", "#3b2219", "#2b1913"].map { lab(linear($0)) }, q = lab(c)
    var best = (0.0, 9.0)
    for i in 0..<p.count - 1 { for k in 0...10 { let t = Double(k) / 10, r = p[i] + (p[i + 1] - p[i]) * t - q, e = (r * r).sum().squareRoot(); if e < best.1 { best = (Double(i) + t, e) } } }
    return best.0
}

func mean(_ v: [Double]) -> Double { v.isEmpty ? .nan : v.reduce(0, +) / Double(v.count) }
func corr(_ a: [Double], _ b: [Double]) -> Double { let p = mean(a), q = mean(b); var x = 0.0, y = 0.0, xy = 0.0; for (i, j) in zip(a, b) { x += (i - p) * (i - p); y += (j - q) * (j - q); xy += (i - p) * (j - q) }; return xy / max((x * y).squareRoot(), 1e-9) }

/// 48 people with known values: the error of every number.
func testPersons() {
    print("\n48 PERSONS (drawn, softened; a third children; five lights, turned up to 13 degrees)")
    let all = crowd(), seen = all.enumerated().map { i, k -> (Drawn, FaceLook?) in let d = soften(draw(k, seed: UInt64(i + 1))); return (d, faceLook(d.pix, person: d.person, marks: d.marks)) }
    check(seen.allSatisfy { $0.1 != nil }, "somebody was not measured at all")
    var row: [String: [(want: Double, got: Double, tone: Double)]] = [:], says: [String] = []
    for (i, (k, (_, l))) in zip(all, seen).enumerated() {
        if ProcessInfo.processInfo.environment["WHO"] != nil, let l { print(i, k.skin, k.hair, "beard", k.beard, l.beardKind(0), l.beard.mapValues { ($0 * 100).rounded() / 100 }, "bald", k.bald, f2(l.bald), "line", k.hairLine, f2(l.forehead ?? -1), "vol", k.vol, f2(l.vol ?? -9), "len", k.lenL, k.lenR, f2(l.lenL), f2(l.lenR), "skin", f1(step(linear(k.skin))), f1(step(l.skin)), l.skinSure, k.frame, l.frame) }
        guard var l else { continue }
        l.exact = true // the points are the true ones
        let t = step(linear(k.skin)), got = l.shape(mesh: nil), young = k.child ? 1.0 : 0
        func add(_ n: String, _ w: Double, _ g: Double?) { if let g { row[n, default: []].append((w, g, t)) } }
        for (n, v) in FaceNorm.apart(k.sizes, child: young) { if let s = FaceNorm.names[n] { add(s, v * 0.7, got[s]) } }
        add("lips", log(k.lips / 0.26) / 0.3, got["lips"]); add("browUp", (k.browUp - 0.32) / 0.045, got["browUp"]); add("browThick", (k.browThick - 0.118) / 0.03, got["browThick"]); add("browArch", (k.browArch - 0.05) / 0.03, got["browArch"])
        add("ears", (k.ears - 1.14) / 0.05, got["ears"]); add("child (0..1)", young, FaceNorm.child(l.sizes))
        add("vol (-1..1)", k.vol, l.vol); add("skin (steps)", t, l.skinSure ? step(l.skin) : nil)
        for (n, c, h) in [("brow colour (dE)", l.browC, k.browC), ("beard colour (dE)", k.beard > 1 && l.beardKind(0) > 1 ? l.beardC : nil, k.beardC), ("hair colour (dE)", k.bald ? nil : l.hair, k.hair), ("iris (dE)", l.iris, k.iris)] { if let c { add(n, 0, deltaE(c, linear(h))) } }
        let b = l.beardKind(FaceNorm.child(l.sizes)), top = k.bald ? nil : k.fringe ? 1 : k.part < 0 ? 2 : k.part > 0 ? 3 : k.hairLine > 0.6 ? 5 : 0
        says.append("beard \(k.beard)\(b)"); if let top, let g = l.topKind { says.append("top \(top)\(g == 4 ? 0 : g)") }
        says.append("bald \(k.bald ? 1 : 0)\(l.bald > 0.6 ? 1 : 0)"); says.append("frame \(k.frame.first ?? "-")\(l.glasses > 0.5 ? l.frameKind?.first ?? "?" : "-")")
    }
    print("number               seen  error mean  worst   always off by   goes with the truth   leans with the skin (error of dark minus light)")
    for (n, v) in row.sorted(by: { $0.key < $1.key }) {
        let e = v.map { abs($0.got - $0.want) }, s = v.filter { $0.tone < 5 }.map { $0.got - $0.want }, d = v.filter { $0.tone >= 5 }.map { $0.got - $0.want }
        print(pad(n, 21) + pad("\(v.count)", 6) + pad(f2(mean(e)), 12) + pad(f2(e.max()!), 8) + pad(f2(mean(v.map { $0.got - $0.want })), 16) + pad(n.contains("dE") ? "-" : f2(corr(v.map(\.want), v.map(\.got))), 22) + f2(mean(d) - mean(s)))
    }
    for n in ["beard", "top", "bald", "frame"] { let v = says.filter { $0.hasPrefix(n) }, ok = v.filter { let c = Array($0); return c[c.count - 1] == c[c.count - 2] }.count
        print("  \(n): \(ok) of \(v.count) right; wrong (true, told): " + v.filter { let c = Array($0); return c[c.count - 1] != c[c.count - 2] }.map { String($0.suffix(2)) }.sorted().joined(separator: " ")) }
}

/// The same face in ten skins with the points Vision finds: a number that follows the skin must not be told.
func testFair() {
    print("\nFAIR: one face, ten skins, black hair, points of Vision. Told in standard deviations; `leans` = five dark minus five light")
    let tones = ["#f6ede4", "#f3e7db", "#f7ead0", "#eadaba", "#d7bd96", "#a07e56", "#825c43", "#604134", "#3a312a", "#292420"]
    var row: [String: [Double?]] = [:], found = 0
    for t in tones {
        var k = Person(); k.skin = t; k.hair = "#15110f"; k.browC = "#15110f"; k.lenL = 0.35; k.lenR = 0.35
        let d = soften(draw(k)), m = FaceVision.marks(buffer(d.pix)); if m != nil { found += 1 }
        let l = m.flatMap { faceLook(d.pix, person: d.person, marks: $0) }, s = l?.shape(mesh: nil) ?? [:]
        for n in ["wide", "long", "jaw", "chin", "eyeGap", "eyeBig", "noseWide", "noseLong", "mouthWide", "lips", "browUp", "browThick", "browArch"] { row[n, default: []].append(s[n]) }
        row["skin", default: []].append(l.map { step($0.skin) - step(linear(t)) }); row["beard", default: []].append(l.map { Double($0.beardKind(0)) })
    }
    for (n, v) in row.sorted(by: { $0.key < $1.key }) { let a = v[0..<5].compactMap { $0 }, b = v[5...].compactMap { $0 }; print("  " + pad(n, 11) + v.map { pad($0.map { String(format: "%+.1f", $0) } ?? "-", 7) }.joined() + " leans " + String(format: "%+.2f", mean(b) - mean(a))) }
    print("  found \(found) of 10")
}

/// Skin in rooms from very dim to very bright, against a window, with coloured light: how many steps of the doll's palette it is off. + = told too dark.
func testLight() {
    print("\nLIGHT: steps on the palette of the doll (12 skins, 0 light .. 11 dark), told minus true; - = no answer. The white of the eye is lit differently from one to the other")
    let tones = ["#f6ede4", "#f3e7db", "#f7ead0", "#eadaba", "#d7bd96", "#a07e56", "#825c43", "#604134", "#3a312a", "#292420"], one = RGB(1, 1, 1)
    let rooms: [(String, RGB, Double, Double, Bool)] = [("very dim", one, 0.07, 0, false), ("dim", one, 0.18, 0, false), ("dusk", one, 0.4, 0, false), ("usual", one, 1, 0, false), ("bright", one, 1.6, 0, false), ("glaring", one, 2.6, 0, false),
        ("window", one, 0.3, 0, true), ("window 2", one, 0.12, 0, true), ("lamp", RGB(1.35, 1, 0.5), 0.6, 0, false), ("dim lamp", RGB(1.35, 1, 0.5), 0.2, 0, false), ("one side", one, 0.6, 0.6, false)]
    print("tone      true  " + rooms.map { pad($0.0, 10) }.joined())
    var per = rooms.map { _ in [Double]() }, before = rooms.map { _ in [Double]() }, shut = 0, closed = 0, dice = Dice(s: 5)
    for t in tones {
        let want = step(linear(t)); var line = pad(t, 10) + pad(f1(want), 6)
        for (i, r) in rooms.enumerated() {
            var k = Person(); k.skin = t; k.hair = "#3b2417"; k.light = r.1; k.power = r.2; k.side = r.3; k.window = r.4; k.white = [0.2, 0.25, 0.3, 0.36, 0.42].randomElement(using: &dice)!; k.yellow = Double.random(in: -0.08...0.08, using: &dice)
            let d = soften(draw(k)), l = faceLook(d.pix, person: d.person, marks: d.marks)!
            before[i].append(step(l.raw) - want)
            if l.skinSure { let e = step(l.skin) - want; per[i].append(e); line += pad(String(format: "%+.1f", e), 10) } else { line += pad("-", 10) }
            k.open = 0.1; let q = soften(draw(k)), m = faceLook(q.pix, person: q.person, marks: q.marks)! // nearly shut eyes: no white to go by
            closed += 1; if !m.skinSure { shut += 1 } else if r.2 < 0.3 || r.4 { check(abs(step(m.skin) - want) < 4, "guessed without eyes in \(r.0): \(t)") }
        }
        print(line)
    }
    print(pad("mean size", 16) + per.map { pad($0.isEmpty ? "-" : f2(mean($0.map(abs))), 10) }.joined()); print(pad("before", 16) + before.map { pad(f2(mean($0.map(abs))), 10) }.joined() + " (the brightness as the camera saw it)")
    let e = per.flatMap { $0 }; print("  all: mean \(f2(mean(e.map(abs)))), worst \(f1(e.map(abs).max()!)), leans \(String(format: "%+.2f", mean(e))); with eyes nearly shut no answer in \(shut) of \(closed)")
}

/// A face as a mesh with the holes of ARKit's: a grid bent round a head, its places moved by known sizes. Not ARKit's own mesh: that exists only on a device.
struct Mask {
    var s = FaceNorm.all.mapValues(\.adult), hump = 0.0, bend = 0.0, tip = 0.0, open = 0.36, tilt = 5.0, smile = 0.0, jaw = 0.0
    static let U = 61, V = 81
    static let holes: (Int, Int) -> Bool = { i, j in // cells left out: x and y run -1..1 and 0..1
        let x = abs(Double(i) + 0.5 - 30), y = Double(j) + 0.5
        return hypot((x - 13) / 5, (y - 24) / 2.2) < 1 || hypot(x / 10, (y - 58) / 1.2) < 1
    }
    static var triangles: [Int] { let map = Dictionary(uniqueKeysWithValues: used.enumerated().map { ($1, $0) }); return cells.flatMap { [$0.0, $0.1, $0.2, $0.1, $0.3, $0.2] }.map { map[$0]! } }
    static let cells: [(Int, Int, Int, Int)] = { var o: [(Int, Int, Int, Int)] = []; for j in 0..<V - 1 { for i in 0..<U - 1 where !holes(i, j) { let a = j * U + i; o.append((a, a + 1, a + U, a + U + 1)) } }; return o }()
    static let used: [Int] = Set(cells.flatMap { [$0.0, $0.1, $0.2, $0.3] }).sorted()
    /// piecewise straight: the value for a place between places
    static func via(_ x: Double, _ p: [(Double, Double)]) -> Double { for (a, b) in zip(p, p.dropFirst()) where x <= b.0 { return a.1 + (b.1 - a.1) * max(x - a.0, 0) / (b.0 - a.0) }; return p.last!.1 }
    var points: [SIMD3<Float>] {
        let half = s["face"]! / 2, L = s["long"]!, nb = s["noseLong"]!, my = nb + (L - nb) * 0.33, ew = s["eye"]!, gap = s["gap"]!, mw = s["mouth"]! / 2 * (1 + 0.25 * smile), nw = s["nose"]! / 2, down = 18 * jaw
        return Self.used.map { q in
            let i = Double(q % Self.U) - 30, j = Double(q / Self.U), g = i < 0 ? -1.0 : 1.0, a = abs(i)
            var y = Self.via(j, [(0, -45), (21, -6), (24, 0), (27, 6), (46, nb * 0.82), (50, nb), (58, my), (80, L)]) // down from the eyes
            let edge = Self.via(y, [(-45, half * 0.8), (0, half), (nb, half * 0.985), (my, s["jaw"]! / 2), (L - 0.3 * (L - my), s["chin"]! / 2), (L, s["chin"]! * 0.2)])
            let eyes = min(1, 2 * max(0, 1 - abs(j - 24) / 6)), lips = max(0, 1 - abs(j - 58) / 4), nose = j > 36 && j < 51 ? min(1, (j - 36) / 6, (51 - j)) : 0
            var x = edge * a / 30
            x += eyes * (Self.via(a, [(0, 0), (8, gap / 2), (18, gap / 2 + ew), (30, half)]) - x); x += lips * (Self.via(a, [(0, 0), (10, mw), (30, edge)]) - x); x += nose * (Self.via(a, [(0, 0), (5, nw), (30, edge)]) - x)
            if eyes > 0, a >= 8, a <= 18 { let u = (a - 13) / 5, v = (j - 24) / 2.2; y += eyes * (v * ew * open / 2 * max(0, 1 - u * u).squareRoot() - y - tan(tilt * .pi / 180) * ew * (u * 0.5)) * (abs(v) < 1.7 ? 1 : 0) }
            if lips > 0, a <= 10 { y += lips * ((j > 58 ? down : 0) - smile * 5 * pow(a / 10, 2)) }; if j > 62 { y += down }
            var z = 70 * max(0, 1 - pow(x / (half * 1.08), 2)).squareRoot() - pow(max(y - my, 0) / 60, 2) * 10
            let t = min(max(y / (nb * 0.8), 0), 1), out = s["out"]!, on = y > -1 && j <= 50 ? 1.0 : 0, wide = Self.via(a, [(0, 1), (2, 0.85), (5, 0.25), (6, 0), (30, 0)])
            z += on * wide * (j > 46 ? out * (1 - (j - 46) / 5) : out * (0.1 + 0.9 * t)) * (j == 50 ? 0.5 : 1)
            var X = g * x
            if on > 0, a < 5 { z += hump * nb * sin(t * .pi) * wide; X += bend * nb * sin(t * .pi) * wide; if abs(j - 46) < 3 { y -= tan(tip * .pi / 180) * out * wide } }
            return SIMD3(Float(X), Float(-y), Float(z)) / 1000
        }
    }
}

/// 48 masks with known values, each smiling a little, against the average mask that smiles as much.
func testMeshes() {
    print("\n48 MESHES (holes and proportions as ARKit's, not its own mesh). The error in standard deviations; smile and open mouth are part of it")
    guard let mesh = FaceMesh(Mask().points.map { $0 }, Mask.triangles) else { check(false, "no places found in the mesh"); return }
    let mm = mesh.sizes(Mask().points).mapValues { $0 * 1000 }
    print("  the average mask, millimetres found (true): " + FaceNorm.all.keys.sorted().map { "\($0) \(f1(mm[$0]!).trimmingCharacters(in: .whitespaces)) (\(f1($0 == "ipd" ? FaceNorm.all["gap"]!.adult + FaceNorm.all["eye"]!.adult : FaceNorm.all[$0]!.adult).trimmingCharacters(in: .whitespaces)))" }.joined(separator: ", "))
    var d = Dice(s: 3), row: [String: [(Double, Double)]] = [:], right = 0
    func z() -> Double { Double.random(in: -2.2...2.2, using: &d) }
    for i in 0..<48 {
        var m = Mask(), usual = Mask(), zs: [String: Double] = [:]; let child = i % 3 == 2
        for (k, n) in FaceNorm.all.sorted(by: { $0.key < $1.key }) { zs[k] = z() * 0.8; m.s[k] = (child ? n.child : n.adult) * exp(zs[k]! * n.spread) }
        m.s["ipd"] = m.s["gap"]! + m.s["eye"]!
        m.hump = z() * 0.035; m.bend = i % 4 == 0 ? z() * 0.035 : 0; m.tip = z() * 8; m.open = 0.36 * exp(z() * 0.1); m.tilt = 5 + z() * 2
        m.smile = Double.random(in: 0...0.5, using: &d); m.jaw = Double.random(in: 0...0.3, using: &d); usual.smile = m.smile; usual.jaw = m.jaw
        let got = mesh.apart(m.points, from: usual.points); var l = FaceLook(); l.mesh = got
        let told = l.shape(mesh: got); var truth: [String: Double] = [:]
        for (k, v) in m.s { truth[k] = log(v / (k == "ipd" ? FaceNorm.all["gap"]!.adult + FaceNorm.all["eye"]!.adult : FaceNorm.all[k]!.adult)) }
        let c = FaceNorm.child(truth), want = FaceNorm.apart(truth, child: c); if (FaceNorm.child(got) > 0.5) == child { right += 1 }
        for (k, n) in FaceNorm.names where !n.hasPrefix("nose") { row[n, default: []].append((want[k]!, told[n]!)) }
        let big = (want["nose"]! + want["noseLong"]! + want["out"]!) / 3
        for (n, w) in [("noseBig", big), ("noseWide", want["nose"]! - big / 2), ("noseLong", want["noseLong"]! - big / 2), ("noseHump", m.hump / 0.035), ("noseBend", -m.bend / 0.035), ("noseTip", m.tip / 10), ("eyeOpen", log(m.open / 0.36) / 0.15), ("eyeTilt", (m.tilt - 5) / 2.7)] { row[n, default: []].append((min(max(w, -4), 4), told[n]!)) }
    }
    for (n, v) in row.sorted(by: { $0.key < $1.key }) { let e = v.map { abs($0.0 - $0.1) }; print("  " + pad(n, 11) + "error mean \(f2(mean(e))), worst \(f2(e.max()!)), goes with the truth \(f2(corr(v.map(\.0), v.map(\.1))))"); check(corr(v.map(\.0), v.map(\.1)) > 0.8, "\(n) from the mesh") }
    print("  child or adult right for \(right) of 48")
    // projected into a picture they are the points of a face
    let q = mesh.marks(Mask().points) { CGPoint(x: 320 - Double($0.x) * 2000, y: 400 - Double($0.y) * 2000) }
    let f = FaceAxes(q); check(f != nil && abs(f!.wide - 282) < 12 && f!.eyeL.x < f!.eyeR.x && f!.mouth.y > f!.eyeL.y, "marks from the mesh"); if let f { print("  as points in a picture: wide \(f1(f.wide)) of 281.8, eyes \(f1(f.eyes)) of 128.6, brows to chin \(f1(f.high))") }
}
