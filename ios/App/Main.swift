import AVFoundation
import Photos
import UIKit
import WebKit

/// Test build: the browser prototype, bundled inside the app. It loads nothing from the network.
@main
final class AppDelegate: UIResponder, UIApplicationDelegate {
    func application(_ app: UIApplication, didFinishLaunchingWithOptions o: [UIApplication.LaunchOptionsKey: Any]?) -> Bool { true }
    func application(_ app: UIApplication, configurationForConnecting s: UISceneSession, options: UIScene.ConnectionOptions) -> UISceneConfiguration {
        let c = UISceneConfiguration(name: nil, sessionRole: s.role)
        c.delegateClass = SceneDelegate.self
        return c
    }
}

final class SceneDelegate: UIResponder, UIWindowSceneDelegate {
    var window: UIWindow?
    func scene(_ scene: UIScene, willConnectTo session: UISceneSession, options: UIScene.ConnectionOptions) {
        guard let scene = scene as? UIWindowScene else { return }
        let w = UIWindow(windowScene: scene)
        w.rootViewController = GameController()
        w.makeKeyAndVisible()
        window = w
    }
    // leaving the game, even by swiping it away, saves the very last step first
    func sceneWillResignActive(_ scene: UIScene) { (window?.rootViewController as? GameController)?.saveNow() }
    func sceneWillEnterForeground(_ scene: UIScene) { (window?.rootViewController as? GameController)?.back() }
}

/// Serves the bundled page as app://game/…, so that it has a stable origin of its own.
final class BundleFiles: NSObject, WKURLSchemeHandler {
    func webView(_ v: WKWebView, start task: any WKURLSchemeTask) {
        guard let url = task.request.url else { return }
        let name = url.lastPathComponent.isEmpty || url.path == "/" ? "index.html" : url.lastPathComponent
        guard let file = Bundle.main.url(forResource: name, withExtension: nil, subdirectory: "web"), let data = try? Data(contentsOf: file) else {
            task.didFailWithError(URLError(.fileDoesNotExist)); return
        }
        let type = name.hasSuffix(".js") ? "text/javascript" : "text/html"
        let head = ["Content-Type": "\(type); charset=utf-8", "Content-Length": "\(data.count)", "Cache-Control": "no-store"]
        task.didReceive(HTTPURLResponse(url: url, statusCode: 200, httpVersion: "HTTP/1.1", headerFields: head)!)
        task.didReceive(data)
        task.didFinish()
    }
    func webView(_ v: WKWebView, stop task: any WKURLSchemeTask) {}
}

/// The child's trees as files in the app. The system may clear web storage; it does not clear these.
final class Store {
    private let dir: URL
    private let queue = DispatchQueue(label: "store")
    init() {
        dir = URL.applicationSupportDirectory.appending(path: "saves")
        try? FileManager.default.createDirectory(at: dir, withIntermediateDirectories: true)
    }
    /// told after each writing whether the disk took it
    var wrote: (@Sendable (Bool) -> Void)?
    private func file(_ key: String) -> URL { dir.appending(path: key.filter { $0.isLetter || $0.isNumber || $0 == "-" }) }
    func set(_ key: String, _ value: String?) {
        let f = file(key), wrote = wrote
        queue.async {
            guard let value else { try? FileManager.default.removeItem(at: f); return }
            do { try Data(value.utf8).write(to: f, options: .atomic); wrote?(true) } catch { wrote?(false) }
        }
    }
    func get(_ key: String) -> String? { let f = file(key); return queue.sync { try? String(contentsOf: f, encoding: .utf8) } }
    /// the saves of the other worlds, without "world-last", which belongs to this device
    static func isWorld(_ key: String) -> Bool { key.range(of: "^world-[a-z]+-v[0-9]+$", options: .regularExpression) != nil }
    func worlds() -> [String: String] { all().filter { Self.isWorld($0.key) } }
    /// The page's localStorage, held in memory over these files. WebKit's own ends at 5.2 million characters for all worlds together, and a save that did not
    /// fit in at the start was a world the page took for empty. `saved` holds the files, `tell(k, v)` writes one. The limit here only stops a runaway.
    static let memory = """
    (saved, tell) => { const S = Storage.prototype, L = localStorage, M = new Map(Object.entries(saved)), MAX = 40e6;
      const { getItem, setItem, removeItem, clear, key } = S, size = Object.getOwnPropertyDescriptor(S, "length").get;
      try { clear.call(L); } catch (_) {}
      const drop = (k) => { if (M.delete(k)) tell(k, null); };
      S.getItem = function (k) { return this !== L ? getItem.call(this, k) : M.has(String(k)) ? M.get(String(k)) : null; };
      S.setItem = function (k, v) { if (this !== L) return setItem.call(this, k, v);
        k = String(k); v = String(v); let n = v.length; for (const [q, t] of M) if (q !== k) n += t.length;
        if (n > MAX) throw new DOMException("full", "QuotaExceededError");
        M.set(k, v); tell(k, v); };
      S.removeItem = function (k) { if (this !== L) return removeItem.call(this, k); drop(String(k)); };
      S.clear = function () { if (this !== L) return clear.call(this); for (const k of [...M.keys()]) drop(k); };
      S.key = function (i) { return this !== L ? key.call(this, i) : [...M.keys()][i] ?? null; };
      Object.defineProperty(S, "length", { configurable: true, get() { return this !== L ? size.call(this) : M.size; } }); }
    """
    func whenWritten(_ done: @escaping @Sendable () -> Void) { queue.async(execute: done) }
    func all() -> [String: String] {
        queue.sync {
            let names = ((try? FileManager.default.contentsOfDirectory(atPath: dir.path)) ?? []).filter { !$0.hasPrefix("cloud-") } // those are ours, not the page's
            return names.reduce(into: [:]) { $0[$1] = try? String(contentsOf: dir.appending(path: $1), encoding: .utf8) }
        }
    }
}

