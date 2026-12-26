import CloudKit
import Foundation
@MainActor
final class OldSync {
    static let game = "grow-tree-v1"
    private let store: Store
    private let box: CloudBox
    private var busy = false, again = false, timer: Task<Void, Never>?
    private(set) var state = "wait" { didSet { changed() } }
    /// tells the page about the switch and the state
    var changed: () -> Void = {}
    /// another device's game has arrived
    var arrived: () -> Void = {}

    init(store: Store) {
        self.store = store
        #if DEBUG
        if let p = ProcessInfo.processInfo.environment["FAKECLOUD"] { box = FolderCloud(dir: URL(filePath: p)); return }
        #endif
        box = ICloud()
    }
    var on: Bool { store.get("cloud-on") != nil }
    var waiting: Bool { on && store.get("cloud-new") != nil }

    func turn(_ v: Bool) {
        store.set("cloud-on", v ? "1" : nil)
        state = "wait"
        if v { sync() } else { timer?.cancel(); for k in ["cloud-new", "cloud-new-stamp", "cloud-base", "cloud-stamp"] { store.set(k, nil) } }
    }
    /// the page has joined both games and saved the result
    func joined() {
        store.set("cloud-base", store.get("cloud-new")); store.set("cloud-stamp", store.get("cloud-new-stamp"))
        store.set("cloud-new", nil); store.set("cloud-new-stamp", nil)
        saved()
    }
    /// the child changed something: send it a little later, many strokes at once
    func saved() {
        guard on else { return }
        timer?.cancel()
        timer = Task { try? await Task.sleep(for: .seconds(8)); if !Task.isCancelled { sync() } }
    }
    func sync() { Task { await run() } }

    /// Only what the child made counts. Minutes played, the place, the turn of a tree or a new thumbnail must not
    /// make two open devices send each other their games for ever.
    nonisolated static func differ(_ a: String, _ b: String?) async -> Bool {
        guard let b else { return true }
        func essence(_ s: String) -> NSObject? {
            func strip(_ v: Any) -> Any {
                if let d = v as? [String: Any] { return d.filter { !["pic", "rot"].contains($0.key) && !($0.value is NSNull) }.mapValues(strip) }
                return (v as? [Any])?.map(strip) ?? v
            }
            guard var d = (try? JSONSerialization.jsonObject(with: Data(s.utf8))) as? [String: Any] else { return nil }
            for k in ["at", "used", "notes", "look", "times", "tNow", "tidy", "guide", "sound", "lamp"] { d[k] = nil }
            return strip(d) as? NSObject
        }
        return essence(a) != essence(b)
    }

    func run() async {
        guard on else { return }
        if busy { again = true; return }
        busy = true
        do {
            let found = try await box.fetch()
            // a grown-up deleted the game in the iCloud settings: start anew there, instead of saving over what is gone
            if found == nil { store.set("cloud-stamp", nil); store.set("cloud-base", nil) }
            if let there = found, there.stamp.base64EncodedString() != store.get("cloud-stamp") {
                if on, there.stamp.base64EncodedString() != store.get("cloud-new-stamp") || store.get("cloud-new") == nil {
                    store.set("cloud-new", there.text); store.set("cloud-new-stamp", there.stamp.base64EncodedString())
                }
                if on { state = "ok"; arrived() }
            } else if let mine = store.get(Self.game), !waiting, await Self.differ(mine, store.get("cloud-base")) {
                let s = try await box.send(mine, over: store.get("cloud-stamp").flatMap { Data(base64Encoded: $0) })
                if on { store.set("cloud-base", mine); store.set("cloud-stamp", s.base64EncodedString()); state = "ok" }
            } else { state = "ok" }
        } catch is CloudChanged { again = true } catch is NoAccount { state = "none" } catch {
            NSLog("cloud: %@", "\(error)"); state = "later"
        }
        busy = false
        if again { again = false; try? await Task.sleep(for: .seconds(1)); await run() }
    }
}
