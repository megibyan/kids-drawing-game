import CloudKit
import Foundation

/// One saved game per Apple account, in the owner's private iCloud database. Off until a grown-up switches it on.
/// The joining of two devices' games happens in the page (prototype/sync.js); here the text is only fetched and sent.
protocol CloudBox: Sendable {
    /// nil when nothing has been saved yet
    func fetch() async throws -> (stamp: Data, text: String)?
    /// throws `CloudChanged` when another device saved in between
    func send(_ text: String, over stamp: Data?) async throws -> Data
}
struct CloudChanged: Error {}
struct NoAccount: Error {}

struct ICloud: CloudBox {
    private let id = CKRecord.ID(recordName: "game")
    private var box: CKContainer { CKContainer(identifier: "iCloud.app.treeidrew.game") }
    private func check() async throws { if try await box.accountStatus() != .available { throw NoAccount() } }
    private func stamp(_ r: CKRecord) -> Data { let c = NSKeyedArchiver(requiringSecureCoding: true); r.encodeSystemFields(with: c); c.finishEncoding(); return c.encodedData }
    private func record(_ d: Data?) -> CKRecord {
        if let d, let c = try? NSKeyedUnarchiver(forReadingFrom: d), let r = CKRecord(coder: c) { return r }
        return CKRecord(recordType: "Game", recordID: id)
    }
    func fetch() async throws -> (stamp: Data, text: String)? {
        try await check()
        do {
            let r = try await box.privateCloudDatabase.record(for: id)
            guard let a = r["save"] as? CKAsset, let u = a.fileURL else { return nil }
            return (stamp(r), try String(contentsOf: u, encoding: .utf8))
        } catch let e as CKError where e.code == .unknownItem { return nil }
    }
    func send(_ text: String, over s: Data?) async throws -> Data {
        try await check()
        let f = FileManager.default.temporaryDirectory.appending(path: UUID().uuidString)
        try Data(text.utf8).write(to: f)
        defer { try? FileManager.default.removeItem(at: f) }
        let r = record(s)
        r["save"] = CKAsset(fileURL: f)
        let done = try await box.privateCloudDatabase.modifyRecords(saving: [r], deleting: [], savePolicy: .ifServerRecordUnchanged, atomically: true)
        guard let one = done.saveResults[id] else { throw CKError(.internalError) }
        do { return stamp(try one.get()) } catch let e as CKError where e.code == .serverRecordChanged || e.code == .unknownItem { throw CloudChanged() }
    }
}

#if DEBUG
/// Simulator test: a folder on the Mac plays the cloud, so that two simulators can share one game.
struct FolderCloud: CloudBox {
    let dir: URL
    private var file: URL { dir.appending(path: "game.json") }
    private func now() -> Data? { try? Data(contentsOf: dir.appending(path: "stamp")) }
    func fetch() async throws -> (stamp: Data, text: String)? {
        guard let s = now() else { return nil }
        return (s, try String(contentsOf: file, encoding: .utf8))
    }
    func send(_ text: String, over s: Data?) async throws -> Data {
        if now() != s { throw CloudChanged() }
        let n = Data(UUID().uuidString.utf8)
        try Data(text.utf8).write(to: file, options: .atomic)
        try n.write(to: dir.appending(path: "stamp"), options: .atomic)
        return n
    }
}
#endif

/// Keeps one device in step. What it needs to remember lies beside the saves: the last common game and its stamp.
@MainActor
final class CloudSync {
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
