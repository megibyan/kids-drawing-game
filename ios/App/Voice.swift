import AVFoundation
import UIKit

/// The child's own voice for a play, asked for by prototype/voice.js. Files stay in this app on this device: not in the saves, not in iCloud, not in the
/// backup. Nothing here runs before a grown-up has switched it on, and every fault only means "no voice".
final class Voice: NSObject, @unchecked Sendable { // everything below is touched on `queue` only
    private static let most = 30.0, least = 0.3, room = 60
    private let queue = DispatchQueue(label: "voice", qos: .userInitiated)
    private let dir = URL.applicationSupportDirectory.appending(path: "voices")
    private let fresh = FileManager.default.temporaryDirectory.appending(path: "voice-new.m4a")
    private var recorder: AVAudioRecorder?, player: AVAudioPlayer?
    private var id = "", limit: DispatchWorkItem?
    /// seconds of a recording that reached the limit before the page stopped it
    private var ended = 0.0
    private let store: Store
    private var on: Bool { store.get("voice-on") != nil }

    init(store: Store) {
        self.store = store
        super.init()
        let c = NotificationCenter.default
        c.addObserver(self, selector: #selector(interrupted), name: AVAudioSession.interruptionNotification, object: nil)
        c.addObserver(self, selector: #selector(quiet), name: AVAudioSession.mediaServicesWereResetNotification, object: nil)
        c.addObserver(self, selector: #selector(quiet), name: UIApplication.didEnterBackgroundNotification, object: nil)
    }

    /// What the starting page is told: false only when it is switched on here and the permission was taken back in the settings.
    var possible: Bool { !on || AVAudioApplication.shared.recordPermission == .granted }

    func answer(_ go: String, id: String, at: Double, ids: [String]) async -> Any {
        if go == "allow" { return await AVAudioApplication.requestRecordPermission() }
        return await withCheckedContinuation { (c: CheckedContinuation<Any, Never>) in
            queue.async { [self] in
                switch go {
                case "record": c.resume(returning: record(id))
                case "stop": c.resume(returning: stop())
                case "play": c.resume(returning: play(id, at))
                case "hush": player?.stop(); player = nil; c.resume(returning: true)
                case "drop": ended = 0; finish(false); c.resume(returning: true)
                case "level": c.resume(returning: level().map { $0 as Any } ?? false)
                case "keep": keep(ids); c.resume(returning: true)
                case "forget": halt(); keep([]); c.resume(returning: true)
                default: c.resume(returning: false)
                }
            }
        }
    }

    /// The game is left, the page starts anew, a call comes in: no recording and no voice goes on.
    @objc func quiet() { queue.async { self.halt() } }
    @objc private func interrupted(_ n: Notification) {
        if n.userInfo?[AVAudioSessionInterruptionTypeKey] as? UInt == AVAudioSession.InterruptionType.began.rawValue { quiet() }
    }
    private func halt() { player?.stop(); player = nil; ended = 0; finish(false) }

    private func file(_ id: String) -> URL { dir.appending(path: id + ".m4a") }
    private func names() -> [String] { (try? FileManager.default.contentsOfDirectory(atPath: dir.path)) ?? [] }
    private func note(_ s: String) {
        #if DEBUG
        let a = AVAudioSession.sharedInstance()
        NSLog("voice: %@ | session %@ options %lu", s, a.category.rawValue, a.categoryOptions.rawValue)
        #endif
    }

    private func record(_ id: String) -> Bool {
        player?.stop(); player = nil
        finish(true)
        ended = 0
        guard on, !id.isEmpty, id.allSatisfy({ $0.isLetter || $0.isNumber || $0 == "-" || $0 == "_" }), AVAudioApplication.shared.recordPermission == .granted else { return false }
        let there = names()
        guard there.count < Self.room || there.contains(id + ".m4a") else { return false }
        note("before recording")
        do {
            // mixWithOthers: the music of the page goes on. Without the speaker option it would come out of the earpiece.
            try AVAudioSession.sharedInstance().setCategory(.playAndRecord, options: [.mixWithOthers, .defaultToSpeaker, .allowBluetoothA2DP])
            try AVAudioSession.sharedInstance().setActive(true)
            guard AVAudioSession.sharedInstance().isInputAvailable else { back(); return false }
            let r = try AVAudioRecorder(url: fresh, settings: [
                AVFormatIDKey: kAudioFormatMPEG4AAC, AVSampleRateKey: 24000, AVNumberOfChannelsKey: 1, AVEncoderBitRateKey: 32000,
            ])
            r.isMeteringEnabled = true
            guard r.record(forDuration: Self.most) else { r.deleteRecording(); back(); return false }
            recorder = r
            self.id = id
            let w = DispatchWorkItem { [weak self] in guard let self, recorder === r else { return }; ended = finish(true) }
            limit = w
            queue.asyncAfter(deadline: .now() + Self.most + 0.2, execute: w)
            note("recording \(id)")
            return true
        } catch {
            note("no recording: \(error)")
            back()
            return false
        }
    }
    /// How loud it is just now, in dB: the microphone while it records, else the voice that plays. nil = neither. Only this number, nothing that was said.
    private func level() -> Double? {
        if let r = recorder { guard r.isRecording else { return nil }; r.updateMeters(); return Double(r.averagePower(forChannel: 0)) }
        if let p = player { guard p.isPlaying else { return nil }; p.updateMeters(); return Double(p.averagePower(forChannel: 0)) }
        return nil
    }
    private func stop() -> Double {
        let s = recorder == nil ? ended : finish(true)
        ended = 0
        return s
    }
    /// Ends what is being recorded. The older one with the same name is replaced only by a file that can be read again.
    @discardableResult private func finish(_ well: Bool) -> Double {
        guard let r = recorder else { return 0 }
        recorder = nil
        limit?.cancel(); limit = nil
        r.stop()
        back()
        let files = FileManager.default
        defer { try? files.removeItem(at: fresh) }
        guard well, let s = try? AVAudioPlayer(contentsOf: fresh).duration, s >= Self.least else { note("nothing kept"); return 0 }
        do {
            try files.createDirectory(at: dir, withIntermediateDirectories: true)
            var d = dir, v = URLResourceValues()
            v.isExcludedFromBackup = true
            try d.setResourceValues(v)
            if files.fileExists(atPath: file(id).path) { _ = try files.replaceItemAt(file(id), withItemAt: fresh) } else { try files.moveItem(at: fresh, to: file(id)) }
        } catch { note("not kept: \(error)"); return 0 }
        note("kept \(id), \(s) s")
        return min(s, Self.most)
    }
    /// The one category of this app, as Main.swift sets it at the start. The session stays active: ending it could stop the music.
    private func back() { try? AVAudioSession.sharedInstance().setCategory(.playback, options: .mixWithOthers) }

    private func play(_ id: String, _ at: Double) -> Bool {
        player?.stop(); player = nil
        guard on, recorder == nil, names().contains(id + ".m4a"), let p = try? AVAudioPlayer(contentsOf: file(id)), at < p.duration else { return false }
        #if DEBUG
        if ProcessInfo.processInfo.environment["QUIET"] != nil { p.volume = 0 } // test runs make no noise
        #endif
        p.currentTime = at
        p.isMeteringEnabled = true
        guard p.play() else { return false }
        player = p
        note("playing \(id) from \(at) of \(p.duration) s")
        #if DEBUG
        queue.asyncAfter(deadline: .now() + 0.5) { [weak p] in if let p { NSLog("voice: 0.5 s later at %.2f, playing %d", p.currentTime, p.isPlaying ? 1 : 0) } }
        #endif
        return true
    }
    private func keep(_ ids: [String]) {
        for n in names() where !ids.contains(String(n.dropLast(4))) { try? FileManager.default.removeItem(at: dir.appending(path: n)) }
    }
}
