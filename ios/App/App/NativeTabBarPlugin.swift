import Capacitor
import UIKit

// Native Tab-Leiste (UITabBar) ueber der WebView. Die App bleibt eine einzige
// WebView: React bestimmt, welche Tabs es gibt, welcher aktiv ist und ob die
// Leiste zu sehen ist (src/plugins/nativeTabBar.js); diese Klasse zeichnet nur
// und meldet Tipps zurueck.
//
// Bewusst eine einzelne UITabBar statt eines UITabBarController: Der Controller
// braucht je Tab einen eigenen View Controller und setzt die Leiste auf dem iPad
// nach oben – dort steht bei uns der Kopf der Web-Ansicht.
@objc(NativeTabBarPlugin)
public class NativeTabBarPlugin: CAPPlugin, CAPBridgedPlugin {
    public let identifier = "NativeTabBarPlugin"
    public let jsName = "NativeTabBar"
    public let pluginMethods: [CAPPluginMethod] = [
        CAPPluginMethod(name: "update", returnType: CAPPluginReturnPromise),
    ]

    private var leiste: TabLeiste?

    // Vollstaendiger Soll-Zustand, beliebig oft aufrufbar:
    // { tabs: [{ id, label, symbol }], active, visible, dark }
    // Antwort: { height } – Hoehe der Leiste ab Bildschirmunterkante in pt (= CSS-px)
    @objc func update(_ call: CAPPluginCall) {
        let tabs = (call.getArray("tabs") ?? []).compactMap { eintrag -> TabLeiste.Tab? in
            guard let objekt = eintrag as? JSObject,
                  let id = objekt["id"] as? String,
                  let label = objekt["label"] as? String,
                  let symbol = objekt["symbol"] as? String else { return nil }
            return TabLeiste.Tab(id: id, label: label, symbol: symbol)
        }
        let active = call.getString("active")
        let visible = call.getBool("visible") ?? false
        let dark = call.getBool("dark") ?? false

        DispatchQueue.main.async { [weak self] in
            guard let self, let host = self.bridge?.viewController?.view else {
                call.reject("Keine Ansicht fuer die Tab-Leiste")
                return
            }
            // Ausblenden, bevor es die Leiste gibt (Seitenstart): nichts zu tun
            if self.leiste == nil && !visible {
                call.resolve()
                return
            }
            let leiste = self.leiste ?? self.baueLeiste(in: host)
            leiste.overrideUserInterfaceStyle = dark ? .dark : .light
            self.faerbeHintergrund(dark: dark)
            leiste.setze(tabs: tabs, aktiv: active)
            leiste.zeige(visible)
            host.layoutIfNeeded()
            call.resolve(["height": Double(leiste.bounds.height)])
        }
    }

    // Der Scroll-Edge-Effekt faerbt den Verlauf hinter der Leiste nach dem
    // Hintergrund der Scroll-Ansicht. Der steht ab Start fest auf Pergament
    // (capacitor.config.ts) – im Dunkelmodus laege sonst ein heller Streifen
    // unter der Leiste. Farben: --bg in src/styles/globals.css.
    @MainActor
    private func faerbeHintergrund(dark: Bool) {
        let farbe = dark
            ? UIColor(red: 0x1A / 255, green: 0x15 / 255, blue: 0x10 / 255, alpha: 1)
            : UIColor(red: 0xFA / 255, green: 0xF9 / 255, blue: 0xF7 / 255, alpha: 1)
        guard let webView = bridge?.webView, webView.scrollView.backgroundColor != farbe else { return }
        webView.backgroundColor = farbe
        webView.scrollView.backgroundColor = farbe
    }

    @MainActor
    private func baueLeiste(in host: UIView) -> TabLeiste {
        let neu = TabLeiste(frame: .zero)
        neu.onSelect = { [weak self] id in self?.melde("tabSelected", ["id": id]) }
        neu.onHeightChange = { [weak self] hoehe in self?.melde("heightChange", ["height": Double(hoehe)]) }
        neu.translatesAutoresizingMaskIntoConstraints = false
        host.addSubview(neu)
        NSLayoutConstraint.activate([
            neu.leadingAnchor.constraint(equalTo: host.leadingAnchor),
            neu.trailingAnchor.constraint(equalTo: host.trailingAnchor),
            neu.bottomAnchor.constraint(equalTo: host.bottomAnchor),
            // Untergrenze: Standardhoehe ueber dem Home-Indicator
            neu.topAnchor.constraint(lessThanOrEqualTo: host.safeAreaLayoutGuide.bottomAnchor, constant: -49),
        ])

        // iOS 26 trennt die Leiste per Scroll-Edge-Effekt vom durchlaufenden
        // Inhalt. Ein UITabBarController richtet das selbst ein, eine einzelne
        // UITabBar braucht die Verbindung zur Scroll-Ansicht ausdruecklich.
        if #available(iOS 26.0, *), let scrollView = bridge?.webView?.scrollView {
            let rand = UIScrollEdgeElementContainerInteraction()
            rand.scrollView = scrollView
            rand.edge = .bottom
            neu.addInteraction(rand)
        }

