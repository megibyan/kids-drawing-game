import CoreGraphics
import CoreImage
import Foundation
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

#if os(iOS)
import AVFoundation
import UIKit
import WebKit

/// One picture of a source, upright and mirrored, with its numbers when the source knows them.
struct FaceShot {
    var image: CIImage
    var face: FaceNow?
}

/// Where the pictures come from. Everything is called on the queue of `Face`; `shot` is called there too.
protocol FaceSource: AnyObject {
    /// false: this source can give no picture
    func start(_ shot: @escaping (FaceShot) -> Void) -> Bool
    func stop()
}

final class Face: NSObject, @unchecked Sendable { // everything below is touched on `queue` only, except `web`, which belongs to the main thread
    private static let rate = 24.0, silence = 6.0, patience = 4.0
    private let queue = DispatchQueue(label: "face", qos: .userInitiated)
    private let paint = CIContext(options: [.cacheIntermediates: false])
    private let srgb = CGColorSpace(name: CGColorSpace.sRGB)!
    private var source: (any FaceSource)?
    private var size = 256.0, run = 0, busy = false, next = 0.0, heard = 0.0
    private var waiting: [CheckedContinuation<Any, Never>] = []
    private var dog: DispatchSourceTimer?
    @MainActor private weak var web: WKWebView?

    override init() {
        super.init()
        NotificationCenter.default.addObserver(self, selector: #selector(quiet), name: UIApplication.didEnterBackgroundNotification, object: nil)
    }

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
        let size = (d["size"] as? NSNumber)?.doubleValue ?? 256
        return await withCheckedContinuation { (c: CheckedContinuation<Any, Never>) in
            queue.async { [self] in
                heard = Self.now
                switch go {
                case "start": start(size, c)
                case "look": c.resume(returning: look())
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
        guard Self.test != nil || AVCaptureDevice.authorizationStatus(for: .video) == .authorized, let s = pick() else { c.resume(returning: false); return }
        run += 1; busy = false; next = 0
        source = s
        let mine = run
        guard s.start({ [weak self] in self?.take($0, mine) }) else { halt(); c.resume(returning: false); return }
        waiting.append(c)
        queue.asyncAfter(deadline: .now() + Self.patience) { [weak self] in if let self, run == mine, next == 0 { halt() } } // no picture came
        let t = DispatchSource.makeTimerSource(queue: queue)
        t.schedule(deadline: .now() + 1, repeating: 1)
        t.setEventHandler { [weak self] in if let self, Self.now - heard > Self.silence { halt() } }
        t.resume()
        dog = t
    }
    private func halt() {
        source?.stop(); source = nil
        dog?.cancel(); dog = nil
        run += 1; busy = false; next = 0
        paint.clearCaches()
        for c in waiting { c.resume(returning: false) }
        waiting = []
    }
    private func pick() -> (any FaceSource)? {
        #if DEBUG
        if Self.test == "doll" { return FaceDoll(queue) }
        #endif
        return nil
    }

    private func take(_ s: FaceShot, _ mine: Int) {
        let now = Self.now
        guard run == mine, now >= next else { return }
        next = max(next + 1 / Self.rate, now - 1 / Self.rate)
        for c in waiting { c.resume(returning: true) }
        waiting = []
        guard !busy else { return }
        let e = s.image.extent, side = min(e.width, e.height), k = size / side
        let square = s.image.cropped(to: CGRect(x: e.midX - side / 2, y: e.midY - side / 2, width: side, height: side))
            .transformed(by: CGAffineTransform(translationX: side / 2 - e.midX, y: side / 2 - e.midY).concatenating(CGAffineTransform(scaleX: k, y: k)))
            .cropped(to: CGRect(x: 0, y: 0, width: size, height: size))
        guard let j = paint.jpegRepresentation(of: square, colorSpace: srgb, options: [kCGImageDestinationLossyCompressionQuality as CIImageRepresentationOption: 0.6]) else { return }
        let text = j.base64EncodedString(), f = s.face?.page
        busy = true
        Task { @MainActor in self.send(text, f, mine) }
    }
    @MainActor private func send(_ j: String, _ f: [String: Double]?, _ mine: Int) {
        let done: @Sendable () -> Void = { self.queue.async { if self.run == mine { self.busy = false } } }
        guard let web else { done(); return }
        web.callAsyncJavaScript("window.faceIn && window.faceIn({ j, f });", arguments: ["j": j, "f": f ?? NSNull()], in: nil, in: .page) { _ in done() }
    }

    private var asked = 0
    private func look() -> Any {
        #if DEBUG
        if source is FaceDoll { asked += 1; return FaceDoll.looks[(asked - 1) % FaceDoll.looks.count] }
        #endif
        return NSNull()
    }
}

#if DEBUG
/// A simple moving cartoon face with made-up values, for the simulator.
final class FaceDoll: FaceSource {
    private let queue: DispatchQueue
    private var timer: DispatchSourceTimer?
    init(_ q: DispatchQueue) { queue = q }

    static let looks: [[String: Any]] = [
        ["skin": "#e0ac85", "hair": "#6b4226", "hairSure": 0.9, "bald": 0.0, "len": 0.55, "curl": 0.2, "up": 0.0, "glasses": 0.0, "iris": "#5b7a4a",
         "faceRatio": 1.08, "eyeRatio": 0.42, "eyeSize": 0.2, "light": 0.9, "tags": [String: Double]()],
        ["skin": "#5a3825", "hair": "#17110e", "hairSure": 0.85, "bald": 0.0, "len": 0.1, "curl": 0.9, "up": 0.4, "glasses": 0.0, "iris": "#2f1c12",
         "faceRatio": 1.12, "eyeRatio": 0.45, "eyeSize": 0.21, "light": 0.8, "tags": [String: Double]()],
        ["skin": "#f3d9c6", "hair": "#d9b36a", "hairSure": 0.8, "bald": 0.0, "len": 1.0, "curl": 0.1, "up": 0.0, "glasses": 0.9, "iris": "#6f93ad",
         "faceRatio": 1.0, "eyeRatio": 0.4, "eyeSize": 0.19, "light": 0.95, "tags": ["eyeglasses": 0.9]],
        ["skin": "#b98056", "hair": NSNull(), "hairSure": 0.0, "bald": 1.0, "len": 0.0, "curl": 0.0, "up": 0.0, "glasses": 0.0, "iris": NSNull(),
         "faceRatio": 1.05, "eyeRatio": 0.38, "eyeSize": 0.2, "light": 0.5, "tags": [String: Double]()],
    ]

    func start(_ shot: @escaping (FaceShot) -> Void) -> Bool {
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
#endif
#endif
