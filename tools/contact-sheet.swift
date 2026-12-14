// Usage: swift tools/contact-sheet.swift <outdir> <cols> <cellWidth> page-01.jpg page-02.jpg ...  (writes outdir/sheet-N.jpg, cols x 3 pages each, labelled)
import AppKit
let a = CommandLine.arguments
let out = a[1], cols = Int(a[2])!, cw = CGFloat(Double(a[3])!)
let files = Array(a[4...]); let perSheet = cols * 3
var n = 0
for start in stride(from: 0, to: files.count, by: perSheet) {
    let chunk = Array(files[start..<min(start + perSheet, files.count)])
    let imgs = chunk.compactMap { NSImage(contentsOfFile: $0) }
    guard let first = imgs.first else { continue }
    let ch = cw * first.size.height / first.size.width
    let rows = Int(ceil(Double(imgs.count) / Double(cols)))
    let W = Int(cw) * cols, H = Int(ch + 22) * rows
    let rep = NSBitmapImageRep(bitmapDataPlanes: nil, pixelsWide: W, pixelsHigh: H, bitsPerSample: 8, samplesPerPixel: 4, hasAlpha: true, isPlanar: false, colorSpaceName: .deviceRGB, bytesPerRow: 0, bitsPerPixel: 0)!
    NSGraphicsContext.saveGraphicsState(); NSGraphicsContext.current = NSGraphicsContext(bitmapImageRep: rep)
    NSColor.white.setFill(); NSRect(x: 0, y: 0, width: W, height: H).fill()
    for (i, img) in imgs.enumerated() {
        let c = i % cols, r = i / cols
        let y = CGFloat(H) - CGFloat(r + 1) * (ch + 22)
        img.draw(in: NSRect(x: CGFloat(c) * cw, y: y, width: cw, height: ch))
        let label = (chunk[i] as NSString).lastPathComponent
        label.draw(at: NSPoint(x: CGFloat(c) * cw + 4, y: y + ch + 4), withAttributes: [.font: NSFont.boldSystemFont(ofSize: 14), .foregroundColor: NSColor.red])
    }
    NSGraphicsContext.restoreGraphicsState()
    n += 1
    let jpg = rep.representation(using: .jpeg, properties: [.compressionFactor: 0.75])!
    try! jpg.write(to: URL(fileURLWithPath: out + "/sheet-\(n).jpg"))
}
print("sheets: \(n)")