final class GameController: UIViewController, WKNavigationDelegate, WKUIDelegate, WKScriptMessageHandler, WKScriptMessageHandlerWithReply {
    private let store = Store()
    private lazy var voice = Voice(store: store)
    private let speak = Speak()
    private let face = Face()
    private let shop = Shop()
    private lazy var cloud = CloudSync(store: store)
    /// the language chosen behind the gear, until the next start; from then on the system knows it
    private var chosen: String?
    private var touched = false
    /// the first picture is up; until then another device's game never starts the page anew
    private var shown = false
    /// another device's game came while the page was starting
    private var late = false
    /// the disk of the device did not take the last save
    private var diskFull = false
    private var opened = false, silent = false
    /// memory is short here: worlds that are left do not rest in memory (worlds.js)
    private var frugal = false
    private var web: WKWebView!
    override var prefersStatusBarHidden: Bool { true }
    override var preferredScreenEdgesDeferringSystemGestures: UIRectEdge { .all }
    override var supportedInterfaceOrientations: UIInterfaceOrientationMask { .all }

    override func viewDidLoad() {
        super.viewDidLoad()
        view.backgroundColor = UIColor(red: 12 / 255, green: 20 / 255, blue: 56 / 255, alpha: 1)
        cloud.changed = { [weak self] in guard let self else { return }; web.evaluateJavaScript("window.game && game.cloud({ on: \(cloud.on), state: '\(cloud.state)' }); 0") }
        // never swap the game under a finger: if the child is already playing, both are joined at the next opening
        cloud.arrived = { [weak self] in guard let self, !touched, store.get("cloud-new-stamp") != cloud.givenStamp else { return }; if shown { load() } else { late = true } }
        shop.changed = { [weak self] in guard let self else { return }; web?.evaluateJavaScript("window.shopChanged && shopChanged(\(shop.json)); 0") }
        store.wrote = { [weak self] ok in Task { @MainActor in self?.disk(full: !ok) } }
        load()
        // On a silent phone the game starts without sound; its own button turns it on, and that counts even on silent. The question
        // has to come before the category, which stops the switch from having a say.
        Silent.check { [weak self] silent in
            self?.silent = silent
            self?.hush()
            DispatchQueue.global(qos: .userInitiated).async { try? AVAudioSession.sharedInstance().setCategory(.playback, options: .mixWithOthers) }
        }
        cloud.sync()
    }
    /// The app comes to the front again. The system also says so right after the start, when the page is already loading.
    func back() {
        guard opened else { opened = true; return }
        if cloud.waiting, shop.busy == 0 { load() } // not while a grown-up is paying; then at the next opening
        touched = false
        cloud.sync()
        Task { await shop.refresh() } // a code may have been used in the App Store, or something given back
    }

    /// Tells the page that the phone is on silent; again when the game is on screen, because the first time there may be no page yet.
    private func hush() {
        if silent { web?.evaluateJavaScript("window.SILENT = true; window.game && game.silent(); 0") }
    }

    private func disk(full: Bool) {
        guard full != diskFull else { return }
        diskFull = full
        web?.evaluateJavaScript("window.DISKFULL = \(full); 0")
    }

