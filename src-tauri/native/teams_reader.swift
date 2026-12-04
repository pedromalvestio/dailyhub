import Cocoa

// Leitor nativo de participantes do Microsoft Teams (macOS) via Accessibility API.
//
// O "novo" Teams (com.microsoft.teams2) renderiza a reunião dentro de um WebView,
// por isso os participantes ficam muito fundo na árvore de acessibilidade
// (profundidade ~20-30). Cada participante aparece como:
//   - um "tile" de vídeo (AXMenuItem) cujo título é
//     "Nome[ External unfamiliar], video is on, muted, Context menu is available"
//     e que tem um AXStaticText filho com o nome limpo;
//   - ou, com o painel "Pessoas" aberto, uma linha da lista com o mesmo padrão.
// Só lemos janelas de reunião (que têm o botão "Sair"/hangup), para não
// apanhar nomes de chats, cartões de perfil, etc.

struct ParticipantInfo: Codable {
    let name: String
    let role: String?
    let isSpeaking: Bool?
    let isMuted: Bool?
}

struct TeamsDetectionResult: Codable {
    let success: Bool
    let appFound: Bool
    let windowFound: Bool
    let meetingDetected: Bool
    let meetingTitle: String?
    let participants: [ParticipantInfo]
    let rawNames: [String]
    let message: String
}

let maxDepth = 80
let maxNodes = 20000

// MARK: - AX helpers

func axString(_ el: AXUIElement, _ attr: String) -> String? {
    var ref: AnyObject?
    guard AXUIElementCopyAttributeValue(el, attr as CFString, &ref) == .success else { return nil }
    return ref as? String
}

func axChildren(_ el: AXUIElement) -> [AXUIElement] {
    var ref: AnyObject?
    guard AXUIElementCopyAttributeValue(el, kAXChildrenAttribute as CFString, &ref) == .success,
          let children = ref as? [AXUIElement] else { return [] }
    return children
}

/// Percorre a árvore (DFS) chamando `visit`. Se `visit` devolver false, não desce nesse nó.
func walk(_ el: AXUIElement, depth: Int = 0, count: inout Int, visit: (AXUIElement, Int) -> Bool) {
    if depth > maxDepth || count > maxNodes { return }
    count += 1
    guard visit(el, depth) else { return }
    for child in axChildren(el) {
        walk(child, depth: depth + 1, count: &count, visit: visit)
    }
}

/// Primeiro texto estático (AXStaticText) não vazio dentro do elemento.
func firstStaticText(in el: AXUIElement) -> String? {
    var found: String?
    var count = 0
    walk(el, count: &count) { node, depth in
        if found != nil || depth > 12 { return false }
        if axString(node, kAXRoleAttribute) == "AXStaticText" {
            let v = (axString(node, kAXValueAttribute) ?? axString(node, kAXTitleAttribute) ?? "")
                .trimmingCharacters(in: .whitespacesAndNewlines)
            if !v.isEmpty { found = v; return false }
        }
        return true
    }
    return found
}

// MARK: - Parsing das descrições do Teams

// Marcadores (EN + PT) que aparecem nas descrições de acessibilidade dos participantes.
let stateMarkers = [
    "context menu is available", "menu de contexto está disponível", "menu de contexto disponível",
    "has control of production tools", "video is on", "vídeo ativado", "câmara ligada", "câmera ligada",
    "muted", "unmuted", "sem som", "com som", "desativado o som", "microfone desativado",
    "speaking", "a falar", "falando", "myself video", "o meu vídeo", "meu vídeo",
    "external unfamiliar", "externo", "organizer", "organizador", "presenter", "apresentador",
]

func looksLikeParticipant(_ text: String) -> Bool {
    let lower = text.lowercased()
    return stateMarkers.contains { lower.contains($0) }
}

