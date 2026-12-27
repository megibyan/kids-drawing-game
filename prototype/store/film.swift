// Puts the shots of film.mjs together: H.264 886 x 1920, 30 pictures a second, sRGB/709, and AAC stereo 48 kHz. Only what macOS brings (AVFoundation).
// film <folder of the shots> <out.mp4> <music level 0-1> <sound level 0-1> shot:from:to:label ...  (labels: tag-<label>.png in that folder, as large as the film)       film check <file.mp4> says what is in a file
import AVFoundation
import AppKit
// FILM_SIZE=1200x1600: another size (iPad). The pictures may be larger, in the same shape: they are made smaller.
let A = CommandLine.arguments, SIZE = (ProcessInfo.processInfo.environment["FILM_SIZE"] ?? "886x1920").split(separator: "x").map { Int($0)! }, W = SIZE[0], H = SIZE[1], FPS = 30, RATE = 48000, FADE = 6
func fail(_ s: String) -> Never { print("FAIL", s); exit(1) }
if A[1] == "check" {
  let a = AVURLAsset(url: URL(fileURLWithPath: A[2])), sem = DispatchSemaphore(value: 0)
  Task {
    let d = try! await a.load(.duration).seconds; print("seconds", d)
    for t in try! await a.load(.tracks) {
      let (size, rate, form, br) = try! await t.load(.naturalSize, .nominalFrameRate, .formatDescriptions, .estimatedDataRate)
      let k = CMFormatDescriptionGetMediaSubType(form[0]), c = String([24, 16, 8, 0].map { Character(UnicodeScalar(UInt8((k >> $0) & 255))) })
      print(t.mediaType.rawValue, c, size, "fps", rate, "Mbit/s", br / 1e6, t.mediaType == .audio ? "channels \(CMAudioFormatDescriptionGetStreamBasicDescription(form[0])!.pointee.mChannelsPerFrame) Hz \(CMAudioFormatDescriptionGetStreamBasicDescription(form[0])!.pointee.mSampleRate)" : "")
    }
    let r = try! AVAssetReader(asset: a), v = try! await a.loadTracks(withMediaType: .video)[0], o = AVAssetReaderTrackOutput(track: v, outputSettings: nil); r.add(o); r.startReading()
    var n = 0; while let s = o.copyNextSampleBuffer() { n += CMSampleBufferGetNumSamples(s) }; print("pictures", n)
    let r2 = try! AVAssetReader(asset: a), t2 = try! await a.loadTracks(withMediaType: .audio)[0], o2 = AVAssetReaderTrackOutput(track: t2, outputSettings: [AVFormatIDKey: kAudioFormatLinearPCM, AVLinearPCMBitDepthKey: 32, AVLinearPCMIsFloatKey: true, AVLinearPCMIsNonInterleaved: false, AVLinearPCMIsBigEndianKey: false]); r2.add(o2); r2.startReading()
    var all = [Float](); while let s = o2.copyNextSampleBuffer(), let b = CMSampleBufferGetDataBuffer(s) { let l = CMBlockBufferGetDataLength(b); var f = [Float](repeating: 0, count: l / 4); CMBlockBufferCopyDataBytes(b, atOffset: 0, dataLength: l, destination: &f); all += f }
    print("peak dBFS", 20 * log10(all.map(abs).max() ?? 0)); let step = RATE * 2
    print("loudness of every second, dBFS:", stride(from: 0, to: all.count - step, by: step).map { i in Int((10 * log10(all[i..<i + step].reduce(0) { $0 + $1 * $1 } / Float(step) + 1e-9)).rounded()) })
    sem.signal()
  }
  sem.wait(); exit(0)
}
if A[1] == "poster" { // film poster <file.mp4> <out.jpg> <second>
  let g = AVAssetImageGenerator(asset: AVURLAsset(url: URL(fileURLWithPath: A[2]))), sem = DispatchSemaphore(value: 0); g.requestedTimeToleranceBefore = .zero; g.requestedTimeToleranceAfter = .zero
  Task { let im = try! await g.image(at: CMTime(seconds: Double(A[4])!, preferredTimescale: 600)).image, d = CGImageDestinationCreateWithURL(URL(fileURLWithPath: A[3]) as CFURL, "public.jpeg" as CFString, 1, nil)!; CGImageDestinationAddImage(d, im, nil); CGImageDestinationFinalize(d); sem.signal() }
  sem.wait(); exit(0)
}
if A[1] == "sheet" { // film sheet <file.mp4> <out.jpg> <every n-th picture> [columns] : a contact sheet of the finished film, the second written on each
  let a = AVURLAsset(url: URL(fileURLWithPath: A[2])), every = Int(A[4])!, cols = A.count > 5 ? Int(A[5])! : 13, sem = DispatchSemaphore(value: 0)
  Task {
    let g = AVAssetImageGenerator(asset: a); g.requestedTimeToleranceBefore = .zero; g.requestedTimeToleranceAfter = .zero; let n = Int((try! await a.load(.duration).seconds * Double(FPS)).rounded())
    let l = Array(stride(from: 0, to: n, by: every)), w = H * 3 > W * 5 ? 200 : 260, h = w * H / W, rows = (l.count + cols - 1) / cols, X = cols * (w + 8) + 8, Y = rows * (h + 26) + 8
    let c = CGContext(data: nil, width: X, height: Y, bitsPerComponent: 8, bytesPerRow: 0, space: CGColorSpace(name: CGColorSpace.sRGB)!, bitmapInfo: CGImageAlphaInfo.noneSkipLast.rawValue)!
    c.setFillColor(CGColor(red: 0.12, green: 0.12, blue: 0.15, alpha: 1)); c.fill(CGRect(x: 0, y: 0, width: X, height: Y)); c.interpolationQuality = .high
    for (k, f) in l.enumerated() {
      let im = try! await g.image(at: CMTime(value: CMTimeValue(f), timescale: CMTimeScale(FPS))).image, x = 8 + (k % cols) * (w + 8), y = Y - (k / cols + 1) * (h + 26)
      c.draw(im, in: CGRect(x: x, y: y, width: w, height: h)); NSGraphicsContext.current = NSGraphicsContext(cgContext: c, flipped: false)
      NSString(string: String(format: "%.1f s", Double(f) / Double(FPS))).draw(at: NSPoint(x: x, y: y + h + 2), withAttributes: [.font: NSFont.boldSystemFont(ofSize: 14), .foregroundColor: NSColor.white])
    }
    let d = CGImageDestinationCreateWithURL(URL(fileURLWithPath: A[3]) as CFURL, "public.jpeg" as CFString, 1, nil)!; CGImageDestinationAddImage(d, c.makeImage()!, [kCGImageDestinationLossyCompressionQuality: 0.88] as CFDictionary); CGImageDestinationFinalize(d); sem.signal()
  }
  sem.wait(); exit(0)
}
struct Shot { let dir: String, from: Int, to: Int, tag: CGImage?; var n: Int { to - from } }
func label(_ p: String) -> CGImage { guard let s = CGImageSourceCreateWithURL(URL(fileURLWithPath: p) as CFURL, nil), let i = CGImageSourceCreateImageAtIndex(s, 0, nil) else { fail("no label " + p) }; return i }
let dir = A[1], shots = A[5...].map { q -> Shot in let p = q.split(separator: ":"); return Shot(dir: dir + "/" + p[0], from: Int(p[1])!, to: Int(p[2])!, tag: p.count > 3 ? label(dir + "/tag-" + p[3] + ".png") : nil) }
func floats(_ p: String) -> [Float] { guard let d = FileManager.default.contents(atPath: p) else { return [] }; return d.withUnsafeBytes { Array($0.bindMemory(to: Float.self)) } }
func sound(_ d: String) -> [Float] { var o = [Float](), i = 0; while FileManager.default.fileExists(atPath: "\(d)/sound-\(i).f32") { var f = floats("\(d)/sound-\(i).f32"); let n = f.count; for k in 0..<min(480, n / 2) { f[k] *= Float(k) / 480; f[n - 1 - k] *= Float(k) / 480 }; o += f; i += 1 }; return o }
// a shot begins in the last FADE pictures of the one before
var starts = [Int](), total = 0
for (i, s) in shots.enumerated() { let a = i == 0 ? 0 : total - FADE; starts.append(a); total = a + s.n }
var mix = [Float](repeating: 0, count: total * RATE / FPS * 2)
let per = RATE / FPS, music = sound(dir + "/music"), ml = Float(A[3])!, sl = Float(A[4])!
if music.isEmpty { print("no music") }
for i in 0..<mix.count where i < music.count { let t = Float(i / 2) / Float(RATE), e = Float(total) / Float(FPS); mix[i] += music[i] * ml * min(1, t / 0.4) * min(1, max(0, (e - t) / 1.6)) }
for (k, s) in shots.enumerated() {
  let q = sound(s.dir), off = s.from * per * 2, n = s.n * per * 2, f = Float(FADE * per * 2)
  if q.isEmpty { print("no sound", s.dir) }
  for i in 0..<n where off + i < q.count && starts[k] * per * 2 + i < mix.count { let last = k == shots.count - 1 ? Float(24000) : f; mix[starts[k] * per * 2 + i] += q[off + i] * sl * min(1, Float(i) / 960) * min(1, Float(n - i) / last) }
}
let top = mix.map(abs).max()!; print("peak before the limit", top); if top > 0.84 { let g = 0.84 / top; for i in 0..<mix.count { mix[i] *= g } }
func picture(_ s: Shot, _ i: Int) -> CGImage {
  let p = String(format: "%@/%04d.jpg", s.dir, s.from + i)
  guard let src = CGImageSourceCreateWithURL(URL(fileURLWithPath: p) as CFURL, nil), let im = CGImageSourceCreateImageAtIndex(src, 0, nil) else { fail("no picture " + p) }
  if im.width < W || abs(im.width * H - im.height * W) > im.height { fail("\(p) is \(im.width) x \(im.height)") }; return im
}
let url = URL(fileURLWithPath: A[2]); try? FileManager.default.removeItem(at: url)
let w = try! AVAssetWriter(outputURL: url, fileType: .mp4); w.shouldOptimizeForNetworkUse = true
let v = AVAssetWriterInput(mediaType: .video, outputSettings: [AVVideoCodecKey: AVVideoCodecType.h264, AVVideoWidthKey: W, AVVideoHeightKey: H,
  AVVideoColorPropertiesKey: [AVVideoColorPrimariesKey: AVVideoColorPrimaries_ITU_R_709_2, AVVideoTransferFunctionKey: AVVideoTransferFunction_ITU_R_709_2, AVVideoYCbCrMatrixKey: AVVideoYCbCrMatrix_ITU_R_709_2],
  AVVideoCompressionPropertiesKey: [AVVideoAverageBitRateKey: 11_500_000, AVVideoProfileLevelKey: AVVideoProfileLevelH264High40, AVVideoExpectedSourceFrameRateKey: FPS, AVVideoMaxKeyFrameIntervalKey: FPS]])