        leiste = neu
        return neu
    }

    // Auf der Bridge-Queue: Capacitor haelt die Listener in nicht threadsicheren
    // Sammlungen, addListener laeuft auf genau dieser Queue (wie im IAPPlugin).
    private func melde(_ ereignis: String, _ data: [String: Any]) {
        let sende = { [weak self] () -> Void in
            self?.notifyListeners(ereignis, data: data)
        }
        if let queue = (bridge as? CapacitorBridge)?.dispatchQueue {
            queue.async(execute: sende)
        } else {
            DispatchQueue.main.async(execute: sende)
        }
    }
}

// Eigene Klasse als Delegate statt des Plugins: UITabBarDelegate ist an den
// Main-Actor gebunden, Plugin-Methoden laufen aber auf der Bridge-Queue.
final class TabLeiste: UITabBar, UITabBarDelegate {
    struct Tab: Equatable {
        let id: String
        let label: String
        let symbol: String
    }

    var onSelect: ((String) -> Void)?
    var onHeightChange: ((CGFloat) -> Void)?

    private var tabs: [Tab] = []
    private var gemeldeteHoehe: CGFloat = 0

    override init(frame: CGRect) {
        super.init(frame: frame)
        delegate = self
        isHidden = true
        // Hell: Markenrot (--primary in src/styles/globals.css). Dunkel: helleres Rot,
        // --primary (#c0302a) kaeme auf der grauen Markierung nur auf 1,7:1 (hier 4,0:1).
        // Sonst nichts anpassen: Eigene Hintergruende schalten das Glas ab.
        tintColor = UIColor { merkmale in
            merkmale.userInterfaceStyle == .dark
                ? UIColor(red: 0xF0 / 255, green: 0x8A / 255, blue: 0x82 / 255, alpha: 1)
                : UIColor(red: 0x9B / 255, green: 0x1C / 255, blue: 0x1C / 255, alpha: 1)
        }
    }

    @available(*, unavailable)
    required init?(coder: NSCoder) {
        fatalError("init(coder:) wird nicht verwendet")
    }

    func setze(tabs neu: [Tab], aktiv: String?) {
        if neu != tabs {
            tabs = neu
            let eintraege = neu.enumerated().map { index, tab -> UITabBarItem in
                let eintrag = UITabBarItem(title: tab.label, image: UIImage(systemName: tab.symbol), tag: index)
                eintrag.accessibilityIdentifier = "tab-\(tab.id)"
                return eintrag
            }
            setItems(eintraege, animated: false)
        }
        let ziel = tabs.firstIndex { $0.id == aktiv }.flatMap { items?[$0] }
        if selectedItem !== ziel { selectedItem = ziel }
    }

    // Ueberblenden statt alpha (Glas unter einer halbtransparenten Ansicht wird
    // falsch gezeichnet) und statt Verschieben (aenderte Safe-Area und Hoehe).
    func zeige(_ sichtbar: Bool) {
        isUserInteractionEnabled = sichtbar
        guard isHidden == sichtbar else { return }
        UIView.transition(with: self, duration: 0.2, options: [.transitionCrossDissolve, .beginFromCurrentState]) {
            self.isHidden = !sichtbar
        }
    }

    override func layoutSubviews() {
        super.layoutSubviews()
        let hoehe = bounds.height
        guard hoehe > 0, abs(hoehe - gemeldeteHoehe) > 0.5 else { return }
        gemeldeteHoehe = hoehe
        onHeightChange?(hoehe)
    }

    func tabBar(_ tabBar: UITabBar, didSelect item: UITabBarItem) {
        guard tabs.indices.contains(item.tag) else { return }
        onSelect?(tabs[item.tag].id)
    }
}
