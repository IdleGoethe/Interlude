import AppKit
import CoreImage
import ImageIO

struct SceneryCaption: Equatable {
    let title: String
    let region: String
    let intro: String
    let topBright: Bool
    let trScrim: CGFloat
    let blScrim: CGFloat
    let coords: String
    let facts: [String]
    let detail: String
    let credit: String

    init(_ item: [String: Any]) {
        title = item["title"] as? String ?? ""
        region = item["region"] as? String ?? ""
        coords = item["coords"] as? String ?? ""
        facts = item["facts"] as? [String] ?? []
        intro = item["intro"] as? String ?? ""
        detail = item["detail"] as? String ?? ""
        credit = item["credit"] as? String ?? ""
        topBright = (item["topTone"] as? String) == "bright"
        trScrim = CGFloat(item["trScrim"] as? Double ?? 0.42)
        blScrim = CGFloat(item["blScrim"] as? Double ?? 0.54)
    }
}

@MainActor
final class RestBackdrop: NSView {
    let countdown = NSTextField(labelWithString: "")
    let restLabel = NSTextField(labelWithString: "间奏 · 休息中")
    private let photo = CALayer()
    private let trScrimLayer = CAGradientLayer()
    private let blScrimLayer = CAGradientLayer()
    private let plaqueRule = NSView()
    private let placeLabel = NSTextField(wrappingLabelWithString: "")
    private let regionLabel = NSTextField(wrappingLabelWithString: "")
    private let factsLabel = NSTextField(wrappingLabelWithString: "")
    private let introLabel = NSTextField(wrappingLabelWithString: "")
    private let detailLabel = NSTextField(wrappingLabelWithString: "")
    private let creditLabel = NSTextField(wrappingLabelWithString: "")
    private var labels: [NSTextField] { [placeLabel, regionLabel, factsLabel, introLabel, detailLabel, creditLabel] }
    private var caption: SceneryCaption?
    private var waiting = false
    private(set) var source: String?
    private(set) var loading: Task<Void, Never>?
    var hasPhoto: Bool { photo.contents != nil }

    override init(frame: NSRect) {
        super.init(frame: frame)
        wantsLayer = true
        layerUsesCoreImageFilters = true
        layer?.backgroundColor = NSColor(srgbRed: 16/255, green: 19/255, blue: 25/255, alpha: 1).cgColor

        photo.frame = bounds
        photo.autoresizingMask = [.layerWidthSizable, .layerHeightSizable]
        photo.contentsGravity = .resizeAspectFill
        photo.masksToBounds = true
        photo.opacity = 1.0
        layer?.addSublayer(photo)

        trScrimLayer.type = .radial
        trScrimLayer.startPoint = CGPoint(x: 0.96, y: 0.96)
        trScrimLayer.endPoint = CGPoint(x: 0.42, y: 0.44)
        layer?.addSublayer(trScrimLayer)

        blScrimLayer.startPoint = CGPoint(x: 0.2, y: 0.0)
        blScrimLayer.endPoint = CGPoint(x: 0.2, y: 0.42)
        layer?.addSublayer(blScrimLayer)

        restLabel.font = .systemFont(ofSize: 18, weight: .medium)
        restLabel.textColor = NSColor(srgbRed: 224/255, green: 229/255, blue: 238/255, alpha: 0.74)
        restLabel.alignment = .center
        addSubview(restLabel)

        countdown.font = .monospacedDigitSystemFont(ofSize: 64, weight: .light)
        countdown.textColor = NSColor(srgbRed: 247/255, green: 245/255, blue: 240/255, alpha: 0.96)
        countdown.alignment = .center
        countdown.shadow = makeShadow(opacity: 0.35, radius: 14)
        addSubview(countdown)

        plaqueRule.wantsLayer = true
        plaqueRule.layer?.backgroundColor = NSColor(srgbRed: 247/255, green: 245/255, blue: 240/255, alpha: 0.52).cgColor
        plaqueRule.isHidden = true
        addSubview(plaqueRule)

        placeLabel.font = NSFont(name: "Songti SC", size: 30) ?? .systemFont(ofSize: 28, weight: .medium)
        regionLabel.font = .systemFont(ofSize: 13)
        factsLabel.font = .systemFont(ofSize: 13, weight: .medium)
        introLabel.font = .systemFont(ofSize: 15, weight: .medium)
        detailLabel.font = .systemFont(ofSize: 14)
        creditLabel.font = .systemFont(ofSize: 12)
        for label in labels {
            label.textColor = NSColor(srgbRed: 250/255, green: 248/255, blue: 244/255, alpha: label === creditLabel ? 0.78 : 0.97)
            label.shadow = makeShadow(opacity: 0.65, radius: 8)
            label.maximumNumberOfLines = 0
            label.isHidden = true
            addSubview(label)
        }
        factsLabel.textColor = NSColor(srgbRed: 1, green: 0.9, blue: 0.71, alpha: 1)

        updateScrims()
        layoutContent()
    }