/// Remove o que vem depois do nome numa descrição tipo "Nome External unfamiliar, video is on, ...".
func nameFromDescription(_ desc: String) -> String {
    var s = desc
    for prefix in ["Myself video, ", "O meu vídeo, ", "Meu vídeo, "] where s.hasPrefix(prefix) {
        s = String(s.dropFirst(prefix.count))
    }
    // Corta no primeiro marcador conhecido.
    let lower = s.lowercased()
    var cut = s.endIndex
    for m in stateMarkers {
        if let r = lower.range(of: m) {
            let idx = s.index(s.startIndex, offsetBy: lower.distance(from: lower.startIndex, to: r.lowerBound))
            if idx < cut { cut = idx }
        }
    }
    return String(s[..<cut]).trimmingCharacters(in: CharacterSet(charactersIn: " ,"))
}

func cleanName(_ raw: String) -> String? {
    var s = raw.trimmingCharacters(in: .whitespacesAndNewlines)
    for suffix in ["(Você)", "(You)", "(Convidado)", "(Guest)", "(Unverified)", "(Não verificado)"] {
        s = s.replacingOccurrences(of: suffix, with: "")
    }
    s = s.trimmingCharacters(in: .whitespacesAndNewlines)
    if s.count < 2 || s.count > 80 { return nil }
    if s.contains("@") || s.contains("http") { return nil }
    if s.rangeOfCharacter(from: .letters) == nil { return nil }
    // "Silva, Pedro Carlos da" -> "Pedro Carlos da Silva" (formato "Apelido, Nome" do diretório)
    let parts = s.components(separatedBy: ",").map { $0.trimmingCharacters(in: .whitespaces) }
    if parts.count == 2, !parts[0].isEmpty, !parts[1].isEmpty, !parts[0].contains(" ") {
        s = "\(parts[1]) \(parts[0])"
    }
    return s
}

// Papéis (roles) de elementos que representam um participante (tile de vídeo ou linha do roster).
let participantRoles: Set<String> = ["AXMenuItem", "AXTreeItem", "AXRow", "AXCell", "AXListItem", "AXGroup", "AXButton"]

struct Detected {
    var name: String
    var isMuted: Bool?
    var isSpeaking: Bool?
    var isSelf: Bool
}

func parseParticipant(_ el: AXUIElement) -> Detected? {
    guard let role = axString(el, kAXRoleAttribute), participantRoles.contains(role) else { return nil }
    let desc = [axString(el, kAXTitleAttribute), axString(el, kAXDescriptionAttribute)]
        .compactMap { $0 }
        .first { looksLikeParticipant($0) }
    guard let desc else { return nil }
    let lower = desc.lowercased()

    // AXGroup/AXButton são genéricos demais: só aceitamos se tiver o marcador de menu de contexto,
    // que o Teams põe em cada participante.
    if role == "AXGroup" || role == "AXButton" {
        guard lower.contains("context menu") || lower.contains("menu de contexto") else { return nil }
    }

    // Preferimos o texto estático filho (nome limpo); senão, extraímos da descrição.
    let rawName = firstStaticText(in: el) ?? nameFromDescription(desc)
    guard let name = cleanName(rawName) else { return nil }

    var muted: Bool? = nil
    if lower.contains("unmuted") || lower.contains("com som") { muted = false }
    else if lower.contains("muted") || lower.contains("sem som") || lower.contains("desativado o som") { muted = true }

    let speaking = lower.contains("speaking") || lower.contains("a falar") || lower.contains("falando")
    let isSelf = lower.hasPrefix("myself video") || lower.contains("meu vídeo") || lower.contains("(you)") || lower.contains("(você)")

    return Detected(name: name, isMuted: muted, isSpeaking: speaking, isSelf: isSelf)
}

/// Uma janela é de reunião se tiver o botão de sair da chamada.
func isMeetingWindow(_ win: AXUIElement) -> Bool {
    var found = false
    var count = 0
    walk(win, count: &count) { node, _ in
        if found { return false }
        if axString(node, "AXDOMIdentifier") == "hangup-button" { found = true; return false }
        return true
    }
    return found
}

// MARK: - Main

