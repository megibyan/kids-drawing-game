import StoreKit
import UIKit

/// The worlds that are bought once (prototype/shop.js). Christmas is free. Everything goes through the App Store of the device; there is no server and no account of ours.
/// What was bought is also noted in a file, so that the first picture is right at once and without a network.
@MainActor final class Shop {
    static let worlds = ["garden", "wild", "dress"]
    static let prefix = "app.treeidrew.game.world."
    /// one product that opens all of them: for codes that unlock everything, and in the list for grown-ups
    static let all = "all"
    /// THE switch for places where nothing is sold and every world is open. China mainland: games with purchases need a licence there.
    static let freeIn: Set<String> = ["CHN"]

    struct Known: Codable, Equatable {
        var owned: [String] = []
        var free = false
    }
    private(set) var known: Known
    /// asked for with Ask to Buy, no answer yet; not kept, because nobody tells the app about a no
    private var pending: Set<String> = []
    private var products: [String: Product] = [:]
    /// told after every change, also after those that come by themselves: a refund, an approval, a code
    var changed: (() -> Void)?
    private let file: URL
    private var ears: [Task<Void, Never>] = []
    /// Questions about what is owned have numbers. One that never gets an answer must not hold up the next, and an older answer must not overwrite a newer one.
    private var asked = 0, answered = 0
    /// the App Store's own sheet may be up: no new page now
    private(set) var busy = 0

    init(file: URL = URL.applicationSupportDirectory.appending(path: "shop.json")) {
        self.file = file
        known = (try? JSONDecoder().decode(Known.self, from: Data(contentsOf: file))) ?? Known()
        #if DEBUG
        if let s = Self.forced { known = s; return }
        #endif
        ears = [
            Task { [weak self] in for await r in Transaction.updates { await self?.heard(r) } },
            Task { [weak self] in for await s in Storefront.updates { self?.place(s) } },
            Task { [weak self] in await self?.refresh() },
        ]
    }
    deinit { ears.forEach { $0.cancel() } }

    /// For the page: window.SHOP at the start, window.shopChanged(...) later.
    var state: [String: Any] { ["owned": known.owned, "pending": Self.worlds.filter(pending.contains), "free": known.free] }
    var json: String { (try? JSONSerialization.data(withJSONObject: state)).flatMap { String(data: $0, encoding: .utf8) } ?? "{}" }

    func answer(_ what: String, id: String, in view: UIView) async -> [String: Any] {
        var a: [String: Any] = [:]
        #if DEBUG
        if Self.forced != nil { a = await pretend(what, id); a["state"] = state; return a }
        #endif
        if what != "products", what != "state" { busy += 1 }
        defer { if what != "products", what != "state" { busy -= 1 } }
        switch what {
        case "products": a["products"] = await prices()
        case "buy": a["result"] = await buy(id, in: view)
        case "restore": a["result"] = await restore()
        case "code": a["result"] = await code(in: view)
        default: break
        }
        a["state"] = state
        return a
    }

    // MARK: what was bought

    /// Asks the App Store again. The system keeps its answers on the device, so this works without a network too.
    func refresh() async {
        #if DEBUG
        if Self.forced != nil { return }
        #endif
        Task { if let s = await Storefront.current { place(s) } } // by itself: it must not hold up what was bought
        asked += 1
        let me = asked
        var have = Set<String>(), back = Set<String>()
        for await r in Transaction.currentEntitlements {
            if case .verified(let t) = r, t.revocationDate == nil { have.formUnion(Self.opens(t.productID)) }
        }
        // A world that was known and is not in the list is locked only if the App Store says it was given back. No answer is not a no: a child is not locked out.
        for w in known.owned where !have.contains(w) {
            // bought by itself, that purchase decides; else the one for all of them
            var last = await Transaction.latest(for: Self.prefix + w)
            if last == nil { last = await Transaction.latest(for: Self.prefix + Self.all) }
            if case .verified(let t)? = last, t.revocationDate != nil { back.insert(w) }
        }
        guard me > answered else { return }
        answered = me
        own(have.union(known.owned).subtracting(back))
    }
    private func heard(_ r: VerificationResult<Transaction>) async {
        guard case .verified(let t) = r else { return } // not signed by the App Store: counts for nothing
        take(t)
        await t.finish()
        Task { await refresh() } // it may be owned twice, once given back and once not; by itself, so that the next piece of news is heard
    }
    private func take(_ t: Transaction) {
        let w = Self.opens(t.productID)
        guard !w.isEmpty else { return }
        pending.subtract(w)
        answered = asked // questions asked before this know less
        own(t.revocationDate == nil ? Set(known.owned).union(w) : Set(known.owned).subtracting(w), always: true)
    }
    private func own(_ s: Set<String>, always: Bool = false) {
        var k = known
        k.owned = Self.worlds.filter(s.contains)
        note(k, always: always)
    }
    private func place(_ s: Storefront) {
        var k = known
        k.free = Self.freeIn.contains(s.countryCode)
        note(k)
    }
    private func note(_ k: Known, always: Bool = false) {
        if k != known {
            known = k
            try? FileManager.default.createDirectory(at: file.deletingLastPathComponent(), withIntermediateDirectories: true)
            try? JSONEncoder().encode(k).write(to: file, options: .atomic)
        } else if !always { return }
        changed?()
    }
    private static func opens(_ product: String) -> [String] { product == prefix + all ? worlds : worlds.filter { prefix + $0 == product } }

