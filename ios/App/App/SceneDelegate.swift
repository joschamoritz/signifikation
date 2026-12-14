import UIKit
import Capacitor
import UserNotifications

// Scene-Lifecycle (ab dem iOS-27-SDK Pflicht, sonst Absturz beim Start).
// Das Fenster baut UIKit selbst aus Main.storyboard (UISceneStoryboardFile im
// Info.plist) – deshalb hier kein eigenes UIWindow: Das Storyboard setzt
// MainViewController ein, und nur der registriert das IAPPlugin.
//
// Seit es das UIApplicationSceneManifest gibt, ruft UIKit die Lifecycle- und
// URL-Methoden des AppDelegate nicht mehr auf. Sie liegen deshalb hier.
class SceneDelegate: UIResponder, UIWindowSceneDelegate {

    var window: UIWindow?

    func scene(_ scene: UIScene, willConnectTo session: UISceneSession, options connectionOptions: UIScene.ConnectionOptions) {
        // Kaltstart per Link (Klassenraum-QR, Universal Link): Der Proxy hält
        // URL und User-Activity zurück, bis die WebView steht, und schickt
        // sie dann als appUrlOpen an @capacitor/app.
        SceneDelegateProxy.shared.scene(scene, willConnectTo: session, options: connectionOptions)
    }

    func scene(_ scene: UIScene, openURLContexts URLContexts: Set<UIOpenURLContext>) {
        SceneDelegateProxy.shared.scene(scene, openURLContexts: URLContexts)
    }

    func scene(_ scene: UIScene, continue userActivity: NSUserActivity) {
        SceneDelegateProxy.shared.scene(scene, continue: userActivity)
    }

    func sceneDidBecomeActive(_ scene: UIScene) {
        // Badge zuruecksetzen, sobald die App aktiv ist – Server schickt
        // `badge: 1` mit jedem Push (siehe server/notifications/sender.js),
        // iOS raeumt das Badge ohne explizites Setzen nie auf. Greift bei
        // jedem Wechsel in den Vordergrund, also auch nach Push-Tap.
        let center = UNUserNotificationCenter.current()
        center.setBadgeCount(0) { _ in }
        center.removeAllDeliveredNotifications()
    }
}
