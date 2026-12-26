// Cloud.swift and Store of the app, two devices and a folder as cloud; the page is sync.js in JavaScriptCore. Run by run.sh.
import Foundation
import JavaScriptCore
var bad = 0
func ok(_ n: String, _ v: Bool) { print(v ? "  ok  " : " FAIL ", n); if !v { bad += 1 } }
setenv("FAKECLOUD", CommandLine.arguments[1] + "/cloud", 1)
let root = CommandLine.arguments[1]
func mk(_ n: String) -> String { let p = root + "/" + n; try? FileManager.default.removeItem(atPath: p); try! FileManager.default.createDirectory(atPath: p, withIntermediateDirectories: true); return p }
func J(_ o: Any) -> String { String(data: try! JSONSerialization.data(withJSONObject: o, options: [.sortedKeys]), encoding: .utf8)! }
/// the page: localStorage over the Store, and sync.js (new or old)
func takeIn(_ s: Store, _ file: String, _ base: String, _ cloud: String) -> Bool {
    let c = JSContext()!; c.exceptionHandler = { _, e in print("JS", e ?? "") }
    let ls: [String: String] = s.all()
    c.setObject(ls, forKeyedSubscript: "M0" as NSString)
    c.evaluateScript("var M=new Map(Object.entries(M0)),ch=[];var localStorage={getItem:k=>M.has(k)?M.get(k):null,setItem(k,v){M.set(k,String(v));ch.push([k,String(v)])},removeItem(k){M.delete(k);ch.push([k,null])}};var console={log(){},warn(){}};")
    c.evaluateScript(try! String(contentsOfFile: root + "/" + file, encoding: .utf8))
    c.setObject([base, cloud], forKeyedSubscript: "IN" as NSString)
    let ok = c.evaluateScript("S.takeIn(IN[0],IN[1])")!.toBool()
    for e in c.evaluateScript("ch")!.toArray() as! [[Any]] { s.set(e[0] as! String, e[1] as? String) }
    return ok
}
func art(_ t: String) -> [String: Any] { ["p": [[0, 0], [1, 0], [1, 1]], "l": [], "f": ["x": 0, "y": 0, "s": 0.7], "t": "data:" + t, "n": "glass"] }
func thing(_ id: String, _ t: String, x: Double = 0) -> [String: Any] { ["id": id, "kind": "cat", "x": x, "z": 0, "s": 1, "data": [String: Any](), "parts": ["body": art(t)]] }
func garden(_ th: [[String: Any]], at: Int = 1) -> String { J(["v": 1, "at": at, "t": 1, "things": th, "bin": [], "cards": [], "state": [String: Any]()] as [String: Any]) }
func tree(_ n: Int) -> String { J(["keptS": [], "own": [], "cards": [], "gifts": [], "flakes": [], "lines": [], "trash": [], "used": 5, "notes": ["trees": 1], "cur": ["world": [[n, 1]], "painted": [], "snowed": [], "hung": [], "strings": []]] as [String: Any]) }
func names(_ s: Store) -> String {
    guard let t = s.get("world-garden-v1"), let d = try? JSONSerialization.jsonObject(with: Data(t.utf8)) as? [String: Any] else { return "(no garden)" }
    return (d["things"] as! [[String: Any]]).map { "\($0["id"]!)=" + ((($0["parts"] as! [String: Any])["body"] as! [String: Any])["t"] as! String) }.joined(separator: ",")
}
func trees(_ s: Store) -> String {
    guard let t = s.get(T), let d = try? JSONSerialization.jsonObject(with: Data(t.utf8)) as? [String: Any] else { return "" }
    let all = (d["keptS"] as? [[String: Any]] ?? []) + [d["cur"] as? [String: Any]].compactMap { $0 }
    return all.map { "\((($0["world"] as! [[Any]])[0][0]) as! Int)" }.sorted().joined(separator: ",")
}
/// The page's memory over the files (Store.memory in Main.swift)
func memory() {
    let c = JSContext()!; c.exceptionHandler = { _, e in ok("page memory: \(e!)", false) }
    c.evaluateScript("""
    class DOMException extends Error { constructor(m, n) { super(m); this.name = n; } }
    class Storage { constructor() { this.o = {}; } getItem(k) { return k in this.o ? this.o[k] : null; } setItem(k, v) { this.o[k] = String(v); } removeItem(k) { delete this.o[k]; } clear() { this.o = {}; }
      key(i) { return Object.keys(this.o)[i] ?? null; } get length() { return Object.keys(this.o).length; } }
    var localStorage = new Storage(), sessionStorage = new Storage(), told = []; localStorage.setItem("stale", "1"); const big = "x".repeat(4e6);
    """)
    c.evaluateScript("(\(Store.memory))({ a: big, b: big, c: 'é' }, (k, v) => told.push([k, v]))")
    func t(_ n: String, _ js: String) { ok("7 " + n, c.evaluateScript(js)!.toBool()) }
    t("more than WebKit's 5.2 million characters are there", "localStorage.getItem('a').length + localStorage.getItem('b').length === 8e6 && localStorage.getItem('c') === 'é' && told.length === 0")
    t("only what the files hold", "localStorage.getItem('stale') === null && localStorage.length === 3 && localStorage.key(2) === 'c' && localStorage.key(9) === null")
    t("each change is told once, as text", "localStorage.setItem('n', 5); localStorage.removeItem('c'); localStorage.removeItem('zz'); JSON.stringify(told) === '[[\"n\",\"5\"],[\"c\",null]]' && localStorage.getItem('n') === '5'")
    t("a runaway is stopped and changes nothing", "(() => { const n = told.length; try { localStorage.setItem('a', 'y'.repeat(4e7)); return false; } catch (e) { return e.name === 'QuotaExceededError' && localStorage.getItem('a') === big && told.length === n; } })()")
    t("the other storage is as before", "sessionStorage.setItem('q', 1); sessionStorage.getItem('q') === '1' && localStorage.getItem('q') === null && sessionStorage.length === 1")
}
func reset() -> (Store, Store) { _ = mk("cloud"); return (Store(mk("A")), Store(mk("B"))) }
func stamp() -> String { (try? String(contentsOfFile: root + "/cloud/stamp", encoding: .utf8)) ?? "-" }
func cloudText() -> String { (try? String(contentsOfFile: root + "/cloud/game.json", encoding: .utf8)) ?? "-" }
let G = "world-garden-v1", T = "grow-tree-v1"

