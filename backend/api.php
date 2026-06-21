<?php
/**
 * ============================================================
 * API REST - CENTRE D'APPELS (TÉLÉVENDEUR)
 * ============================================================
 * Endpoints :
 *   POST   /api.php?action=login
 *   GET    /api.php?action=vendeurs
 *   POST   /api.php?action=vendeur
 *   PUT    /api.php?action=vendeur&id=X
 *   DELETE /api.php?action=vendeur&id=X
 *   GET    /api.php?action=ventes&vendeur_id=X&date=YYYY-MM-DD
 *   POST   /api.php?action=vente
 *   DELETE /api.php?action=vente&id=X
 *   GET    /api.php?action=salaire&vendeur_id=X&date=YYYY-MM-DD
 *   GET    /api.php?action=stats
 */

header('Content-Type: application/json; charset=utf-8');
session_start();

// ---------- Configuration DB ----------
$DB_HOST = 'localhost';
$DB_NAME = 'centre_appels';
$DB_USER = 'root';
$DB_PASS = '';

try {
    $pdo = new PDO(
        "mysql:host=$DB_HOST;dbname=$DB_NAME;charset=utf8mb4",
        $DB_USER, $DB_PASS,
        [PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
         PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC]
    );
} catch (PDOException $e) {
    http_response_code(500);
    die(json_encode(['success' => false, 'error' => 'Erreur DB : '.$e->getMessage()]));
}

// ---------- Routage ----------
$action = $_GET['action'] ?? '';
$method = $_SERVER['REQUEST_METHOD'];
$input  = json_decode(file_get_contents('php://input'), true) ?: [];

switch ($action) {
    case 'login':    echo json_encode(handleLogin($pdo, $input));     break;
    case 'logout':   echo json_encode(handleLogout());                break;
    case 'me':       echo json_encode(handleMe());                    break;
    case 'vendeurs': echo json_encode(handleVendeurs($pdo));          break;
    case 'vendeur':  echo json_encode(handleVendeur($pdo, $method, $input)); break;
    case 'ventes':   echo json_encode(handleVentes($pdo, $method, $input));  break;
    case 'vente':    echo json_encode(handleVente($pdo, $method, $input));   break;
    case 'salaire':  echo json_encode(handleSalaire($pdo));           break;
    case 'stats':    echo json_encode(handleStats($pdo));             break;
    default:
        http_response_code(404);
        echo json_encode(['success' => false, 'error' => 'Action inconnue']);
}

// =========================================================
// AUTHENTIFICATION
// =========================================================
function handleLogin($pdo, $input) {
    $email = trim($input['email'] ?? '');
    $pwd   = $input['password'] ?? '';
    if (!$email || !$pwd) {
        return ['success' => false, 'error' => 'Email et mot de passe requis'];
    }
    $stmt = $pdo->prepare("SELECT * FROM users WHERE email = ? AND actif = 1");
    $stmt->execute([$email]);
    $user = $stmt->fetch();
    if (!$user || !password_verify($pwd, $user['mot_de_passe'])) {
        return ['success' => false, 'error' => 'Identifiants invalides'];
    }
    unset($user['mot_de_passe']);
    $_SESSION['user'] = $user;
    return ['success' => true, 'user' => $user];
}

function handleLogout() {
    session_destroy();
    return ['success' => true];
}

function handleMe() {
    if (!isset($_SESSION['user'])) {
        return ['success' => false, 'error' => 'Non connecté', 'status' => 401];
    }
    return ['success' => true, 'user' => $_SESSION['user']];
}

function requireAdmin() {
    if (!isset($_SESSION['user']) || $_SESSION['user']['role'] !== 'ADMIN') {
        http_response_code(403);
        echo json_encode(['success' => false, 'error' => 'Accès réservé admin']);
        exit;
    }
}