    required init?(coder: NSCoder) { nil }

    private func makeShadow(opacity: CGFloat, radius: CGFloat, white: Bool = false) -> NSShadow {
        let shadow = NSShadow()
        shadow.shadowColor = (white ? NSColor.white : NSColor.black).withAlphaComponent(opacity)
        shadow.shadowBlurRadius = radius
        shadow.shadowOffset = NSSize(width: 0, height: -1)
        return shadow
    }

    override func layout() {
        super.layout()
        CATransaction.begin()
        CATransaction.setDisableActions(true)
        photo.frame = bounds
        trScrimLayer.frame = bounds
        blScrimLayer.frame = bounds
        CATransaction.commit()
        layoutContent()
    }

    func setWaiting(_ active: Bool) {
        waiting = active
        if active {
            countdown.font = .systemFont(ofSize: 28, weight: .medium)
            countdown.alignment = .center
            countdown.textColor = NSColor(srgbRed: 250/255, green: 248/255, blue: 244/255, alpha: 0.96)
            countdown.shadow = makeShadow(opacity: 0.55, radius: 18)
        } else {
            applyTopTone()
        }
        layoutContent()
    }

    private func applyTopTone() {
        let bright = !waiting && (caption?.topBright == true)
        countdown.font = .monospacedDigitSystemFont(ofSize: hasPhoto ? 54 : 64, weight: .light)
        countdown.alignment = hasPhoto ? .right : .center
        if bright {
            countdown.textColor = NSColor(srgbRed: 20/255, green: 25/255, blue: 34/255, alpha: 0.94)
            countdown.shadow = makeShadow(opacity: 0.65, radius: 14, white: true)
        } else {
            countdown.textColor = NSColor(srgbRed: 247/255, green: 245/255, blue: 240/255, alpha: 0.96)
            countdown.shadow = makeShadow(opacity: 0.38, radius: 16)
        }
    }

    private func updateScrims() {
        let trAlpha = (!hasPhoto || waiting) ? 0.0 : (caption?.topBright == true ? 0.0 : (caption?.trScrim ?? 0.42))
        let blAlpha = hasPhoto ? max(0.76, caption?.blScrim ?? 0.54) : 0.0
        CATransaction.begin()
        CATransaction.setDisableActions(true)
        trScrimLayer.colors = [
            NSColor(srgbRed: 8/255, green: 10/255, blue: 14/255, alpha: trAlpha).cgColor,
            NSColor.clear.cgColor
        ]
        blScrimLayer.colors = [
            NSColor(srgbRed: 8/255, green: 10/255, blue: 14/255, alpha: blAlpha).cgColor,
            NSColor.clear.cgColor
        ]
        CATransaction.commit()
    }

    private func layoutContent() {
        let marginX = min(56.0, max(24.0, bounds.width * 0.04))
        let marginY = min(48.0, max(24.0, bounds.height * 0.045))
        let showPlaque = hasPhoto && caption != nil
        plaqueRule.isHidden = !showPlaque
        var y = marginY
        let width = max(120, min(560, bounds.width - 2 * marginX - 16, max(420, bounds.width * 0.45)))
        let gap: CGFloat = bounds.height < 680 ? 5 : 9
        for label in labels.reversed() {
            label.isHidden = !showPlaque || label.stringValue.isEmpty
            if label.isHidden { continue }
            label.preferredMaxLayoutWidth = width
            let height = ceil(label.fittingSize.height)
            label.frame = NSRect(x: marginX + 16, y: y, width: width, height: height)
            y += height + gap
        }
        plaqueRule.frame = NSRect(x: marginX, y: marginY + 2, width: 1.5, height: max(0, y - gap - marginY - 4))
        blScrimLayer.endPoint.y = min(1, max(0.46, (y + 200) / max(1, bounds.height)))
        restLabel.isHidden = waiting || hasPhoto
        if waiting {
            let y = max(bounds.midY - 22, plaqueRule.frame.maxY + 12)
            countdown.frame = NSRect(x: marginX, y: min(y, bounds.height - marginY - 48), width: bounds.width - marginX * 2, height: 48)
        } else if !hasPhoto {
            let width = max(120, bounds.width - marginX * 2)
            let clockHeight: CGFloat = 80, gap: CGFloat = 8, titleHeight: CGFloat = 26
            let bottom = bounds.midY - (clockHeight + gap + titleHeight) / 2
            countdown.frame = NSRect(x: marginX, y: bottom, width: width, height: clockHeight)
            restLabel.frame = NSRect(x: marginX, y: countdown.frame.maxY + gap, width: width, height: titleHeight)
        } else {
            let w = min(380.0, bounds.width - marginX * 2)
            countdown.frame = NSRect(x: bounds.width - marginX - w, y: bounds.height - marginY - 68, width: w, height: 68)
        }

    }

