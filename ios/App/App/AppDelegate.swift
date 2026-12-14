import UIKit
import Capacitor

// Nur noch App-weite Aufgaben. Fenster, Vordergrund/Hintergrund, Badge-Reset
// und das Oeffnen von URLs/Universal Links laufen ueber den Scene-Lifecycle
// (SceneDelegate.swift) – UIKit ruft die entsprechenden AppDelegate-Methoden
// bei einer App mit UIApplicationSceneManifest nicht mehr auf.
@main
class AppDelegate: UIResponder, UIApplicationDelegate {

    func application(_ application: UIApplication, didFinishLaunchingWithOptions launchOptions: [UIApplication.LaunchOptionsKey: Any]?) -> Bool {
        return true
    }

    // Push-Token bleiben app-weit und werden an Capacitor weitergereicht.
    func application(_ application: UIApplication, didRegisterForRemoteNotificationsWithDeviceToken deviceToken: Data) {
        NotificationCenter.default.post(name: .capacitorDidRegisterForRemoteNotifications, object: deviceToken)
    }

    func application(_ application: UIApplication, didFailToRegisterForRemoteNotificationsWithError error: Error) {
        NotificationCenter.default.post(name: .capacitorDidFailToRegisterForRemoteNotifications, object: error)
    }

}