    // MARK: what the grown-up asks for

    /// The price as the App Store writes it for this account; nothing when it cannot be reached.
    private func prices() async -> [String: [String: String]] {
        if let all = try? await Product.products(for: (Self.worlds + [Self.all]).map { Self.prefix + $0 }) {
            for p in all { products[String(p.id.dropFirst(Self.prefix.count))] = p }
        }
        return products.mapValues { ["price": $0.displayPrice] }
    }

    private func buy(_ w: String, in view: UIView) async -> String {
        guard !known.free else { return "cancelled" } // nothing is sold here
        guard AppStore.canMakePayments else { return "off" }
        if products[w] == nil { _ = await prices() }
        guard let p = products[w] else { return "offline" }
        guard let scene = view.window?.windowScene else { return "failed" }
        do {
            switch try await p.purchase(confirmIn: scene) {
            case .success(.verified(let t)):
                take(t)
                await t.finish()
                return "bought"
            case .success(.unverified): return "failed"
            case .userCancelled: return "cancelled"
            case .pending:
                pending.formUnion(Self.opens(p.id))
                return "pending"
            @unknown default: return "failed"
            }
        } catch { return Self.word(error) }
    }

    private func restore() async -> String {
        do { try await AppStore.sync() } catch { return Self.word(error) }
        await refresh()
        return known.owned.isEmpty ? "nothing" : "restored"
    }

    /// The sheet of the App Store for a code. A code that counts also comes through Transaction.updates, on older systems only there.
    private func code(in view: UIView) async -> String {
        guard let scene = view.window?.windowScene, var top = view.window?.rootViewController else { return "failed" }
        while let next = top.presentedViewController { top = next }
        do {
            if #available(iOS 27.0, *) {
                if case .verified(let t) = try await AppStore.presentOfferCodeRedeemSheet(from: top) {
                    take(t)
                    await t.finish()
                }
            } else {
                try await AppStore.presentOfferCodeRedeemSheet(in: scene)
            }
        } catch {
            await refresh()
            return Self.word(error)
        }
        await refresh()
        return "done"
    }

    private static func word(_ e: Error) -> String {
        switch e {
        case StoreKitError.userCancelled, is CancellationError: "cancelled"
        case StoreKitError.networkError, is URLError: "offline"
        case Product.PurchaseError.purchaseNotAllowed: "off"
        default: "failed"
        }
    }

    #if DEBUG
    /// Simulator tests without a store: SHOP=none | all | free | garden,wild fixes what is owned; SHOP_ANSWER=bought | pending | cancelled | failed | offline is the answer to a purchase.
    private static let forced: Known? = ProcessInfo.processInfo.environment["SHOP"].map { v in
        Known(owned: v == "all" ? worlds : worlds.filter(v.split(separator: ",").map(String.init).contains), free: v == "free")
    }
    private func pretend(_ what: String, _ id: String) async -> [String: Any] {
        let say = ProcessInfo.processInfo.environment["SHOP_ANSWER"] ?? "bought"
        switch what {
        case "products": return say == "offline" ? [:] : ["products": Dictionary(uniqueKeysWithValues: Self.worlds.map { ($0, ["price": "TEST"]) })]
        case "buy":
            if say == "bought" { known.owned = Self.worlds.filter((known.owned + Self.opens(Self.prefix + id)).contains) }
            if say == "pending" { pending.formUnion(Self.opens(Self.prefix + id)) }
            return ["result": say]
        case "restore": return ["result": known.owned.isEmpty ? "nothing" : "restored"]
        case "code": return ["result": "cancelled"]
        default: return [:]
        }
    }
    #endif
}
