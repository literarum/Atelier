/// Редактор во встроенном браузере: файлы, скан и показ в AR.
import QuickLook
import RoomPlan
import UIKit
import WebKit

/// Показывает редактор и связывает его с телефоном: скан, сохранение файлов, просмотр моделей в AR.
///
/// Договор со страницей: она шлёт сообщение `{action: "scan"}` обработчику `atelier`,
/// а получает событие `atelier:scan`, где `detail.json` — скан RoomPlan, `detail.error` — причина отказа.
final class EditorController: UIViewController {
    private var webView: WKWebView!
    private var savedFile: URL?
    private var destinations: [ObjectIdentifier: URL] = [:]

    override func viewDidLoad() {
        super.viewDidLoad()
        view.backgroundColor = .systemBackground

        let content = WKUserContentController()
        content.add(self, name: "atelier")
        let shell = "window.atelierShell = { lidar: \(RoomCaptureSession.isSupported) };"
        content.addUserScript(WKUserScript(source: shell, injectionTime: .atDocumentStart, forMainFrameOnly: true))

        let configuration = WKWebViewConfiguration()
        configuration.userContentController = content
        webView = WKWebView(frame: view.bounds, configuration: configuration)
        webView.autoresizingMask = [.flexibleWidth, .flexibleHeight]
        webView.navigationDelegate = self
        webView.uiDelegate = self
        webView.scrollView.contentInsetAdjustmentBehavior = .never
        view.addSubview(webView)
        openEditor()
    }

    private func openEditor() {
        let name = "atelier8-standalone"
        // Xcode и Swift Playgrounds кладут ресурсы приложения по-разному: в саму программу или во вложенный набор.
        let nested = Bundle.main.urls(forResourcesWithExtension: "bundle", subdirectory: nil) ?? []
        let page = ([Bundle.main] + nested.compactMap(Bundle.init(url:))).lazy.compactMap {
            $0.url(forResource: name, withExtension: "html", subdirectory: "Editor")
                ?? $0.url(forResource: name, withExtension: "html")
        }.first
        guard let page else {
            webView.loadHTMLString("<h1>Нет файла редактора</h1><p>Выполните npm run ios и откройте проект заново.</p>", baseURL: nil)
            return
        }
        webView.loadFileURL(page, allowingReadAccessTo: page.deletingLastPathComponent())
    }

    private func startScan() {
        guard RoomCaptureSession.isSupported else {
            send(["error": "на этом устройстве нет лидара"])
            return
        }
        let scan = ScanController { [weak self] result in
            guard let self else { return }
            self.dismiss(animated: true)
            switch result {
            case .success(let json): self.send(["json": json])
            case .failure(let error): self.send(["error": error.localizedDescription])
            }
        }
        scan.modalPresentationStyle = .fullScreen
        present(scan, animated: true)
    }

    /// Аргументы передаются странице как данные, а не вклеиваются в текст скрипта.
    private func send(_ detail: [String: String]) {
        webView.callAsyncJavaScript(
            "window.dispatchEvent(new CustomEvent('atelier:scan', { detail }))",
            arguments: ["detail": detail], in: nil, in: .page, completionHandler: nil
        )
    }

    private func offer(_ file: URL) {
        savedFile = file
        if file.pathExtension.lowercased() == "usdz" {
            let preview = QLPreviewController()
            preview.dataSource = self
            present(preview, animated: true)
            return
        }
        let share = UIActivityViewController(activityItems: [file], applicationActivities: nil)
        share.popoverPresentationController?.sourceView = view
        share.popoverPresentationController?.sourceRect = CGRect(x: view.bounds.midX, y: view.bounds.midY, width: 1, height: 1)
        present(share, animated: true)
    }
}

extension EditorController: WKScriptMessageHandler {
    func userContentController(_ controller: WKUserContentController, didReceive message: WKScriptMessage) {
        guard message.frameInfo.isMainFrame, let body = message.body as? [String: Any] else { return }
        if body["action"] as? String == "scan" { startScan() }
    }
}

extension EditorController: WKNavigationDelegate, WKUIDelegate {
    func webView(_ webView: WKWebView, decidePolicyFor action: WKNavigationAction, decisionHandler: @escaping (WKNavigationActionPolicy) -> Void) {
        guard let url = action.request.url else { return decisionHandler(.cancel) }
        if action.shouldPerformDownload || url.scheme == "blob" { return decisionHandler(.download) }
        if url.scheme == "https" || url.scheme == "http" {
            UIApplication.shared.open(url)
            return decisionHandler(.cancel)
        }
        decisionHandler(url.isFileURL || url.scheme == "about" ? .allow : .cancel)
    }

    /// Ссылка с target="_blank": карточка товара открывается в Safari.
    func webView(_ webView: WKWebView, createWebViewWith configuration: WKWebViewConfiguration, for action: WKNavigationAction, windowFeatures: WKWindowFeatures) -> WKWebView? {
        if let url = action.request.url, ["https", "http"].contains(url.scheme) { UIApplication.shared.open(url) }
        return nil
    }

    func webView(_ webView: WKWebView, navigationAction: WKNavigationAction, didBecome download: WKDownload) {
        download.delegate = self
    }

    /// iOS выгружает страницу при нехватке памяти; проект к этому времени уже сохранён редактором.
    func webViewWebContentProcessDidTerminate(_ webView: WKWebView) {
        webView.reload()
    }
}

extension EditorController: WKDownloadDelegate {
    func download(_ download: WKDownload, decideDestinationUsing response: URLResponse, suggestedFilename: String, completionHandler: @escaping (URL?) -> Void) {
        let folder = FileManager.default.temporaryDirectory.appendingPathComponent(UUID().uuidString, isDirectory: true)
        let isModel = response.mimeType == "model/vnd.usdz+zip"
        let name = isModel && !suggestedFilename.hasSuffix(".usdz") ? "atelier.usdz" : suggestedFilename
        do {
            try FileManager.default.createDirectory(at: folder, withIntermediateDirectories: true)
            let file = folder.appendingPathComponent(name)
            destinations[ObjectIdentifier(download)] = file
            completionHandler(file)
        } catch {
            completionHandler(nil)
        }
    }

    func downloadDidFinish(_ download: WKDownload) {
        if let file = destinations.removeValue(forKey: ObjectIdentifier(download)) { offer(file) }
    }

    func download(_ download: WKDownload, didFailWithError error: Error, resumeData: Data?) {
        destinations[ObjectIdentifier(download)] = nil
        let alert = UIAlertController(title: "Файл не сохранён", message: error.localizedDescription, preferredStyle: .alert)
        alert.addAction(UIAlertAction(title: "Понятно", style: .default))
        present(alert, animated: true)
    }
}

extension EditorController: QLPreviewControllerDataSource {
    func numberOfPreviewItems(in controller: QLPreviewController) -> Int { savedFile == nil ? 0 : 1 }

    func previewController(_ controller: QLPreviewController, previewItemAt index: Int) -> QLPreviewItem {
        (savedFile ?? FileManager.default.temporaryDirectory) as NSURL
    }
}