let px = AVAssetWriterInputPixelBufferAdaptor(assetWriterInput: v, sourcePixelBufferAttributes: [kCVPixelBufferPixelFormatTypeKey as String: kCVPixelFormatType_32BGRA, kCVPixelBufferWidthKey as String: W, kCVPixelBufferHeightKey as String: H])
let au = AVAssetWriterInput(mediaType: .audio, outputSettings: [AVFormatIDKey: kAudioFormatMPEG4AAC, AVNumberOfChannelsKey: 2, AVSampleRateKey: RATE, AVEncoderBitRateKey: 256000])
w.add(v); w.add(au); if !w.startWriting() { fail("\(w.error!)") }; w.startSession(atSourceTime: .zero)
let space = CGColorSpace(name: CGColorSpace.sRGB)!, box = CGRect(x: 0, y: 0, width: W, height: H), g = DispatchGroup()
g.enter(); var n = 0
v.requestMediaDataWhenReady(on: DispatchQueue(label: "v")) {
  while v.isReadyForMoreMediaData {
    if n == total { v.markAsFinished(); g.leave(); return }
    autoreleasepool {
      var b: CVPixelBuffer?; CVPixelBufferPoolCreatePixelBuffer(nil, px.pixelBufferPool!, &b); let p = b!; CVPixelBufferLockBaseAddress(p, [])
      let c = CGContext(data: CVPixelBufferGetBaseAddress(p), width: W, height: H, bitsPerComponent: 8, bytesPerRow: CVPixelBufferGetBytesPerRow(p), space: space, bitmapInfo: CGImageAlphaInfo.noneSkipFirst.rawValue | CGBitmapInfo.byteOrder32Little.rawValue)!
      for (k, s) in shots.enumerated() where n >= starts[k] && n < starts[k] + s.n { let i = n - starts[k]; c.interpolationQuality = .high; c.setAlpha(k > 0 && i < FADE ? CGFloat(i + 1) / CGFloat(FADE + 1) : 1); c.draw(picture(s, i), in: box) }
      // the label stands still over all cuts; where it changes, the new one comes with the new shot
      let k = starts.lastIndex { $0 <= n }!, i = n - starts[k], same = k == 0 || A[5 + k].split(separator: ":").last == A[4 + k].split(separator: ":").last, part = same || i >= FADE ? 1 : CGFloat(i + 1) / CGFloat(FADE + 1)
      for (t, a) in [(k > 0 ? shots[k - 1].tag : nil, 1 - part), (shots[k].tag, part)] { if let t, a > 0 { c.setAlpha(a); c.draw(t, in: box) } }
      CVPixelBufferUnlockBaseAddress(p, []); if !px.append(p, withPresentationTime: CMTime(value: CMTimeValue(n), timescale: CMTimeScale(FPS))) { fail("\(w.error!)") }; n += 1
    }
  }
}
g.enter(); var at = 0
var d = AudioStreamBasicDescription(mSampleRate: Double(RATE), mFormatID: kAudioFormatLinearPCM, mFormatFlags: kAudioFormatFlagIsFloat | kAudioFormatFlagIsPacked, mBytesPerPacket: 8, mFramesPerPacket: 1, mBytesPerFrame: 8, mChannelsPerFrame: 2, mBitsPerChannel: 32, mReserved: 0), fd: CMAudioFormatDescription?
CMAudioFormatDescriptionCreate(allocator: nil, asbd: &d, layoutSize: 0, layout: nil, magicCookieSize: 0, magicCookie: nil, extensions: nil, formatDescriptionOut: &fd)
au.requestMediaDataWhenReady(on: DispatchQueue(label: "a")) {
  while au.isReadyForMoreMediaData {
    let left = mix.count / 2 - at; if left <= 0 { au.markAsFinished(); g.leave(); return }
    let k = min(4800, left), bytes = k * 8; var bb: CMBlockBuffer?, sb: CMSampleBuffer?
    CMBlockBufferCreateWithMemoryBlock(allocator: nil, memoryBlock: nil, blockLength: bytes, blockAllocator: nil, customBlockSource: nil, offsetToData: 0, dataLength: bytes, flags: 0, blockBufferOut: &bb)
    mix.withUnsafeBytes { _ = CMBlockBufferReplaceDataBytes(with: $0.baseAddress! + at * 8, blockBuffer: bb!, offsetIntoDestination: 0, dataLength: bytes) }
    CMAudioSampleBufferCreateReadyWithPacketDescriptions(allocator: nil, dataBuffer: bb!, formatDescription: fd!, sampleCount: k, presentationTimeStamp: CMTime(value: CMTimeValue(at), timescale: CMTimeScale(RATE)), packetDescriptions: nil, sampleBufferOut: &sb)
    if !au.append(sb!) { fail("\(w.error!)") }; at += k
  }
}
g.wait(); let done = DispatchSemaphore(value: 0); w.endSession(atSourceTime: CMTime(value: CMTimeValue(total), timescale: CMTimeScale(FPS))); w.finishWriting { done.signal() }; done.wait()
if w.status != .completed { fail("\(w.error!)") }; print("ok", total, "pictures", Double(total) / Double(FPS), "s")
