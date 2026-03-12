-- phpMyAdmin SQL Dump
-- version 5.2.1
-- https://www.phpmyadmin.net/
--
-- Host: 127.0.0.1
-- Generation Time: Mar 12, 2026 at 02:13 PM
-- Server version: 8.0.43
-- PHP Version: 8.2.12

SET SQL_MODE = "NO_AUTO_VALUE_ON_ZERO";
START TRANSACTION;
SET time_zone = "+00:00";


/*!40101 SET @OLD_CHARACTER_SET_CLIENT=@@CHARACTER_SET_CLIENT */;
/*!40101 SET @OLD_CHARACTER_SET_RESULTS=@@CHARACTER_SET_RESULTS */;
/*!40101 SET @OLD_COLLATION_CONNECTION=@@COLLATION_CONNECTION */;
/*!40101 SET NAMES utf8mb4 */;

--
-- Database: `cypher_platform`
--

-- --------------------------------------------------------

--
-- Table structure for table `application`
--

CREATE TABLE `application` (
  `application_id` binary(16) NOT NULL DEFAULT (uuid_to_bin(uuid(),1)),
  `program_id` binary(16) NOT NULL,
  `researcher_id` binary(16) NOT NULL,
  `status` enum('PENDING','UNDER_REVIEW','APPROVED','REJECTED') DEFAULT 'PENDING',
  `cover_letter` text,
  `created_at` datetime DEFAULT CURRENT_TIMESTAMP,
  `reviewed_at` datetime DEFAULT NULL,
  `reviewed_by_user_id` binary(16) DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

-- --------------------------------------------------------

--
-- Table structure for table `attachment`
--

CREATE TABLE `attachment` (
  `attachment_id` binary(16) NOT NULL DEFAULT (uuid_to_bin(uuid(),1)),
  `report_id` binary(16) NOT NULL,
  `file_name` varchar(255) NOT NULL,
  `file_path` varchar(255) NOT NULL,
  `file_size` int DEFAULT NULL,
  `uploaded_at` datetime DEFAULT CURRENT_TIMESTAMP,
  `file_type` varchar(100) DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

--
-- Dumping data for table `attachment`
--

INSERT INTO `attachment` (`attachment_id`, `report_id`, `file_name`, `file_path`, `file_size`, `uploaded_at`, `file_type`) VALUES
(0x405a0752e28b12f7954d187d049814eb, 0x49713ab425e4eaa790262d0c8513f5c3, 'poc_3.png', '/attachments/report_3/poc_3.png', 307200, '2026-03-07 15:35:00', 'image/png'),
(0x43f3502d45066516b9ef6f7891ed81b6, 0x4be06b4b8ddbcb769cd587b4f8c9b77a, 'poc_4.png', '/attachments/report_4/poc_4.png', 409600, '2026-03-07 15:35:00', 'image/png'),
(0x467958a19d10cdcb9ddf1274de9d378b, 0x4cc4e13bfbcaff8cbfb88bccc5b32e42, 'poc_6.png', '/attachments/report_6/poc_6.png', 614400, '2026-03-07 15:35:00', 'image/png'),
(0x46c175fa9171b215b2a2e185238cb42d, 0x42f10068a01bf07d8794cf8ffb2b0232, 'poc_2.png', '/attachments/report_2/poc_2.png', 204800, '2026-03-07 15:35:00', 'image/png'),
(0x475256521994fe418b54098ac8ffc1af, 0x4f809ea0b777c3e2bd2d6c14a455902b, 'poc_10.png', '/attachments/report_10/poc_10.png', 1024000, '2026-03-07 15:35:00', 'image/png'),
(0x47ff67dcfa16c4038a3d8911f8679a81, 0x46355972d812c6b484b7022b8255598a, 'poc_1.png', '/attachments/report_1/poc_1.png', 102400, '2026-03-07 15:35:00', 'image/png'),
(0x49ef6c6b4c96ed23be665c382f4f9b20, 0x4c63b2f9b62fb543a6b017d0347d955d, 'poc_7.png', '/attachments/report_7/poc_7.png', 716800, '2026-03-07 15:35:00', 'image/png'),
(0x4c4741fba4010c83b52ca45c3d3129d1, 0x4930f115c181bc07907b8539ec20c88a, 'poc_8.png', '/attachments/report_8/poc_8.png', 819200, '2026-03-07 15:35:00', 'image/png'),
(0x4e02d45029ba5f5ca69fcb7a726ba382, 0x4dd674e10494edc4a2a80e87dd8b7de7, 'poc_5.png', '/attachments/report_5/poc_5.png', 512000, '2026-03-07 15:35:00', 'image/png'),
(0x4fecfed95accb811adcd0b0249a52449, 0x4a1b2887ff308cf7b5cd7c52b42e2a5b, 'poc_9.png', '/attachments/report_9/poc_9.png', 921600, '2026-03-07 15:35:00', 'image/png');

-- --------------------------------------------------------

--
-- Table structure for table `audit_log`
--

CREATE TABLE `audit_log` (
  `log_id` binary(16) NOT NULL DEFAULT (uuid_to_bin(uuid(),1)),
  `user_id` binary(16) DEFAULT NULL,
  `action` varchar(255) NOT NULL,
  `target_entity` varchar(255) DEFAULT NULL,
  `target_entity_id` binary(16) DEFAULT NULL,
  `old_payload` json DEFAULT NULL,
  `new_payload` json DEFAULT NULL,
  `ip_address` varchar(45) DEFAULT NULL,
  `user_agent` text,
  `timestamp` datetime DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

--
-- Dumping data for table `audit_log`
--

INSERT INTO `audit_log` (`log_id`, `user_id`, `action`, `target_entity`, `target_entity_id`, `old_payload`, `new_payload`, `ip_address`, `user_agent`, `timestamp`) VALUES
(0x4196873a3c90cb92bc14e1e128d2ba78, 0x424ab2132ef8d2d7b5a1d96e2ee3e198, 'USER_VERIFIED', 'user', 0x424ab2132ef8d2d7b5a1d96e2ee3e198, NULL, NULL, '192.168.7.61', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36', '2026-03-07 15:35:00'),
(0x43294564bdc58c3796b9cc2e71632f4b, 0x4f85ef45539b5e1bbebd6e49ef5a0912, 'WITHDRAWAL_REQUESTED', 'withdrawal', 0x4f85ef45539b5e1bbebd6e49ef5a0912, NULL, NULL, '192.168.10.91', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36', '2026-03-07 15:35:00'),
(0x4792894ce45928708283765a6f524b60, 0x48e99ced844cff1089bd51e165d0c96d, 'DISPUTE_OPENED', 'dispute', 0x48e99ced844cff1089bd51e165d0c96d, NULL, NULL, '192.168.5.41', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36', '2026-03-07 15:35:00'),
(0x48b0ed4013be2c2182f566ab4e876eb9, 0x4a4dfa871f47c67d918633f354d7c95d, 'PAYOUT_ISSUED', 'bounty_payout', 0x4a4dfa871f47c67d918633f354d7c95d, NULL, NULL, '192.168.4.31', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36', '2026-03-07 15:35:00'),
(0x4b5fa731490adf728fb8013bd1c74efe, 0x4cb1b00a9f8bfc648131b824eb380818, 'REPORT_SUBMITTED', 'vulnerability_report', 0x4cb1b00a9f8bfc648131b824eb380818, NULL, NULL, '192.168.2.11', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36', '2026-03-07 15:35:00'),
(0x4b75ad92d1e070c696f111b90e7f82d3, 0x4b8c81e0c2b919fe95861dcb54718427, 'ROLE_ASSIGNED', 'user_role', 0x4b8c81e0c2b919fe95861dcb54718427, NULL, NULL, '192.168.9.81', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36', '2026-03-07 15:35:00'),
(0x4cc2a36b0ecb030c86d0ce32de94280f, 0x44ff52f64d1e30dda0499845cbc3c3e4, 'PROGRAM_CREATED', 'program', 0x44ff52f64d1e30dda0499845cbc3c3e4, NULL, NULL, '192.168.6.51', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36', '2026-03-07 15:35:00'),
(0x4d84b0120b20006384c89eb6c42300a1, 0x43dd2f836fbc046d8d872327912858c2, 'BUG_CONFIRMED', 'bug', 0x43dd2f836fbc046d8d872327912858c2, NULL, NULL, '192.168.3.21', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36', '2026-03-07 15:35:00'),
(0x4de05e7e281bb107b7f3c136e1aa4274, 0x4e441d0fcc7c3798a4917882636aa8ac, 'INVOICE_PAID', 'invoice', 0x4e441d0fcc7c3798a4917882636aa8ac, NULL, NULL, '192.168.8.71', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36', '2026-03-07 15:35:00'),
(0x4e0186fc13f211cfa02c0bd6ebef313e, 0x47b7654607698d2c88744fcb55b8cdc2, 'USER_LOGIN', 'user', 0x47b7654607698d2c88744fcb55b8cdc2, NULL, NULL, '192.168.1.1', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36', '2026-03-07 15:35:00');

-- --------------------------------------------------------

--
-- Table structure for table `bounty_payout`
--

CREATE TABLE `bounty_payout` (
  `payout_id` binary(16) NOT NULL DEFAULT (uuid_to_bin(uuid(),1)),
  `invoice_id` binary(16) NOT NULL,
  `bug_id` binary(16) NOT NULL,
  `researcher_id` binary(16) NOT NULL,
  `bounty_amount` decimal(15,2) NOT NULL,
  `platform_fee` decimal(15,2) NOT NULL DEFAULT '0.00',
  `created_at` datetime DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

--
-- Dumping data for table `bounty_payout`
--

INSERT INTO `bounty_payout` (`payout_id`, `invoice_id`, `bug_id`, `researcher_id`, `bounty_amount`, `platform_fee`, `created_at`) VALUES
(0x40625f8f17f0a9efb2181f870779dc0f, 0x49721db5819f73768005d0f4c6572ca4, 0x431252326168e0d189b9661facfb6aad, 0x4bb48295c401d1f09f688e18b06140ac, 2000.00, 200.00, '2026-03-07 15:35:00'),
(0x413d3fce6cb98cc0865e2d568a67d657, 0x4e5f1cef8cca1431829b508fb77d6fa5, 0x49fb19208c2a55bdabafecad57d67298, 0x40ac2dc2fcae8e4e873eab63601b0cb0, 400.00, 40.00, '2026-03-07 15:35:00'),
(0x427c11485050596fbfd29ece550f0c47, 0x41f5aebadcacbb1d91a090a71e699c1a, 0x4eeda3862833dac4800329aa7a727430, 0x48ac64a80c7123e7ab38aac8878bb269, 1200.00, 120.00, '2026-03-07 15:35:00'),
(0x4350cbff9ff942ce874dfa31b0085aa9, 0x4ac54125f867af028d71d0add93d49c7, 0x4dcf15dfe3d0dbc69f90b6f4f2490d36, 0x4ea8b3c7928da1ee99803102d2a7d878, 1000.00, 100.00, '2026-03-07 15:35:00'),
(0x43dbafc2dd4e4e70bc0d37c54d17d520, 0x47cc42070ef4e4cd83bf15ace1a073db, 0x42ec0365fdc39c73909a4305ce498aff, 0x4d94a5824ca6be0090caffb4b701773d, 380.00, 38.00, '2026-03-07 15:35:00'),
(0x43ee9906f60ee95c9742c97ff1d8f2d2, 0x4e5db31c0278d9a59d5efe90fd24fee5, 0x4c915dd6da110f0ab5897c9c9565688a, 0x4c0e04881dc50184ac73f1b4cea28039, 150.00, 15.00, '2026-03-07 15:35:00'),
(0x44773dae8fd5b8279c35f618f47fd50d, 0x4393d7e39095576ab456d5200fd5180a, 0x45b330f0dc073e06ac7b7f593a8f7809, 0x4eccba9e6782e881ab3905f76db14d8c, 1500.00, 150.00, '2026-03-07 15:35:00'),
(0x4754ffd9719cf3758ff336d650741b58, 0x4753d7f01700758eb8b6e964200e5262, 0x4a5b23adf5d3b95eafd00db9590fd181, 0x47df77478b52808bb03361e66ae871f1, 2500.00, 250.00, '2026-03-07 15:35:00'),
(0x47b34f888966d7fb972dd8e5a01ecf91, 0x4b6b2fe34a619d3eab78b7bae3d97a8b, 0x409cc155c86fde5284d8639a1a0ccacb, 0x4675a97d677d54749919510088e57151, 600.00, 60.00, '2026-03-07 15:35:00'),
(0x4ab157e77debdc388198dfe50ceebe71, 0x40387e1fb72ee16d818c8875194534d4, 0x4042ca1e95fd5648a46bfe11972f33cd, 0x4e28edcc5d9cf15cb1577984031dd23e, 750.00, 75.00, '2026-03-07 15:35:00');

-- --------------------------------------------------------

--
-- Table structure for table `bug`
--

CREATE TABLE `bug` (
  `bug_id` binary(16) NOT NULL DEFAULT (uuid_to_bin(uuid(),1)),
  `report_id` binary(16) NOT NULL,
  `bug_title` varchar(255) NOT NULL,
  `bug_type` varchar(100) DEFAULT NULL,
  `bug_description` text,
  `affected_component` varchar(255) DEFAULT NULL,
  `reproduction_steps` text,
  `reported_severity` enum('NONE','LOW','MEDIUM','HIGH','CRITICAL') DEFAULT NULL,
  `final_severity` enum('NONE','LOW','MEDIUM','HIGH','CRITICAL') DEFAULT NULL,
  `final_cvss_score` decimal(3,1) DEFAULT NULL,
  `status` enum('NEW','IN_REVIEW','CONFIRMED','FIXED','WONT_FIX','DUPLICATE') DEFAULT 'NEW',
  `created_at` datetime DEFAULT CURRENT_TIMESTAMP,
  `finalized_at` datetime DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

--
-- Dumping data for table `bug`
--

INSERT INTO `bug` (`bug_id`, `report_id`, `bug_title`, `bug_type`, `bug_description`, `affected_component`, `reproduction_steps`, `reported_severity`, `final_severity`, `final_cvss_score`, `status`, `created_at`, `finalized_at`) VALUES
(0x4042ca1e95fd5648a46bfe11972f33cd, 0x4c63b2f9b62fb543a6b017d0347d955d, 'XXE in XML parser', 'XXE', 'Detailed technical write-up for XXE vulnerability.', 'Component-7', '1. Navigate to endpoint. 2. Inject payload. 3. Observe result.', 'MEDIUM', 'MEDIUM', 6.5, 'CONFIRMED', '2026-03-07 15:35:00', NULL),
(0x409cc155c86fde5284d8639a1a0ccacb, 0x4dd674e10494edc4a2a80e87dd8b7de7, 'RCE via template injection', 'RCE', 'Detailed technical write-up for RCE vulnerability.', 'Component-5', '1. Navigate to endpoint. 2. Inject payload. 3. Observe result.', 'CRITICAL', 'CRITICAL', 9.9, 'CONFIRMED', '2026-03-07 15:35:00', NULL),
(0x42ec0365fdc39c73909a4305ce498aff, 0x4930f115c181bc07907b8539ec20c88a, 'Open redirect on login', 'OpenRedirect', 'Detailed technical write-up for OpenRedirect vulnerability.', 'Component-8', '1. Navigate to endpoint. 2. Inject payload. 3. Observe result.', 'LOW', 'LOW', 4.3, 'NEW', '2026-03-07 15:35:00', NULL),
(0x431252326168e0d189b9661facfb6aad, 0x4a1b2887ff308cf7b5cd7c52b42e2a5b, 'Path traversal in file download', 'PathTraversal', 'Detailed technical write-up for PathTraversal vulnerability.', 'Component-9', '1. Navigate to endpoint. 2. Inject payload. 3. Observe result.', 'MEDIUM', 'MEDIUM', 5.8, 'IN_REVIEW', '2026-03-07 15:35:00', NULL),
(0x45b330f0dc073e06ac7b7f593a8f7809, 0x4f809ea0b777c3e2bd2d6c14a455902b, 'Insecure deserialization in session', 'Deserialization', 'Detailed technical write-up for Deserialization vulnerability.', 'Component-10', '1. Navigate to endpoint. 2. Inject payload. 3. Observe result.', 'CRITICAL', 'CRITICAL', 9.1, 'CONFIRMED', '2026-03-07 15:35:00', NULL),
(0x49fb19208c2a55bdabafecad57d67298, 0x46355972d812c6b484b7022b8255598a, 'Stored XSS in comment field', 'XSS', 'Detailed technical write-up for XSS vulnerability.', 'Component-1', '1. Navigate to endpoint. 2. Inject payload. 3. Observe result.', 'HIGH', 'HIGH', 7.5, 'CONFIRMED', '2026-03-07 15:35:00', NULL),
(0x4a5b23adf5d3b95eafd00db9590fd181, 0x4be06b4b8ddbcb769cd587b4f8c9b77a, 'SSRF via image upload', 'SSRF', 'Detailed technical write-up for SSRF vulnerability.', 'Component-4', '1. Navigate to endpoint. 2. Inject payload. 3. Observe result.', 'HIGH', 'HIGH', 7.2, 'CONFIRMED', '2026-03-07 15:35:00', NULL),
(0x4c915dd6da110f0ab5897c9c9565688a, 0x49713ab425e4eaa790262d0c8513f5c3, 'IDOR on user profile API', 'IDOR', 'Detailed technical write-up for IDOR vulnerability.', 'Component-3', '1. Navigate to endpoint. 2. Inject payload. 3. Observe result.', 'MEDIUM', 'MEDIUM', 5.3, 'IN_REVIEW', '2026-03-07 15:35:00', NULL),
(0x4dcf15dfe3d0dbc69f90b6f4f2490d36, 0x4cc4e13bfbcaff8cbfb88bccc5b32e42, 'Auth bypass in admin panel', 'AuthBypass', 'Detailed technical write-up for AuthBypass vulnerability.', 'Component-6', '1. Navigate to endpoint. 2. Inject payload. 3. Observe result.', 'HIGH', 'HIGH', 8.1, 'FIXED', '2026-03-07 15:35:00', NULL),
(0x4eeda3862833dac4800329aa7a727430, 0x42f10068a01bf07d8794cf8ffb2b0232, 'SQL Injection in search endpoint', 'SQLi', 'Detailed technical write-up for SQLi vulnerability.', 'Component-2', '1. Navigate to endpoint. 2. Inject payload. 3. Observe result.', 'CRITICAL', 'CRITICAL', 9.8, 'CONFIRMED', '2026-03-07 15:35:00', NULL);

-- --------------------------------------------------------

--
-- Table structure for table `currency`
--

CREATE TABLE `currency` (
  `currency_code` varchar(3) NOT NULL,
  `name` varchar(50) NOT NULL,
  `symbol` varchar(10) NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

--
-- Dumping data for table `currency`
--

INSERT INTO `currency` (`currency_code`, `name`, `symbol`) VALUES
('AED', 'UAE Dirham', 'د.إ'),
('AUD', 'Australian Dollar', 'A$'),
('CAD', 'Canadian Dollar', 'C$'),
('CHF', 'Swiss Franc', 'Fr'),
('CNY', 'Chinese Yuan', '¥'),
('EUR', 'Euro', '€'),
('GBP', 'British Pound', '£'),
('INR', 'Indian Rupee', '₹'),
('JPY', 'Japanese Yen', '¥'),
('USD', 'US Dollar', '$');

-- --------------------------------------------------------

--
-- Table structure for table `dispute`
--

CREATE TABLE `dispute` (
  `dispute_id` binary(16) NOT NULL DEFAULT (uuid_to_bin(uuid(),1)),
  `created_by_user_id` binary(16) NOT NULL,
  `report_id` binary(16) NOT NULL,
  `reason` text NOT NULL,
  `admin_verdict` text,
  `created_at` datetime DEFAULT CURRENT_TIMESTAMP,
  `resolved_at` datetime DEFAULT NULL,
  `resolved_by_user_id` binary(16) DEFAULT NULL,
  `status` enum('OPEN','UNDER_REVIEW','RESOLVED','REJECTED') DEFAULT 'OPEN',
  `deleted_at` datetime DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

--
-- Dumping data for table `dispute`
--

INSERT INTO `dispute` (`dispute_id`, `created_by_user_id`, `report_id`, `reason`, `admin_verdict`, `created_at`, `resolved_at`, `resolved_by_user_id`, `status`, `deleted_at`) VALUES
(0x4020c8948b7583fb964aeb0f06190f72, 0x43dd2f836fbc046d8d872327912858c2, 0x42f10068a01bf07d8794cf8ffb2b0232, 'I believe this report was incorrectly assessed.', NULL, '2026-03-07 15:35:00', NULL, NULL, 'UNDER_REVIEW', NULL),
(0x4165024f43d189ebace5c646f36f89a2, 0x424ab2132ef8d2d7b5a1d96e2ee3e198, 0x4cc4e13bfbcaff8cbfb88bccc5b32e42, 'I believe this report was incorrectly assessed.', NULL, '2026-03-07 15:35:00', NULL, NULL, 'UNDER_REVIEW', NULL),
(0x438f31352651f0e3822665958c41cf80, 0x48e99ced844cff1089bd51e165d0c96d, 0x4be06b4b8ddbcb769cd587b4f8c9b77a, 'I believe this report was incorrectly assessed.', 'Admin reviewed and verdict issued.', '2026-03-07 15:35:00', '2026-03-07 15:35:00', 0x47b7654607698d2c88744fcb55b8cdc2, 'REJECTED', NULL),
(0x448e9f06f7e73dd0825b3bcec9a38f36, 0x44ff52f64d1e30dda0499845cbc3c3e4, 0x4dd674e10494edc4a2a80e87dd8b7de7, 'I believe this report was incorrectly assessed.', NULL, '2026-03-07 15:35:00', NULL, NULL, 'OPEN', NULL),
(0x4523c633708c40f7a59aff176b5ea342, 0x4b8c81e0c2b919fe95861dcb54718427, 0x4930f115c181bc07907b8539ec20c88a, 'I believe this report was incorrectly assessed.', NULL, '2026-03-07 15:35:00', NULL, NULL, 'OPEN', NULL),
(0x49064339ee65acee9423168a8abb92bf, 0x4cb1b00a9f8bfc648131b824eb380818, 0x46355972d812c6b484b7022b8255598a, 'I believe this report was incorrectly assessed.', NULL, '2026-03-07 15:35:00', NULL, NULL, 'OPEN', NULL),
(0x4914f97c5affb071bf9ecb7716ca45db, 0x463c68daf4c2f92386f79fcdbe5bd78e, 0x4f809ea0b777c3e2bd2d6c14a455902b, 'I believe this report was incorrectly assessed.', 'Admin reviewed and verdict issued.', '2026-03-07 15:35:00', '2026-03-07 15:35:00', 0x47b7654607698d2c88744fcb55b8cdc2, 'REJECTED', NULL),
(0x4990340f321c905ba8947239c6e6cb55, 0x4f85ef45539b5e1bbebd6e49ef5a0912, 0x4a1b2887ff308cf7b5cd7c52b42e2a5b, 'I believe this report was incorrectly assessed.', 'Admin reviewed and verdict issued.', '2026-03-07 15:35:00', '2026-03-07 15:35:00', 0x47b7654607698d2c88744fcb55b8cdc2, 'RESOLVED', NULL),
(0x49fde94758b2897c87f7041494fd5e98, 0x4a4dfa871f47c67d918633f354d7c95d, 0x49713ab425e4eaa790262d0c8513f5c3, 'I believe this report was incorrectly assessed.', 'Admin reviewed and verdict issued.', '2026-03-07 15:35:00', '2026-03-07 15:35:00', 0x47b7654607698d2c88744fcb55b8cdc2, 'RESOLVED', NULL),
(0x4e3d999f71532d39bf4db1dbec2e4fd0, 0x4e441d0fcc7c3798a4917882636aa8ac, 0x4c63b2f9b62fb543a6b017d0347d955d, 'I believe this report was incorrectly assessed.', 'Admin reviewed and verdict issued.', '2026-03-07 15:35:00', '2026-03-07 15:35:00', 0x47b7654607698d2c88744fcb55b8cdc2, 'RESOLVED', NULL);

-- --------------------------------------------------------

--
-- Table structure for table `invoice`
--

CREATE TABLE `invoice` (
  `invoice_id` binary(16) NOT NULL DEFAULT (uuid_to_bin(uuid(),1)),
  `organization_id` binary(16) NOT NULL,
  `program_id` binary(16) DEFAULT NULL,
  `currency_code` varchar(3) DEFAULT 'USD',
  `status` enum('UNPAID','PAID','CANCELLED','OVERDUE') DEFAULT 'UNPAID',
  `issued_at` datetime DEFAULT CURRENT_TIMESTAMP,
  `paid_at` datetime DEFAULT NULL,
  `deleted_at` datetime DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

--
-- Dumping data for table `invoice`
--

INSERT INTO `invoice` (`invoice_id`, `organization_id`, `program_id`, `currency_code`, `status`, `issued_at`, `paid_at`, `deleted_at`) VALUES
(0x40387e1fb72ee16d818c8875194534d4, 0x46b92a74ed2d47e299d03e1f2e98f375, 0x45b12345bf81c8e9a67901838b09c5b3, 'USD', 'PAID', '2026-03-07 15:35:00', '2026-03-07 15:35:00', NULL),
(0x41f5aebadcacbb1d91a090a71e699c1a, 0x4042c045845975eea171bee056b93a9b, 0x4bab9e18a2ddfdf69d5556255c0cb3f0, 'USD', 'PAID', '2026-03-07 15:35:00', '2026-03-07 15:35:00', NULL),
(0x4393d7e39095576ab456d5200fd5180a, 0x48ba149cb687e8ea97949a250c190694, 0x420439d2d6ec5723b68f9506e4e5bc4c, 'USD', 'PAID', '2026-03-07 15:35:00', '2026-03-07 15:35:00', NULL),
(0x4753d7f01700758eb8b6e964200e5262, 0x47f2693e7e3df951a8178d58dcbad725, 0x40f2cfcafc383824bf1c2c47f52093ce, 'USD', 'PAID', '2026-03-07 15:35:00', '2026-03-07 15:35:00', NULL),
(0x47cc42070ef4e4cd83bf15ace1a073db, 0x4f611342690d55eebff60c85ad45e501, 0x4ec36e30b21e454b8118c5bdb206fe9f, 'USD', 'UNPAID', '2026-03-07 15:35:00', NULL, NULL),
(0x49721db5819f73768005d0f4c6572ca4, 0x4e903bff568a337b840b46fe631e432f, 0x4cde46bb797b43a39581631a290c9481, 'USD', 'PAID', '2026-03-07 15:35:00', '2026-03-07 15:35:00', NULL),
(0x4ac54125f867af028d71d0add93d49c7, 0x4855f3f82a5b0836b5f6e25b89b2313d, 0x4ff6436c8195cb38bad65b1071c1133c, 'USD', 'OVERDUE', '2026-03-07 15:35:00', NULL, NULL),
(0x4b6b2fe34a619d3eab78b7bae3d97a8b, 0x4446bd50885c3c04861c490715c87f29, 0x460826b00f37a5e2ada1c821cd852086, 'USD', 'PAID', '2026-03-07 15:35:00', '2026-03-07 15:35:00', NULL),
(0x4e5db31c0278d9a59d5efe90fd24fee5, 0x4c1c8c9af08ff4ab93e2f9ae3083e0d2, 0x4d13aa6ba552867ca9766b811e511960, 'USD', 'UNPAID', '2026-03-07 15:35:00', NULL, NULL),
(0x4e5f1cef8cca1431829b508fb77d6fa5, 0x45d3152538d45cedbe427ab3aabca277, 0x454c9f275a719801b0b8fc79db14121b, 'USD', 'PAID', '2026-03-07 15:35:00', '2026-03-07 15:35:00', NULL);

-- --------------------------------------------------------

--
-- Table structure for table `ledger_entry`
--

CREATE TABLE `ledger_entry` (
  `entry_id` binary(16) NOT NULL DEFAULT (uuid_to_bin(uuid(),1)),
  `wallet_id` binary(16) NOT NULL,
  `transaction_type` enum('CREDIT','DEBIT') NOT NULL,
  `amount` decimal(15,2) NOT NULL,
  `currency_code` varchar(3) NOT NULL,
  `reference_type` varchar(50) NOT NULL,
  `reference_id` binary(16) NOT NULL,
  `description` varchar(255) DEFAULT NULL,
  `created_at` datetime DEFAULT CURRENT_TIMESTAMP
) ;

--
-- Dumping data for table `ledger_entry`
--

INSERT INTO `ledger_entry` (`entry_id`, `wallet_id`, `transaction_type`, `amount`, `currency_code`, `reference_type`, `reference_id`, `description`, `created_at`) VALUES
(0x40d6a0458da32edabdf885d9fdc98a76, 0x4c8fbc9c24c312e8a75998a6481ce77b, 'DEBIT', 200.00, 'USD', 'INVOICE_PAYMENT', 0x4e5db31c0278d9a59d5efe90fd24fee5, 'Invoice payment debit for program #3', '2026-03-07 15:35:00'),
(0x42b917223067d2fcb5a466dc0ab30877, 0x4860b598676a3825864533fa3d970f7b, 'DEBIT', 1800.00, 'USD', 'INVOICE_PAYMENT', 0x4393d7e39095576ab456d5200fd5180a, 'Invoice payment debit for program #10', '2026-03-07 15:35:00'),
(0x42bc8ce39a1245af92b66207ab2a6676, 0x4901e75cdcba87488fdbe10abba28c88, 'CREDIT', 1000.00, 'USD', 'BOUNTY_PAYOUT', 0x4350cbff9ff942ce874dfa31b0085aa9, 'Bounty credit for bug #6', '2026-03-07 15:35:00'),
(0x42f6ccbd0a7f426a87a3af53a0edd233, 0x4340f6d51fd3a6849ace9b285a7034a2, 'CREDIT', 1200.00, 'USD', 'BOUNTY_PAYOUT', 0x427c11485050596fbfd29ece550f0c47, 'Bounty credit for bug #2', '2026-03-07 15:35:00'),
(0x46203dd85303a358a63377316ac9f669, 0x4cce792323b1172ba0eb6b6f2ea67765, 'DEBIT', 3000.00, 'USD', 'INVOICE_PAYMENT', 0x4753d7f01700758eb8b6e964200e5262, 'Invoice payment debit for program #4', '2026-03-07 15:35:00'),
(0x4649c4af6f7b49f4885376ea076f089b, 0x460b21f0e7ba33fc8bcabb0ca63467f7, 'CREDIT', 600.00, 'USD', 'BOUNTY_PAYOUT', 0x47b34f888966d7fb972dd8e5a01ecf91, 'Bounty credit for bug #5', '2026-03-07 15:35:00'),
(0x469b57dd2ddaf90aa020f60aa7935a67, 0x4af52fe05325607f94f2fa4ed1fd244a, 'DEBIT', 1500.00, 'USD', 'INVOICE_PAYMENT', 0x41f5aebadcacbb1d91a090a71e699c1a, 'Invoice payment debit for program #2', '2026-03-07 15:35:00'),
(0x477cc30957b7a0dc9c6ece637c4243fe, 0x4237e333807d0b7ea43e0691a3ab34c7, 'DEBIT', 450.00, 'USD', 'INVOICE_PAYMENT', 0x47cc42070ef4e4cd83bf15ace1a073db, 'Invoice payment debit for program #8', '2026-03-07 15:35:00'),
(0x47ba8b70d900ad74a32e15c77c452237, 0x435f775e9d2f93ad936c953335dc4a16, 'CREDIT', 380.00, 'USD', 'BOUNTY_PAYOUT', 0x43dbafc2dd4e4e70bc0d37c54d17d520, 'Bounty credit for bug #8', '2026-03-07 15:35:00'),
(0x47cad19a49a67285a84630492de7eee8, 0x4ebefc942c026236a55a46b8f0096ecf, 'CREDIT', 150.00, 'USD', 'BOUNTY_PAYOUT', 0x43ee9906f60ee95c9742c97ff1d8f2d2, 'Bounty credit for bug #3', '2026-03-07 15:35:00'),
(0x4997fd31d30478fca91559ed96e77803, 0x49946b061c3665afbd6e996d8b472628, 'DEBIT', 900.00, 'USD', 'INVOICE_PAYMENT', 0x40387e1fb72ee16d818c8875194534d4, 'Invoice payment debit for program #7', '2026-03-07 15:35:00'),
(0x4ab82fa767136fe883b264986f01683d, 0x495132cc748267b9aac417471675d9bd, 'DEBIT', 1200.00, 'USD', 'INVOICE_PAYMENT', 0x4ac54125f867af028d71d0add93d49c7, 'Invoice payment debit for program #6', '2026-03-07 15:35:00'),
(0x4af5a50b7bb6ea709be696c59ed04b99, 0x43222140952105a4871ada066348da29, 'CREDIT', 750.00, 'USD', 'BOUNTY_PAYOUT', 0x4ab157e77debdc388198dfe50ceebe71, 'Bounty credit for bug #7', '2026-03-07 15:35:00'),
(0x4bab0661c59b9c8482653b5a268902f8, 0x4ca175c806d3d90c83e60c0ce34cb4f6, 'DEBIT', 2500.00, 'USD', 'INVOICE_PAYMENT', 0x49721db5819f73768005d0f4c6572ca4, 'Invoice payment debit for program #9', '2026-03-07 15:35:00'),
(0x4ca744c620e37b719acaa341e01e26f9, 0x4068d2a6e99160a3a3794282b245aa6b, 'DEBIT', 750.00, 'USD', 'INVOICE_PAYMENT', 0x4b6b2fe34a619d3eab78b7bae3d97a8b, 'Invoice payment debit for program #5', '2026-03-07 15:35:00'),
(0x4da534463f0c35b3a94b94b519ef6c6e, 0x44a66213cf9e78c898228c6d1b90fe69, 'DEBIT', 500.00, 'USD', 'INVOICE_PAYMENT', 0x4e5f1cef8cca1431829b508fb77d6fa5, 'Invoice payment debit for program #1', '2026-03-07 15:35:00'),
(0x4dd96ecf330b14999703b9a45e5045ea, 0x42f5451a5db726e2b77b5c00057d19de, 'CREDIT', 400.00, 'USD', 'BOUNTY_PAYOUT', 0x413d3fce6cb98cc0865e2d568a67d657, 'Bounty credit for bug #1', '2026-03-07 15:35:00'),
(0x4e9bfe288290707fb56625481cd31c0a, 0x410224db1c204ec6a2532fc9e237d5be, 'CREDIT', 2500.00, 'USD', 'BOUNTY_PAYOUT', 0x4754ffd9719cf3758ff336d650741b58, 'Bounty credit for bug #4', '2026-03-07 15:35:00'),
(0x4f84654c7b30f69c9930ea20962229bf, 0x47f23b980e51b94c9bdbb82050393586, 'CREDIT', 1500.00, 'USD', 'BOUNTY_PAYOUT', 0x44773dae8fd5b8279c35f618f47fd50d, 'Bounty credit for bug #10', '2026-03-07 15:35:00'),
(0x4f880b40cf00665d8b6f470ae5e9315f, 0x4ae28f2a53292c73a2181a6a487a3779, 'CREDIT', 2000.00, 'USD', 'BOUNTY_PAYOUT', 0x40625f8f17f0a9efb2181f870779dc0f, 'Bounty credit for bug #9', '2026-03-07 15:35:00');

-- --------------------------------------------------------

--
-- Table structure for table `notification`
--

CREATE TABLE `notification` (
  `notification_id` binary(16) NOT NULL DEFAULT (uuid_to_bin(uuid(),1)),
  `user_id` binary(16) NOT NULL,
  `title` varchar(255) NOT NULL,
  `message` text NOT NULL,
  `is_read` tinyint(1) DEFAULT '0',
  `link_url` varchar(255) DEFAULT NULL,
  `created_at` datetime DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

-- --------------------------------------------------------

--
-- Table structure for table `organization`
--

CREATE TABLE `organization` (
  `organization_id` binary(16) NOT NULL DEFAULT (uuid_to_bin(uuid(),1)),
  `owner_id` binary(16) NOT NULL,
  `name` varchar(255) NOT NULL,
  `description` text,
  `website` varchar(255) DEFAULT NULL,
  `industry` varchar(100) DEFAULT NULL,
  `country` varchar(100) DEFAULT NULL,
  `reputation_score` decimal(10,2) DEFAULT '0.00',
  `created_at` datetime DEFAULT CURRENT_TIMESTAMP,
  `updated_at` datetime DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  `deleted_at` datetime DEFAULT NULL,
  `verified_status` enum('PENDING','VERIFIED','REJECTED') DEFAULT 'PENDING'
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

--
-- Dumping data for table `organization`
--

INSERT INTO `organization` (`organization_id`, `owner_id`, `name`, `description`, `website`, `industry`, `country`, `reputation_score`, `created_at`, `updated_at`, `deleted_at`, `verified_status`) VALUES
(0x4042c045845975eea171bee056b93a9b, 0x449fcbbdec128d4aaf95a22faaac7141, 'ByteShield Inc', 'Enterprise cybersecurity firm.', 'https://byteshieldinc.example.com', 'Technology', 'United States', 0.00, '2026-03-07 15:34:59', '2026-03-07 15:34:59', NULL, 'VERIFIED'),
(0x4446bd50885c3c04861c490715c87f29, 0x42928dd65cbf28d1a94915df8b6c0784, 'CyberNova LLC', 'Enterprise cybersecurity firm.', 'https://cybernovallc.example.com', 'Technology', 'United States', 0.00, '2026-03-07 15:34:59', '2026-03-07 15:34:59', NULL, 'VERIFIED'),
(0x45d3152538d45cedbe427ab3aabca277, 0x44acfeda3eebbc33b2957567f6e397f7, 'AcmeCorp Security', 'Enterprise cybersecurity firm.', 'https://acmecorpsecurity.example.com', 'Technology', 'United States', 0.00, '2026-03-07 15:34:59', '2026-03-07 15:34:59', NULL, 'VERIFIED'),
(0x46b92a74ed2d47e299d03e1f2e98f375, 0x4d1bfaeee7f43abfa2f4d41297dcf6ed, 'TrustLayer', 'Enterprise cybersecurity firm.', 'https://trustlayer.example.com', 'Technology', 'United States', 0.00, '2026-03-07 15:34:59', '2026-03-07 15:34:59', NULL, 'VERIFIED'),
(0x47f2693e7e3df951a8178d58dcbad725, 0x4debffbbaabcb0bca6c476712a16c18e, 'NetGuard Systems', 'Enterprise cybersecurity firm.', 'https://netguardsystems.example.com', 'Technology', 'United States', 0.00, '2026-03-07 15:34:59', '2026-03-07 15:34:59', NULL, 'VERIFIED'),
(0x4855f3f82a5b0836b5f6e25b89b2313d, 0x4cf7cde91b8dff9a92ec04f7b6743760, 'SecureSync', 'Enterprise cybersecurity firm.', 'https://securesync.example.com', 'Technology', 'United States', 0.00, '2026-03-07 15:34:59', '2026-03-07 15:34:59', NULL, 'VERIFIED'),
(0x48ba149cb687e8ea97949a250c190694, 0x4d565422f56db2ffb474dc59db4015bc, 'PixelSec', 'Enterprise cybersecurity firm.', 'https://pixelsec.example.com', 'Technology', 'United States', 0.00, '2026-03-07 15:34:59', '2026-03-07 15:34:59', NULL, 'VERIFIED'),
(0x4c1c8c9af08ff4ab93e2f9ae3083e0d2, 0x4ceb747dd7887242b3ffcf055ffcd129, 'DataFort Ltd', 'Enterprise cybersecurity firm.', 'https://datafortltd.example.com', 'Technology', 'United States', 0.00, '2026-03-07 15:34:59', '2026-03-07 15:34:59', NULL, 'VERIFIED'),
(0x4e903bff568a337b840b46fe631e432f, 0x4418efd7bbd94a818157de857e1f4081, 'HexCore', 'Enterprise cybersecurity firm.', 'https://hexcore.example.com', 'Technology', 'United States', 0.00, '2026-03-07 15:34:59', '2026-03-07 15:34:59', NULL, 'VERIFIED'),
(0x4f611342690d55eebff60c85ad45e501, 0x4d7cc22f3a17fd669301ff8f126184de, 'DefendX Corp', 'Enterprise cybersecurity firm.', 'https://defendxcorp.example.com', 'Technology', 'United States', 0.00, '2026-03-07 15:34:59', '2026-03-07 15:34:59', NULL, 'VERIFIED');

-- --------------------------------------------------------

--
-- Table structure for table `organization_member`
--

CREATE TABLE `organization_member` (
  `member_id` binary(16) NOT NULL DEFAULT (uuid_to_bin(uuid(),1)),
  `user_id` binary(16) NOT NULL,
  `organization_id` binary(16) NOT NULL,
  `joined_at` datetime DEFAULT CURRENT_TIMESTAMP,
  `is_active` tinyint(1) DEFAULT '1'
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

--
-- Dumping data for table `organization_member`
--

INSERT INTO `organization_member` (`member_id`, `user_id`, `organization_id`, `joined_at`, `is_active`) VALUES
(0x4116a99a8596ce248dbc82191339f6f3, 0x4f85ef45539b5e1bbebd6e49ef5a0912, 0x47f2693e7e3df951a8178d58dcbad725, '2026-03-07 15:34:59', 1),
(0x417eb783dbe35adf9d3771c30279627c, 0x48e99ced844cff1089bd51e165d0c96d, 0x47f2693e7e3df951a8178d58dcbad725, '2026-03-07 15:34:59', 1),
(0x424322d42a1ea123a152ce0807f2973c, 0x424ab2132ef8d2d7b5a1d96e2ee3e198, 0x45d3152538d45cedbe427ab3aabca277, '2026-03-07 15:34:59', 1),
(0x427c3d7c9b5f34dd947a5a94e28c60cd, 0x44ff52f64d1e30dda0499845cbc3c3e4, 0x4446bd50885c3c04861c490715c87f29, '2026-03-07 15:34:59', 1),
(0x43da20ea4e3433059b8dffbc4682bed2, 0x43dd2f836fbc046d8d872327912858c2, 0x4042c045845975eea171bee056b93a9b, '2026-03-07 15:34:59', 1),
(0x4443aaf75946bd98ae945d60473ac7c7, 0x4e441d0fcc7c3798a4917882636aa8ac, 0x4042c045845975eea171bee056b93a9b, '2026-03-07 15:34:59', 1),
(0x45c64fc3bc4e4de5b1627a4186d082fe, 0x463c68daf4c2f92386f79fcdbe5bd78e, 0x4446bd50885c3c04861c490715c87f29, '2026-03-07 15:34:59', 1),
(0x4b4938208298a13db4455a15efdd4d71, 0x4a4dfa871f47c67d918633f354d7c95d, 0x4c1c8c9af08ff4ab93e2f9ae3083e0d2, '2026-03-07 15:34:59', 1),
(0x4c0caa7f967683838e31b15840615df2, 0x4cb1b00a9f8bfc648131b824eb380818, 0x45d3152538d45cedbe427ab3aabca277, '2026-03-07 15:34:59', 1),
(0x4cb5ce2b196450afbbc3d4f79a8b972e, 0x4b8c81e0c2b919fe95861dcb54718427, 0x4c1c8c9af08ff4ab93e2f9ae3083e0d2, '2026-03-07 15:34:59', 1);

-- --------------------------------------------------------

--
-- Table structure for table `payment`
--

CREATE TABLE `payment` (
  `payment_id` binary(16) NOT NULL DEFAULT (uuid_to_bin(uuid(),1)),
  `invoice_id` binary(16) NOT NULL,
  `amount` decimal(15,2) NOT NULL,
  `currency_code` varchar(3) DEFAULT 'USD',
  `payment_method` varchar(50) DEFAULT NULL,
  `status` enum('PENDING','COMPLETED','FAILED','REFUNDED') DEFAULT 'PENDING',
  `transaction_reference` varchar(255) DEFAULT NULL,
  `created_at` datetime DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

--
-- Dumping data for table `payment`
--

INSERT INTO `payment` (`payment_id`, `invoice_id`, `amount`, `currency_code`, `payment_method`, `status`, `transaction_reference`, `created_at`) VALUES
(0x406da5664cff1e658627f8b2a7d1e45f, 0x49721db5819f73768005d0f4c6572ca4, 2500.00, 'USD', 'PAYPAL', 'COMPLETED', 'TXN-2025-1009', '2026-03-07 15:35:00'),
(0x418058fa55ec981cb969d716f4a3cc47, 0x47cc42070ef4e4cd83bf15ace1a073db, 450.00, 'USD', 'BANK_TRANSFER', 'PENDING', 'TXN-2025-1008', '2026-03-07 15:35:00'),
(0x439ac0a442e6cbab901ecd50b671660b, 0x4393d7e39095576ab456d5200fd5180a, 1800.00, 'USD', 'CREDIT_CARD', 'COMPLETED', 'TXN-2025-1010', '2026-03-07 15:35:00'),
(0x4447249bf6c1be8a9a64dc9b394b5211, 0x40387e1fb72ee16d818c8875194534d4, 900.00, 'USD', 'CREDIT_CARD', 'COMPLETED', 'TXN-2025-1007', '2026-03-07 15:35:00'),
(0x4504eeb2fa110459a176a575d8d3e813, 0x4e5db31c0278d9a59d5efe90fd24fee5, 200.00, 'USD', 'PAYPAL', 'PENDING', 'TXN-2025-1003', '2026-03-07 15:35:00'),
(0x45310c07cd6dce1d8aadb1909b59b1b4, 0x4b6b2fe34a619d3eab78b7bae3d97a8b, 750.00, 'USD', 'BANK_TRANSFER', 'COMPLETED', 'TXN-2025-1005', '2026-03-07 15:35:00'),
(0x49dee8e0ffb78057901d93ab022357e7, 0x41f5aebadcacbb1d91a090a71e699c1a, 1500.00, 'USD', 'BANK_TRANSFER', 'COMPLETED', 'TXN-2025-1002', '2026-03-07 15:35:00'),
(0x4a2b5f966c9ada559a1fd94bc6b95a8b, 0x4753d7f01700758eb8b6e964200e5262, 3000.00, 'USD', 'CREDIT_CARD', 'COMPLETED', 'TXN-2025-1004', '2026-03-07 15:35:00'),
(0x4bdc4bc1b773d98db605978e5d51d67a, 0x4e5f1cef8cca1431829b508fb77d6fa5, 500.00, 'USD', 'CREDIT_CARD', 'COMPLETED', 'TXN-2025-1001', '2026-03-07 15:35:00'),
(0x4df5a214e78f7400ac17fe93c7acf4d9, 0x4ac54125f867af028d71d0add93d49c7, 1200.00, 'USD', 'PAYPAL', 'FAILED', 'TXN-2025-1006', '2026-03-07 15:35:00');

-- --------------------------------------------------------

--
-- Table structure for table `permission`
--

CREATE TABLE `permission` (
  `permission_id` binary(16) NOT NULL DEFAULT (uuid_to_bin(uuid(),1)),
  `name` varchar(100) NOT NULL,
  `description` text
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

--
-- Dumping data for table `permission`
--

INSERT INTO `permission` (`permission_id`, `name`, `description`) VALUES
(0x4037ac6f53b4d93eae327e61714d532c, 'manage_organizations', 'Verify/suspend organizations'),
(0x41f6419b08af994a980f1335e0583cd6, 'manage_users', 'Create/deactivate users'),
(0x467994c8ee39874ebda9a56806fb874d, 'resolve_disputes', 'Resolve or reject disputes'),
(0x476f18755415d9288f2c2cd14ad5d72f, 'view_programs', 'Browse and join programs'),
(0x4869b17b611811e68570a601ac03b7d4, 'view_audit_logs', 'Access platform audit trail'),
(0x4894a610dd7f4ff9b6cfa901e9bdf0f1, 'manage_disputes', 'Open and escalate disputes'),
(0x48e93a6dd8b3a2068b9e076d45d829c5, 'submit_report', 'Submit vulnerability report'),
(0x49b594379848ced5b792a00760b734c7, 'manage_payments', 'Process and refund payments'),
(0x4b4d899c8fb9c68abfa574450e4450d0, 'manage_roles', 'Assign and revoke roles'),
(0x4bd96013a593be49b2cf2c935c2fe752, 'manage_programs', 'Create/edit/close programs'),
(0x4dde1e81505c03de9299bb75eeb78c35, 'view_payments', 'View payment history'),
(0x4fcf4511178182898f4033ee7cb92fd6, 'view_reports', 'View all reports');

-- --------------------------------------------------------

--
-- Table structure for table `program`
--

CREATE TABLE `program` (
  `program_id` binary(16) NOT NULL DEFAULT (uuid_to_bin(uuid(),1)),
  `organization_id` binary(16) NOT NULL,
  `title` varchar(255) NOT NULL,
  `description` text,
  `start_date` datetime DEFAULT NULL,
  `end_date` datetime DEFAULT NULL,
  `created_at` datetime DEFAULT CURRENT_TIMESTAMP,
  `updated_at` datetime DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  `deleted_at` datetime DEFAULT NULL,
  `status` enum('DRAFT','ACTIVE','PAUSED','CLOSED') DEFAULT 'DRAFT',
  `visibility` enum('PUBLIC','PRIVATE') DEFAULT 'PRIVATE'
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

--
-- Dumping data for table `program`
--

INSERT INTO `program` (`program_id`, `organization_id`, `title`, `description`, `start_date`, `end_date`, `created_at`, `updated_at`, `deleted_at`, `status`, `visibility`) VALUES
(0x40f2cfcafc383824bf1c2c47f52093ce, 0x47f2693e7e3df951a8178d58dcbad725, 'Cloud Infra Review', 'Bounty program for Cloud Infra Review.', '2025-01-01 00:00:00', '2025-12-31 00:00:00', '2026-03-07 15:35:00', '2026-03-07 15:35:00', NULL, 'ACTIVE', 'PUBLIC'),
(0x420439d2d6ec5723b68f9506e4e5bc4c, 0x48ba149cb687e8ea97949a250c190694, 'Crypto Vuln Hunt', 'Bounty program for Crypto Vuln Hunt.', '2025-01-01 00:00:00', '2025-12-31 00:00:00', '2026-03-07 15:35:00', '2026-03-07 15:35:00', NULL, 'ACTIVE', 'PUBLIC'),
(0x454c9f275a719801b0b8fc79db14121b, 0x45d3152538d45cedbe427ab3aabca277, 'Web App Pentest', 'Bounty program for Web App Pentest.', '2025-01-01 00:00:00', '2025-12-31 00:00:00', '2026-03-07 15:35:00', '2026-03-07 15:35:00', NULL, 'ACTIVE', 'PUBLIC'),
(0x45b12345bf81c8e9a67901838b09c5b3, 0x46b92a74ed2d47e299d03e1f2e98f375, 'SQLi Campaign', 'Bounty program for SQLi Campaign.', '2025-01-01 00:00:00', '2025-12-31 00:00:00', '2026-03-07 15:35:00', '2026-03-07 15:35:00', NULL, 'ACTIVE', 'PUBLIC'),
(0x460826b00f37a5e2ada1c821cd852086, 0x4446bd50885c3c04861c490715c87f29, 'Authentication Bypass', 'Bounty program for Authentication Bypass.', '2025-01-01 00:00:00', '2025-12-31 00:00:00', '2026-03-07 15:35:00', '2026-03-07 15:35:00', NULL, 'ACTIVE', 'PUBLIC'),
(0x4bab9e18a2ddfdf69d5556255c0cb3f0, 0x4042c045845975eea171bee056b93a9b, 'API Security Audit', 'Bounty program for API Security Audit.', '2025-01-01 00:00:00', '2025-12-31 00:00:00', '2026-03-07 15:35:00', '2026-03-07 15:35:00', NULL, 'ACTIVE', 'PUBLIC'),
(0x4cde46bb797b43a39581631a290c9481, 0x4e903bff568a337b840b46fe631e432f, 'IDOR Challenge', 'Bounty program for IDOR Challenge.', '2025-01-01 00:00:00', '2025-12-31 00:00:00', '2026-03-07 15:35:00', '2026-03-07 15:35:00', NULL, 'ACTIVE', 'PUBLIC'),
(0x4d13aa6ba552867ca9766b811e511960, 0x4c1c8c9af08ff4ab93e2f9ae3083e0d2, 'Mobile App Hunt', 'Bounty program for Mobile App Hunt.', '2025-01-01 00:00:00', '2025-12-31 00:00:00', '2026-03-07 15:35:00', '2026-03-07 15:35:00', NULL, 'ACTIVE', 'PUBLIC'),
(0x4ec36e30b21e454b8118c5bdb206fe9f, 0x4f611342690d55eebff60c85ad45e501, 'RCE Discovery', 'Bounty program for RCE Discovery.', '2025-01-01 00:00:00', '2025-12-31 00:00:00', '2026-03-07 15:35:00', '2026-03-07 15:35:00', NULL, 'ACTIVE', 'PUBLIC'),
(0x4ff6436c8195cb38bad65b1071c1133c, 0x4855f3f82a5b0836b5f6e25b89b2313d, 'XSS Bounty Hunt', 'Bounty program for XSS Bounty Hunt.', '2025-01-01 00:00:00', '2025-12-31 00:00:00', '2026-03-07 15:35:00', '2026-03-07 15:35:00', NULL, 'ACTIVE', 'PUBLIC');

-- --------------------------------------------------------

--
-- Table structure for table `program_researcher`
--

CREATE TABLE `program_researcher` (
  `program_researcher_id` binary(16) NOT NULL DEFAULT (uuid_to_bin(uuid(),1)),
  `program_id` binary(16) NOT NULL,
  `researcher_id` binary(16) NOT NULL,
  `joined_at` datetime DEFAULT CURRENT_TIMESTAMP,
  `status` enum('ACTIVE','SUSPENDED','REMOVED') DEFAULT 'ACTIVE',
  `nda_status` enum('PENDING','SIGNED','REJECTED','NOT_REQUIRED') DEFAULT 'PENDING',
  `vpn_username` varchar(100) DEFAULT NULL,
  `assigned_ip_address` varchar(45) DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

--
-- Dumping data for table `program_researcher`
--

INSERT INTO `program_researcher` (`program_researcher_id`, `program_id`, `researcher_id`, `joined_at`, `status`, `nda_status`, `vpn_username`, `assigned_ip_address`) VALUES
(0x41a95219cc9f76c49a1ad76b55ced392, 0x460826b00f37a5e2ada1c821cd852086, 0x4675a97d677d54749919510088e57151, '2026-03-07 15:35:00', 'ACTIVE', 'SIGNED', NULL, NULL),
(0x42c43dc69897b711a440fa6aa9d420e7, 0x4cde46bb797b43a39581631a290c9481, 0x4bb48295c401d1f09f688e18b06140ac, '2026-03-07 15:35:00', 'ACTIVE', 'SIGNED', NULL, NULL),
(0x433b096d0d45636c851bf1cf4476ce1a, 0x454c9f275a719801b0b8fc79db14121b, 0x40ac2dc2fcae8e4e873eab63601b0cb0, '2026-03-07 15:35:00', 'ACTIVE', 'SIGNED', NULL, NULL),
(0x45ac7619b2a6cb1dbe2fa843f083ff0f, 0x4ff6436c8195cb38bad65b1071c1133c, 0x4ea8b3c7928da1ee99803102d2a7d878, '2026-03-07 15:35:00', 'ACTIVE', 'SIGNED', NULL, NULL),
(0x473d2c30b078c77081efdf6350d43418, 0x420439d2d6ec5723b68f9506e4e5bc4c, 0x4eccba9e6782e881ab3905f76db14d8c, '2026-03-07 15:35:00', 'ACTIVE', 'SIGNED', NULL, NULL),
(0x4aa9818895072b14993be7faa7370942, 0x45b12345bf81c8e9a67901838b09c5b3, 0x4e28edcc5d9cf15cb1577984031dd23e, '2026-03-07 15:35:00', 'ACTIVE', 'SIGNED', NULL, NULL),
(0x4b704d70b9511a898ae07c0e61f3ba6f, 0x40f2cfcafc383824bf1c2c47f52093ce, 0x47df77478b52808bb03361e66ae871f1, '2026-03-07 15:35:00', 'ACTIVE', 'SIGNED', NULL, NULL),
(0x4ba15b97e2c709329cdec75dff79f690, 0x4d13aa6ba552867ca9766b811e511960, 0x4c0e04881dc50184ac73f1b4cea28039, '2026-03-07 15:35:00', 'ACTIVE', 'SIGNED', NULL, NULL),
(0x4cdabb5b67e836ad88cc0ba1b9e7d7e9, 0x4ec36e30b21e454b8118c5bdb206fe9f, 0x4d94a5824ca6be0090caffb4b701773d, '2026-03-07 15:35:00', 'ACTIVE', 'SIGNED', NULL, NULL),
(0x4e5dce72d7b131a6bf747b02ddf34698, 0x4bab9e18a2ddfdf69d5556255c0cb3f0, 0x48ac64a80c7123e7ab38aac8878bb269, '2026-03-07 15:35:00', 'ACTIVE', 'SIGNED', NULL, NULL);

-- --------------------------------------------------------

--
-- Table structure for table `program_reward_config`
--

CREATE TABLE `program_reward_config` (
  `config_id` binary(16) NOT NULL DEFAULT (uuid_to_bin(uuid(),1)),
  `program_id` binary(16) NOT NULL,
  `low_bounty_min` decimal(15,2) DEFAULT '0.00',
  `low_bounty_max` decimal(15,2) DEFAULT '0.00',
  `medium_bounty_min` decimal(15,2) DEFAULT '0.00',
  `medium_bounty_max` decimal(15,2) DEFAULT '0.00',
  `high_bounty_min` decimal(15,2) DEFAULT '0.00',
  `high_bounty_max` decimal(15,2) DEFAULT '0.00',
  `critical_bounty_min` decimal(15,2) DEFAULT '0.00',
  `critical_bounty_max` decimal(15,2) DEFAULT '0.00'
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

-- --------------------------------------------------------

--
-- Table structure for table `report_comment`
--

CREATE TABLE `report_comment` (
  `comment_id` binary(16) NOT NULL DEFAULT (uuid_to_bin(uuid(),1)),
  `report_id` binary(16) NOT NULL,
  `sender_user_id` binary(16) NOT NULL,
  `message` text NOT NULL,
  `is_internal` tinyint(1) DEFAULT '0',
  `created_at` datetime DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

-- --------------------------------------------------------

--
-- Table structure for table `report_state_transition`
--

CREATE TABLE `report_state_transition` (
  `transition_id` binary(16) NOT NULL DEFAULT (uuid_to_bin(uuid(),1)),
  `report_id` binary(16) NOT NULL,
  `previous_state` varchar(50) DEFAULT NULL,
  `new_state` varchar(50) NOT NULL,
  `changed_by_user_id` binary(16) DEFAULT NULL,
  `changed_at` datetime DEFAULT CURRENT_TIMESTAMP,
  `reason` text
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

--
-- Dumping data for table `report_state_transition`
--

INSERT INTO `report_state_transition` (`transition_id`, `report_id`, `previous_state`, `new_state`, `changed_by_user_id`, `changed_at`, `reason`) VALUES
(0x4012167bd66accb2bf08f09b6710d779, 0x4be06b4b8ddbcb769cd587b4f8c9b77a, 'NEW', 'TRIAGED', 0x47b7654607698d2c88744fcb55b8cdc2, '2026-03-07 15:35:00', 'Status updated by admin triage review.'),
(0x4996b13413a8e96a8f81577fc61d5567, 0x4a1b2887ff308cf7b5cd7c52b42e2a5b, 'NEW', 'TRIAGED', 0x47b7654607698d2c88744fcb55b8cdc2, '2026-03-07 15:35:00', 'Status updated by admin triage review.'),
(0x49ed39b936b821ff9cae4d7bd07380fc, 0x42f10068a01bf07d8794cf8ffb2b0232, 'NEW', 'ACCEPTED', 0x47b7654607698d2c88744fcb55b8cdc2, '2026-03-07 15:35:00', 'Status updated by admin triage review.'),
(0x4be9bf7ddd24ef6eb744c54b6c2b11b4, 0x4c63b2f9b62fb543a6b017d0347d955d, 'NEW', 'TRIAGED', 0x47b7654607698d2c88744fcb55b8cdc2, '2026-03-07 15:35:00', 'Status updated by admin triage review.'),
(0x4cb0489534002a8ba0e6850d7a2c96ae, 0x4f809ea0b777c3e2bd2d6c14a455902b, 'TRIAGED', 'ACCEPTED', 0x47b7654607698d2c88744fcb55b8cdc2, '2026-03-07 15:35:00', 'Status updated by admin triage review.'),
(0x4d19aff6ba1fabe9956d42887a54660d, 0x4dd674e10494edc4a2a80e87dd8b7de7, 'TRIAGED', 'ACCEPTED', 0x47b7654607698d2c88744fcb55b8cdc2, '2026-03-07 15:35:00', 'Status updated by admin triage review.'),
(0x4dcc9556fa88ee9d8ef9744659dd9170, 0x4cc4e13bfbcaff8cbfb88bccc5b32e42, 'ACCEPTED', 'RESOLVED', 0x47b7654607698d2c88744fcb55b8cdc2, '2026-03-07 15:35:00', 'Status updated by admin triage review.'),
(0x4e1e488d0e6bff7fa66cdf1fdbf4c434, 0x49713ab425e4eaa790262d0c8513f5c3, 'TRIAGED', 'ACCEPTED', 0x47b7654607698d2c88744fcb55b8cdc2, '2026-03-07 15:35:00', 'Status updated by admin triage review.'),
(0x4efce1e9873a5f6d9c4b0f42c88e823a, 0x46355972d812c6b484b7022b8255598a, 'NEW', 'TRIAGED', 0x47b7654607698d2c88744fcb55b8cdc2, '2026-03-07 15:35:00', 'Status updated by admin triage review.'),
(0x4f87ccbbb1596669b1384601f2a3d013, 0x4930f115c181bc07907b8539ec20c88a, 'TRIAGED', 'ACCEPTED', 0x47b7654607698d2c88744fcb55b8cdc2, '2026-03-07 15:35:00', 'Status updated by admin triage review.');

-- --------------------------------------------------------

--
-- Table structure for table `researcher`
--

CREATE TABLE `researcher` (
  `researcher_id` binary(16) NOT NULL DEFAULT (uuid_to_bin(uuid(),1)),
  `user_id` binary(16) NOT NULL,
  `alias` varchar(100) DEFAULT NULL,
  `bio` text,
  `country` varchar(100) DEFAULT NULL,
  `profile_pic_url` varchar(255) DEFAULT NULL,
  `expertise_area` varchar(255) DEFAULT NULL,
  `reputation_area` varchar(255) DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

--
-- Dumping data for table `researcher`
--

INSERT INTO `researcher` (`researcher_id`, `user_id`, `alias`, `bio`, `country`, `profile_pic_url`, `expertise_area`, `reputation_area`) VALUES
(0x40ac2dc2fcae8e4e873eab63601b0cb0, 0x4cb1b00a9f8bfc648131b824eb380818, 'ghost_alice', 'Specialist in Web Security.', 'United States', NULL, 'Web Security, XSS, CSRF', NULL),
(0x4675a97d677d54749919510088e57151, 0x44ff52f64d1e30dda0499845cbc3c3e4, 'heap_spray', 'Specialist in Heap Spraying.', 'Canada', NULL, 'Heap Spraying, Browser Exploits', NULL),
(0x47df77478b52808bb03361e66ae871f1, 0x48e99ced844cff1089bd51e165d0c96d, 'null_ptr', 'Specialist in Memory Corruption.', 'United Kingdom', NULL, 'Memory Corruption, Heap Overflow', NULL),
(0x48ac64a80c7123e7ab38aac8878bb269, 0x43dd2f836fbc046d8d872327912858c2, 'byte_breaker', 'Specialist in Binary Exploitation.', 'Germany', NULL, 'Binary Exploitation, ROP Chains', NULL),
(0x4bb48295c401d1f09f688e18b06140ac, 0x4f85ef45539b5e1bbebd6e49ef5a0912, 'fuzzy_logic', 'Specialist in Fuzzing.', 'Netherlands', NULL, 'Fuzzing, AFL, Libfuzzer', NULL),
(0x4c0e04881dc50184ac73f1b4cea28039, 0x4a4dfa871f47c67d918633f354d7c95d, 'zero_day', 'Specialist in 0-day Research.', 'India', NULL, '0-day Research, Kernel Exploits', NULL),
(0x4d94a5824ca6be0090caffb4b701773d, 0x4b8c81e0c2b919fe95861dcb54718427, 'rev_shell', 'Specialist in Remote Code Execution.', 'Brazil', NULL, 'Remote Code Execution, Shells', NULL),
(0x4e28edcc5d9cf15cb1577984031dd23e, 0x4e441d0fcc7c3798a4917882636aa8ac, 'sql_ninja', 'Specialist in SQL Injection.', 'France', NULL, 'SQL Injection, NoSQL Injection', NULL),
(0x4ea8b3c7928da1ee99803102d2a7d878, 0x424ab2132ef8d2d7b5a1d96e2ee3e198, 'xss_king', 'Specialist in Cross-Site Scripting.', 'Australia', NULL, 'Cross-Site Scripting, DOM Attacks', NULL),
(0x4eccba9e6782e881ab3905f76db14d8c, 0x463c68daf4c2f92386f79fcdbe5bd78e, 'blind_sqli', 'Specialist in Blind SQLi.', 'Japan', NULL, 'Blind SQLi, Time-Based Attacks', NULL);

-- --------------------------------------------------------

--
-- Table structure for table `review`
--

CREATE TABLE `review` (
  `review_id` binary(16) NOT NULL DEFAULT (uuid_to_bin(uuid(),1)),
  `report_id` binary(16) NOT NULL,
  `reviewer_user_id` binary(16) NOT NULL,
  `rating` int DEFAULT NULL,
  `comment` text,
  `created_at` datetime DEFAULT CURRENT_TIMESTAMP
) ;

--
-- Dumping data for table `review`
--

INSERT INTO `review` (`review_id`, `report_id`, `reviewer_user_id`, `rating`, `comment`, `created_at`) VALUES
(0x406577e02990dd7fb13ec01655ebf3b7, 0x4cc4e13bfbcaff8cbfb88bccc5b32e42, 0x4cf7cde91b8dff9a92ec04f7b6743760, 1, 'Quality review 6: report was adequate and well documented.', '2026-03-07 15:35:00'),
(0x40a739c98ea75ce1b016bf86c8c15354, 0x4a1b2887ff308cf7b5cd7c52b42e2a5b, 0x4418efd7bbd94a818157de857e1f4081, 4, 'Quality review 9: report was excellent and well documented.', '2026-03-07 15:35:00'),
(0x421fb2ca7b8b113e9f47c26fa2b947e8, 0x4f809ea0b777c3e2bd2d6c14a455902b, 0x4d565422f56db2ffb474dc59db4015bc, 5, 'Quality review 10: report was adequate and well documented.', '2026-03-07 15:35:00'),
(0x429ad8f011018c0eb3b4ceaf1a5c315e, 0x4dd674e10494edc4a2a80e87dd8b7de7, 0x42928dd65cbf28d1a94915df8b6c0784, 5, 'Quality review 5: report was excellent and well documented.', '2026-03-07 15:35:00'),
(0x44f716c009f080ee8a73916eb34ec495, 0x42f10068a01bf07d8794cf8ffb2b0232, 0x449fcbbdec128d4aaf95a22faaac7141, 2, 'Quality review 2: report was adequate and well documented.', '2026-03-07 15:35:00'),
(0x46fb737e43164c20891b559d7c87741d, 0x4c63b2f9b62fb543a6b017d0347d955d, 0x4d1bfaeee7f43abfa2f4d41297dcf6ed, 2, 'Quality review 7: report was excellent and well documented.', '2026-03-07 15:35:00'),
(0x49c2072480b49f9188e7e33d562e2b55, 0x4be06b4b8ddbcb769cd587b4f8c9b77a, 0x4debffbbaabcb0bca6c476712a16c18e, 4, 'Quality review 4: report was adequate and well documented.', '2026-03-07 15:35:00'),
(0x49d5de71741644a999d497a3de56f3bc, 0x49713ab425e4eaa790262d0c8513f5c3, 0x4ceb747dd7887242b3ffcf055ffcd129, 3, 'Quality review 3: report was excellent and well documented.', '2026-03-07 15:35:00'),
(0x4cc55f94d644d28ca63d63349b88dbc3, 0x46355972d812c6b484b7022b8255598a, 0x44acfeda3eebbc33b2957567f6e397f7, 1, 'Quality review 1: report was excellent and well documented.', '2026-03-07 15:35:00'),
(0x4ee9b5efaabf5bb8b19fcdc2850cb06a, 0x4930f115c181bc07907b8539ec20c88a, 0x4d7cc22f3a17fd669301ff8f126184de, 3, 'Quality review 8: report was adequate and well documented.', '2026-03-07 15:35:00');

-- --------------------------------------------------------

--
-- Table structure for table `role`
--

CREATE TABLE `role` (
  `role_id` binary(16) NOT NULL DEFAULT (uuid_to_bin(uuid(),1)),
  `name` varchar(50) NOT NULL,
  `description` text
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

--
-- Dumping data for table `role`
--

INSERT INTO `role` (`role_id`, `name`, `description`) VALUES
(0x41ace58b6a35a2f787ede98a8eae18ad, 'Organization', 'Manages bug-bounty programs'),
(0x423925c6b515e02f8faa243385fbf1e7, 'Admin', 'Full platform access'),
(0x4d0effc0179bbdcabd08f77fe8d7b6de, 'Researcher', 'Submits vulnerability reports');

-- --------------------------------------------------------

--
-- Table structure for table `role_permission`
--

CREATE TABLE `role_permission` (
  `role_id` binary(16) NOT NULL,
  `permission_id` binary(16) NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

--
-- Dumping data for table `role_permission`
--

INSERT INTO `role_permission` (`role_id`, `permission_id`) VALUES
(0x423925c6b515e02f8faa243385fbf1e7, 0x4037ac6f53b4d93eae327e61714d532c),
(0x423925c6b515e02f8faa243385fbf1e7, 0x41f6419b08af994a980f1335e0583cd6),
(0x423925c6b515e02f8faa243385fbf1e7, 0x467994c8ee39874ebda9a56806fb874d),
(0x41ace58b6a35a2f787ede98a8eae18ad, 0x476f18755415d9288f2c2cd14ad5d72f),
(0x423925c6b515e02f8faa243385fbf1e7, 0x476f18755415d9288f2c2cd14ad5d72f),
(0x4d0effc0179bbdcabd08f77fe8d7b6de, 0x476f18755415d9288f2c2cd14ad5d72f),
(0x423925c6b515e02f8faa243385fbf1e7, 0x4869b17b611811e68570a601ac03b7d4),
(0x423925c6b515e02f8faa243385fbf1e7, 0x4894a610dd7f4ff9b6cfa901e9bdf0f1),
(0x4d0effc0179bbdcabd08f77fe8d7b6de, 0x4894a610dd7f4ff9b6cfa901e9bdf0f1),
(0x423925c6b515e02f8faa243385fbf1e7, 0x48e93a6dd8b3a2068b9e076d45d829c5),
(0x4d0effc0179bbdcabd08f77fe8d7b6de, 0x48e93a6dd8b3a2068b9e076d45d829c5),
(0x423925c6b515e02f8faa243385fbf1e7, 0x49b594379848ced5b792a00760b734c7),
(0x423925c6b515e02f8faa243385fbf1e7, 0x4b4d899c8fb9c68abfa574450e4450d0),
(0x41ace58b6a35a2f787ede98a8eae18ad, 0x4bd96013a593be49b2cf2c935c2fe752),
(0x423925c6b515e02f8faa243385fbf1e7, 0x4bd96013a593be49b2cf2c935c2fe752),
(0x41ace58b6a35a2f787ede98a8eae18ad, 0x4dde1e81505c03de9299bb75eeb78c35),
(0x423925c6b515e02f8faa243385fbf1e7, 0x4dde1e81505c03de9299bb75eeb78c35),
(0x41ace58b6a35a2f787ede98a8eae18ad, 0x4fcf4511178182898f4033ee7cb92fd6),
(0x423925c6b515e02f8faa243385fbf1e7, 0x4fcf4511178182898f4033ee7cb92fd6);

-- --------------------------------------------------------

--
-- Table structure for table `scope`
--

CREATE TABLE `scope` (
  `scope_id` binary(16) NOT NULL DEFAULT (uuid_to_bin(uuid(),1)),
  `program_id` binary(16) NOT NULL,
  `asset_identifier` varchar(255) NOT NULL,
  `instruction_notes` text,
  `is_in_scope` tinyint(1) DEFAULT '1'
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

--
-- Dumping data for table `scope`
--

INSERT INTO `scope` (`scope_id`, `program_id`, `asset_identifier`, `instruction_notes`, `is_in_scope`) VALUES
(0x4019df6715a7cc9ea281c5349996c64a, 0x460826b00f37a5e2ada1c821cd852086, 'auth.cypher.io', 'No DoS attacks. OWASP Top-10 in scope.', 1),
(0x410039fd6de8955eb158a355a562af4e, 0x420439d2d6ec5723b68f9506e4e5bc4c, 'api.defendx.com', 'No DoS attacks. OWASP Top-10 in scope.', 1),
(0x434e02390ef2c534a767c9e3664775bb, 0x4ec36e30b21e454b8118c5bdb206fe9f, 'admin.securecorp.io', 'No DoS attacks. OWASP Top-10 in scope.', 1),
(0x43b7f74c72a19503811b5e985c2613e7, 0x4ff6436c8195cb38bad65b1071c1133c, '*.netguard.io', 'No DoS attacks. OWASP Top-10 in scope.', 1),
(0x4474e8c4bbff8c68948860b988825596, 0x4d13aa6ba552867ca9766b811e511960, 'app.byteshield.io', 'No DoS attacks. OWASP Top-10 in scope.', 1),
(0x458c16f414bfcde8b466afa334784b98, 0x454c9f275a719801b0b8fc79db14121b, '*.acme.com', 'No DoS attacks. OWASP Top-10 in scope.', 1),
(0x492913a66960dbd2ba69ee7a29f7e98a, 0x40f2cfcafc383824bf1c2c47f52093ce, '192.168.1.0/24', 'No DoS attacks. OWASP Top-10 in scope.', 1),
(0x4ab5da4098ed5299959c9f0ed019cc4e, 0x4bab9e18a2ddfdf69d5556255c0cb3f0, 'api.acme.com/v1', 'No DoS attacks. OWASP Top-10 in scope.', 1),
(0x4c229d2dd19a1449b232113880bd7e4d, 0x45b12345bf81c8e9a67901838b09c5b3, 'mobile.datafort.app', 'No DoS attacks. OWASP Top-10 in scope.', 1),
(0x4d29f6efb6e190b390f361fb9e9ae003, 0x4cde46bb797b43a39581631a290c9481, 'cdn.trustlayer.net', 'No DoS attacks. OWASP Top-10 in scope.', 1);

-- --------------------------------------------------------

--
-- Table structure for table `similar_bug`
--

CREATE TABLE `similar_bug` (
  `triage_id` binary(16) NOT NULL,
  `similar_to_bug_id` binary(16) NOT NULL,
  `similarity_score` decimal(5,2) DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

--
-- Dumping data for table `similar_bug`
--

INSERT INTO `similar_bug` (`triage_id`, `similar_to_bug_id`, `similarity_score`) VALUES
(0x4331f62c1a99e75eaaa3488c906ea5fe, 0x4c915dd6da110f0ab5897c9c9565688a, 0.90),
(0x4331f62c1a99e75eaaa3488c906ea5fe, 0x4eeda3862833dac4800329aa7a727430, 0.95),
(0x451ddc863d67cb39944bf50b1a813a95, 0x4042ca1e95fd5648a46bfe11972f33cd, 0.65),
(0x458bb421ac619b9bb21d20ca41394f3e, 0x431252326168e0d189b9661facfb6aad, 0.55),
(0x48582a5cd59099678337aa5ed829192a, 0x409cc155c86fde5284d8639a1a0ccacb, 0.75),
(0x4961133a425eec3389e7bbd7e1459ccc, 0x45b330f0dc073e06ac7b7f593a8f7809, 0.50),
(0x4e7c294b60dedd369fd60393e67ea0d2, 0x42ec0365fdc39c73909a4305ce498aff, 0.60),
(0x4ea1050e92b440c2b1e525e52bcbceb9, 0x4dcf15dfe3d0dbc69f90b6f4f2490d36, 0.70),
(0x4ffe294c9ec99299b836bb1f04ec025d, 0x49fb19208c2a55bdabafecad57d67298, 0.85),
(0x4ffe294c9ec99299b836bb1f04ec025d, 0x4a5b23adf5d3b95eafd00db9590fd181, 0.80);

-- --------------------------------------------------------

--
-- Table structure for table `triage`
--

CREATE TABLE `triage` (
  `triage_id` binary(16) NOT NULL DEFAULT (uuid_to_bin(uuid(),1)),
  `bug_id` binary(16) NOT NULL,
  `ai_similarity` decimal(5,2) DEFAULT NULL,
  `ai_cvss` decimal(3,1) DEFAULT NULL,
  `created_at` datetime DEFAULT CURRENT_TIMESTAMP,
  `ai_severity` enum('NONE','LOW','MEDIUM','HIGH','CRITICAL') DEFAULT NULL,
  `triage_comment` text,
  `triage_decision` varchar(100) DEFAULT NULL,
  `ai_summary` text,
  `review_status` enum('PENDING','REVIEWED','ESCALATED') DEFAULT 'PENDING',
  `reviewed_at` datetime DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

--
-- Dumping data for table `triage`
--

INSERT INTO `triage` (`triage_id`, `bug_id`, `ai_similarity`, `ai_cvss`, `created_at`, `ai_severity`, `triage_comment`, `triage_decision`, `ai_summary`, `review_status`, `reviewed_at`) VALUES
(0x4331f62c1a99e75eaaa3488c906ea5fe, 0x49fb19208c2a55bdabafecad57d67298, 0.15, 7.5, '2026-03-07 15:35:00', 'HIGH', 'AI triage comment for bug 1.', 'CONFIRMED', 'AI-generated summary: Stored XSS in comment field.', 'REVIEWED', '2026-03-07 15:35:00'),
(0x451ddc863d67cb39944bf50b1a813a95, 0x409cc155c86fde5284d8639a1a0ccacb, 0.55, 9.9, '2026-03-07 15:35:00', 'CRITICAL', 'AI triage comment for bug 5.', 'CONFIRMED', 'AI-generated summary: RCE via template injection.', 'REVIEWED', '2026-03-07 15:35:00'),
(0x458bb421ac619b9bb21d20ca41394f3e, 0x4042ca1e95fd5648a46bfe11972f33cd, 0.75, 6.5, '2026-03-07 15:35:00', 'MEDIUM', 'AI triage comment for bug 7.', 'CONFIRMED', 'AI-generated summary: XXE in XML parser.', 'REVIEWED', '2026-03-07 15:35:00'),
(0x47ba3e848dfa14dea026dc1b14592b62, 0x431252326168e0d189b9661facfb6aad, 0.95, 5.8, '2026-03-07 15:35:00', 'MEDIUM', 'AI triage comment for bug 9.', 'CONFIRMED', 'AI-generated summary: Path traversal in file download.', 'PENDING', NULL),
(0x48582a5cd59099678337aa5ed829192a, 0x4c915dd6da110f0ab5897c9c9565688a, 0.35, 5.3, '2026-03-07 15:35:00', 'MEDIUM', 'AI triage comment for bug 3.', 'NEEDS_INFO', 'AI-generated summary: IDOR on user profile API.', 'PENDING', NULL),
(0x4961133a425eec3389e7bbd7e1459ccc, 0x42ec0365fdc39c73909a4305ce498aff, 0.85, 4.3, '2026-03-07 15:35:00', 'LOW', 'AI triage comment for bug 8.', 'REJECTED', 'AI-generated summary: Open redirect on login.', 'REVIEWED', '2026-03-07 15:35:00'),
(0x49dcfe6b150d67c0b548cebf78fc1d0f, 0x45b330f0dc073e06ac7b7f593a8f7809, 1.05, 9.1, '2026-03-07 15:35:00', 'CRITICAL', 'AI triage comment for bug 10.', 'CONFIRMED', 'AI-generated summary: Insecure deserialization in session.', 'REVIEWED', '2026-03-07 15:35:00'),
(0x4e7c294b60dedd369fd60393e67ea0d2, 0x4dcf15dfe3d0dbc69f90b6f4f2490d36, 0.65, 8.1, '2026-03-07 15:35:00', 'HIGH', 'AI triage comment for bug 6.', 'CONFIRMED', 'AI-generated summary: Auth bypass in admin panel.', 'REVIEWED', '2026-03-07 15:35:00'),
(0x4ea1050e92b440c2b1e525e52bcbceb9, 0x4a5b23adf5d3b95eafd00db9590fd181, 0.45, 7.2, '2026-03-07 15:35:00', 'HIGH', 'AI triage comment for bug 4.', 'CONFIRMED', 'AI-generated summary: SSRF via image upload.', 'REVIEWED', '2026-03-07 15:35:00'),
(0x4ffe294c9ec99299b836bb1f04ec025d, 0x4eeda3862833dac4800329aa7a727430, 0.25, 9.8, '2026-03-07 15:35:00', 'CRITICAL', 'AI triage comment for bug 2.', 'CONFIRMED', 'AI-generated summary: SQL Injection in search endpoint.', 'REVIEWED', '2026-03-07 15:35:00');

-- --------------------------------------------------------

--
-- Table structure for table `user`
--

CREATE TABLE `user` (
  `user_id` binary(16) NOT NULL DEFAULT (uuid_to_bin(uuid(),1)),
  `email` varchar(255) NOT NULL,
  `password_hash` varchar(255) NOT NULL,
  `full_name` varchar(255) NOT NULL,
  `username` varchar(100) NOT NULL,
  `phone_number` varchar(50) DEFAULT NULL,
  `mfa_enabled` tinyint(1) DEFAULT '0',
  `notification_preference` enum('EMAIL','SMS','NONE') DEFAULT 'EMAIL',
  `is_active` tinyint(1) DEFAULT '1',
  `is_verified` tinyint(1) DEFAULT '0',
  `abuse_score` int DEFAULT '0',
  `created_at` datetime DEFAULT CURRENT_TIMESTAMP,
  `updated_at` datetime DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  `last_login` datetime DEFAULT NULL,
  `deleted_at` datetime DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

--
-- Dumping data for table `user`
--

INSERT INTO `user` (`user_id`, `email`, `password_hash`, `full_name`, `username`, `phone_number`, `mfa_enabled`, `notification_preference`, `is_active`, `is_verified`, `abuse_score`, `created_at`, `updated_at`, `last_login`, `deleted_at`) VALUES
(0x424ab2132ef8d2d7b5a1d96e2ee3e198, 'researcher6@buglab.io', '$2b$12$devFakeHashForSeedingXXXXXXXXXXXXXXXXXXXXXXXX', 'Researcher User 6', 'researcher6', '+1-555-1006', 0, 'EMAIL', 1, 1, 0, '2026-03-07 15:34:59', '2026-03-07 15:34:59', NULL, NULL),
(0x42928dd65cbf28d1a94915df8b6c0784, 'orgowner5@corp.io', '$2b$12$devFakeHashForSeedingXXXXXXXXXXXXXXXXXXXXXXXX', 'Org Owner 5', 'orgowner5', '+1-555-2005', 0, 'EMAIL', 1, 1, 0, '2026-03-07 15:34:59', '2026-03-07 15:34:59', NULL, NULL),
(0x43dd2f836fbc046d8d872327912858c2, 'researcher2@buglab.io', '$2b$12$devFakeHashForSeedingXXXXXXXXXXXXXXXXXXXXXXXX', 'Researcher User 2', 'researcher2', '+1-555-1002', 0, 'EMAIL', 1, 1, 0, '2026-03-07 15:34:59', '2026-03-07 15:34:59', NULL, NULL),
(0x4418efd7bbd94a818157de857e1f4081, 'orgowner9@corp.io', '$2b$12$devFakeHashForSeedingXXXXXXXXXXXXXXXXXXXXXXXX', 'Org Owner 9', 'orgowner9', '+1-555-2009', 0, 'EMAIL', 1, 1, 0, '2026-03-07 15:34:59', '2026-03-07 15:34:59', NULL, NULL),
(0x449fcbbdec128d4aaf95a22faaac7141, 'orgowner2@corp.io', '$2b$12$devFakeHashForSeedingXXXXXXXXXXXXXXXXXXXXXXXX', 'Org Owner 2', 'orgowner2', '+1-555-2002', 0, 'EMAIL', 1, 1, 0, '2026-03-07 15:34:59', '2026-03-07 15:34:59', NULL, NULL),
(0x44acfeda3eebbc33b2957567f6e397f7, 'orgowner1@corp.io', '$2b$12$devFakeHashForSeedingXXXXXXXXXXXXXXXXXXXXXXXX', 'Org Owner 1', 'orgowner1', '+1-555-2001', 0, 'EMAIL', 1, 1, 0, '2026-03-07 15:34:59', '2026-03-07 15:34:59', NULL, NULL),
(0x44ff52f64d1e30dda0499845cbc3c3e4, 'researcher5@buglab.io', '$2b$12$devFakeHashForSeedingXXXXXXXXXXXXXXXXXXXXXXXX', 'Researcher User 5', 'researcher5', '+1-555-1005', 0, 'EMAIL', 1, 1, 0, '2026-03-07 15:34:59', '2026-03-07 15:34:59', NULL, NULL),
(0x463c68daf4c2f92386f79fcdbe5bd78e, 'researcher10@buglab.io', '$2b$12$devFakeHashForSeedingXXXXXXXXXXXXXXXXXXXXXXXX', 'Researcher User 10', 'researcher10', '+1-555-1010', 0, 'EMAIL', 1, 1, 0, '2026-03-07 15:34:59', '2026-03-07 15:34:59', NULL, NULL),
(0x47b7654607698d2c88744fcb55b8cdc2, 'admin@cypher.io', '$2b$12$devFakeHashForSeedingXXXXXXXXXXXXXXXXXXXXXXXX', 'Cypher Admin', 'cypher_admin', '+1-555-0000', 0, 'EMAIL', 1, 1, 0, '2026-03-07 15:34:59', '2026-03-07 15:34:59', NULL, NULL),
(0x48e99ced844cff1089bd51e165d0c96d, 'researcher4@buglab.io', '$2b$12$devFakeHashForSeedingXXXXXXXXXXXXXXXXXXXXXXXX', 'Researcher User 4', 'researcher4', '+1-555-1004', 0, 'EMAIL', 1, 1, 0, '2026-03-07 15:34:59', '2026-03-07 15:34:59', NULL, NULL),
(0x4a4dfa871f47c67d918633f354d7c95d, 'researcher3@buglab.io', '$2b$12$devFakeHashForSeedingXXXXXXXXXXXXXXXXXXXXXXXX', 'Researcher User 3', 'researcher3', '+1-555-1003', 0, 'EMAIL', 1, 1, 0, '2026-03-07 15:34:59', '2026-03-07 15:34:59', NULL, NULL),
(0x4b8c81e0c2b919fe95861dcb54718427, 'researcher8@buglab.io', '$2b$12$devFakeHashForSeedingXXXXXXXXXXXXXXXXXXXXXXXX', 'Researcher User 8', 'researcher8', '+1-555-1008', 0, 'EMAIL', 1, 1, 0, '2026-03-07 15:34:59', '2026-03-07 15:34:59', NULL, NULL),
(0x4cb1b00a9f8bfc648131b824eb380818, 'researcher1@buglab.io', '$2b$12$devFakeHashForSeedingXXXXXXXXXXXXXXXXXXXXXXXX', 'Researcher User 1', 'researcher1', '+1-555-1001', 0, 'EMAIL', 1, 1, 0, '2026-03-07 15:34:59', '2026-03-07 15:34:59', NULL, NULL),
(0x4ceb747dd7887242b3ffcf055ffcd129, 'orgowner3@corp.io', '$2b$12$devFakeHashForSeedingXXXXXXXXXXXXXXXXXXXXXXXX', 'Org Owner 3', 'orgowner3', '+1-555-2003', 0, 'EMAIL', 1, 1, 0, '2026-03-07 15:34:59', '2026-03-07 15:34:59', NULL, NULL),
(0x4cf7cde91b8dff9a92ec04f7b6743760, 'orgowner6@corp.io', '$2b$12$devFakeHashForSeedingXXXXXXXXXXXXXXXXXXXXXXXX', 'Org Owner 6', 'orgowner6', '+1-555-2006', 0, 'EMAIL', 1, 1, 0, '2026-03-07 15:34:59', '2026-03-07 15:34:59', NULL, NULL),
(0x4d1bfaeee7f43abfa2f4d41297dcf6ed, 'orgowner7@corp.io', '$2b$12$devFakeHashForSeedingXXXXXXXXXXXXXXXXXXXXXXXX', 'Org Owner 7', 'orgowner7', '+1-555-2007', 0, 'EMAIL', 1, 1, 0, '2026-03-07 15:34:59', '2026-03-07 15:34:59', NULL, NULL),
(0x4d565422f56db2ffb474dc59db4015bc, 'orgowner10@corp.io', '$2b$12$devFakeHashForSeedingXXXXXXXXXXXXXXXXXXXXXXXX', 'Org Owner 10', 'orgowner10', '+1-555-2010', 0, 'EMAIL', 1, 1, 0, '2026-03-07 15:34:59', '2026-03-07 15:34:59', NULL, NULL),
(0x4d7cc22f3a17fd669301ff8f126184de, 'orgowner8@corp.io', '$2b$12$devFakeHashForSeedingXXXXXXXXXXXXXXXXXXXXXXXX', 'Org Owner 8', 'orgowner8', '+1-555-2008', 0, 'EMAIL', 1, 1, 0, '2026-03-07 15:34:59', '2026-03-07 15:34:59', NULL, NULL),
(0x4debffbbaabcb0bca6c476712a16c18e, 'orgowner4@corp.io', '$2b$12$devFakeHashForSeedingXXXXXXXXXXXXXXXXXXXXXXXX', 'Org Owner 4', 'orgowner4', '+1-555-2004', 0, 'EMAIL', 1, 1, 0, '2026-03-07 15:34:59', '2026-03-07 15:34:59', NULL, NULL),
(0x4e441d0fcc7c3798a4917882636aa8ac, 'researcher7@buglab.io', '$2b$12$devFakeHashForSeedingXXXXXXXXXXXXXXXXXXXXXXXX', 'Researcher User 7', 'researcher7', '+1-555-1007', 0, 'EMAIL', 1, 1, 0, '2026-03-07 15:34:59', '2026-03-07 15:34:59', NULL, NULL),
(0x4f85ef45539b5e1bbebd6e49ef5a0912, 'researcher9@buglab.io', '$2b$12$devFakeHashForSeedingXXXXXXXXXXXXXXXXXXXXXXXX', 'Researcher User 9', 'researcher9', '+1-555-1009', 0, 'EMAIL', 1, 1, 0, '2026-03-07 15:34:59', '2026-03-07 15:34:59', NULL, NULL);

-- --------------------------------------------------------

--
-- Table structure for table `user_role`
--

CREATE TABLE `user_role` (
  `user_id` binary(16) NOT NULL,
  `role_id` binary(16) NOT NULL,
  `assigned_at` datetime DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

--
-- Dumping data for table `user_role`
--

INSERT INTO `user_role` (`user_id`, `role_id`, `assigned_at`) VALUES
(0x424ab2132ef8d2d7b5a1d96e2ee3e198, 0x4d0effc0179bbdcabd08f77fe8d7b6de, '2026-03-07 15:34:59'),
(0x42928dd65cbf28d1a94915df8b6c0784, 0x41ace58b6a35a2f787ede98a8eae18ad, '2026-03-07 15:34:59'),
(0x43dd2f836fbc046d8d872327912858c2, 0x4d0effc0179bbdcabd08f77fe8d7b6de, '2026-03-07 15:34:59'),
(0x4418efd7bbd94a818157de857e1f4081, 0x41ace58b6a35a2f787ede98a8eae18ad, '2026-03-07 15:34:59'),
(0x449fcbbdec128d4aaf95a22faaac7141, 0x41ace58b6a35a2f787ede98a8eae18ad, '2026-03-07 15:34:59'),
(0x44acfeda3eebbc33b2957567f6e397f7, 0x41ace58b6a35a2f787ede98a8eae18ad, '2026-03-07 15:34:59'),
(0x44ff52f64d1e30dda0499845cbc3c3e4, 0x4d0effc0179bbdcabd08f77fe8d7b6de, '2026-03-07 15:34:59'),
(0x463c68daf4c2f92386f79fcdbe5bd78e, 0x4d0effc0179bbdcabd08f77fe8d7b6de, '2026-03-07 15:34:59'),
(0x47b7654607698d2c88744fcb55b8cdc2, 0x423925c6b515e02f8faa243385fbf1e7, '2026-03-07 15:34:59'),
(0x48e99ced844cff1089bd51e165d0c96d, 0x4d0effc0179bbdcabd08f77fe8d7b6de, '2026-03-07 15:34:59'),
(0x4a4dfa871f47c67d918633f354d7c95d, 0x4d0effc0179bbdcabd08f77fe8d7b6de, '2026-03-07 15:34:59'),
(0x4b8c81e0c2b919fe95861dcb54718427, 0x4d0effc0179bbdcabd08f77fe8d7b6de, '2026-03-07 15:34:59'),
(0x4cb1b00a9f8bfc648131b824eb380818, 0x4d0effc0179bbdcabd08f77fe8d7b6de, '2026-03-07 15:34:59'),
(0x4ceb747dd7887242b3ffcf055ffcd129, 0x41ace58b6a35a2f787ede98a8eae18ad, '2026-03-07 15:34:59'),
(0x4cf7cde91b8dff9a92ec04f7b6743760, 0x41ace58b6a35a2f787ede98a8eae18ad, '2026-03-07 15:34:59'),
(0x4d1bfaeee7f43abfa2f4d41297dcf6ed, 0x41ace58b6a35a2f787ede98a8eae18ad, '2026-03-07 15:34:59'),
(0x4d565422f56db2ffb474dc59db4015bc, 0x41ace58b6a35a2f787ede98a8eae18ad, '2026-03-07 15:34:59'),
(0x4d7cc22f3a17fd669301ff8f126184de, 0x41ace58b6a35a2f787ede98a8eae18ad, '2026-03-07 15:34:59'),
(0x4debffbbaabcb0bca6c476712a16c18e, 0x41ace58b6a35a2f787ede98a8eae18ad, '2026-03-07 15:34:59'),
(0x4e441d0fcc7c3798a4917882636aa8ac, 0x4d0effc0179bbdcabd08f77fe8d7b6de, '2026-03-07 15:34:59'),
(0x4f85ef45539b5e1bbebd6e49ef5a0912, 0x4d0effc0179bbdcabd08f77fe8d7b6de, '2026-03-07 15:34:59');

-- --------------------------------------------------------

--
-- Table structure for table `verification_document`
--

CREATE TABLE `verification_document` (
  `document_id` binary(16) NOT NULL DEFAULT (uuid_to_bin(uuid(),1)),
  `user_id` binary(16) NOT NULL,
  `file_path` varchar(255) NOT NULL,
  `submitted_at` datetime DEFAULT CURRENT_TIMESTAMP,
  `verified_at` datetime DEFAULT NULL,
  `verified_by_user_id` binary(16) DEFAULT NULL,
  `document_type` varchar(100) DEFAULT NULL,
  `verification_status` enum('PENDING','APPROVED','REJECTED') DEFAULT 'PENDING'
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

--
-- Dumping data for table `verification_document`
--

INSERT INTO `verification_document` (`document_id`, `user_id`, `file_path`, `submitted_at`, `verified_at`, `verified_by_user_id`, `document_type`, `verification_status`) VALUES
(0x40e4decab487bbb69fd67918bd8b00d4, 0x43dd2f836fbc046d8d872327912858c2, '/docs/user_2/national_id.pdf', '2026-03-07 15:35:00', '2026-03-07 15:35:00', 0x47b7654607698d2c88744fcb55b8cdc2, 'national_id', 'APPROVED'),
(0x444090fd30eceb4abf52945c46203a81, 0x4a4dfa871f47c67d918633f354d7c95d, '/docs/user_3/drivers_license.pdf', '2026-03-07 15:35:00', '2026-03-07 15:35:00', 0x47b7654607698d2c88744fcb55b8cdc2, 'drivers_license', 'APPROVED'),
(0x449b24a1933ee782a4ed8ae642a1ecd6, 0x4f85ef45539b5e1bbebd6e49ef5a0912, '/docs/user_9/utility_bill.pdf', '2026-03-07 15:35:00', '2026-03-07 15:35:00', 0x47b7654607698d2c88744fcb55b8cdc2, 'utility_bill', 'APPROVED'),
(0x46b552599bce664ba7fe93fe01998fdc, 0x48e99ced844cff1089bd51e165d0c96d, '/docs/user_4/utility_bill.pdf', '2026-03-07 15:35:00', '2026-03-07 15:35:00', 0x47b7654607698d2c88744fcb55b8cdc2, 'utility_bill', 'APPROVED'),
(0x474e2dbe9b21d2709a629a09cab61efc, 0x4b8c81e0c2b919fe95861dcb54718427, '/docs/user_8/drivers_license.pdf', '2026-03-07 15:35:00', '2026-03-07 15:35:00', 0x47b7654607698d2c88744fcb55b8cdc2, 'drivers_license', 'APPROVED'),
(0x47ede76f747fd340aa64bbf225a21e5b, 0x4cb1b00a9f8bfc648131b824eb380818, '/docs/user_1/passport.pdf', '2026-03-07 15:35:00', '2026-03-07 15:35:00', 0x47b7654607698d2c88744fcb55b8cdc2, 'passport', 'APPROVED'),
(0x495fa60808ac8f9b8433095b3d79a355, 0x424ab2132ef8d2d7b5a1d96e2ee3e198, '/docs/user_6/passport.pdf', '2026-03-07 15:35:00', '2026-03-07 15:35:00', 0x47b7654607698d2c88744fcb55b8cdc2, 'passport', 'APPROVED'),
(0x49c3b85e8be140228ce68b93bf26a903, 0x463c68daf4c2f92386f79fcdbe5bd78e, '/docs/user_10/bank_statement.pdf', '2026-03-07 15:35:00', '2026-03-07 15:35:00', 0x47b7654607698d2c88744fcb55b8cdc2, 'bank_statement', 'APPROVED'),
(0x4bf69720b419412eaaecc57da60f707a, 0x44ff52f64d1e30dda0499845cbc3c3e4, '/docs/user_5/bank_statement.pdf', '2026-03-07 15:35:00', '2026-03-07 15:35:00', 0x47b7654607698d2c88744fcb55b8cdc2, 'bank_statement', 'APPROVED'),
(0x4ccce653aa0e00308063dc06013640de, 0x4e441d0fcc7c3798a4917882636aa8ac, '/docs/user_7/national_id.pdf', '2026-03-07 15:35:00', '2026-03-07 15:35:00', 0x47b7654607698d2c88744fcb55b8cdc2, 'national_id', 'APPROVED');

-- --------------------------------------------------------

--
-- Table structure for table `vulnerability_report`
--

CREATE TABLE `vulnerability_report` (
  `report_id` binary(16) NOT NULL DEFAULT (uuid_to_bin(uuid(),1)),
  `researcher_id` binary(16) NOT NULL,
  `program_id` binary(16) NOT NULL,
  `title` varchar(255) NOT NULL,
  `overview` text,
  `account_details` varbinary(1024) DEFAULT NULL,
  `created_at` datetime DEFAULT CURRENT_TIMESTAMP,
  `submitted_at` datetime DEFAULT NULL,
  `updated_at` datetime DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  `deleted_at` datetime DEFAULT NULL,
  `status` enum('NEW','TRIAGED','ACCEPTED','REJECTED','DUPLICATE','RESOLVED') DEFAULT 'NEW'
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

--
-- Dumping data for table `vulnerability_report`
--

INSERT INTO `vulnerability_report` (`report_id`, `researcher_id`, `program_id`, `title`, `overview`, `account_details`, `created_at`, `submitted_at`, `updated_at`, `deleted_at`, `status`) VALUES
(0x42f10068a01bf07d8794cf8ffb2b0232, 0x48ac64a80c7123e7ab38aac8878bb269, 0x4bab9e18a2ddfdf69d5556255c0cb3f0, 'SQL Injection in search endpoint', 'Detailed description of SQL Injection in search endpoint.', NULL, '2026-03-07 15:35:00', '2026-03-07 15:35:00', '2026-03-07 15:35:00', NULL, 'TRIAGED'),
(0x46355972d812c6b484b7022b8255598a, 0x40ac2dc2fcae8e4e873eab63601b0cb0, 0x454c9f275a719801b0b8fc79db14121b, 'Stored XSS in comment field', 'Detailed description of Stored XSS in comment field.', NULL, '2026-03-07 15:35:00', '2026-03-07 15:35:00', '2026-03-07 15:35:00', NULL, 'ACCEPTED'),
(0x4930f115c181bc07907b8539ec20c88a, 0x4d94a5824ca6be0090caffb4b701773d, 0x4ec36e30b21e454b8118c5bdb206fe9f, 'Open redirect on login', 'Detailed description of Open redirect on login.', NULL, '2026-03-07 15:35:00', '2026-03-07 15:35:00', '2026-03-07 15:35:00', NULL, 'NEW'),
(0x49713ab425e4eaa790262d0c8513f5c3, 0x4c0e04881dc50184ac73f1b4cea28039, 0x4d13aa6ba552867ca9766b811e511960, 'IDOR on user profile API', 'Detailed description of IDOR on user profile API.', NULL, '2026-03-07 15:35:00', '2026-03-07 15:35:00', '2026-03-07 15:35:00', NULL, 'NEW'),
(0x4a1b2887ff308cf7b5cd7c52b42e2a5b, 0x4bb48295c401d1f09f688e18b06140ac, 0x4cde46bb797b43a39581631a290c9481, 'Path traversal in file download', 'Detailed description of Path traversal in file download.', NULL, '2026-03-07 15:35:00', '2026-03-07 15:35:00', '2026-03-07 15:35:00', NULL, 'TRIAGED'),
(0x4be06b4b8ddbcb769cd587b4f8c9b77a, 0x47df77478b52808bb03361e66ae871f1, 0x40f2cfcafc383824bf1c2c47f52093ce, 'SSRF via image upload', 'Detailed description of SSRF via image upload.', NULL, '2026-03-07 15:35:00', '2026-03-07 15:35:00', '2026-03-07 15:35:00', NULL, 'ACCEPTED'),
(0x4c63b2f9b62fb543a6b017d0347d955d, 0x4e28edcc5d9cf15cb1577984031dd23e, 0x45b12345bf81c8e9a67901838b09c5b3, 'XXE in XML parser', 'Detailed description of XXE in XML parser.', NULL, '2026-03-07 15:35:00', '2026-03-07 15:35:00', '2026-03-07 15:35:00', NULL, 'ACCEPTED'),
(0x4cc4e13bfbcaff8cbfb88bccc5b32e42, 0x4ea8b3c7928da1ee99803102d2a7d878, 0x4ff6436c8195cb38bad65b1071c1133c, 'Auth bypass in admin panel', 'Detailed description of Auth bypass in admin panel.', NULL, '2026-03-07 15:35:00', '2026-03-07 15:35:00', '2026-03-07 15:35:00', NULL, 'RESOLVED'),
(0x4dd674e10494edc4a2a80e87dd8b7de7, 0x4675a97d677d54749919510088e57151, 0x460826b00f37a5e2ada1c821cd852086, 'RCE via template injection', 'Detailed description of RCE via template injection.', NULL, '2026-03-07 15:35:00', '2026-03-07 15:35:00', '2026-03-07 15:35:00', NULL, 'TRIAGED'),
(0x4f809ea0b777c3e2bd2d6c14a455902b, 0x4eccba9e6782e881ab3905f76db14d8c, 0x420439d2d6ec5723b68f9506e4e5bc4c, 'Insecure deserialization in session', 'Detailed description of Insecure deserialization in session.', NULL, '2026-03-07 15:35:00', '2026-03-07 15:35:00', '2026-03-07 15:35:00', NULL, 'ACCEPTED');

-- --------------------------------------------------------

--
-- Table structure for table `wallet`
--

CREATE TABLE `wallet` (
  `wallet_id` binary(16) NOT NULL DEFAULT (uuid_to_bin(uuid(),1)),
  `user_id` binary(16) DEFAULT NULL,
  `organization_id` binary(16) DEFAULT NULL,
  `currency_code` varchar(3) DEFAULT 'USD',
  `created_at` datetime DEFAULT CURRENT_TIMESTAMP,
  `updated_at` datetime DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  `deleted_at` datetime DEFAULT NULL
) ;

--
-- Dumping data for table `wallet`
--

INSERT INTO `wallet` (`wallet_id`, `user_id`, `organization_id`, `currency_code`, `created_at`, `updated_at`, `deleted_at`) VALUES
(0x4068d2a6e99160a3a3794282b245aa6b, NULL, 0x4446bd50885c3c04861c490715c87f29, 'USD', '2026-03-07 15:35:00', '2026-03-07 15:35:00', NULL),
(0x4073dbd360d81acfbb450d60bb5ea563, 0x4debffbbaabcb0bca6c476712a16c18e, NULL, 'USD', '2026-03-07 15:35:00', '2026-03-07 15:35:00', NULL),
(0x410224db1c204ec6a2532fc9e237d5be, 0x48e99ced844cff1089bd51e165d0c96d, NULL, 'USD', '2026-03-07 15:35:00', '2026-03-07 15:35:00', NULL),
(0x4237e333807d0b7ea43e0691a3ab34c7, NULL, 0x4f611342690d55eebff60c85ad45e501, 'USD', '2026-03-07 15:35:00', '2026-03-07 15:35:00', NULL),
(0x42c958cb323a2a508f510bc9e1a6706b, 0x449fcbbdec128d4aaf95a22faaac7141, NULL, 'USD', '2026-03-07 15:35:00', '2026-03-07 15:35:00', NULL),
(0x42d7e2cb36d079b3b7b47f201a055d5b, 0x4418efd7bbd94a818157de857e1f4081, NULL, 'USD', '2026-03-07 15:35:00', '2026-03-07 15:35:00', NULL),
(0x42f5451a5db726e2b77b5c00057d19de, 0x4cb1b00a9f8bfc648131b824eb380818, NULL, 'USD', '2026-03-07 15:34:59', '2026-03-07 15:34:59', NULL),
(0x43222140952105a4871ada066348da29, 0x4e441d0fcc7c3798a4917882636aa8ac, NULL, 'USD', '2026-03-07 15:35:00', '2026-03-07 15:35:00', NULL),
(0x4340f6d51fd3a6849ace9b285a7034a2, 0x43dd2f836fbc046d8d872327912858c2, NULL, 'USD', '2026-03-07 15:35:00', '2026-03-07 15:35:00', NULL),
(0x435f775e9d2f93ad936c953335dc4a16, 0x4b8c81e0c2b919fe95861dcb54718427, NULL, 'USD', '2026-03-07 15:35:00', '2026-03-07 15:35:00', NULL),
(0x43fcb5612f561a69ad0838ee527505b7, 0x4d7cc22f3a17fd669301ff8f126184de, NULL, 'USD', '2026-03-07 15:35:00', '2026-03-07 15:35:00', NULL),
(0x444a1d68fb0756fa83f24bcf2c36890c, 0x4d1bfaeee7f43abfa2f4d41297dcf6ed, NULL, 'USD', '2026-03-07 15:35:00', '2026-03-07 15:35:00', NULL),
(0x44a66213cf9e78c898228c6d1b90fe69, NULL, 0x45d3152538d45cedbe427ab3aabca277, 'USD', '2026-03-07 15:35:00', '2026-03-07 15:35:00', NULL),
(0x460b21f0e7ba33fc8bcabb0ca63467f7, 0x44ff52f64d1e30dda0499845cbc3c3e4, NULL, 'USD', '2026-03-07 15:35:00', '2026-03-07 15:35:00', NULL),
(0x47f23b980e51b94c9bdbb82050393586, 0x463c68daf4c2f92386f79fcdbe5bd78e, NULL, 'USD', '2026-03-07 15:35:00', '2026-03-07 15:35:00', NULL),
(0x4860b598676a3825864533fa3d970f7b, NULL, 0x48ba149cb687e8ea97949a250c190694, 'USD', '2026-03-07 15:35:00', '2026-03-07 15:35:00', NULL),
(0x48ab7ff573551b2d86dead7a051b3489, 0x44acfeda3eebbc33b2957567f6e397f7, NULL, 'USD', '2026-03-07 15:35:00', '2026-03-07 15:35:00', NULL),
(0x4901e75cdcba87488fdbe10abba28c88, 0x424ab2132ef8d2d7b5a1d96e2ee3e198, NULL, 'USD', '2026-03-07 15:35:00', '2026-03-07 15:35:00', NULL),
(0x495132cc748267b9aac417471675d9bd, NULL, 0x4855f3f82a5b0836b5f6e25b89b2313d, 'USD', '2026-03-07 15:35:00', '2026-03-07 15:35:00', NULL),
(0x498f3887f77cc7ce9424f934429e7230, 0x4d565422f56db2ffb474dc59db4015bc, NULL, 'USD', '2026-03-07 15:35:00', '2026-03-07 15:35:00', NULL),
(0x49946b061c3665afbd6e996d8b472628, NULL, 0x46b92a74ed2d47e299d03e1f2e98f375, 'USD', '2026-03-07 15:35:00', '2026-03-07 15:35:00', NULL),
(0x4ae28f2a53292c73a2181a6a487a3779, 0x4f85ef45539b5e1bbebd6e49ef5a0912, NULL, 'USD', '2026-03-07 15:35:00', '2026-03-07 15:35:00', NULL),
(0x4af52fe05325607f94f2fa4ed1fd244a, NULL, 0x4042c045845975eea171bee056b93a9b, 'USD', '2026-03-07 15:35:00', '2026-03-07 15:35:00', NULL),
(0x4bc3d7fc4540f8858fb1ab36b85115ba, 0x4ceb747dd7887242b3ffcf055ffcd129, NULL, 'USD', '2026-03-07 15:35:00', '2026-03-07 15:35:00', NULL),
(0x4c2182e2111d496885789c784168162f, 0x47b7654607698d2c88744fcb55b8cdc2, NULL, 'USD', '2026-03-07 15:34:59', '2026-03-07 15:34:59', NULL),
(0x4c242c0f7fa31c0081f01e8bc20d86e3, 0x4cf7cde91b8dff9a92ec04f7b6743760, NULL, 'USD', '2026-03-07 15:35:00', '2026-03-07 15:35:00', NULL),
(0x4c5abb0f75811de99c8ca45b08053a8b, 0x42928dd65cbf28d1a94915df8b6c0784, NULL, 'USD', '2026-03-07 15:35:00', '2026-03-07 15:35:00', NULL),
(0x4c8fbc9c24c312e8a75998a6481ce77b, NULL, 0x4c1c8c9af08ff4ab93e2f9ae3083e0d2, 'USD', '2026-03-07 15:35:00', '2026-03-07 15:35:00', NULL),
(0x4ca175c806d3d90c83e60c0ce34cb4f6, NULL, 0x4e903bff568a337b840b46fe631e432f, 'USD', '2026-03-07 15:35:00', '2026-03-07 15:35:00', NULL),
(0x4cce792323b1172ba0eb6b6f2ea67765, NULL, 0x47f2693e7e3df951a8178d58dcbad725, 'USD', '2026-03-07 15:35:00', '2026-03-07 15:35:00', NULL),
(0x4ebefc942c026236a55a46b8f0096ecf, 0x4a4dfa871f47c67d918633f354d7c95d, NULL, 'USD', '2026-03-07 15:35:00', '2026-03-07 15:35:00', NULL);

-- --------------------------------------------------------

--
-- Table structure for table `withdrawal`
--

CREATE TABLE `withdrawal` (
  `withdrawal_id` binary(16) NOT NULL DEFAULT (uuid_to_bin(uuid(),1)),
  `wallet_id` binary(16) NOT NULL,
  `amount` decimal(15,2) NOT NULL,
  `currency_code` varchar(3) DEFAULT 'USD',
  `status` enum('PENDING','PROCESSING','COMPLETED','FAILED','CANCELLED') DEFAULT 'PENDING',
  `method` varchar(50) DEFAULT NULL,
  `account_details` varbinary(1024) DEFAULT NULL,
  `created_at` datetime DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

--
-- Dumping data for table `withdrawal`
--

INSERT INTO `withdrawal` (`withdrawal_id`, `wallet_id`, `amount`, `currency_code`, `status`, `method`, `account_details`, `created_at`) VALUES
(0x40bfc68c38d00be69adc740061890300, 0x43222140952105a4871ada066348da29, 675.00, 'USD', 'FAILED', 'PAYPAL', 0x656e637279707465645f6163636f756e745f64657461696c735f706c616365686f6c646572, '2026-03-07 15:35:00'),
(0x4427854c6bb8b6ca80d58c9e89b43f63, 0x4ebefc942c026236a55a46b8f0096ecf, 135.00, 'USD', 'PENDING', 'BANK_TRANSFER', 0x656e637279707465645f6163636f756e745f64657461696c735f706c616365686f6c646572, '2026-03-07 15:35:00'),
(0x453027ed97884d7abeb1158fbde13a91, 0x4ae28f2a53292c73a2181a6a487a3779, 1800.00, 'USD', 'COMPLETED', 'BANK_TRANSFER', 0x656e637279707465645f6163636f756e745f64657461696c735f706c616365686f6c646572, '2026-03-07 15:35:00'),
(0x4641f2d4386cee60aa0925b25d0d2eee, 0x435f775e9d2f93ad936c953335dc4a16, 342.00, 'USD', 'COMPLETED', 'CRYPTO', 0x656e637279707465645f6163636f756e745f64657461696c735f706c616365686f6c646572, '2026-03-07 15:35:00'),
(0x469a577e4cd28e4bbf1681fe151f27a3, 0x42f5451a5db726e2b77b5c00057d19de, 360.00, 'USD', 'COMPLETED', 'BANK_TRANSFER', 0x656e637279707465645f6163636f756e745f64657461696c735f706c616365686f6c646572, '2026-03-07 15:35:00'),
(0x46a1882d37b6e0debd9f1b2382c590fd, 0x4340f6d51fd3a6849ace9b285a7034a2, 1080.00, 'USD', 'COMPLETED', 'PAYPAL', 0x656e637279707465645f6163636f756e745f64657461696c735f706c616365686f6c646572, '2026-03-07 15:35:00'),
(0x494d7d92f2512fc0a64e8bfeba4af09f, 0x47f23b980e51b94c9bdbb82050393586, 1350.00, 'USD', 'PENDING', 'PAYPAL', 0x656e637279707465645f6163636f756e745f64657461696c735f706c616365686f6c646572, '2026-03-07 15:35:00'),
(0x4a36976ae7c44c338241f4b3f22752a6, 0x410224db1c204ec6a2532fc9e237d5be, 2250.00, 'USD', 'COMPLETED', 'CRYPTO', 0x656e637279707465645f6163636f756e745f64657461696c735f706c616365686f6c646572, '2026-03-07 15:35:00'),
(0x4c5a979a7e1536d8ad8f1451127cf6bb, 0x460b21f0e7ba33fc8bcabb0ca63467f7, 540.00, 'USD', 'PROCESSING', 'PAYPAL', 0x656e637279707465645f6163636f756e745f64657461696c735f706c616365686f6c646572, '2026-03-07 15:35:00'),
(0x4d0bede52a333bc8a930047d55f96007, 0x4901e75cdcba87488fdbe10abba28c88, 900.00, 'USD', 'COMPLETED', 'BANK_TRANSFER', 0x656e637279707465645f6163636f756e745f64657461696c735f706c616365686f6c646572, '2026-03-07 15:35:00');

--
-- Indexes for dumped tables
--

--
-- Indexes for table `application`
--
ALTER TABLE `application`
  ADD PRIMARY KEY (`application_id`),
  ADD UNIQUE KEY `program_id` (`program_id`,`researcher_id`),
  ADD KEY `researcher_id` (`researcher_id`),
  ADD KEY `reviewed_by_user_id` (`reviewed_by_user_id`);

--
-- Indexes for table `attachment`
--
ALTER TABLE `attachment`
  ADD PRIMARY KEY (`attachment_id`),
  ADD KEY `report_id` (`report_id`);

--
-- Indexes for table `audit_log`
--
ALTER TABLE `audit_log`
  ADD PRIMARY KEY (`log_id`),
  ADD KEY `idx_audit_user_time` (`user_id`,`timestamp`),
  ADD KEY `idx_audit_target_time` (`target_entity`,`target_entity_id`,`timestamp`);

--
-- Indexes for table `bounty_payout`
--
ALTER TABLE `bounty_payout`
  ADD PRIMARY KEY (`payout_id`),
  ADD KEY `invoice_id` (`invoice_id`),
  ADD KEY `bug_id` (`bug_id`),
  ADD KEY `researcher_id` (`researcher_id`);

--
-- Indexes for table `bug`
--
ALTER TABLE `bug`
  ADD PRIMARY KEY (`bug_id`),
  ADD KEY `idx_bug_report_status` (`report_id`,`status`);

--
-- Indexes for table `currency`
--
ALTER TABLE `currency`
  ADD PRIMARY KEY (`currency_code`);

--
-- Indexes for table `dispute`
--
ALTER TABLE `dispute`
  ADD PRIMARY KEY (`dispute_id`),
  ADD KEY `created_by_user_id` (`created_by_user_id`),
  ADD KEY `report_id` (`report_id`),
  ADD KEY `resolved_by_user_id` (`resolved_by_user_id`);

--
-- Indexes for table `invoice`
--
ALTER TABLE `invoice`
  ADD PRIMARY KEY (`invoice_id`),
  ADD KEY `organization_id` (`organization_id`),
  ADD KEY `program_id` (`program_id`),
  ADD KEY `currency_code` (`currency_code`);

--
-- Indexes for table `ledger_entry`
--
ALTER TABLE `ledger_entry`
  ADD PRIMARY KEY (`entry_id`),
  ADD KEY `currency_code` (`currency_code`),
  ADD KEY `idx_ledger_wallet_created` (`wallet_id`,`created_at`);

--
-- Indexes for table `notification`
--
ALTER TABLE `notification`
  ADD PRIMARY KEY (`notification_id`),
  ADD KEY `user_id` (`user_id`);

--
-- Indexes for table `organization`
--
ALTER TABLE `organization`
  ADD PRIMARY KEY (`organization_id`),
  ADD KEY `owner_id` (`owner_id`);

--
-- Indexes for table `organization_member`
--
ALTER TABLE `organization_member`
  ADD PRIMARY KEY (`member_id`),
  ADD UNIQUE KEY `user_id` (`user_id`,`organization_id`),
  ADD KEY `organization_id` (`organization_id`);

--
-- Indexes for table `payment`
--
ALTER TABLE `payment`
  ADD PRIMARY KEY (`payment_id`),
  ADD UNIQUE KEY `transaction_reference` (`transaction_reference`),
  ADD KEY `invoice_id` (`invoice_id`),
  ADD KEY `currency_code` (`currency_code`);

--
-- Indexes for table `permission`
--
ALTER TABLE `permission`
  ADD PRIMARY KEY (`permission_id`),
  ADD UNIQUE KEY `name` (`name`);

--
-- Indexes for table `program`
--
ALTER TABLE `program`
  ADD PRIMARY KEY (`program_id`),
  ADD KEY `idx_program_org_status` (`organization_id`,`status`);

--
-- Indexes for table `program_researcher`
--
ALTER TABLE `program_researcher`
  ADD PRIMARY KEY (`program_researcher_id`),
  ADD UNIQUE KEY `program_id` (`program_id`,`researcher_id`),
  ADD KEY `researcher_id` (`researcher_id`);

--
-- Indexes for table `program_reward_config`
--
ALTER TABLE `program_reward_config`
  ADD PRIMARY KEY (`config_id`),
  ADD UNIQUE KEY `program_id` (`program_id`);

--
-- Indexes for table `report_comment`
--
ALTER TABLE `report_comment`
  ADD PRIMARY KEY (`comment_id`),
  ADD KEY `report_id` (`report_id`),
  ADD KEY `sender_user_id` (`sender_user_id`);

--
-- Indexes for table `report_state_transition`
--
ALTER TABLE `report_state_transition`
  ADD PRIMARY KEY (`transition_id`),
  ADD KEY `report_id` (`report_id`),
  ADD KEY `changed_by_user_id` (`changed_by_user_id`);

--
-- Indexes for table `researcher`
--
ALTER TABLE `researcher`
  ADD PRIMARY KEY (`researcher_id`),
  ADD UNIQUE KEY `user_id` (`user_id`),
  ADD UNIQUE KEY `alias` (`alias`);

--
-- Indexes for table `review`
--
ALTER TABLE `review`
  ADD PRIMARY KEY (`review_id`),
  ADD KEY `report_id` (`report_id`),
  ADD KEY `reviewer_user_id` (`reviewer_user_id`);

--
-- Indexes for table `role`
--
ALTER TABLE `role`
  ADD PRIMARY KEY (`role_id`),
  ADD UNIQUE KEY `name` (`name`);

--
-- Indexes for table `role_permission`
--
ALTER TABLE `role_permission`
  ADD PRIMARY KEY (`role_id`,`permission_id`),
  ADD KEY `permission_id` (`permission_id`);

--
-- Indexes for table `scope`
--
ALTER TABLE `scope`
  ADD PRIMARY KEY (`scope_id`),
  ADD KEY `program_id` (`program_id`);

--
-- Indexes for table `similar_bug`
--
ALTER TABLE `similar_bug`
  ADD PRIMARY KEY (`triage_id`,`similar_to_bug_id`),
  ADD KEY `similar_to_bug_id` (`similar_to_bug_id`);

--
-- Indexes for table `triage`
--
ALTER TABLE `triage`
  ADD PRIMARY KEY (`triage_id`),
  ADD KEY `bug_id` (`bug_id`);

--
-- Indexes for table `user`
--
ALTER TABLE `user`
  ADD PRIMARY KEY (`user_id`),
  ADD UNIQUE KEY `email` (`email`),
  ADD UNIQUE KEY `username` (`username`);

--
-- Indexes for table `user_role`
--
ALTER TABLE `user_role`
  ADD PRIMARY KEY (`user_id`,`role_id`),
  ADD KEY `role_id` (`role_id`);

--
-- Indexes for table `verification_document`
--
ALTER TABLE `verification_document`
  ADD PRIMARY KEY (`document_id`),
  ADD KEY `user_id` (`user_id`),
  ADD KEY `verified_by_user_id` (`verified_by_user_id`);

--
-- Indexes for table `vulnerability_report`
--
ALTER TABLE `vulnerability_report`
  ADD PRIMARY KEY (`report_id`),
  ADD KEY `idx_report_prog_status` (`program_id`,`status`),
  ADD KEY `idx_report_researcher_status` (`researcher_id`,`status`);

--
-- Indexes for table `wallet`
--
ALTER TABLE `wallet`
  ADD PRIMARY KEY (`wallet_id`),
  ADD UNIQUE KEY `user_id` (`user_id`),
  ADD UNIQUE KEY `organization_id` (`organization_id`),
  ADD KEY `currency_code` (`currency_code`);

--
-- Indexes for table `withdrawal`
--
ALTER TABLE `withdrawal`
  ADD PRIMARY KEY (`withdrawal_id`),
  ADD KEY `wallet_id` (`wallet_id`),
  ADD KEY `currency_code` (`currency_code`);

--
-- Constraints for dumped tables
--

--
-- Constraints for table `application`
--
ALTER TABLE `application`
  ADD CONSTRAINT `application_ibfk_1` FOREIGN KEY (`program_id`) REFERENCES `program` (`program_id`) ON DELETE CASCADE,
  ADD CONSTRAINT `application_ibfk_2` FOREIGN KEY (`researcher_id`) REFERENCES `researcher` (`researcher_id`) ON DELETE CASCADE,
  ADD CONSTRAINT `application_ibfk_3` FOREIGN KEY (`reviewed_by_user_id`) REFERENCES `user` (`user_id`) ON DELETE SET NULL;

--
-- Constraints for table `attachment`
--
ALTER TABLE `attachment`
  ADD CONSTRAINT `attachment_ibfk_1` FOREIGN KEY (`report_id`) REFERENCES `vulnerability_report` (`report_id`) ON DELETE CASCADE;

--
-- Constraints for table `audit_log`
--
ALTER TABLE `audit_log`
  ADD CONSTRAINT `audit_log_ibfk_1` FOREIGN KEY (`user_id`) REFERENCES `user` (`user_id`) ON DELETE SET NULL;

--
-- Constraints for table `bounty_payout`
--
ALTER TABLE `bounty_payout`
  ADD CONSTRAINT `bounty_payout_ibfk_1` FOREIGN KEY (`invoice_id`) REFERENCES `invoice` (`invoice_id`) ON DELETE RESTRICT,
  ADD CONSTRAINT `bounty_payout_ibfk_2` FOREIGN KEY (`bug_id`) REFERENCES `bug` (`bug_id`) ON DELETE RESTRICT,
  ADD CONSTRAINT `bounty_payout_ibfk_3` FOREIGN KEY (`researcher_id`) REFERENCES `researcher` (`researcher_id`) ON DELETE RESTRICT;

--
-- Constraints for table `bug`
--
ALTER TABLE `bug`
  ADD CONSTRAINT `bug_ibfk_1` FOREIGN KEY (`report_id`) REFERENCES `vulnerability_report` (`report_id`) ON DELETE CASCADE;

--
-- Constraints for table `dispute`
--
ALTER TABLE `dispute`
  ADD CONSTRAINT `dispute_ibfk_1` FOREIGN KEY (`created_by_user_id`) REFERENCES `user` (`user_id`) ON DELETE RESTRICT,
  ADD CONSTRAINT `dispute_ibfk_2` FOREIGN KEY (`report_id`) REFERENCES `vulnerability_report` (`report_id`) ON DELETE RESTRICT,
  ADD CONSTRAINT `dispute_ibfk_3` FOREIGN KEY (`resolved_by_user_id`) REFERENCES `user` (`user_id`) ON DELETE RESTRICT;

--
-- Constraints for table `invoice`
--
ALTER TABLE `invoice`
  ADD CONSTRAINT `invoice_ibfk_1` FOREIGN KEY (`organization_id`) REFERENCES `organization` (`organization_id`) ON DELETE RESTRICT,
  ADD CONSTRAINT `invoice_ibfk_2` FOREIGN KEY (`program_id`) REFERENCES `program` (`program_id`) ON DELETE RESTRICT,
  ADD CONSTRAINT `invoice_ibfk_3` FOREIGN KEY (`currency_code`) REFERENCES `currency` (`currency_code`) ON DELETE RESTRICT;

--
-- Constraints for table `ledger_entry`
--
ALTER TABLE `ledger_entry`
  ADD CONSTRAINT `ledger_entry_ibfk_1` FOREIGN KEY (`wallet_id`) REFERENCES `wallet` (`wallet_id`) ON DELETE RESTRICT,
  ADD CONSTRAINT `ledger_entry_ibfk_2` FOREIGN KEY (`currency_code`) REFERENCES `currency` (`currency_code`) ON DELETE RESTRICT;

--
-- Constraints for table `notification`
--
ALTER TABLE `notification`
  ADD CONSTRAINT `notification_ibfk_1` FOREIGN KEY (`user_id`) REFERENCES `user` (`user_id`) ON DELETE CASCADE;

--
-- Constraints for table `organization`
--
ALTER TABLE `organization`
  ADD CONSTRAINT `organization_ibfk_1` FOREIGN KEY (`owner_id`) REFERENCES `user` (`user_id`) ON DELETE RESTRICT;

--
-- Constraints for table `organization_member`
--
ALTER TABLE `organization_member`
  ADD CONSTRAINT `organization_member_ibfk_1` FOREIGN KEY (`user_id`) REFERENCES `user` (`user_id`) ON DELETE CASCADE,
  ADD CONSTRAINT `organization_member_ibfk_2` FOREIGN KEY (`organization_id`) REFERENCES `organization` (`organization_id`) ON DELETE CASCADE;

--
-- Constraints for table `payment`
--
ALTER TABLE `payment`
  ADD CONSTRAINT `payment_ibfk_1` FOREIGN KEY (`invoice_id`) REFERENCES `invoice` (`invoice_id`) ON DELETE RESTRICT,
  ADD CONSTRAINT `payment_ibfk_2` FOREIGN KEY (`currency_code`) REFERENCES `currency` (`currency_code`) ON DELETE RESTRICT;

--
-- Constraints for table `program`
--
ALTER TABLE `program`
  ADD CONSTRAINT `program_ibfk_1` FOREIGN KEY (`organization_id`) REFERENCES `organization` (`organization_id`) ON DELETE RESTRICT;

--
-- Constraints for table `program_researcher`
--
ALTER TABLE `program_researcher`
  ADD CONSTRAINT `program_researcher_ibfk_1` FOREIGN KEY (`program_id`) REFERENCES `program` (`program_id`) ON DELETE CASCADE,
  ADD CONSTRAINT `program_researcher_ibfk_2` FOREIGN KEY (`researcher_id`) REFERENCES `researcher` (`researcher_id`) ON DELETE CASCADE;

--
-- Constraints for table `program_reward_config`
--
ALTER TABLE `program_reward_config`
  ADD CONSTRAINT `program_reward_config_ibfk_1` FOREIGN KEY (`program_id`) REFERENCES `program` (`program_id`) ON DELETE CASCADE;

--
-- Constraints for table `report_comment`
--
ALTER TABLE `report_comment`
  ADD CONSTRAINT `report_comment_ibfk_1` FOREIGN KEY (`report_id`) REFERENCES `vulnerability_report` (`report_id`) ON DELETE CASCADE,
  ADD CONSTRAINT `report_comment_ibfk_2` FOREIGN KEY (`sender_user_id`) REFERENCES `user` (`user_id`) ON DELETE CASCADE;

--
-- Constraints for table `report_state_transition`
--
ALTER TABLE `report_state_transition`
  ADD CONSTRAINT `report_state_transition_ibfk_1` FOREIGN KEY (`report_id`) REFERENCES `vulnerability_report` (`report_id`) ON DELETE CASCADE,
  ADD CONSTRAINT `report_state_transition_ibfk_2` FOREIGN KEY (`changed_by_user_id`) REFERENCES `user` (`user_id`) ON DELETE SET NULL;

--
-- Constraints for table `researcher`
--
ALTER TABLE `researcher`
  ADD CONSTRAINT `researcher_ibfk_1` FOREIGN KEY (`user_id`) REFERENCES `user` (`user_id`) ON DELETE CASCADE;

--
-- Constraints for table `review`
--
ALTER TABLE `review`
  ADD CONSTRAINT `review_ibfk_1` FOREIGN KEY (`report_id`) REFERENCES `vulnerability_report` (`report_id`) ON DELETE CASCADE,
  ADD CONSTRAINT `review_ibfk_2` FOREIGN KEY (`reviewer_user_id`) REFERENCES `user` (`user_id`) ON DELETE CASCADE;

--
-- Constraints for table `role_permission`
--
ALTER TABLE `role_permission`
  ADD CONSTRAINT `role_permission_ibfk_1` FOREIGN KEY (`role_id`) REFERENCES `role` (`role_id`) ON DELETE CASCADE,
  ADD CONSTRAINT `role_permission_ibfk_2` FOREIGN KEY (`permission_id`) REFERENCES `permission` (`permission_id`) ON DELETE CASCADE;

--
-- Constraints for table `scope`
--
ALTER TABLE `scope`
  ADD CONSTRAINT `scope_ibfk_1` FOREIGN KEY (`program_id`) REFERENCES `program` (`program_id`) ON DELETE CASCADE;

--
-- Constraints for table `similar_bug`
--
ALTER TABLE `similar_bug`
  ADD CONSTRAINT `similar_bug_ibfk_1` FOREIGN KEY (`triage_id`) REFERENCES `triage` (`triage_id`) ON DELETE CASCADE,
  ADD CONSTRAINT `similar_bug_ibfk_2` FOREIGN KEY (`similar_to_bug_id`) REFERENCES `bug` (`bug_id`) ON DELETE CASCADE;

--
-- Constraints for table `triage`
--
ALTER TABLE `triage`
  ADD CONSTRAINT `triage_ibfk_1` FOREIGN KEY (`bug_id`) REFERENCES `bug` (`bug_id`) ON DELETE CASCADE;

--
-- Constraints for table `user_role`
--
ALTER TABLE `user_role`
  ADD CONSTRAINT `user_role_ibfk_1` FOREIGN KEY (`user_id`) REFERENCES `user` (`user_id`) ON DELETE CASCADE,
  ADD CONSTRAINT `user_role_ibfk_2` FOREIGN KEY (`role_id`) REFERENCES `role` (`role_id`) ON DELETE CASCADE;

--
-- Constraints for table `verification_document`
--
ALTER TABLE `verification_document`
  ADD CONSTRAINT `verification_document_ibfk_1` FOREIGN KEY (`user_id`) REFERENCES `user` (`user_id`) ON DELETE CASCADE,
  ADD CONSTRAINT `verification_document_ibfk_2` FOREIGN KEY (`verified_by_user_id`) REFERENCES `user` (`user_id`) ON DELETE SET NULL;

--
-- Constraints for table `vulnerability_report`
--
ALTER TABLE `vulnerability_report`
  ADD CONSTRAINT `vulnerability_report_ibfk_1` FOREIGN KEY (`researcher_id`) REFERENCES `researcher` (`researcher_id`) ON DELETE RESTRICT,
  ADD CONSTRAINT `vulnerability_report_ibfk_2` FOREIGN KEY (`program_id`) REFERENCES `program` (`program_id`) ON DELETE RESTRICT;

--
-- Constraints for table `wallet`
--
ALTER TABLE `wallet`
  ADD CONSTRAINT `wallet_ibfk_1` FOREIGN KEY (`user_id`) REFERENCES `user` (`user_id`) ON DELETE RESTRICT,
  ADD CONSTRAINT `wallet_ibfk_2` FOREIGN KEY (`organization_id`) REFERENCES `organization` (`organization_id`) ON DELETE RESTRICT,
  ADD CONSTRAINT `wallet_ibfk_3` FOREIGN KEY (`currency_code`) REFERENCES `currency` (`currency_code`) ON DELETE RESTRICT;

--
-- Constraints for table `withdrawal`
--
ALTER TABLE `withdrawal`
  ADD CONSTRAINT `withdrawal_ibfk_1` FOREIGN KEY (`wallet_id`) REFERENCES `wallet` (`wallet_id`) ON DELETE RESTRICT,
  ADD CONSTRAINT `withdrawal_ibfk_2` FOREIGN KEY (`currency_code`) REFERENCES `currency` (`currency_code`) ON DELETE RESTRICT;
COMMIT;

/*!40101 SET CHARACTER_SET_CLIENT=@OLD_CHARACTER_SET_CLIENT */;
/*!40101 SET CHARACTER_SET_RESULTS=@OLD_CHARACTER_SET_RESULTS */;
/*!40101 SET COLLATION_CONNECTION=@OLD_COLLATION_CONNECTION */;
