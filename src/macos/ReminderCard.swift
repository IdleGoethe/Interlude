import AppKit
import WebKit

/// A monotonic countdown. Repeated enter/exit events never mint time.
struct HoverCountdown {
    private var started: TimeInterval
    private var available: TimeInterval
    private(set) var paused = false
    let duration: TimeInterval

    init(_ duration: TimeInterval, now: TimeInterval = ProcessInfo.processInfo.systemUptime) {
        self.duration = duration
        available = duration
        started = now
    }

    func remaining(at now: TimeInterval = ProcessInfo.processInfo.systemUptime) -> TimeInterval {
        paused ? available : max(0, available - max(0, now - started))
    }

    mutating func hover(_ inside: Bool, at now: TimeInterval = ProcessInfo.processInfo.systemUptime) {
        guard inside != paused else { return }
        available = remaining(at: now)
        started = now
        paused = inside && available > 0
    }
}

/// The card is loaded lazily and reused. It never receives the main app's command bridge.
@MainActor
final class ReminderCard: NSObject, WKNavigationDelegate, WKScriptMessageHandler {
    private let url: URL
    private var ready = false
    private var request: [String: Any]?
    private var completion: ((NSSize?) -> Void)?
    private var activeToken: Int?
    private var showsProgress = false
    var onConfirm: (() -> Void)?
    var onFailure: (() -> Void)?

    private(set) lazy var view: WKWebView = {
        let config = WKWebViewConfiguration()
        config.websiteDataStore = .nonPersistent()
        config.userContentController.add(self, name: "acknowledge")
        let view = Player(frame: NSRect(x: 0, y: 0, width: 380, height: 180), configuration: config)
        view.navigationDelegate = self
        view.underPageBackgroundColor = .clear
        view.setValue(false, forKey: "drawsBackground")
        view.isHidden = true
        return view
    }()

    init(resources: URL) {
        url = resources.appendingPathComponent("reminders/card.html")
    }

    func cancel() {
        request = nil
        completion = nil
        activeToken = nil
    }

    func prepare(token: Int, style: String, text: String, minutes: Int, icon: String, preview: Bool,
                 completion: @escaping (NSSize?) -> Void) {
        activeToken = token
        showsProgress = ["spring", "plain", "orbit"].contains(style)
        self.completion = completion
        request = ["style": style, "text": text, "minutes": minutes, "preview": preview, "icon": icon, "token": token]
        if ready { render() }
        else if !view.isLoading {
            view.loadFileURL(url, allowingReadAccessTo: url.deletingLastPathComponent().deletingLastPathComponent())
        }
        // A missing resource or stalled process must not swallow a scheduled reminder.
        DispatchQueue.main.asyncAfter(deadline: .now() + 2) { [weak self] in
            guard let self, self.activeToken == token, self.completion != nil else { return }
            self.ready = false
            self.view.stopLoading()
            self.finish(nil)
        }
    }

    private func finish(_ size: NSSize?) {
        let callback = completion
        completion = nil
        request = nil
        if size == nil { activeToken = nil }
        callback?(size)
    }

    private func render() {
        guard let request, let token = activeToken else { return }
        view.callAsyncJavaScript("return showCard(item)", arguments: ["item": request], in: nil, in: .page) { [weak self] result in
            guard let self, self.activeToken == token, self.completion != nil else { return }
            guard case .success(let value) = result, let box = value as? [String: Any],
                  let style = box["style"] as? String, style == request["style"] as? String,
                  let width = box["width"] as? Int, (200...420).contains(width),
                  let height = box["height"] as? Int, (40...250).contains(height) else {
                self.finish(nil)
                return
            }
            self.finish(NSSize(width: width, height: height))
        }
    }

    func progress(_ value: Double, paused: Bool) {
        guard let token = activeToken, showsProgress, completion == nil else { return }
        view.evaluateJavaScript("cardProgress(\(token),\(value),\(paused))")
    }

    func userContentController(_ userContentController: WKUserContentController, didReceive message: WKScriptMessage) {
        guard message.frameInfo.isMainFrame, message.webView === view, view.url?.standardizedFileURL == url.standardizedFileURL,
              let token = message.body as? Int, activeToken == token, completion == nil else { return }
        onConfirm?()
    }

    func webView(_ webView: WKWebView, decidePolicyFor action: WKNavigationAction,
                 decisionHandler: @escaping (WKNavigationActionPolicy) -> Void) {
        decisionHandler(action.targetFrame?.isMainFrame == true && action.request.url?.standardizedFileURL == url.standardizedFileURL ? .allow : .cancel)
    }

    func webView(_ webView: WKWebView, didFinish navigation: WKNavigation!) {
        ready = true
        render()
    }

    func webViewWebContentProcessDidTerminate(_ webView: WKWebView) {
        ready = false
        if completion != nil { finish(nil) }
        else if activeToken != nil { onFailure?() }
    }
}
