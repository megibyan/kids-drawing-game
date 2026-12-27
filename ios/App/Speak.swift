import AVFoundation
import UIKit

/// Reads a short question aloud with the voice of the device (prototype/say.js). Nothing is sent anywhere, and without a voice for the language the question is only seen.
@MainActor final class Speak {
    private let mouth = AVSpeechSynthesizer()
    /// Looking through all voices takes 50 to 80 ms, so each language is looked up once. A language that is here with nil has no voice on this device.
    private var found: [String: AVSpeechSynthesisVoice?] = [:]

    init() {
        NotificationCenter.default.addObserver(forName: UIApplication.didEnterBackgroundNotification, object: nil, queue: .main) { [weak self] _ in
            MainActor.assumeIsolated { _ = self?.mouth.stopSpeaking(at: .immediate) }
        }
        // a voice was loaded or removed in the settings
        NotificationCenter.default.addObserver(forName: AVSpeechSynthesizer.availableVoicesDidChangeNotification, object: nil, queue: .main) { [weak self] _ in
            MainActor.assumeIsolated { self?.found = [:] }
        }
    }

    /// A new sentence ends the one before; an empty one only ends it. `lang` is the language of the page: "de", "zh", also "zh-Hans" or "es-MX".
    func say(_ text: String, lang: String) {
        mouth.stopSpeaking(at: .immediate)
        guard !text.isEmpty, text.count < 200, let voice = voice(lang) else { return }
        let u = AVSpeechUtterance(string: text)
        u.voice = voice
        u.rate = AVSpeechUtteranceDefaultSpeechRate * 0.88
        #if DEBUG
        if ProcessInfo.processInfo.environment["QUIET"] != nil { u.volume = 0 } // test runs make no noise
        #endif
        mouth.speak(u)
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
