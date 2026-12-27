// swift-tools-version: 5.9
import AppleProductTypes
import PackageDescription

let package = Package(
    name: "Atelier8",
    platforms: [.iOS("17.0")],
    products: [
        .iOSApplication(
            name: "Atelier8",
            targets: ["App"],
            bundleIdentifier: "io.github.literarum.atelier8",
            displayVersion: "1.0",
            bundleVersion: "1",
            appIcon: .asset("AppIcon"),
            supportedDeviceFamilies: [.pad, .phone],
            supportedInterfaceOrientations: [
                .portrait,
                .landscapeRight,
                .landscapeLeft,
                .portraitUpsideDown(.when(deviceFamilies: [.pad]))
            ],
            capabilities: [
                .camera(purposeString: "Камера и лидар измеряют комнаты и показывают мебель в вашей квартире.")
            ]
        )
    ],
    targets: [
        .executableTarget(
            name: "App",
            path: ".",
            exclude: ["README.md"],
            sources: ["Sources"],
            // Папку нельзя называть Resources: iOS примет приложение за пакет старого формата и откажется ставить.
            resources: [.copy("Editor"), .process("Assets.xcassets")]
        )
    ]
)