    func animateEnter(reducedMotion: Bool, duration: TimeInterval) {
        guard !reducedMotion else { return }
        let timing = CAMediaTimingFunction(controlPoints: 0.22, 1.0, 0.36, 1.0)
        let scale = CABasicAnimation(keyPath: "transform.scale")
        scale.fromValue = 1.028
        scale.toValue = 1.0
        scale.duration = duration
        scale.timingFunction = timing
        photo.add(scale, forKey: "enterScale")
    }

    func animateExit(reducedMotion: Bool, duration: TimeInterval) {
        let timing = CAMediaTimingFunction(controlPoints: 0.22, 1.0, 0.36, 1.0)
        let overlays: [NSView] = [countdown, restLabel, plaqueRule] + labels
        NSAnimationContext.runAnimationGroup { ctx in
            ctx.duration = reducedMotion ? min(0.18, duration) : min(0.22, duration * 0.5)
            ctx.timingFunction = timing
            for view in overlays where !view.isHidden {
                view.animator().alphaValue = 0
                if !reducedMotion {
                    var f = view.frame
                    f.origin.y -= 4
                    view.animator().frame = f
                }
            }
        }
        guard !reducedMotion else { return }
        let scale = CABasicAnimation(keyPath: "transform.scale")
        scale.fromValue = 1.0
        scale.toValue = 1.032
        scale.duration = duration
        scale.timingFunction = timing
        scale.fillMode = .forwards
        scale.isRemovedOnCompletion = false
        photo.add(scale, forKey: "exitScale")
        if let blur = CIFilter(name: "CIGaussianBlur") {
            blur.name = "exitBlur"
            blur.setValue(0.0, forKey: kCIInputRadiusKey)
            photo.filters = [blur]
            let blurAnim = CABasicAnimation(keyPath: "filters.exitBlur.inputRadius")
            blurAnim.fromValue = 0.0
            blurAnim.toValue = 8.0
            blurAnim.duration = duration
            blurAnim.timingFunction = timing
            blurAnim.fillMode = .forwards
            blurAnim.isRemovedOnCompletion = false
            photo.add(blurAnim, forKey: "exitBlurRadius")
        }
    }

    func display(_ path: String, caption nextCaption: SceneryCaption? = nil, jpeg: String? = nil) {
        guard source != path else { return }
        let local = path.wholeMatch(of: #/scenery/(morning|afternoon|evening|night)-[0-9]{2}\.avif/#) != nil
        guard local || (path.wholeMatch(of: #/online/[0-9]{1,12}\.jpg/#) != nil && jpeg != nil) else { return }
        source = path
        loading?.cancel()
        loading = Task { [weak self] in
            let image = await Task.detached(priority: .userInitiated) { () -> CGImage? in
                let file: CGImageSource?
                if local, let url = Bundle.main.resourceURL?.appendingPathComponent(path) {
                    file = CGImageSourceCreateWithURL(url as CFURL, nil)
                } else if let jpeg, let bytes = Data(base64Encoded: jpeg) {
                    file = CGImageSourceCreateWithData(bytes as CFData, nil)
                } else { return nil }
                guard let file else { return nil }
                return CGImageSourceCreateImageAtIndex(file, 0, [kCGImageSourceShouldCacheImmediately: true] as CFDictionary)
            }.value
            guard let self, !Task.isCancelled, let image else { return }
            if !NSWorkspace.shared.accessibilityDisplayShouldReduceMotion {
                let fade = CATransition()
                fade.duration = 0.72
                fade.type = .fade
                photo.add(fade, forKey: "scenery")
            }
            caption = nextCaption
            photo.contents = image
            placeLabel.stringValue = caption?.title ?? ""
            regionLabel.stringValue = [caption?.region, caption?.coords].compactMap { $0 }.filter { !$0.isEmpty }.joined(separator: "   ·   ")
            factsLabel.stringValue = caption?.facts.joined(separator: "   /   ") ?? ""
            let style = NSMutableParagraphStyle()
            style.lineSpacing = 4
            detailLabel.attributedStringValue = NSAttributedString(string: caption?.detail ?? "", attributes: [
                .font: detailLabel.font!, .foregroundColor: detailLabel.textColor!, .paragraphStyle: style
            ])
            creditLabel.stringValue = caption?.credit ?? ""
            introLabel.stringValue = caption?.intro ?? ""
            updateScrims()
            if !waiting { applyTopTone() }
            layoutContent()
        }
    }
}
