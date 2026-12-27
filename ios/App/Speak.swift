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
    /// Ends what is heard and plays the text. Without a clip that can be played `none` is told, on the main thread.
    func play(_ text: String, lang: String, none: @escaping @MainActor () -> Void) {
        let asked = CACurrentMediaTime()
        queue.async {
            self.end()
            guard let clip = self.open(Self.code(lang))?.clip(text), let p = try? AVAudioPlayer(data: clip) else { return Self.tell(none) }
            p.volume = self.volume
            guard p.play() else { return Self.tell(none) }
            self.player = p
            self.started?(p, CACurrentMediaTime() - asked)
        }
    }
    private static func tell(_ f: @escaping @MainActor () -> Void) { DispatchQueue.main.async { MainActor.assumeIsolated(f) } }
    private func end() { player?.stop(); player = nil }
    private func open(_ code: String) -> VoicePack? {
        if let pack, pack.code == code { return pack.pack }
        let p = Bundle.main.url(forResource: code, withExtension: "voice").flatMap(VoicePack.init)
        pack = (code, p)
        return p
    }
}

/// Speaks a short question (prototype/say.js): from the recordings in the app, and only where there is none with the voice of the device. Nothing is sent anywhere, and without either
/// the question is only seen. The category of the sound is not touched here: the silent switch and the microphone stay with Main.swift and Voice.swift.
@MainActor final class Speak {
    let clips = Clips()
    /// Made when a text has no recording. Only asking it whether it speaks held up the picture for 190 ms the first time.
    private var mouth: AVSpeechSynthesizer?
    /// A new sentence makes the older ones worthless that are still on their way.
    private var turn = 0
    /// Looking through all voices takes 50 to 80 ms, so each language is looked up once. A language that is here with nil has no voice on this device.
    private var found: [String: AVSpeechSynthesisVoice?] = [:]

    init() {
        #if DEBUG
        if ProcessInfo.processInfo.environment["QUIET"] != nil { clips.volume = 0 } // test runs make no noise
        #endif
        clips.warm(Bundle.main.preferredLocalizations.first ?? "en")
        NotificationCenter.default.addObserver(forName: UIApplication.didEnterBackgroundNotification, object: nil, queue: .main) { [weak self] _ in
            MainActor.assumeIsolated { self?.hush() }
        }
        // a voice was loaded or removed in the settings
        NotificationCenter.default.addObserver(forName: AVSpeechSynthesizer.availableVoicesDidChangeNotification, object: nil, queue: .main) { [weak self] _ in
            MainActor.assumeIsolated { self?.found = [:] }
        }
    }

    private func hush() {
        turn += 1
        clips.stop()
        mouth?.stopSpeaking(at: .immediate)
    }

    /// A new sentence ends the one before; an empty one only ends it. `lang` is the language of the page: "de", "zh", also "zh-Hans" or "es-MX" (which hears the Spanish recordings).
    func say(_ text: String, lang: String) {
        hush()
        guard !text.isEmpty, text.count < 200 else { return }
        let my = turn
        clips.play(text, lang: lang) { [weak self] in
            guard let self, my == turn else { return }
            device(text, lang: lang)
        }
    }

    /// The voice of the device.
    private func device(_ text: String, lang: String) {
        guard let voice = voice(lang) else { return }
        #if DEBUG
        NSLog("speak: no recording for \"%@\" (%@)", text, lang)
        #endif
        let u = AVSpeechUtterance(string: text)
        u.voice = voice
        u.rate = AVSpeechUtteranceDefaultSpeechRate * 0.88
        #if DEBUG
        if ProcessInfo.processInfo.environment["QUIET"] != nil { u.volume = 0 } // test runs make no noise
        #endif
        let m = mouth ?? AVSpeechSynthesizer()
        mouth = m
        m.speak(u)
    }

    private func voice(_ lang: String) -> AVSpeechSynthesisVoice? {
        if let known = found[lang] { return known }
        let v = Self.choose(lang)
        found[lang] = .some(v)
        return v
    }

    private static func choose(_ lang: String) -> AVSpeechSynthesisVoice? {
        let code = lang.lowercased().split(whereSeparator: { $0 == "-" || $0 == "_" }).first.map(String.init) ?? ""
        let usual = ["en": "en-US", "de": "de-DE", "fr": "fr-FR", "it": "it-IT", "ru": "ru-RU", "zh": "zh-CN", "es": spanish(lang)]
        guard let tag = usual[code] else { return nil }
        // Cantonese (zh-HK) is another language than the one that is written here
        let voices = AVSpeechSynthesisVoice.speechVoices().filter { $0.language.hasPrefix(code + "-") && $0.language != "zh-HK" && !$0.voiceTraits.contains(.isNoveltyVoice) }
        // Spanish and Chinese sound very different from place to place: there the place counts more than the quality
        let near = code == "es" || code == "zh" ? voices.filter { $0.language == tag } : voices
        // the best voice there is, else the usual one of the language, else any of the language, else none
        return near.filter { $0.quality != .default }.max { $0.quality.rawValue < $1.quality.rawValue }
            ?? near.first { $0.language == tag }.flatMap { _ in AVSpeechSynthesisVoice(language: tag) }
            ?? voices.first
    }

    /// The Spanish of the family: from the page if it names a place, else from the languages set on the device ("es-419", "es-MX", "es-DE").
    private static func spanish(_ lang: String) -> String {
        let tags = [lang] + Locale.preferredLanguages
        let place = tags.first { $0.lowercased().hasPrefix("es-") }?.split(separator: "-").last.map { $0.uppercased() } ?? ""
        let america: Set<String> = ["419", "MX", "US", "PR", "AR", "BO", "CL", "CO", "CR", "CU", "DO", "EC", "GT", "HN", "NI", "PA", "PE", "PY", "SV", "UY", "VE"]
        return america.contains(place) ? "es-MX" : "es-ES"
    }
}
