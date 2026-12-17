export default function AppShell({ phase, showTabBar, unterseite, activeTab, appRef, children }) {
  return (
    <div
      id="main-content"
      className={`app${phase === 'home' ? ' app--home' : ''}${showTabBar || unterseite ? ' app--has-tabbar' : ''}${unterseite ? ' app--unterseite' : ''}${activeTab === 'klassenraum' ? ' app--tab-klassenraum' : ''}`}
      ref={appRef}
      tabIndex={-1}
    >
      {children}
    </div>
  )
}
