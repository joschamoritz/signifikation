import Capacitor
import StoreKit
import os.log

private let iapLog = Logger(subsystem: "de.signifikation.app", category: "IAPPlugin")

@objc(IAPPlugin)
public class IAPPlugin: CAPPlugin, CAPBridgedPlugin {
    public let identifier = "IAPPlugin"
    public let jsName = "IAP"
    public let pluginMethods: [CAPPluginMethod] = [
        CAPPluginMethod(name: "getProducts",       returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "purchase",          returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "restorePurchases",  returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "finishTransaction", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "getUnfinishedTransactions", returnType: CAPPluginReturnPromise),
    ]

    private var updatesTask: Task<Void, Never>?

    // Hintergrund-Observer: feuert für Ask-to-Buy, SCA und unfertige Transaktionen
    override public func load() {
        updatesTask = Task.detached { [weak self] in
            for await verificationResult in Transaction.updates {
                if case .verified(let transaction) = verificationResult {
                    self?.meldeTransaktion([
                        "productId":         transaction.productID,
                        "transactionId":     String(transaction.id),
                        "jwsRepresentation": verificationResult.jwsRepresentation,
                    ])
                }
            }
        }
    }

    deinit { updatesTask?.cancel() }

    // retainUntilConsumed: Transaction.updates emittiert unfertige
    // Transaktionen direkt beim Kaltstart, teils bevor die WebView den
    // JS-Listener registriert hat. Ohne das Flag verwirft Capacitor solche
    // Ereignisse still, und Ask-to-Buy-Freigaben gingen verloren.
    //
    // Auf der Bridge-Queue: Capacitor puffert zurueckgehaltene Ereignisse in
    // nicht threadsicheren NSMutableDictionary/NSMutableArray und leert sie in
    // addListener, das auf genau dieser Queue laeuft. Aus dem Hintergrund-Task
    // direkt aufgerufen, konnten beide beim Kaltstart gleichzeitig zugreifen
    // (Absturz oder verlorenes Ereignis).
    private func meldeTransaktion(_ data: [String: Any]) {
        let melde = { [weak self] () -> Void in
            self?.notifyListeners("transactionUpdate", data: data, retainUntilConsumed: true)
        }
        if let queue = (bridge as? CapacitorBridge)?.dispatchQueue {
            queue.async(execute: melde)
        } else {
            DispatchQueue.main.async(execute: melde)
        }
    }

    // Verfügbare Produkte von Apple laden
    @objc func getProducts(_ call: CAPPluginCall) {
        guard let ids = call.getArray("productIds") as? [String], !ids.isEmpty else {
            call.reject("productIds (Array) erforderlich")
            return
        }
        Task {
            do {
                let products = try await Product.products(for: Set(ids))
                let result = products.map { p -> [String: Any] in [
                    "id":          p.id,
                    "title":       p.displayName,
                    "description": p.description,
                    "price":       p.displayPrice,
                ]}
                call.resolve(["products": result])
            } catch {
                call.reject(error.localizedDescription)
            }
        }
    }

    // Kauf auslösen – kein finish() hier, JS ruft finishTransaction() nach Server-OK
    @objc func purchase(_ call: CAPPluginCall) {
        guard let productId = call.getString("productId") else {
            call.reject("productId erforderlich")
            return
        }
        // Account-Bindung: Server prüft das Token im signierten JWS gegen den
        // eingeloggten Account – ein geteiltes JWS schaltet fremde Accounts
        // damit nicht mehr frei.
        var options: Set<Product.PurchaseOption> = []
        if let tokenString = call.getString("appAccountToken"),
           let token = UUID(uuidString: tokenString) {
            options.insert(.appAccountToken(token))
        }
        Task {
            do {
                let products = try await Product.products(for: [productId])
                guard let product = products.first else {
                    call.reject("Produkt nicht gefunden: \(productId)")
                    return
                }
                let result = try await product.purchase(options: options)
                switch result {
                case .success(let verification):
                    switch verification {
                    case .verified(let transaction):
                        call.resolve([
                            "status":            "purchased",
                            "transactionId":     String(transaction.id),
                            "productId":         transaction.productID,
                            "jwsRepresentation": verification.jwsRepresentation,
                        ])
                    case .unverified(_, let error):
                        call.reject("Transaktion nicht verifizierbar: \(error.localizedDescription)")
                    }
                case .userCancelled:
                    call.resolve(["status": "cancelled"])
                case .pending:
                    call.resolve(["status": "pending"])
                @unknown default:
                    call.reject("Unbekanntes Ergebnis")
                }
            } catch {
                call.reject(error.localizedDescription)
            }
        }
    }

    // Transaktion bei StoreKit abschließen – erst nach Server-Bestätigung aufrufen
    @objc func finishTransaction(_ call: CAPPluginCall) {
        guard let transactionIdStr = call.getString("transactionId"),
              let transactionId = UInt64(transactionIdStr) else {
            call.reject("transactionId (String) erforderlich")
            return
        }
        Task {
            var found = false
            // Transaction.unfinished statt currentEntitlements: enthaelt genau
            // die noch offenen Transaktionen, auch widerrufene oder erstattete,
            // die in currentEntitlements fehlen und sonst nie abgeschlossen
            // wuerden.
            for await result in Transaction.unfinished {
                if case .verified(let tx) = result, tx.id == transactionId {
                    await tx.finish()
                    found = true
                    break
                }
            }
            // Kein Fehlerfall im engeren Sinn (Transaktion kann bereits in
            // einem frueheren Lauf finish()t worden sein), aber ein
            // stummer Erfolg waere hier irrefuehrend beim Debuggen von
            // haengenden Kaeufen - daher geloggt statt komplett stumm.
            if !found {
                iapLog.warning("finishTransaction: keine offene Transaktion \(transactionId) gefunden")
            }
            call.resolve()
        }
    }

    // Noch offene (nicht abgeschlossene) Transaktionen. Transaction.updates
    // liefert sie nur einmal beim Start; scheitert die Server-Bestaetigung dann
    // (kein Netz, nicht angemeldet), gleicht JS sie hierueber erneut ab: bei
    // Rueckkehr in die App, bei Netz und nach dem Login.
    @objc func getUnfinishedTransactions(_ call: CAPPluginCall) {
        Task {
            var offen: [[String: Any]] = []
            for await result in Transaction.unfinished {
                if case .verified(let transaction) = result {
                    offen.append([
                        "productId":         transaction.productID,
                        "transactionId":     String(transaction.id),
                        "jwsRepresentation": result.jwsRepresentation,
                    ])
                }
            }
            call.resolve(["transactions": offen])
        }
    }

    // Käufe wiederherstellen – AppStore.sync() erzwingt echten Netzwerk-Abgleich
    @objc func restorePurchases(_ call: CAPPluginCall) {
        Task {
            do {
                try await AppStore.sync()
            } catch {
                // sync() kann vom Nutzer abgebrochen werden – kein harter Fehler
            }
            var restored: [[String: Any]] = []
            for await result in Transaction.currentEntitlements {
                if case .verified(let transaction) = result {
                    restored.append([
                        "productId":         transaction.productID,
                        "transactionId":     String(transaction.id),
                        "jwsRepresentation": result.jwsRepresentation,
                    ])
                }
            }
            call.resolve(["transactions": restored])
        }
    }
}
