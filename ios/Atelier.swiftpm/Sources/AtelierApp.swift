/// Точка входа приложения для iPhone и iPad.
import SwiftUI

/// Оболочка редактора: сам редактор — одна веб-страница внутри приложения, лидаром управляет Swift.
@main
struct AtelierApp: App {
    var body: some Scene {
        WindowGroup {
            Editor().ignoresSafeArea()
        }
    }
}

private struct Editor: UIViewControllerRepresentable {
    func makeUIViewController(context: Context) -> EditorController { EditorController() }
    func updateUIViewController(_ controller: EditorController, context: Context) {}
}
