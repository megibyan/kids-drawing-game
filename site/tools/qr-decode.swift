// Prints what each QR code in the given pictures says, read with Vision. Used by check-qr.sh.
import Foundation
import Vision

for path in CommandLine.arguments.dropFirst() {
    let request = VNDetectBarcodesRequest()
    request.symbologies = [.qr]
    try VNImageRequestHandler(url: URL(fileURLWithPath: path)).perform([request])
    let found = (request.results ?? []).compactMap(\.payloadStringValue)
    print("\(URL(fileURLWithPath: path).lastPathComponent): \(found.isEmpty ? "NOTHING DECODED" : found.joined(separator: " | "))")
}
