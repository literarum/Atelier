// Открывает файл AR средствами Apple и сравнивает габариты с тем, что показал редактор.
import Foundation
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
}
exit(bad ? 1 : 0)
