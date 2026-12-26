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
    /// the text the page got at its start. A newer one may arrive before the page answers, and that one is not joined yet.
    private var given: (stamp: String, text: String)?
    var givenStamp: String? { given?.stamp }

    /// What the starting page has to join: the other device's text and the last common one.
    func opening() -> [String]? {
        given = nil
        adopt()
        guard waiting, let text = store.get("cloud-new"), let stamp = store.get("cloud-new-stamp") else { return nil }
        given = (stamp, text)
        return [text, store.get("cloud-base") ?? ""]
    }
    /// An older version of the app took the common text but could not show the other worlds in it: they are taken in now.
    private func adopt() {
        guard on, !waiting, let stamp = store.get("cloud-stamp"), let base = store.get("cloud-base") else { return }
        let all = (try? JSONSerialization.jsonObject(with: Data(base.utf8))) as? [String: Any], here = store.worlds()
        guard let there = all?["worlds"] as? [String: Any], there.contains(where: { Store.isWorld($0.key) && $0.value is [String: Any] && (here[$0.key].flatMap { (try? JSONSerialization.jsonObject(with: Data($0.utf8))) as? [String: Any] }) == nil }) else { return }
        store.set("cloud-new", base); store.set("cloud-new-stamp", stamp)
    }

    func turn(_ v: Bool) {
        store.set("cloud-on", v ? "1" : nil)
        state = "wait"
        given = nil
        if v { sync() } else { timer?.cancel(); for k in ["cloud-new", "cloud-new-stamp", "cloud-base", "cloud-stamp"] { store.set(k, nil) } }
    }
    /// the page has joined both games and saved the result
    func joined() {
        guard on, let g = given else { return }
        given = nil
        store.set("cloud-base", g.text); store.set("cloud-stamp", g.stamp)
        if store.get("cloud-new-stamp") == g.stamp { store.set("cloud-new", nil); store.set("cloud-new-stamp", nil) }
        saved()
    }
    /// the child changed something: send it a little later, many strokes at once
    func saved() {
        guard on else { return }
        timer?.cancel()
        timer = Task { try? await Task.sleep(for: .seconds(8)); if !Task.isCancelled { sync() } }
    }
    func sync() { Task { await run() } }

    /// The trees and every other world (garden, dinosaurs, dress-up) in one text, so that there is one record with one stamp:
    /// `{ ...the trees, "worlds": { "line": { id, past }, "world-garden-v1": {...} } }`. The page takes it apart again (takeIn in prototype/sync.js);
    /// packSave() there is the twin of this. `line` names the texts this one grew out of, so that an old copy sent back by an old version is recognised.
    nonisolated static func pack(_ game: String?, _ worlds: [String: String], over base: String?) async -> String? {
        func read(_ s: String?) -> [String: Any]? { s.flatMap { (try? JSONSerialization.jsonObject(with: Data($0.utf8))) as? [String: Any] } }
        func write(_ d: [String: Any]) -> String? { (try? JSONSerialization.data(withJSONObject: d)).flatMap { String(data: $0, encoding: .utf8) } }
        let old = read(base), mine = read(game)
        var made = worlds.filter { read($0.value) != nil } // half a file would spoil the whole text
        // never taken in here (this device was updated just now): not thrown away
        for (k, v) in old?["worlds"] as? [String: Any] ?? [:] where Store.isWorld(k) && made[k] == nil { made[k] = (v as? [String: Any]).flatMap(write) }
        var trees = game
        if mine == nil || mine?["worlds"] != nil { // never played there: what both had last time. "worlds" in it: an old version passed them along
            var d = mine ?? old ?? [:]
            d["worlds"] = nil
            trees = write(d)
        }
        if made.isEmpty { return mine == nil ? nil : trees }
        let line = (old?["worlds"] as? [String: Any])?["line"] as? [String: Any]
        let past = Array(((line?["past"] as? [String] ?? []) + [line?["id"] as? String].compactMap { $0 }).suffix(300))
        guard let head = write(["id": String(UUID().uuidString.prefix(8)), "past": past]), let t = trees?.trimmingCharacters(in: .whitespacesAndNewlines), t.hasSuffix("}") else { return nil }
        // the saves are put in as they are: writing them anew could change their numbers
        let all = (["\"line\":\(head)"] + made.sorted { $0.key < $1.key }.map { "\"\($0.key)\":\($0.value)" }).joined(separator: ",")
        let open = String(t.dropLast())
        return open + (open.trimmingCharacters(in: .whitespacesAndNewlines) == "{" ? "" : ",") + "\"worlds\":{\(all)}}"
    }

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
            // the other worlds, the twin of made() in prototype/sync.js: only the place of a thing itself changes with nobody touching the glass
            func made(_ v: Any, _ inside: Bool) -> Any {
                if let d = v as? [String: Any] {
                    let thing = !inside && d["id"] != nil // a stamp on an animal has an id too, but it stays where it was pressed
                    return d.filter { !($0.value is NSNull) && $0.key != "home" && !(thing && ["x", "y", "z"].contains($0.key)) }.mapValues { made($0, inside || thing) }
                }
                return (v as? [Any])?.map { made($0, inside) } ?? v
            }
            let worlds = (d["worlds"] as? [String: Any])?.filter { $0.key != "line" }.mapValues { v -> Any in
                guard var w = v as? [String: Any] else { return v }
                for k in ["at", "used", "notes", "seen", "now", "v", "port", "t"] { w[k] = nil }
                // whom the child looks at right now is not made
                w["state"] = (w["state"] as? [String: Any])?.filter { !["sel", "cur", "dress"].contains($0.key) }
                return w
            }
            d["worlds"] = nil
            for k in ["at", "used", "notes", "look", "times", "tNow", "tidy", "guide", "sound", "lamp"] { d[k] = nil }
            var all = strip(d) as? [String: Any]
            if let worlds, !worlds.isEmpty { all?["worlds"] = made(worlds, false) }
            return all as NSObject?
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
            } else if !waiting, let mine = await Self.pack(store.get(Self.game), store.worlds(), over: store.get("cloud-base")), !waiting, await Self.differ(mine, store.get("cloud-base")) {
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
