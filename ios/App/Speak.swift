import AVFoundation
import UIKit

/// The recordings of one language (prototype/voices/README.md): "WDV1", the length of the list, the list { text: [start, length] }, then the clips. Who speaks in it is not known here.
struct VoicePack {
    let data: Data // mapped: only the clips that are played are read
    let clips: [String: Range<Int>]

    init?(_ url: URL) {
        guard let d = try? Data(contentsOf: url, options: .alwaysMapped), d.count > 8, d.prefix(4) == Data("WDV1".utf8) else { return nil }
        let from = 8 + d[4..<8].reversed().reduce(0) { $0 << 8 | Int($1) }
        guard from <= d.count, let list = try? JSONSerialization.jsonObject(with: d[8..<from]) as? [String: [Int]] else { return nil }
        data = d
        clips = list.compactMapValues { at in
            guard at.count == 2, at[0] >= 0, at[1] > 0, from + at[0] + at[1] <= d.count else { return nil }
            return from + at[0]..<from + at[0] + at[1]
        }
    }
    func clip(_ text: String) -> Data? { clips[text].map { data.subdata(in: $0) } }
}

/// Plays the clips. Everything happens on a queue of its own, one after the other: opening a pack and starting a sound never hold up the picture.
final class Clips: @unchecked Sendable {
    private let queue = DispatchQueue(label: "clips", qos: .userInitiated)
    private var pack: (code: String, pack: VoicePack?)?
    private var player: AVAudioPlayer?
    /// Turned off for test runs.
    var volume: Float = 1
    /// for tests: the player that was just started, and how long it took since it was asked for
    var started: (@Sendable (AVAudioPlayer, Double) -> Void)?

    static func code(_ lang: String) -> String { lang.lowercased().split { $0 == "-" || $0 == "_" }.first.map(String.init) ?? "" }

    /// Opens the pack before the first question.
    func warm(_ lang: String) { queue.async { _ = self.open(Self.code(lang)) } }
    func stop() { queue.async { self.end() } }
    /// Ends what is heard and plays the text. Without a clip that can be played there is silence.
    func play(_ text: String, lang: String) {
        let asked = CACurrentMediaTime()
        queue.async {
            self.end()
            guard let clip = self.open(Self.code(lang))?.clip(text), let p = try? AVAudioPlayer(data: clip) else {
                #if DEBUG
                NSLog("speak: no recording for \"%@\" (%@)", text, lang)
                #endif
                return
            }
            p.volume = self.volume
            guard p.play() else { return }
            self.player = p
            self.started?(p, CACurrentMediaTime() - asked)
        }
    }
    private func end() { player?.stop(); player = nil }
    private func open(_ code: String) -> VoicePack? {
        if let pack, pack.code == code { return pack.pack }
        let p = Bundle.main.url(forResource: code, withExtension: "voice").flatMap(VoicePack.init)
        pack = (code, p)
        return p
    }
}

/// Speaks a short question (prototype/say.js): from the recordings in the app, never with a voice of the device. Nothing is sent anywhere, and without a recording the question is
/// only seen. The category of the sound is not touched here: the silent switch and the microphone stay with Main.swift and Voice.swift.
@MainActor final class Speak {
    let clips = Clips()

    init() {
        #if DEBUG
        if ProcessInfo.processInfo.environment["QUIET"] != nil { clips.volume = 0 } // test runs make no noise
        #endif
        clips.warm(Bundle.main.preferredLocalizations.first ?? "en")
        NotificationCenter.default.addObserver(forName: UIApplication.didEnterBackgroundNotification, object: nil, queue: .main) { [weak self] _ in
            MainActor.assumeIsolated { self?.clips.stop() }
        }
    }

    /// A new sentence ends the one before; an empty one only ends it. `lang` is the language of the page: "de", "zh", also "zh-Hans" or "es-MX" (which hears the Spanish recordings).
    func say(_ text: String, lang: String) {
        guard !text.isEmpty, text.count < 200 else { return clips.stop() }
        clips.play(text, lang: lang)
    }
}
