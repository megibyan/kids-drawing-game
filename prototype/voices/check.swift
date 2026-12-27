// Runs the player of the app in a simulator, without a sound: ./voices/check.sh [folder with the packs]. Built from ios/App/Speak.swift as it is.
import AVFoundation
import UIKit
setenv("QUIET", "1", 1)
var bad = 0
func ok(_ s: String, _ c: Bool) { if !c { bad += 1 }; print(c ? "  ok  " : " FAIL ", s) }
final class Note: @unchecked Sendable { var p: AVAudioPlayer?; var times: [Double] = []; var n = 0 }
@MainActor func wait(_ s: Double) { RunLoop.main.run(until: Date().addingTimeInterval(s)) }
@MainActor func run() {
    try? AVAudioSession.sharedInstance().setCategory(.playback, options: .mixWithOthers)
    let lists = try! JSONSerialization.jsonObject(with: Data(contentsOf: Bundle.main.url(forResource: "lists", withExtension: "json")!)) as! [String: [String]]
    let speak = Speak(), note = Note()
    speak.clips.started = { p, t in note.p = p; note.times.append(t); note.n += 1 }
    for (lang, texts) in lists.sorted(by: { $0.key < $1.key }) {
        let pack = Bundle.main.url(forResource: lang, withExtension: "voice").flatMap(VoicePack.init)
        var none = 0, odd = 0, long = 0.0, all = 0.0, count = 0.0
        for t in texts {
            guard let c = pack?.clip(t), let p = try? AVAudioPlayer(data: c) else { none += 1; continue }
            if p.duration < 0.25 || p.duration > 9 || p.numberOfChannels != 1 { odd += 1 }
            all += p.duration; long = max(long, p.duration)
            if let n = Int(t), n <= 20 { count = max(count, p.duration) }
        }
        ok("\(lang): \(texts.count) texts, \(none) without a clip, \(odd) odd; \(Int(all)) s, longest \(String(format: "%.2f", long)) s, numbers to 20 at most \(String(format: "%.2f", count)) s", none == 0 && odd == 0)
    }
    wait(0.5)
    // say(): the time from the call to the start, and how long the main thread is held up
    var held = 0.0
    for (i, lang) in ["de", "de", "de", "zh-Hans", "zh", "es-MX", "es-419", "fr", "it", "ru", "en-US", "en"].enumerated() {
        let l = lists[Clips.code(lang)]!, before = note.n, t = CACurrentMediaTime()
        speak.say(l[(i * 37) % l.count], lang: lang)
        held = max(held, CACurrentMediaTime() - t)
        wait(0.25)
        ok("\(lang): a clip starts, \(Int((note.times.last ?? 9) * 1000)) ms", note.n == before + 1 && note.p?.isPlaying == true)
    }
    ok("the main thread is held up \(String(format: "%.1f", held * 1000)) ms at most", held < 0.016)
    ok("started within \(Int((note.times.max() ?? 9) * 1000)) ms, 100 at most", (note.times.max() ?? 9) < 0.1)
    let old = note.p
    speak.say(lists["en"]!.last!, lang: "en"); wait(0.2)
    ok("a new sentence ends the one before", old?.isPlaying == false && note.p !== old && note.p?.isPlaying == true)
    speak.say("", lang: ""); wait(0.1)
    ok("an empty one only ends it", note.p?.isPlaying == false)
    speak.say(lists["en"]!.last!, lang: "en"); wait(0.2)
    NotificationCenter.default.post(name: UIApplication.didEnterBackgroundNotification, object: nil); wait(0.1)
    ok("silence in the background", note.p?.isPlaying == false)
    let before = note.n
    speak.say("There is no recording of this.", lang: "en"); wait(0.3)
    ok("without a clip no clip is played", note.n == before)
    speak.say(lists["en"]![0], lang: "en"); speak.say("", lang: ""); wait(0.2)
    ok("ended before it began: silence", note.p?.isPlaying != true)
    ok("the test is silent", note.p?.volume == 0)
    ok("the category is left alone", AVAudioSession.sharedInstance().category == .playback && AVAudioSession.sharedInstance().categoryOptions == .mixWithOthers)
    print(bad == 0 ? "all good" : "\(bad) wrong")
}
MainActor.assumeIsolated { run() }
exit(bad == 0 ? 0 : 1)
