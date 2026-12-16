import UIKit
import Capacitor

class MainViewController: CAPBridgeViewController {
    override func capacitorDidLoad() {
        bridge?.registerPluginInstance(IAPPlugin())
        bridge?.registerPluginInstance(NativeTabBarPlugin())
    }
}
