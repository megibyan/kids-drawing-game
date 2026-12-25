import AudioToolbox
import Foundation

/// Is the phone on silent? iOS has no question for that. A silent system sound tells: on silent it ends at once instead of after its length.
enum Silent {
    static func check(_ done: @escaping @MainActor (Bool) -> Void) {
        let n = 22050 / 2 // half a second of nothing
        var d = Data("RIFF".utf8)
        func add(_ v: UInt32) { withUnsafeBytes(of: v.littleEndian) { d.append(contentsOf: $0) } }
        func add2(_ v: UInt16) { withUnsafeBytes(of: v.littleEndian) { d.append(contentsOf: $0) } }
        add(UInt32(36 + n * 2)); d.append(Data("WAVEfmt ".utf8)); add(16); add2(1); add2(1); add(22050); add(44100); add2(2); add2(16)
        d.append(Data("data".utf8)); add(UInt32(n * 2)); d.append(Data(count: n * 2))
        let url = FileManager.default.temporaryDirectory.appendingPathComponent("nothing.wav")
        var id: SystemSoundID = 0
        guard (try? d.write(to: url)) != nil, AudioServicesCreateSystemSoundID(url as CFURL, &id) == kAudioServicesNoError else { Task { @MainActor in done(false) }; return }
        var ui: UInt32 = 1
        AudioServicesSetProperty(kAudioServicesPropertyIsUISound, 4, &id, 4, &ui)
        let t = DispatchTime.now(), sound = id
        AudioServicesPlaySystemSoundWithCompletion(sound) {
            let ms = Double(DispatchTime.now().uptimeNanoseconds - t.uptimeNanoseconds) / 1e6
            AudioServicesDisposeSystemSoundID(sound)
            Task { @MainActor in done(ms < 250) }
        }
    }
}