if !AXIsProcessTrusted() {
    let result = TeamsDetectionResult(
        success: false, appFound: false, windowFound: false, meetingDetected: false,
        meetingTitle: nil, participants: [], rawNames: [],
        message: "Sem permissão de Acessibilidade. Ative o DailyHub (ou o Terminal, em dev) em Ajustes do Sistema › Privacidade e Segurança › Acessibilidade."
    )
    if let data = try? JSONEncoder().encode(result), let str = String(data: data, encoding: .utf8) { print(str) }
    exit(0)
}

let apps = NSWorkspace.shared.runningApplications.filter {
    let bid = ($0.bundleIdentifier ?? "").lowercased()
    // Só os processos principais do Teams (clássico e novo), não helpers/widgets.
    return bid == "com.microsoft.teams2" || bid == "com.microsoft.teams"
}

var foundWindow = false
var meetingFound = false
var detectedMeetingTitle: String? = nil
var byName: [String: Detected] = [:]
var order: [String] = []

for app in apps {
    let appElement = AXUIElementCreateApplication(app.processIdentifier)
    // Força o Chromium/WebView a expor a árvore de acessibilidade do conteúdo web.
    AXUIElementSetAttributeValue(appElement, "AXEnhancedUserInterface" as CFString, true as CFTypeRef)
    AXUIElementSetAttributeValue(appElement, "AXManualAccessibility" as CFString, true as CFTypeRef)

    var windowsRef: AnyObject?
    guard AXUIElementCopyAttributeValue(appElement, kAXWindowsAttribute as CFString, &windowsRef) == .success,
          let windows = windowsRef as? [AXUIElement] else { continue }

    for win in windows {
        foundWindow = true
        guard isMeetingWindow(win) else { continue }
        meetingFound = true

        if detectedMeetingTitle == nil, let title = axString(win, kAXTitleAttribute) {
            let first = title.components(separatedBy: "|").first?.trimmingCharacters(in: .whitespaces) ?? ""
            if !first.isEmpty { detectedMeetingTitle = first }
        }

        var count = 0
        walk(win, count: &count) { node, _ in
            if let p = parseParticipant(node) {
                let key = p.name.lowercased()
                if byName[key] == nil { order.append(key) }
                // Mantém a informação mais rica se o mesmo nome aparecer no tile e no roster.
                var merged = byName[key] ?? p
                merged.isMuted = p.isMuted ?? merged.isMuted
                merged.isSpeaking = (merged.isSpeaking ?? false) || (p.isSpeaking ?? false)
                merged.isSelf = merged.isSelf || p.isSelf
                byName[key] = merged
                return false // não descer: o nome já foi extraído deste nó
            }
            return true
        }
    }
}

let detected = order.compactMap { byName[$0] }
let participantsList = detected.map {
    ParticipantInfo(
        name: $0.name,
        role: $0.isSelf ? "Você" : "Membro da Reunião",
        isSpeaking: $0.isSpeaking ?? false,
        isMuted: $0.isMuted ?? true
    )
}

let message: String
if apps.isEmpty {
    message = "Microsoft Teams não está em execução no macOS."
} else if !meetingFound {
    message = "Microsoft Teams detectado, mas nenhuma reunião em andamento. Entre numa reunião para ler os participantes."
} else if detected.isEmpty {
    message = "Reunião detectada, mas nenhum participante visível. Abra o painel \"Pessoas\" no Teams e tente novamente."
} else {
    message = "\(detected.count) participante(s) detectado(s) nativamente no Teams!"
}

let result = TeamsDetectionResult(
    success: true,
    appFound: !apps.isEmpty,
    windowFound: foundWindow,
    meetingDetected: meetingFound,
    meetingTitle: detectedMeetingTitle,
    participants: participantsList,
    rawNames: detected.map { $0.name },
    message: message
)

let encoder = JSONEncoder()
encoder.outputFormatting = .prettyPrinted
if let data = try? encoder.encode(result), let str = String(data: data, encoding: .utf8) {
    print(str)
}
