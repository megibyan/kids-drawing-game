import AVFoundation
import UIKit

/// Reads a short question aloud with the voice of the device (prototype/say.js). Nothing is sent anywhere, and without a voice the question is only seen.
@MainActor final class Speak {
    private let mouth = AVSpeechSynthesizer()

    init() {
        NotificationCenter.default.addObserver(forName: UIApplication.didEnterBackgroundNotification, object: nil, queue: .main) { [weak self] _ in
            MainActor.assumeIsolated { _ = self?.mouth.stopSpeaking(at: .immediate) }
        }
    }

    /// A new sentence ends the one before; an empty one only ends it.
    func say(_ text: String, german: Bool) {
        mouth.stopSpeaking(at: .immediate)
        guard !text.isEmpty, text.count < 200 else { return }
        let u = AVSpeechUtterance(string: text), code = german ? "de" : "en"
        let voices = AVSpeechSynthesisVoice.speechVoices().filter { $0.language.hasPrefix(code) && !$0.voiceTraits.contains(.isNoveltyVoice) }
        // the best voice there is, else the usual one of the language
        u.voice = voices.filter { $0.quality != .default }.max { $0.quality.rawValue < $1.quality.rawValue } ?? AVSpeechSynthesisVoice(language: german ? "de-DE" : "en-US")
        u.rate = AVSpeechUtteranceDefaultSpeechRate * 0.88
        #if DEBUG
        if ProcessInfo.processInfo.environment["QUIET"] != nil { u.volume = 0 } // test runs make no noise
        #endif
        mouth.speak(u)
    }
}