    private func load() {
        touched = false; shown = false; late = false
        web?.removeFromSuperview()
        voice.quiet()
        face.quiet()
        speak.say("", lang: "")
        let c = WKWebViewConfiguration()
        c.setURLSchemeHandler(BundleFiles(), forURLScheme: "app")
        c.mediaTypesRequiringUserActionForPlayback = []
        c.preferences.isTextInteractionEnabled = false
        let saved = (try? JSONSerialization.data(withJSONObject: store.all())).flatMap { String(data: $0, encoding: .utf8) } ?? "{}"
        // what the files hold goes into the page before the game starts; every later change goes back to the files
        let lang = chosen ?? Bundle.main.preferredLocalizations.first ?? "en"
        let bridge = """
        window.LANG_OVERRIDE = "\(lang)"; window.SILENT = \(silent); window.FRUGAL = \(frugal); window.MEMORY = \(Double(ProcessInfo.processInfo.physicalMemory) / 1_073_741_824); window.DISKFULL = \(diskFull); window.VOICE = \(voice.possible); window.FACE = \(face.possible); window.CLOUD = { on: \(cloud.on), state: "\(cloud.state)" }; window.SHOP = \(shop.json); \(incoming())
        addEventListener("pointerdown", () => webkit.messageHandlers.cloud.postMessage("touched"), { capture: true });
        (\(Store.memory))(\(saved), (k, v) => webkit.messageHandlers.store.postMessage({ k, v }));
        """
        c.userContentController.addUserScript(WKUserScript(source: bridge, injectionTime: .atDocumentStart, forMainFrameOnly: true))
        #if DEBUG
        c.userContentController.addUserScript(WKUserScript(source: "window.onerror = (m, s, l, c, e) => { (window.__e = window.__e || []).push(m + ' ' + s + ':' + l + ':' + c + ' ' + (e && e.stack || '').slice(0, 300)); }", injectionTime: .atDocumentStart, forMainFrameOnly: true))
        if let js = ProcessInfo.processInfo.environment["START_JS"] { // speed measuring in the simulator (prototype/speed-sim.sh)
            c.userContentController.addUserScript(WKUserScript(source: js, injectionTime: .atDocumentStart, forMainFrameOnly: true))
        }
        if ProcessInfo.processInfo.environment["QUIET"] != nil { // test runs make no noise
            c.userContentController.addUserScript(WKUserScript(source: "{ const A = AudioContext; window.AudioContext = class extends A { constructor(...a) { super(...a); this.suspend(); } resume() { return Promise.resolve(); } }; }", injectionTime: .atDocumentStart, forMainFrameOnly: true))
        }
        #endif
        c.userContentController.add(self, name: "store")
        c.userContentController.add(self, name: "cloud")
        c.userContentController.add(self, name: "speak")
        c.userContentController.add(self, name: "language")
        c.userContentController.addScriptMessageHandler(self, contentWorld: .page, name: "picture")
        c.userContentController.addScriptMessageHandler(self, contentWorld: .page, name: "voice")
        c.userContentController.addScriptMessageHandler(self, contentWorld: .page, name: "face")
        c.userContentController.addScriptMessageHandler(self, contentWorld: .page, name: "shop")
        let w = WKWebView(frame: view.bounds, configuration: c)
        w.autoresizingMask = [.flexibleWidth, .flexibleHeight]
        w.isOpaque = false
        w.backgroundColor = view.backgroundColor
        w.scrollView.isScrollEnabled = false
        w.scrollView.contentInsetAdjustmentBehavior = .never
        w.allowsLinkPreview = false
        w.navigationDelegate = self
        w.uiDelegate = self
        #if DEBUG
        w.isInspectable = true
        #endif
        view.addSubview(w)
        web = w
        w.load(URLRequest(url: URL(string: "app://game/index.html")!))
    }

    /// The language of this app alone, kept where the Settings of the system keep it too: questions of the system (camera, microphone) follow it from the next start.
    private func speakThis(_ to: String) {
        let tag = to == "zh" ? "zh-Hans" : to
        guard Bundle.main.localizations.contains(tag) else { return }
        let had = Locale.preferredLanguages, same = { (l: String) in l == tag || l.hasPrefix(tag + "-") }
        // "es-MX" of the device stays "es-MX"
        UserDefaults.standard.set([had.first(where: same) ?? tag] + had.filter { !same($0) }, forKey: "AppleLanguages")
        chosen = tag
        load()
    }

