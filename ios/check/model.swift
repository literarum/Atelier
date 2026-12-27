// Открывает файл AR средствами Apple и сравнивает габариты с тем, что показал редактор.
import Foundation
import Metal
import SceneKit

let folder = CommandLine.arguments[1]
let sizes = try JSONSerialization.jsonObject(with: Data(contentsOf: URL(fileURLWithPath: "\(folder)/sizes.json"))) as! [String: [Double]]
var bad = false
for (name, size) in sizes.sorted(by: { $0.key < $1.key }) {
    // Квартира уходит в файл макетом 1:25, предмет — в натуральную величину.
    let scale = name == "flat" ? 0.04 : 1
    let scene = try SCNScene(url: URL(fileURLWithPath: "\(folder)/\(name).usdz"))
    var low = SIMD3<Double>(repeating: .infinity), high = SIMD3<Double>(repeating: -.infinity)
    var triangles = 0, pictures = 0
    scene.rootNode.enumerateHierarchy { node, _ in
        guard let geometry = node.geometry, let points = geometry.sources(for: .vertex).first else { return }
        triangles += geometry.elements.reduce(0) { $0 + $1.primitiveCount }
        pictures += geometry.materials.filter { $0.diffuse.contents != nil && !($0.diffuse.contents is NSColor) }.count
        let m = node.simdWorldTransform
        points.data.withUnsafeBytes { raw in
            for i in 0..<points.vectorCount {
                let at = points.dataOffset + i * points.dataStride
                let v = (0..<3).map { raw.loadUnaligned(fromByteOffset: at + $0 * 4, as: Float.self) }
                let p = m * SIMD4<Float>(v[0], v[1], v[2], 1)
                let q = SIMD3<Double>(Double(p.x), Double(p.y), Double(p.z))
                low = pointwiseMin(low, q)
                high = pointwiseMax(high, q)
            }
        }
    }
    let real = high - low
    let same = (0..<3).allSatisfy { abs(real[$0] - size[$0] * scale) < 0.003 }
    bad = bad || !same || triangles == 0
    print("МОДЕЛЬ \(name): \((0..<3).map { String(format: "%.3f", real[$0]) }.joined(separator: " × ")) м, треугольников \(triangles), картинок \(pictures), размеры \(same ? "совпали" : "НЕ СОВПАЛИ: ждали \(size.map { $0 * scale })")")
    fflush(stdout)
    // Снимок: так модель видит система, а не наш редактор.
    guard let device = MTLCreateSystemDefaultDevice() else { continue }
    let view = SCNRenderer(device: device)
    let camera = SCNNode()
    camera.camera = SCNCamera()
    camera.camera!.zNear = 0.01
    let middle = (low + high) / 2, reach = max(real.x, real.y, real.z) * 1.5
    camera.simdPosition = SIMD3<Float>(Float(middle.x + reach * 0.5), Float(middle.y + reach * 0.6), Float(middle.z + reach))
    camera.look(at: SCNVector3(middle.x, middle.y, middle.z))
    scene.rootNode.addChildNode(camera)
    view.scene = scene
    view.pointOfView = camera
    view.autoenablesDefaultLighting = true
    let image = view.snapshot(atTime: 0, with: CGSize(width: 900, height: 700), antialiasingMode: .multisampling4X)
    if let data = image.tiffRepresentation, let png = NSBitmapImageRep(data: data)?.representation(using: .png, properties: [:]) {
        try png.write(to: URL(fileURLWithPath: "\(folder)/\(name).png"))
    }
}
exit(bad ? 1 : 0)