// =========================================================
// GESTION DES VENDEURS
// =========================================================
function handleVendeurs($pdo) {
    requireAdmin();
    $stmt = $pdo->query("SELECT id, nom, prenom, email, role, fixe_journalier, commission_pourcentage, actif, date_creation
                         FROM users WHERE role='VENDEUR' ORDER BY nom");
    return ['success' => true, 'data' => $stmt->fetchAll()];
}

function handleVendeur($pdo, $method, $input) {
    requireAdmin();
    if ($method === 'POST') {
        // Création
        $hash = password_hash($input['password'] ?? '1234', PASSWORD_DEFAULT);
        $stmt = $pdo->prepare("INSERT INTO users (nom, prenom, email, mot_de_passe, role, fixe_journalier, commission_pourcentage)
                               VALUES (?, ?, ?, ?, 'VENDEUR', ?, ?)");
        $stmt->execute([
            $input['nom'] ?? '',
            $input['prenom'] ?? '',
            $input['email'] ?? '',
            $hash,
            $input['fixe_journalier'] ?? 0,
            $input['commission_pourcentage'] ?? 10
        ]);
        return ['success' => true, 'id' => $pdo->lastInsertId()];
    }
    if ($method === 'PUT') {
        $id = $_GET['id'] ?? 0;
        $sql = "UPDATE users SET nom=?, prenom=?, email=?, fixe_journalier=?, commission_pourcentage=? WHERE id=? AND role='VENDEUR'";
        $stmt = $pdo->prepare($sql);
        $stmt->execute([
            $input['nom'], $input['prenom'], $input['email'],
            $input['fixe_journalier'], $input['commission_pourcentage'], $id
        ]);
        return ['success' => true];
    }
    return ['success' => false, 'error' => 'Méthode non supportée'];
}

// =========================================================
// GESTION DES VENTES
// =========================================================
function handleVentes($pdo) {
    $vendeurId = $_GET['vendeur_id'] ?? 0;
    $date      = $_GET['date'] ?? date('Y-m-d');
    $stmt = $pdo->prepare("SELECT * FROM ventes WHERE vendeur_id = ? AND date_vente = ? ORDER BY date_creation DESC");
    $stmt->execute([$vendeurId, $date]);
    return ['success' => true, 'data' => $stmt->fetchAll(), 'date' => $date];
}

function handleVente($pdo, $method, $input) {
    if ($method === 'POST') {
        $uid = $_SESSION['user']['id'] ?? 0;
        $role = $_SESSION['user']['role'] ?? '';
        if ($role === 'ADMIN') $uid = $input['vendeur_id'] ?? 0;

        if ($uid <= 0) return ['success' => false, 'error' => 'Vendeur requis'];
        $montant = round((float)($input['montant_vente'] ?? 0), 2);
        if ($montant <= 0) return ['success' => false, 'error' => 'Montant invalide'];

        $stmt = $pdo->prepare("INSERT INTO ventes (vendeur_id, montant_vente, client_nom, date_vente) VALUES (?, ?, ?, ?)");
        $stmt->execute([
            $uid, $montant,
            $input['client_nom'] ?? null,
            $input['date_vente'] ?? date('Y-m-d')
        ]);
        return ['success' => true, 'id' => $pdo->lastInsertId()];
    }
    if ($method === 'DELETE') {
        $id = $_GET['id'] ?? 0;
        $stmt = $pdo->prepare("DELETE FROM ventes WHERE id = ?");
        $stmt->execute([$id]);
        return ['success' => true];
    }
    return ['success' => false];
}

// =========================================================
// CALCUL DE SALAIRE (RÈGLES MÉTIER)
// =========================================================
function handleSalaire($pdo) {
    $vendeurId = $_GET['vendeur_id'] ?? 0;
    $date      = $_GET['date'] ?? date('Y-m-d');

    $stmt = $pdo->prepare("SELECT * FROM users WHERE id = ?");
    $stmt->execute([$vendeurId]);
    $v = $stmt->fetch();
    if (!$v) return ['success' => false, 'error' => 'Vendeur introuvable'];

    $stmt = $pdo->prepare("SELECT * FROM ventes WHERE vendeur_id = ? AND date_vente = ?");
    $stmt->execute([$vendeurId, $date]);
    $ventes = $stmt->fetchAll();

    return ['success' => true, 'calcul' => calculerSalaire($v, $ventes, $date)];
}

/**
 * ------------------------------------------------------------
 * RÈGLE MÉTIER - CALCUL DE SALAIRE
 * ------------------------------------------------------------
 *   - Salaire de base  = commission sur chaque vente (% défini)
 *   - Prime fixe       = fixe_journalier SI nb_ventes >= 3
 *                        (sinon le vendeur PERD sa prime fixe)
 *   - Super Prime      = SI nb_ventes > 5
 *                        ((nb_ventes - 5) × prix_moyen_vente) / 10
 *   - Tous les montants sont ARRONDIS à 2 décimales.
 * ------------------------------------------------------------
 */
function calculerSalaire(array $vendeur, array $ventes, string $date) {
    $nbVentes         = count($ventes);
    $fixeJournalier   = (float) $vendeur['fixe_journalier'];
    $commissionPct    = (float) $vendeur['commission_pourcentage'] / 100;

    // Total brut des ventes (arrondi à 2 décimales)
    $totalVentes = 0.0;
    foreach ($ventes as $vt) {
        $totalVentes += (float) $vt['montant_vente'];
    }
    $totalVentes = round($totalVentes, 2);

    // Prix moyen de vente (arrondi à 2 décimales)
    $prixMoyen = $nbVentes > 0 ? round($totalVentes / $nbVentes, 2) : 0.0;

    // Commissions = % sur chaque vente (arrondi au centime près)
    $totalCommissions = 0.0;
    foreach ($ventes as $vt) {
        $totalCommissions += round((float)$vt['montant_vente'] * $commissionPct, 2);
    }
    $totalCommissions = round($totalCommissions, 2);

    // Prime fixe : perdue si moins de 3 ventes
    $primeFixeEffective = ($nbVentes >= 3) ? $fixeJournalier : 0.0;
    $primeFixePerdue    = ($nbVentes < 3)  ? $fixeJournalier : 0.0;

    // Super Prime : si plus de 5 ventes
    $superPrime = 0.0;
    if ($nbVentes > 5) {
        $ventesSupp = $nbVentes - 5;
        $superPrime = round(($ventesSupp * $prixMoyen) / 10, 2);
    }

    // Salaire journalier TOTAL
    $salaire = round($totalCommissions + $primeFixeEffective + $superPrime, 2);

    return [
        'date'                 => $date,
        'vendeur'              => $vendeur['prenom'].' '.$vendeur['nom'],
        'nb_ventes'            => $nbVentes,
        'total_ventes'         => $totalVentes,
        'prix_moyen_vente'    => $prixMoyen,
        'taux_commission'      => (float) $vendeur['commission_pourcentage'],
        'total_commissions'    => $totalCommissions,
        'fixe_journalier'      => $fixeJournalier,
        'prime_fixe_effective' => $primeFixeEffective,
        'prime_fixe_perdue'    => $primeFixePerdue,
        'super_prime'          => $superPrime,
        'salaire_journalier'   => $salaire,
        'seuil_prime_atteint'  => $nbVentes >= 3,
        'seuil_super_atteint'  => $nbVentes > 5
    ];
}

// =========================================================
// STATISTIQUES GLOBALES (Admin)
// =========================================================
function handleStats($pdo) {
    requireAdmin();
    $today = date('Y-m-d');

    // Vendeurs + nb ventes aujourd'hui
    $stmt = $pdo->query("
        SELECT u.id, u.prenom, u.nom, u.fixe_journalier,
               COUNT(v.id) AS nb_ventes,
               COALESCE(SUM(v.montant_vente),0) AS total
        FROM users u
        LEFT JOIN ventes v ON v.vendeur_id = u.id AND v.date_vente = CURDATE()
        WHERE u.role = 'VENDEUR' AND u.actif = 1
        GROUP BY u.id
        ORDER BY nb_ventes DESC
    ");
    $vendeurs = $stmt->fetchAll();

    // Enrichir avec le calcul de salaire
    foreach ($vendeurs as &$vd) {
        $stmt2 = $pdo->prepare("SELECT * FROM ventes WHERE vendeur_id = ? AND date_vente = ?");
        $stmt2->execute([$vd['id'], $today]);
        $ventes = $stmt2->fetchAll();
        // on récupère aussi les infos complètes du vendeur
        $stmt3 = $pdo->prepare("SELECT * FROM users WHERE id = ?");
        $stmt3->execute([$vd['id']]);
        $userData = $stmt3->fetch();
        $vd['salaire'] = calculerSalaire($userData, $ventes, $today);
    }
    unset($vd);

    return ['success' => true, 'date' => $today, 'vendeurs' => $vendeurs];
}