    private func incoming() -> String {
        guard let texts = cloud.opening(), let d = try? JSONEncoder().encode(texts), let t = String(data: d, encoding: .utf8) else { return "" }
        return "window.INCOMING = \(t);"
    }
    func saveNow() {
        let app = UIApplication.shared
        var id = UIBackgroundTaskIdentifier.invalid
        let end: @MainActor () -> Void = { if id != .invalid { app.endBackgroundTask(id); id = .invalid } }
        id = app.beginBackgroundTask { end() }
        web.evaluateJavaScript("window.dispatchEvent(new Event('pagehide')); 0") { [store] (_: Any?, _: Error?) in
            // the page's message with the save can arrive just after this answer
            DispatchQueue.main.asyncAfter(deadline: .now() + 0.5) { Task { @MainActor in await self.cloud.run(); store.whenWritten { Task { @MainActor in end() } } } }
        }
    }

    // no way out of the game: only its own page may load
    func webView(_ v: WKWebView, decidePolicyFor a: WKNavigationAction) async -> WKNavigationActionPolicy { a.request.url?.scheme == "app" ? .allow : .cancel }
    // the system ended the page, most likely for its memory: from now on only the world on the screen is kept
    func webViewWebContentProcessDidTerminate(_ v: WKWebView) { frugal = true; load() }
    override func didReceiveMemoryWarning() {
        super.didReceiveMemoryWarning()
        web?.evaluateJavaScript("window.game && game.slim && game.slim(); 0")
    }

    func userContentController(_ c: WKUserContentController, didReceive m: WKScriptMessage) {
        if m.name == "cloud" {
            guard m.webView === web else { return } // a page that was already replaced speaks for the text it got, not for the new one's
            switch m.body as? String {
            case "touched": touched = true
            case "shown": shown = true; hush(); if late, !touched, cloud.waiting { load() }
            case "on": touched = false; cloud.turn(true) // here the other device's trees may appear at once
            case "off": cloud.turn(false)
            case "joined":
                cloud.joined()
                if cloud.waiting { late = true; if shown, !touched { load() } } // a newer one came meanwhile
            default: break
            }
            return
        }
        if m.name == "language" {
            guard m.webView === web, let to = m.body as? String else { return }
            speakThis(to)
            return
        }
        if m.name == "speak" {
            guard m.webView === web, let d = m.body as? [String: Any], let text = d["text"] as? String else { return }
            speak.say(text, lang: d["lang"] as? String ?? "en")
            return
        }
        guard let d = m.body as? [String: Any], let k = d["k"] as? String else { return }
        store.set(k, d["v"] as? String)
        if k == CloudSync.game || Store.isWorld(k) { cloud.saved() }
    }

    // a finished card goes to the photo library; the system asks the grown-up once
    func userContentController(_ c: WKUserContentController, didReceive m: WKScriptMessage) async -> (Any?, String?) {
        if m.name == "voice" {
            guard m.webView === web, let d = m.body as? [String: Any], let go = d["go"] as? String else { return (false, nil) }
            return (await voice.answer(go, id: d["id"] as? String ?? "", at: d["at"] as? Double ?? 0, ids: d["ids"] as? [String] ?? []), nil)
        }
        if m.name == "face" {
            guard let w = m.webView, w === web, let d = m.body as? [String: Any] else { return (false, nil) }
            return (await face.answer(d, in: w), nil)
        }
        if m.name == "shop" {
            guard let w = m.webView, w === web, let d = m.body as? [String: Any], let what = d["do"] as? String else { return ([String: Any](), nil) }
            return (await shop.answer(what, id: d["id"] as? String ?? "", in: w), nil)
        }
        guard let s = m.body as? String, let data = Data(base64Encoded: s) else { return ("unavailable", nil) }
        guard await PHPhotoLibrary.requestAuthorization(for: .addOnly) == .authorized else { return ("declined", nil) }
        do {
            try await PHPhotoLibrary.shared().performChanges { @Sendable in PHAssetCreationRequest.forAsset().addResource(with: .photo, data: data, options: nil) }
            return ("saved", nil)
        } catch { return ("unavailable", nil) }
    }

    #if DEBUG
    // simulator check only: run a line of script given at launch, a few seconds after the start
    func webView(_ v: WKWebView, didFinish n: WKNavigation!) {
        if ProcessInfo.processInfo.environment["SIDEWAYS"] != nil { view.window?.windowScene?.requestGeometryUpdate(.iOS(interfaceOrientations: .landscapeRight)) }
        guard let js = ProcessInfo.processInfo.environment["RUN_JS"] else { return }
        DispatchQueue.main.asyncAfter(deadline: .now() + 3) { v.evaluateJavaScript(js) { r, e in NSLog("RUN_JS %@", "\(r ?? "nil") \(e.map { "\($0)" } ?? "ok")") } }
    }
    #endif
}