@MainActor func open(_ s: Store, _ c: CloudSync, _ f: String = "new.js") { // like load(): the page joins what waits, then says so
    if let t = c.opening(), takeIn(s, f, t[1], t[0]) { c.joined() }
}
@MainActor func go() async {
    memory()
    // 1 pack against its twin
    let cases = try! JSONSerialization.jsonObject(with: Data(contentsOf: URL(filePath: root + "/cases.json"))) as! [[String: Any]]
    var outs: [Any] = []
    for c in cases { let r = await CloudSync.pack(c["game"] as? String, c["worlds"] as! [String: String], over: c["base"] as? String); outs.append(r ?? NSNull()) }
    try! J(outs).write(toFile: root + "/packed.json", atomically: true, encoding: .utf8)

    // 2 repainting: is it sent?
    do {
        let a = garden([thing("u1", "white")]), b = garden([thing("u1", "RED")])
        let base = await CloudSync.pack(tree(1), [G: a], over: nil)!, mine = await CloudSync.pack(tree(1), [G: b], over: base)!
        ok("1 a thing painted red is sent", await CloudSync.differ(mine, base))
        // every kind of value in the real saves: the app and the page agree on what counts as made
        let pairs = try! JSONSerialization.jsonObject(with: Data(contentsOf: URL(filePath: root + "/pairs.json"))) as! [[String: Any]]
        var wrong: [String] = []
        for p in pairs { if await CloudSync.differ(p["b"] as! String, p["a"] as? String) != (p["sent"] as! Bool) { wrong.append(p["n"] as! String) } }
        ok("1 \(pairs.count) changes in real saves: app and page agree \(wrong.joined(separator: " "))", wrong.isEmpty && pairs.count > 100)
    }
    // 3 a newer text arrives between the start of the page and its word "joined"
    do {
        let (A, B) = reset(); let a = CloudSync(store: A), b = CloudSync(store: B)
        A.set(T, tree(1)); A.set(G, garden([thing("one", "1")])); a.turn(true); try? await Task.sleep(for: .seconds(1)); await a.run()
        b.turn(true); try? await Task.sleep(for: .seconds(1)); await b.run(); open(B, b); await b.run()
        print("3 start  A:", names(A), " B:", names(B))
        A.set(G, garden([thing("one", "1"), thing("two", "2")], at: 2)); await a.run(); open(A, a); await a.run()
        await b.run() // B is being played: the text only waits
        A.set(G, garden([thing("one", "1"), thing("two", "2"), thing("three", "3")], at: 3)); await a.run()
        // B is opened: load() puts INCOMING into the page ...
        let given = b.opening()!
        await b.run() // ... cloud.sync() fetches the newer one meanwhile
        if takeIn(B, "new.js", given[1], given[0]) { b.joined() } // ... the page says "joined"
        ok("2 the newer text still waits", b.waiting && names(B) == "one=data:1,two=data:2")
        await b.run(); open(B, b); await b.run(); await a.run(); open(A, a); await a.run()
        ok("2 nothing is lost on either: \(names(A)) / \(names(B))", names(A) == "one=data:1,two=data:2,three=data:3" && names(B) == names(A))
        // the same for the trees
        A.set(T, tree(2)); await a.run(); await b.run(); let g2 = b.opening()!; A.set(T, tree(3)); await a.run(); await b.run()
        if takeIn(B, "new.js", g2[1], g2[0]) { b.joined() }
        ok("2 trees: the newer one still waits", b.waiting); open(B, b); await b.run()
        ok("2 trees: it arrives, and the other is not doubled", trees(B) == "3"); await a.run(); open(A, a); await a.run(); ok("2 trees: the same on both", trees(A) == "3")
        // a page that was replaced, or a switch turned off meanwhile
        let was = B.get("cloud-base"); b.joined(); ok("2 joined without a given text changes nothing", B.get("cloud-base") == was)
    }
    // 4 a device that got the text with worlds while still on the old build, then is updated
    do {
        let (A, B) = reset(); let a = CloudSync(store: A), old = OldSync(store: B)
        A.set(T, tree(1)); A.set(G, garden([thing("one", "1")])); a.turn(true); try? await Task.sleep(for: .seconds(1)); await a.run()
        old.turn(true); try? await Task.sleep(for: .seconds(1)); await old.run()
        if takeIn(B, "old.js", B.get("cloud-base") ?? "", B.get("cloud-new")!) { old.joined() }
        await old.run()
        ok("5 the cloud holds the garden while B is old", cloudText().contains(G))
        let b = CloudSync(store: B); open(B, b); await b.run()
        ok("5 after the update it is shown: \(names(B))", names(B) == "one=data:1"); ok("5 and the cloud still holds it", cloudText().contains(G))
        ok("5 it is taken in once", b.opening() == nil); B.set(G, garden([], at: 9)); ok("5 an emptied garden stays empty", b.opening() == nil)
        // the same, but the first sending comes before the page
        let (C, D) = reset(); let c = CloudSync(store: C), old2 = OldSync(store: D); C.set(T, tree(1)); C.set(G, garden([thing("one", "1")])); c.turn(true); try? await Task.sleep(for: .seconds(1)); await c.run()
        old2.turn(true); try? await Task.sleep(for: .seconds(1)); await old2.run(); if takeIn(D, "old.js", D.get("cloud-base") ?? "", D.get("cloud-new")!) { old2.joined() }; D.set(T, tree(4))
        let d = CloudSync(store: D); await d.run(); ok("5 sent before it was shown: still in the cloud", cloudText().contains(G)); open(D, d); ok("5 and shown afterwards", names(D) == "one=data:1")
    }
    // 5 two open devices, animals walk: does it come to rest?
    do {
        let (A, B) = reset(); let a = CloudSync(store: A), b = CloudSync(store: B)
        A.set(T, tree(1)); A.set(G, garden([thing("one", "1")])); B.set(G, garden([thing("two", "2")])); B.set("world-wild-v1", garden([thing("d", "d")]))
        a.turn(true); try? await Task.sleep(for: .seconds(1)); await a.run(); b.turn(true); try? await Task.sleep(for: .seconds(1))
        var seen: [String] = [], clock = 100
        for _ in 0..<8 {
            for (s, c) in [(A, a), (B, b)] {
                await c.run(); open(s, c); await c.run()
                if let g = s.get(G), var d = try? JSONSerialization.jsonObject(with: Data(g.utf8)) as? [String: Any] { d["things"] = (d["things"] as! [[String: Any]]).map { var t = $0; t["x"] = Double.random(in: 0...3); return t }; clock += 1; d["at"] = clock; s.set(G, J(d)) }
                seen.append(String(stamp().prefix(4)))
            }
        }
        ok("6 two new devices with walking animals come to rest: \(seen.joined(separator: " "))", Set(seen.suffix(12)).count == 1)
        ok("6 and hold the same: \(names(A)) / \(names(B))", names(A) == names(B) && A.get("world-wild-v1") != nil)
    }
    // 6 old and new in turns, nobody makes anything
    do {
        let (A, B) = reset(); let a = CloudSync(store: A), old = OldSync(store: B)
        A.set(T, tree(1)); A.set(G, garden([thing("one", "1")])); a.turn(true); try? await Task.sleep(for: .seconds(1)); await a.run(); old.turn(true); try? await Task.sleep(for: .seconds(1))
        var seen: [String] = []
        for _ in 0..<8 {
            await a.run(); open(A, a); await a.run(); seen.append(String(stamp().prefix(4)))
            await old.run(); if old.waiting, takeIn(B, "old.js", B.get("cloud-base") ?? "", B.get("cloud-new")!) { old.joined() }
            if let g = B.get(T), var d = try? JSONSerialization.jsonObject(with: Data(g.utf8)) as? [String: Any] { d["worlds"] = nil; B.set(T, J(d)) } // the old page writes its own fields only
            await old.run(); seen.append(String(stamp().prefix(4)))
        }
        print("  known: old and new in turns, stamps:", seen.joined(separator: " ")); ok("6 the garden outlives an old device", names(A) == "one=data:1")
    }
    print(bad == 0 ? "  all fine" : "  \(bad) FAILED"); exit(bad == 0 ? 0 : 1)
}
Task { @MainActor in await go() }
RunLoop.main.run()
