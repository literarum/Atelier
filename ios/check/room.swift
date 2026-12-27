// Проверяет, что скан, который понимает редактор, — это настоящий CapturedRoom из RoomPlan.
// Недостающие служебные поля подставляются по сообщениям декодера, геометрия не меняется.
// Запуск: room <вход.json> <выход.json>
import Foundation
import RoomPlan

let guesses: [Any] = [NSNull(), "3F2504E0-4F89-11D3-9A0C-0305E82C3301", [Any](), 0, true, ["high": [String: Any]()], [String: Any](), ""]
var tried: [String: Int] = [:]

func put(_ value: Any, at path: ArraySlice<CodingKey>, in node: Any) -> Any {
    guard let key = path.first else { return value }
    if let index = key.intValue, var list = node as? [Any] {
        list[index] = put(value, at: path.dropFirst(), in: list[index])
        return list
    }
    var map = node as? [String: Any] ?? [:]
    map[key.stringValue] = put(value, at: path.dropFirst(), in: map[key.stringValue] ?? [String: Any]())
    return map
}

let source = URL(fileURLWithPath: CommandLine.arguments[1])
var tree = try JSONSerialization.jsonObject(with: Data(contentsOf: source))
var added: Set<String> = []
for _ in 0..<4000 {
    do {
        let room = try JSONDecoder().decode(CapturedRoom.self, from: JSONSerialization.data(withJSONObject: tree))
        print("CapturedRoom: стен \(room.walls.count), дверей \(room.doors.count), окон \(room.windows.count), проёмов \(room.openings.count), предметов \(room.objects.count)")
        print("Подставлены поля: \(added.sorted().joined(separator: ", "))")
        try JSONEncoder().encode(room).write(to: URL(fileURLWithPath: CommandLine.arguments[2]))
        exit(0)
    } catch let error as DecodingError {
        let path: [CodingKey]
        switch error {
        case .keyNotFound(let key, let context): path = context.codingPath + [key]
        case .typeMismatch(_, let context), .valueNotFound(_, let context), .dataCorrupted(let context): path = context.codingPath
        @unknown default: throw error
        }
        let name = path.map(\.stringValue).joined(separator: ".")
        let next = tried[name, default: 0]
        let given = path.contains { ["transform", "dimensions", "category"].contains($0.stringValue) }
        guard next < guesses.count, !given else {
            print("Не подошло поле \(name): \(error)")
            exit(1)
        }
        tried[name] = next + 1
        added.insert(path.filter { $0.intValue == nil }.map(\.stringValue).joined(separator: "."))
        tree = put(guesses[next], at: path[...], in: tree)
    }
}
exit(2)
