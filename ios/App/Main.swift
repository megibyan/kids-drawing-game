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
    private func file(_ key: String) -> URL { dir.appending(path: key.filter { $0.isLetter || $0.isNumber || $0 == "-" }) }
    func set(_ key: String, _ value: String?) {
        let f = file(key)
        queue.async {
            if let value { try? Data(value.utf8).write(to: f, options: .atomic) } else { try? FileManager.default.removeItem(at: f) }
        }
    }
    func get(_ key: String) -> String? { let f = file(key); return queue.sync { try? String(contentsOf: f, encoding: .utf8) } }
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
    private lazy var cloud = CloudSync(store: store)
    private var touched = false
    /// the first picture is up; until then another device's game never starts the page anew
    private var shown = false
    /// the other device's game the page got at its start, and whether one came while it was starting
    private var given: String?, late = false
    private var opened = false, silent = false
    private var web: WKWebView!
    override var prefersStatusBarHidden: Bool { true }
    override var preferredScreenEdgesDeferringSystemGestures: UIRectEdge { .all }
    override var supportedInterfaceOrientations: UIInterfaceOrientationMask { .all }

    override func viewDidLoad() {
        super.viewDidLoad()
        view.backgroundColor = UIColor(red: 12 / 255, green: 20 / 255, blue: 56 / 255, alpha: 1)
        cloud.changed = { [weak self] in guard let self else { return }; web.evaluateJavaScript("window.game && game.cloud({ on: \(cloud.on), state: '\(cloud.state)' }); 0") }
        // never swap the game under a finger: if the child is already playing, both are joined at the next opening
        cloud.arrived = { [weak self] in guard let self, !touched, store.get("cloud-new-stamp") != given else { return }; if shown { load() } else { late = true } }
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
        if cloud.waiting { load() }
        touched = false
        cloud.sync()
    }

    /// Tells the page that the phone is on silent; again when the game is on screen, because the first time there may be no page yet.
    private func hush() {
        if silent { web?.evaluateJavaScript("window.SILENT = true; window.game && game.silent(); 0") }
    }

    private func load() {
        touched = false; shown = false; late = false
        given = cloud.waiting ? store.get("cloud-new-stamp") : nil
        web?.removeFromSuperview()
        let c = WKWebViewConfiguration()
        c.setURLSchemeHandler(BundleFiles(), forURLScheme: "app")
        c.mediaTypesRequiringUserActionForPlayback = []
        c.preferences.isTextInteractionEnabled = false
        let saved = (try? JSONSerialization.data(withJSONObject: store.all())).flatMap { String(data: $0, encoding: .utf8) } ?? "{}"
        // what the files hold goes into the page before the game starts; every later change goes back to the files
        let lang = Bundle.main.preferredLocalizations.first ?? "en"
        let bridge = """
        window.LANG_OVERRIDE = "\(lang)"; window.SILENT = \(silent); window.CLOUD = { on: \(cloud.on), state: "\(cloud.state)" }; \(incoming())
        addEventListener("pointerdown", () => webkit.messageHandlers.cloud.postMessage("touched"), { capture: true }); (() => { const S = Storage.prototype, set = S.setItem, del = S.removeItem, tell = (k, v) => webkit.messageHandlers.store.postMessage({ k, v });
          const saved = \(saved); try { localStorage.clear(); } catch (_) {}
          for (const k in saved) try { set.call(localStorage, k, saved[k]); } catch (_) {}
          S.setItem = function (k, v) { set.call(this, k, v); if (this === localStorage) tell(String(k), String(v)); };
          S.removeItem = function (k) { del.call(this, k); if (this === localStorage) tell(String(k), null); }; })();
        """
        c.userContentController.addUserScript(WKUserScript(source: bridge, injectionTime: .atDocumentStart, forMainFrameOnly: true))
        #if DEBUG
        c.userContentController.addUserScript(WKUserScript(source: "window.onerror = (m, s, l, c, e) => { (window.__e = window.__e || []).push(m + ' ' + s + ':' + l + ':' + c + ' ' + (e && e.stack || '').slice(0, 300)); }", injectionTime: .atDocumentStart, forMainFrameOnly: true))
        if ProcessInfo.processInfo.environment["QUIET"] != nil { // test runs make no noise
            c.userContentController.addUserScript(WKUserScript(source: "{ const A = AudioContext; window.AudioContext = class extends A { constructor(...a) { super(...a); this.suspend(); } resume() { return Promise.resolve(); } }; }", injectionTime: .atDocumentStart, forMainFrameOnly: true))
        }
        #endif
        c.userContentController.add(self, name: "store")
        c.userContentController.add(self, name: "cloud")
        c.userContentController.addScriptMessageHandler(self, contentWorld: .page, name: "picture")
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

    private func incoming() -> String {
        guard cloud.waiting, let new = store.get("cloud-new"), let d = try? JSONEncoder().encode([new, store.get("cloud-base") ?? ""]), let t = String(data: d, encoding: .utf8) else { return "" }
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
    func webViewWebContentProcessDidTerminate(_ v: WKWebView) { load() }

    func userContentController(_ c: WKUserContentController, didReceive m: WKScriptMessage) {
        if m.name == "cloud" {
            switch m.body as? String {
            case "touched": touched = true
            case "shown": shown = true; hush(); if late, !touched, cloud.waiting { load() }
            case "on": touched = false; given = nil; cloud.turn(true) // here the other device's trees may appear at once
            case "off": cloud.turn(false)
            case "joined": given = nil; cloud.joined()
            default: break
            }
            return
        }
        guard let d = m.body as? [String: Any], let k = d["k"] as? String else { return }
        store.set(k, d["v"] as? String)
        if k == CloudSync.game { cloud.saved() }
    }

    // a finished card goes to the photo library; the system asks the grown-up once
    func userContentController(_ c: WKUserContentController, didReceive m: WKScriptMessage) async -> (Any?, String?) {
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
