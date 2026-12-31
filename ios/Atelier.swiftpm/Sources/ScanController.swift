/// Обмер комнат лидаром через RoomPlan.
import ARKit
import RoomPlan
import UIKit

/// Обход квартиры с лидаром: комнаты снимаются одна за другой в общей системе координат, затем сводятся в одну квартиру.
final class ScanController: UIViewController, RoomCaptureViewDelegate {
    private enum Stage { case scanning, processing, reviewing, building }

    private let finish: (Result<String, Error>) -> Void
    private var capture: RoomCaptureView!
    private var rooms: [CapturedRoom] = []
    private var stage = Stage.scanning { didSet { refresh() } }

    private let status = UILabel()
    private let cancelButton = UIButton(configuration: .gray())
    private let secondButton = UIButton(configuration: .gray())
    private let mainButton = UIButton(configuration: .borderedProminent())

    init(finish: @escaping (Result<String, Error>) -> Void) {
        self.finish = finish
        super.init(nibName: nil, bundle: nil)
    }

    /// Протокол RoomCaptureViewDelegate требует NSCoding, но этот экран из архива не создаётся.
    required init?(coder: NSCoder) { return nil }

    override func viewDidLoad() {
        super.viewDidLoad()
        capture = RoomCaptureView(frame: view.bounds)
        capture.autoresizingMask = [.flexibleWidth, .flexibleHeight]
        capture.delegate = self
        view.addSubview(capture)
        layoutControls()
        refresh()
    }

    override func viewDidAppear(_ animated: Bool) {
        super.viewDidAppear(animated)
        UIApplication.shared.isIdleTimerDisabled = true
        if rooms.isEmpty { startRoom() }
    }

    override func viewWillDisappear(_ animated: Bool) {
        super.viewWillDisappear(animated)
        UIApplication.shared.isIdleTimerDisabled = false
        capture.captureSession.stop()
    }

    private func startRoom() {
        stage = .scanning
        capture.captureSession.run(configuration: RoomCaptureSession.Configuration())
    }

    // MARK: Кнопки

    private func layoutControls() {
        status.font = .preferredFont(forTextStyle: .subheadline)
        status.adjustsFontForContentSizeCategory = true
        status.textColor = .white
        status.textAlignment = .center
        status.numberOfLines = 0

        cancelButton.addAction(UIAction { [weak self] _ in self?.cancel() }, for: .touchUpInside)
        secondButton.addAction(UIAction { [weak self] _ in self?.nextRoom() }, for: .touchUpInside)
        mainButton.addAction(UIAction { [weak self] _ in self?.proceed() }, for: .touchUpInside)

        let buttons = UIStackView(arrangedSubviews: [cancelButton, secondButton, mainButton])
        buttons.spacing = 12
        buttons.distribution = .fillProportionally
        let stack = UIStackView(arrangedSubviews: [status, buttons])
        stack.axis = .vertical
        stack.spacing = 12
        stack.translatesAutoresizingMaskIntoConstraints = false
        view.addSubview(stack)
        let safe = view.safeAreaLayoutGuide
        NSLayoutConstraint.activate([
            stack.leadingAnchor.constraint(equalTo: safe.leadingAnchor, constant: 16),
            stack.trailingAnchor.constraint(equalTo: safe.trailingAnchor, constant: -16),
            stack.bottomAnchor.constraint(equalTo: safe.bottomAnchor, constant: -16)
        ])
    }

    private func refresh() {
        cancelButton.configuration?.title = "Отмена"
        secondButton.configuration?.title = "Следующая комната"
        mainButton.configuration?.title = stage == .scanning ? "Комната готова" : "Построить план"
        secondButton.isHidden = stage != .reviewing
        mainButton.isEnabled = stage == .scanning || stage == .reviewing
        cancelButton.isEnabled = stage != .building
        switch stage {
        case .scanning: status.text = "Комната \(rooms.count + 1). Медленно ведите камеру вдоль стен, захватывая пол и потолок"
        case .processing: status.text = "Собираю комнату…"
        case .reviewing: status.text = "Снято комнат: \(rooms.count). Перейдите в следующую, не выключая экран, или постройте план"
        case .building: status.text = "Свожу комнаты в одну квартиру…"
        }
    }

    private func proceed() {
        switch stage {
        case .scanning:
            stage = .processing
            // Сеанс AR остаётся открытым: иначе у следующей комнаты было бы своё начало координат.
            capture.captureSession.stop(pauseARSession: false)
        case .reviewing: build()
        case .processing, .building: break
        }
    }

    private func nextRoom() {
        guard stage == .reviewing else { return }
        startRoom()
    }

    private func cancel() {
        capture.captureSession.stop()
        finish(.failure(ScanError.cancelled))
    }

    // MARK: Результат

    func captureView(shouldPresent roomDataForProcessing: CapturedRoomData, error: Error?) -> Bool { true }

    func captureView(didPresent processedResult: CapturedRoom, error: Error?) {
        if processedResult.walls.isEmpty {
            startRoom()
            status.text = "Стены не распознаны, снимите комнату ещё раз. \(error?.localizedDescription ?? "")"
            return
        }
        rooms.append(processedResult)
        stage = .reviewing
    }

    private func build() {
        stage = .building
        capture.captureSession.stop()
        Task { @MainActor in
            do {
                finish(.success(try await export()))
            } catch {
                finish(.failure(error))
            }
        }
    }

    /// Если комнаты не сошлись в одно строение, редактор получает их списком и сводит стены сам.
    private func export() async throws -> String {
        let encoder = JSONEncoder()
        let data: Data
        if let structure = try? await StructureBuilder(options: [.beautifyObjects]).capturedStructure(from: rooms) {
            data = try encoder.encode(structure)
        } else {
            data = try encoder.encode(["rooms": rooms])
        }
        guard let text = String(data: data, encoding: .utf8) else { throw ScanError.encoding }
        return text
    }
}

enum ScanError: LocalizedError {
    case cancelled, encoding

    var errorDescription: String? {
        switch self {
        case .cancelled: "скан отменён"
        case .encoding: "не удалось записать скан"
        }
    }
}
