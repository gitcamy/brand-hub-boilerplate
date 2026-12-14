// Usage: swift tools/pdf-pages.swift <file.pdf> <outdir> [maxWidth]
// Writes outdir/text.txt (text per page) and outdir/page-NN.jpg (page renders).
import Foundation
import PDFKit
import AppKit

let args = CommandLine.arguments
guard args.count >= 3, let doc = PDFDocument(url: URL(fileURLWithPath: args[1])) else {
    FileHandle.standardError.write("usage: pdf.swift file.pdf outdir [maxWidth]\n".data(using: .utf8)!); exit(1)
}
let out = URL(fileURLWithPath: args[2])
try? FileManager.default.createDirectory(at: out, withIntermediateDirectories: true)
let maxW = args.count > 3 ? CGFloat(Double(args[3]) ?? 1200) : 1200
var text = ""
for i in 0..<doc.pageCount {
    guard let page = doc.page(at: i) else { continue }
    text += "\n===== PAGE \(i + 1) =====\n" + (page.string ?? "")
    let box = page.bounds(for: .mediaBox)
    let scale = min(maxW / box.width, 4)
    let size = NSSize(width: box.width * scale, height: box.height * scale)
    let img = page.thumbnail(of: size, for: .mediaBox)
    if let tiff = img.tiffRepresentation, let rep = NSBitmapImageRep(data: tiff),
       let jpg = rep.representation(using: .jpeg, properties: [.compressionFactor: 0.8]) {
        try? jpg.write(to: out.appendingPathComponent(String(format: "page-%02d.jpg", i + 1)))
    }
}
try? text.write(to: out.appendingPathComponent("text.txt"), atomically: true, encoding: .utf8)
print("pages: \(doc.pageCount)")
