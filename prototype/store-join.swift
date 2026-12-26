// The picture "a drawing becomes alive": two pictures of the real game (store.mjs alive-a and alive-b), a slanted white line between them.
// swiftc -O store-join.swift -o out/join; out/join drawing.png alive.png out.png <drawing moved up> <alive moved down>   (shares of the height) <left end of the line>
import AppKit
let a = CommandLine.arguments, A = NSBitmapImageRep(data: try! Data(contentsOf: URL(fileURLWithPath: a[1])))!, B = NSBitmapImageRep(data: try! Data(contentsOf: URL(fileURLWithPath: a[2])))!, W = CGFloat(A.pixelsWide), H = CGFloat(A.pixelsHigh), up = CGFloat(Double(a[4])!), down = CGFloat(Double(a[5])!), at = CGFloat(Double(a[6])!)
let c = CGContext(data: nil, width: Int(W), height: Int(H), bitsPerComponent: 8, bytesPerRow: 0, space: CGColorSpace(name: CGColorSpace.sRGB)!, bitmapInfo: CGImageAlphaInfo.noneSkipLast.rawValue)!
c.draw(B.cgImage!, in: CGRect(x: 0, y: -down * H, width: W, height: H))
let l = CGPoint(x: 0, y: at * H), r = CGPoint(x: W, y: (at + 0.09) * H) // from the bottom
c.saveGState(); c.beginPath(); c.addLines(between: [l, r, CGPoint(x: W, y: H), CGPoint(x: 0, y: H)]); c.closePath(); c.clip(); c.draw(A.cgImage!, in: CGRect(x: 0, y: up * H, width: W, height: H)); c.restoreGState()
c.setStrokeColor(CGColor(red: 1, green: 1, blue: 1, alpha: 1)); c.setLineWidth(W * 0.022); c.move(to: CGPoint(x: -20, y: l.y - 20 * (r.y - l.y) / W)); c.addLine(to: CGPoint(x: W + 20, y: r.y + 20 * (r.y - l.y) / W)); c.strokePath()
let d = CGImageDestinationCreateWithURL(URL(fileURLWithPath: a[3]) as CFURL, "public.png" as CFString, 1, nil)!; CGImageDestinationAddImage(d, c.makeImage()!, nil); CGImageDestinationFinalize(d)
