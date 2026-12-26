// swiftc -O logo/judge.swift -o out/judge; out/judge out.png <folder of other icons or -> a.png b.png ...
// Each icon with the round corners of the system at 180, 120, 60 and 29 px on light and dark ground, then a crowded screen (60 px) with the others round it.
import AppKit
let a = Array(CommandLine.arguments.dropFirst()), icons = a.dropFirst(2).map { NSImage(contentsOfFile: $0)! }
let others = a[1] == "-" ? [] : ((try? FileManager.default.contentsOfDirectory(atPath: a[1])) ?? []).filter { $0.hasSuffix(".jpg") }.sorted().prefix(23).map { NSImage(contentsOfFile: a[1] + "/" + $0)! }
let half = 640, rowH = 200, W = half * 2, H = rowH * icons.count + (others.isEmpty ? 0 : 400 * ((icons.count + 2) / 3))
let rep = NSBitmapImageRep(bitmapDataPlanes: nil, pixelsWide: W, pixelsHigh: H, bitsPerSample: 8, samplesPerPixel: 4, hasAlpha: true, isPlanar: false, colorSpaceName: .deviceRGB, bytesPerRow: 0, bitsPerPixel: 0)!
NSGraphicsContext.current = NSGraphicsContext(bitmapImageRep: rep); NSGraphicsContext.current!.imageInterpolation = .high
func put(_ i: NSImage, _ x: Int, _ y: Int, _ s: Int) { // y from the top
    let r = NSRect(x: x, y: H - y - s, width: s, height: s); NSGraphicsContext.saveGraphicsState(); NSBezierPath(roundedRect: r, xRadius: CGFloat(s) * 0.225, yRadius: CGFloat(s) * 0.225).addClip(); i.draw(in: r); NSGraphicsContext.restoreGraphicsState()
}
func fill(_ x: Int, _ y: Int, _ w: Int, _ h: Int, _ c: NSColor) { c.setFill(); NSRect(x: x, y: H - y - h, width: w, height: h).fill() }
for (n, i) in icons.enumerated() { for d in 0..<2 { let x = d * half, y = n * rowH; fill(x, y, half, rowH, d == 0 ? NSColor(white: 0.95, alpha: 1) : NSColor(white: 0.09, alpha: 1)); var p = x + 14; for s in [180, 120, 60, 29] { put(i, p, y + 10 + (180 - s) / 2, s); p += s + 26 } } }
if !others.isEmpty { for (n, i) in icons.enumerated() { let x = (n % 3) * W / 3, y = rowH * icons.count + (n / 3) * 400; fill(x, y, W / 3, 400, n % 2 == 0 ? NSColor(red: 0.75, green: 0.85, blue: 0.95, alpha: 1) : NSColor(white: 0.13, alpha: 1)); var o = 0; for k in 0..<24 { let q = k == 9 + n % 3 * 4 ? i : others[o % others.count]; if k != 9 + n % 3 * 4 { o += 1 }; put(q, x + 18 + (k % 5) * 80, y + 14 + (k / 5) * 76, 60) } } }
try! rep.representation(using: .png, properties: [:])!.write(to: URL(fileURLWithPath: a[0]))
