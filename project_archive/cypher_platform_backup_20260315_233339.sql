-- MariaDB dump 10.19  Distrib 10.4.32-MariaDB, for Win64 (AMD64)
--
-- Host: localhost    Database: cypher_platform
-- ------------------------------------------------------
-- Server version	10.4.32-MariaDB

/*!40101 SET @OLD_CHARACTER_SET_CLIENT=@@CHARACTER_SET_CLIENT */;
/*!40101 SET @OLD_CHARACTER_SET_RESULTS=@@CHARACTER_SET_RESULTS */;
/*!40101 SET @OLD_COLLATION_CONNECTION=@@COLLATION_CONNECTION */;
/*!40101 SET NAMES utf8mb4 */;
/*!40103 SET @OLD_TIME_ZONE=@@TIME_ZONE */;
/*!40103 SET TIME_ZONE='+00:00' */;
/*!40014 SET @OLD_UNIQUE_CHECKS=@@UNIQUE_CHECKS, UNIQUE_CHECKS=0 */;
/*!40014 SET @OLD_FOREIGN_KEY_CHECKS=@@FOREIGN_KEY_CHECKS, FOREIGN_KEY_CHECKS=0 */;
/*!40101 SET @OLD_SQL_MODE=@@SQL_MODE, SQL_MODE='NO_AUTO_VALUE_ON_ZERO' */;
/*!40111 SET @OLD_SQL_NOTES=@@SQL_NOTES, SQL_NOTES=0 */;

--
-- Table structure for table `abuse_score`
--

DROP TABLE IF EXISTS `abuse_score`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `abuse_score` (
  `user_id` binary(16) NOT NULL,
  `score` int(11) NOT NULL,
  `reason` text DEFAULT NULL,
  `updated_at` datetime NOT NULL,
  PRIMARY KEY (`user_id`),
  CONSTRAINT `abuse_score_ibfk_1` FOREIGN KEY (`user_id`) REFERENCES `user` (`user_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `abuse_score`
--

LOCK TABLES `abuse_score` WRITE;
/*!40000 ALTER TABLE `abuse_score` DISABLE KEYS */;
/*!40000 ALTER TABLE `abuse_score` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `admin`
--

DROP TABLE IF EXISTS `admin`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `admin` (
  `admin_id` binary(16) NOT NULL,
  `user_id` binary(16) NOT NULL,
  `admin_level` enum('SUPER_ADMIN','ADMIN','MODERATOR') NOT NULL,
  PRIMARY KEY (`admin_id`),
  UNIQUE KEY `user_id` (`user_id`),
  CONSTRAINT `admin_ibfk_1` FOREIGN KEY (`user_id`) REFERENCES `user` (`user_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `admin`
--

LOCK TABLES `admin` WRITE;
/*!40000 ALTER TABLE `admin` DISABLE KEYS */;
/*!40000 ALTER TABLE `admin` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `alembic_version`
--

DROP TABLE IF EXISTS `alembic_version`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `alembic_version` (
  `version_num` varchar(32) NOT NULL,
  PRIMARY KEY (`version_num`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `alembic_version`
--

LOCK TABLES `alembic_version` WRITE;
/*!40000 ALTER TABLE `alembic_version` DISABLE KEYS */;
INSERT INTO `alembic_version` VALUES ('200a7f8afb70');
/*!40000 ALTER TABLE `alembic_version` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `application`
--

DROP TABLE IF EXISTS `application`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `application` (
  `application_id` binary(16) NOT NULL,
  `program_id` binary(16) NOT NULL,
  `researcher_id` binary(16) NOT NULL,
  `status` enum('PENDING','SELECTED','REJECTED','WITHDRAWN') NOT NULL,
  `cover_letter` text DEFAULT NULL,
  `created_at` datetime NOT NULL,
  `reviewed_at` datetime DEFAULT NULL,
  `reviewed_by_user_id` binary(16) DEFAULT NULL,
  `notes` text DEFAULT NULL,
  PRIMARY KEY (`application_id`),
  KEY `program_id` (`program_id`),
  KEY `researcher_id` (`researcher_id`),
  KEY `reviewed_by_user_id` (`reviewed_by_user_id`),
  CONSTRAINT `application_ibfk_1` FOREIGN KEY (`program_id`) REFERENCES `program` (`program_id`),
  CONSTRAINT `application_ibfk_2` FOREIGN KEY (`researcher_id`) REFERENCES `researcher` (`researcher_id`),
  CONSTRAINT `application_ibfk_3` FOREIGN KEY (`reviewed_by_user_id`) REFERENCES `user` (`user_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `application`
--

LOCK TABLES `application` WRITE;
/*!40000 ALTER TABLE `application` DISABLE KEYS */;
/*!40000 ALTER TABLE `application` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `attachment`
--

DROP TABLE IF EXISTS `attachment`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `attachment` (
  `attachment_id` binary(16) NOT NULL,
  `report_id` binary(16) NOT NULL,
  `file_name` varchar(255) NOT NULL,
  `file_path` varchar(255) NOT NULL,
  `file_size` int(11) DEFAULT NULL,
  `file_type` varchar(100) DEFAULT NULL,
  `uploaded_at` datetime NOT NULL,
  PRIMARY KEY (`attachment_id`),
  KEY `report_id` (`report_id`),
  CONSTRAINT `attachment_ibfk_1` FOREIGN KEY (`report_id`) REFERENCES `vulnerability_report` (`report_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `attachment`
--

LOCK TABLES `attachment` WRITE;
/*!40000 ALTER TABLE `attachment` DISABLE KEYS */;
/*!40000 ALTER TABLE `attachment` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `audit_log`
--

DROP TABLE IF EXISTS `audit_log`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `audit_log` (
  `log_id` binary(16) NOT NULL,
  `user_id` binary(16) DEFAULT NULL,
  `action` varchar(255) NOT NULL,
  `target_entity` varchar(255) DEFAULT NULL,
  `target_entity_id` binary(16) DEFAULT NULL,
  `old_payload` longtext CHARACTER SET utf8mb4 COLLATE utf8mb4_bin DEFAULT NULL CHECK (json_valid(`old_payload`)),
  `new_payload` longtext CHARACTER SET utf8mb4 COLLATE utf8mb4_bin DEFAULT NULL CHECK (json_valid(`new_payload`)),
  `ip_address` varchar(45) DEFAULT NULL,
  `user_agent` text DEFAULT NULL,
  `timestamp` datetime NOT NULL,
  PRIMARY KEY (`log_id`),
  KEY `user_id` (`user_id`),
  CONSTRAINT `audit_log_ibfk_1` FOREIGN KEY (`user_id`) REFERENCES `user` (`user_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `audit_log`
--

LOCK TABLES `audit_log` WRITE;
/*!40000 ALTER TABLE `audit_log` DISABLE KEYS */;
INSERT INTO `audit_log` VALUES ('LrÓ?íÈ°g\"±\r©‡','L=W∫X^iÄÇ¨πÕ	G','USER_REGISTERED','user','L=W∫X^iÄÇ¨πÕ	G','null','{\"email\": \"testuser@cypher.com\", \"user_type\": \"RESEARCHER\"}',NULL,NULL,'2026-03-15 21:31:36');
/*!40000 ALTER TABLE `audit_log` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `bounty_payout`
--

DROP TABLE IF EXISTS `bounty_payout`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `bounty_payout` (
  `payout_id` binary(16) NOT NULL,
  `bug_id` binary(16) NOT NULL,
  `invoice_id` binary(16) NOT NULL,
  `researcher_id` binary(16) NOT NULL,
  `researcher_amount` decimal(15,2) NOT NULL,
  `platform_fee` decimal(15,2) NOT NULL,
  `currency` varchar(3) NOT NULL,
  `created_at` datetime NOT NULL,
  PRIMARY KEY (`payout_id`),
  KEY `bug_id` (`bug_id`),
  KEY `currency` (`currency`),
  KEY `invoice_id` (`invoice_id`),
  KEY `researcher_id` (`researcher_id`),
  CONSTRAINT `bounty_payout_ibfk_1` FOREIGN KEY (`bug_id`) REFERENCES `bug` (`bug_id`),
  CONSTRAINT `bounty_payout_ibfk_2` FOREIGN KEY (`currency`) REFERENCES `currency` (`currency_code`),
  CONSTRAINT `bounty_payout_ibfk_3` FOREIGN KEY (`invoice_id`) REFERENCES `invoice` (`invoice_id`),
  CONSTRAINT `bounty_payout_ibfk_4` FOREIGN KEY (`researcher_id`) REFERENCES `researcher` (`researcher_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `bounty_payout`
--

LOCK TABLES `bounty_payout` WRITE;
/*!40000 ALTER TABLE `bounty_payout` DISABLE KEYS */;
/*!40000 ALTER TABLE `bounty_payout` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `bug`
--

DROP TABLE IF EXISTS `bug`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `bug` (
  `bug_id` binary(16) NOT NULL,
  `report_id` binary(16) NOT NULL,
  `bug_title` varchar(500) NOT NULL,
  `bug_type` varchar(100) NOT NULL,
  `bug_description` text NOT NULL,
  `affected_component` varchar(500) DEFAULT NULL,
  `reproduction_steps` text DEFAULT NULL,
  `reported_severity` enum('NONE','LOW','MEDIUM','HIGH','CRITICAL') DEFAULT NULL,
  `final_severity` enum('NONE','LOW','MEDIUM','HIGH','CRITICAL') DEFAULT NULL,
  `final_cvss_score` varchar(10) DEFAULT NULL,
  `status` enum('NEW','IN_REVIEW','CONFIRMED','FIXED','WONT_FIX','DUPLICATE') NOT NULL,
  `created_at` datetime NOT NULL,
  `finalized_at` datetime DEFAULT NULL,
  PRIMARY KEY (`bug_id`),
  KEY `report_id` (`report_id`),
  CONSTRAINT `bug_ibfk_1` FOREIGN KEY (`report_id`) REFERENCES `vulnerability_report` (`report_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `bug`
--

LOCK TABLES `bug` WRITE;
/*!40000 ALTER TABLE `bug` DISABLE KEYS */;
/*!40000 ALTER TABLE `bug` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `currency`
--

DROP TABLE IF EXISTS `currency`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `currency` (
  `currency_code` varchar(3) NOT NULL,
  `name` varchar(50) NOT NULL,
  `symbol` varchar(10) NOT NULL,
  PRIMARY KEY (`currency_code`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `currency`
--

LOCK TABLES `currency` WRITE;
/*!40000 ALTER TABLE `currency` DISABLE KEYS */;
INSERT INTO `currency` VALUES ('USD','US Dollar','$');
/*!40000 ALTER TABLE `currency` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `dispute`
--

DROP TABLE IF EXISTS `dispute`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `dispute` (
  `dispute_id` binary(16) NOT NULL,
  `created_by_user_id` binary(16) NOT NULL,
  `report_id` binary(16) DEFAULT NULL,
  `review_id` binary(16) DEFAULT NULL,
  `reason` text NOT NULL,
  `admin_verdict` enum('RESOLVED_RESEARCHER','RESOLVED_ORGANIZATION','CLOSED') DEFAULT NULL,
  `resolution_note` text DEFAULT NULL,
  `created_at` datetime NOT NULL,
  `resolved_at` datetime DEFAULT NULL,
  `resolved_by_admin_id` binary(16) DEFAULT NULL,
  `status` enum('PENDING','UNDER_REVIEW','RESOLVED','CLOSED') NOT NULL,
  PRIMARY KEY (`dispute_id`),
  KEY `created_by_user_id` (`created_by_user_id`),
  KEY `report_id` (`report_id`),
  KEY `resolved_by_admin_id` (`resolved_by_admin_id`),
  KEY `review_id` (`review_id`),
  CONSTRAINT `dispute_ibfk_1` FOREIGN KEY (`created_by_user_id`) REFERENCES `user` (`user_id`),
  CONSTRAINT `dispute_ibfk_2` FOREIGN KEY (`report_id`) REFERENCES `vulnerability_report` (`report_id`),
  CONSTRAINT `dispute_ibfk_3` FOREIGN KEY (`resolved_by_admin_id`) REFERENCES `admin` (`admin_id`),
  CONSTRAINT `dispute_ibfk_4` FOREIGN KEY (`review_id`) REFERENCES `review` (`review_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `dispute`
--

LOCK TABLES `dispute` WRITE;
/*!40000 ALTER TABLE `dispute` DISABLE KEYS */;
/*!40000 ALTER TABLE `dispute` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `internal_team`
--

DROP TABLE IF EXISTS `internal_team`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `internal_team` (
  `internal_team_id` binary(16) NOT NULL,
  `team_name` varchar(255) NOT NULL,
  `department` varchar(255) DEFAULT NULL,
  PRIMARY KEY (`internal_team_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `internal_team`
--

LOCK TABLES `internal_team` WRITE;
/*!40000 ALTER TABLE `internal_team` DISABLE KEYS */;
/*!40000 ALTER TABLE `internal_team` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `invoice`
--

DROP TABLE IF EXISTS `invoice`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `invoice` (
  `invoice_id` binary(16) NOT NULL,
  `organization_id` binary(16) NOT NULL,
  `program_id` binary(16) NOT NULL,
  `report_id` binary(16) NOT NULL,
  `total_bug_count` int(11) NOT NULL,
  `accepted_bug_count` int(11) NOT NULL,
  `total_bounty_amount` decimal(15,2) NOT NULL,
  `researcher_bounty_amount` decimal(15,2) NOT NULL,
  `currency` varchar(3) NOT NULL,
  `status` enum('DRAFT','SENT','PAID','OVERDUE','CANCELLED') NOT NULL,
  `issued_at` datetime NOT NULL,
  `paid_at` datetime DEFAULT NULL,
  PRIMARY KEY (`invoice_id`),
  KEY `currency` (`currency`),
  KEY `organization_id` (`organization_id`),
  KEY `program_id` (`program_id`),
  KEY `report_id` (`report_id`),
  CONSTRAINT `invoice_ibfk_1` FOREIGN KEY (`currency`) REFERENCES `currency` (`currency_code`),
  CONSTRAINT `invoice_ibfk_2` FOREIGN KEY (`organization_id`) REFERENCES `organization` (`organization_id`),
  CONSTRAINT `invoice_ibfk_3` FOREIGN KEY (`program_id`) REFERENCES `program` (`program_id`),
  CONSTRAINT `invoice_ibfk_4` FOREIGN KEY (`report_id`) REFERENCES `vulnerability_report` (`report_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `invoice`
--

LOCK TABLES `invoice` WRITE;
/*!40000 ALTER TABLE `invoice` DISABLE KEYS */;
/*!40000 ALTER TABLE `invoice` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `ledger_entry`
--

DROP TABLE IF EXISTS `ledger_entry`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `ledger_entry` (
  `ledger_id` binary(16) NOT NULL,
  `wallet_id` binary(16) NOT NULL,
  `entry_type` enum('CREDIT','DEBIT') NOT NULL,
  `amount` decimal(15,2) NOT NULL,
  `reference_type` enum('BOUNTY_PAYOUT','WITHDRAWAL','PLATFORM_FEE','DEPOSIT') DEFAULT NULL,
  `reference_id` binary(16) DEFAULT NULL,
  `balance_after` decimal(15,2) NOT NULL,
  `created_at` datetime NOT NULL,
  PRIMARY KEY (`ledger_id`),
  KEY `wallet_id` (`wallet_id`),
  CONSTRAINT `ledger_entry_ibfk_1` FOREIGN KEY (`wallet_id`) REFERENCES `wallet` (`wallet_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `ledger_entry`
--

LOCK TABLES `ledger_entry` WRITE;
/*!40000 ALTER TABLE `ledger_entry` DISABLE KEYS */;
/*!40000 ALTER TABLE `ledger_entry` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `org_invitation`
--

DROP TABLE IF EXISTS `org_invitation`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `org_invitation` (
  `invitation_id` binary(16) NOT NULL,
  `organization_id` binary(16) NOT NULL,
  `recipient_email` varchar(255) NOT NULL,
  `invitation_code` varchar(64) NOT NULL,
  `status` enum('PENDING','ACCEPTED','EXPIRED','REVOKED') NOT NULL,
  `expires_at` datetime NOT NULL,
  `created_at` datetime NOT NULL,
  PRIMARY KEY (`invitation_id`),
  UNIQUE KEY `invitation_code` (`invitation_code`),
  KEY `organization_id` (`organization_id`),
  CONSTRAINT `org_invitation_ibfk_1` FOREIGN KEY (`organization_id`) REFERENCES `organization` (`organization_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `org_invitation`
--

LOCK TABLES `org_invitation` WRITE;
/*!40000 ALTER TABLE `org_invitation` DISABLE KEYS */;
/*!40000 ALTER TABLE `org_invitation` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `organization`
--

DROP TABLE IF EXISTS `organization`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `organization` (
  `organization_id` binary(16) NOT NULL,
  `owner_id` binary(16) NOT NULL,
  `name` varchar(255) NOT NULL,
  `description` text DEFAULT NULL,
  `website` varchar(500) DEFAULT NULL,
  `industry` varchar(255) DEFAULT NULL,
  `country` varchar(100) DEFAULT NULL,
  `reputation_score` decimal(3,2) NOT NULL,
  `created_at` datetime NOT NULL,
  `updated_at` datetime NOT NULL,
  `deleted_at` datetime DEFAULT NULL,
  `verified_status` enum('PENDING','VERIFIED','REJECTED') NOT NULL,
  PRIMARY KEY (`organization_id`),
  KEY `owner_id` (`owner_id`),
  CONSTRAINT `organization_ibfk_1` FOREIGN KEY (`owner_id`) REFERENCES `user` (`user_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `organization`
--

LOCK TABLES `organization` WRITE;
/*!40000 ALTER TABLE `organization` DISABLE KEYS */;
/*!40000 ALTER TABLE `organization` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `organization_member`
--

DROP TABLE IF EXISTS `organization_member`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `organization_member` (
  `member_id` int(11) NOT NULL AUTO_INCREMENT,
  `organization_id` binary(16) NOT NULL,
  `user_id` binary(16) NOT NULL,
  `joined_at` datetime NOT NULL,
  `is_active` tinyint(1) NOT NULL,
  `is_owner` tinyint(1) NOT NULL,
  PRIMARY KEY (`member_id`),
  KEY `organization_id` (`organization_id`),
  KEY `user_id` (`user_id`),
  CONSTRAINT `organization_member_ibfk_1` FOREIGN KEY (`organization_id`) REFERENCES `organization` (`organization_id`),
  CONSTRAINT `organization_member_ibfk_2` FOREIGN KEY (`user_id`) REFERENCES `user` (`user_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `organization_member`
--

LOCK TABLES `organization_member` WRITE;
/*!40000 ALTER TABLE `organization_member` DISABLE KEYS */;
/*!40000 ALTER TABLE `organization_member` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `payment`
--

DROP TABLE IF EXISTS `payment`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `payment` (
  `payment_id` binary(16) NOT NULL,
  `invoice_id` binary(16) NOT NULL,
  `amount` decimal(15,2) NOT NULL,
  `currency` varchar(3) NOT NULL,
  `payment_method` enum('CREDIT_CARD','BANK_TRANSFER','IBAN') NOT NULL,
  `card_type` enum('VISA','MASTERCARD','AMEX') DEFAULT NULL,
  `status` enum('PENDING','HELD','COMPLETED','FAILED','REFUNDED') NOT NULL,
  `transaction_reference` varchar(255) DEFAULT NULL,
  `created_at` datetime NOT NULL,
  `due_date` date DEFAULT NULL,
  PRIMARY KEY (`payment_id`),
  KEY `currency` (`currency`),
  KEY `invoice_id` (`invoice_id`),
  CONSTRAINT `payment_ibfk_1` FOREIGN KEY (`currency`) REFERENCES `currency` (`currency_code`),
  CONSTRAINT `payment_ibfk_2` FOREIGN KEY (`invoice_id`) REFERENCES `invoice` (`invoice_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `payment`
--

LOCK TABLES `payment` WRITE;
/*!40000 ALTER TABLE `payment` DISABLE KEYS */;
/*!40000 ALTER TABLE `payment` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `program`
--

DROP TABLE IF EXISTS `program`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `program` (
  `program_id` binary(16) NOT NULL,
  `organization_id` binary(16) NOT NULL,
  `title` varchar(255) NOT NULL,
  `description` text DEFAULT NULL,
  `start_date` date DEFAULT NULL,
  `end_date` date DEFAULT NULL,
  `created_at` datetime NOT NULL,
  `updated_at` datetime NOT NULL,
  `status` enum('DRAFT','PUBLISHED','CLOSED','ARCHIVED') NOT NULL,
  `visibility` enum('PUBLIC','PRIVATE') NOT NULL,
  PRIMARY KEY (`program_id`),
  KEY `organization_id` (`organization_id`),
  CONSTRAINT `program_ibfk_1` FOREIGN KEY (`organization_id`) REFERENCES `organization` (`organization_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `program`
--

LOCK TABLES `program` WRITE;
/*!40000 ALTER TABLE `program` DISABLE KEYS */;
/*!40000 ALTER TABLE `program` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `program_researcher`
--

DROP TABLE IF EXISTS `program_researcher`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `program_researcher` (
  `program_researcher_id` binary(16) NOT NULL,
  `program_id` binary(16) NOT NULL,
  `researcher_id` binary(16) NOT NULL,
  `joined_at` datetime NOT NULL,
  `status` enum('PENDING','ACTIVE','COMPLETED','SUSPENDED') NOT NULL,
  `nda_status` enum('NOT_SENT','SENT','SIGNED','DECLINED') NOT NULL,
  `nda_file_path` varchar(500) DEFAULT NULL,
  `nda_signed_at` datetime DEFAULT NULL,
  `vpn_username` varchar(255) DEFAULT NULL,
  `assigned_ip_address` varchar(45) DEFAULT NULL,
  PRIMARY KEY (`program_researcher_id`),
  KEY `program_id` (`program_id`),
  KEY `researcher_id` (`researcher_id`),
  CONSTRAINT `program_researcher_ibfk_1` FOREIGN KEY (`program_id`) REFERENCES `program` (`program_id`),
  CONSTRAINT `program_researcher_ibfk_2` FOREIGN KEY (`researcher_id`) REFERENCES `researcher` (`researcher_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `program_researcher`
--

LOCK TABLES `program_researcher` WRITE;
/*!40000 ALTER TABLE `program_researcher` DISABLE KEYS */;
/*!40000 ALTER TABLE `program_researcher` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `program_reward_config`
--

DROP TABLE IF EXISTS `program_reward_config`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `program_reward_config` (
  `config_id` binary(16) NOT NULL,
  `program_id` binary(16) NOT NULL,
  `low_bounty_min` decimal(10,2) NOT NULL,
  `low_bounty_max` decimal(10,2) NOT NULL,
  `medium_bounty_min` decimal(10,2) NOT NULL,
  `medium_bounty_max` decimal(10,2) NOT NULL,
  `high_bounty_min` decimal(10,2) NOT NULL,
  `high_bounty_max` decimal(10,2) NOT NULL,
  `critical_bounty_min` decimal(10,2) NOT NULL,
  `critical_bounty_max` decimal(10,2) NOT NULL,
  PRIMARY KEY (`config_id`),
  UNIQUE KEY `program_id` (`program_id`),
  CONSTRAINT `program_reward_config_ibfk_1` FOREIGN KEY (`program_id`) REFERENCES `program` (`program_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `program_reward_config`
--

LOCK TABLES `program_reward_config` WRITE;
/*!40000 ALTER TABLE `program_reward_config` DISABLE KEYS */;
/*!40000 ALTER TABLE `program_reward_config` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `program_setting`
--

DROP TABLE IF EXISTS `program_setting`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `program_setting` (
  `setting_id` binary(16) NOT NULL,
  `program_id` binary(16) NOT NULL,
  `reward_range` varchar(255) DEFAULT NULL,
  `disclosure_policy` text DEFAULT NULL,
  `testing_limitation` text DEFAULT NULL,
  `allow_duplicates` tinyint(1) NOT NULL,
  `allow_public_disclosure` tinyint(1) NOT NULL,
  PRIMARY KEY (`setting_id`),
  UNIQUE KEY `program_id` (`program_id`),
  CONSTRAINT `program_setting_ibfk_1` FOREIGN KEY (`program_id`) REFERENCES `program` (`program_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `program_setting`
--

LOCK TABLES `program_setting` WRITE;
/*!40000 ALTER TABLE `program_setting` DISABLE KEYS */;
/*!40000 ALTER TABLE `program_setting` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `rate_limit`
--

DROP TABLE IF EXISTS `rate_limit`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `rate_limit` (
  `user_id` binary(16) NOT NULL,
  `action_type` varchar(100) NOT NULL,
  `attempt_count` int(11) NOT NULL,
  `last_attempt` datetime NOT NULL,
  PRIMARY KEY (`user_id`,`action_type`),
  CONSTRAINT `rate_limit_ibfk_1` FOREIGN KEY (`user_id`) REFERENCES `user` (`user_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `rate_limit`
--

LOCK TABLES `rate_limit` WRITE;
/*!40000 ALTER TABLE `rate_limit` DISABLE KEYS */;
/*!40000 ALTER TABLE `rate_limit` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `report_comment`
--

DROP TABLE IF EXISTS `report_comment`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `report_comment` (
  `comment_id` binary(16) NOT NULL,
  `report_id` binary(16) NOT NULL,
  `triage_team_id` binary(16) DEFAULT NULL,
  `comment_text` text NOT NULL,
  `audience` enum('PUBLIC','INTERNAL') NOT NULL,
  `created_at` datetime NOT NULL,
  PRIMARY KEY (`comment_id`),
  KEY `report_id` (`report_id`),
  KEY `triage_team_id` (`triage_team_id`),
  CONSTRAINT `report_comment_ibfk_1` FOREIGN KEY (`report_id`) REFERENCES `vulnerability_report` (`report_id`),
  CONSTRAINT `report_comment_ibfk_2` FOREIGN KEY (`triage_team_id`) REFERENCES `triage_team` (`triage_team_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `report_comment`
--

LOCK TABLES `report_comment` WRITE;
/*!40000 ALTER TABLE `report_comment` DISABLE KEYS */;
/*!40000 ALTER TABLE `report_comment` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `researcher`
--

DROP TABLE IF EXISTS `researcher`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `researcher` (
  `researcher_id` binary(16) NOT NULL,
  `user_id` binary(16) NOT NULL,
  `alias` varchar(100) NOT NULL,
  `bio` text DEFAULT NULL,
  `country` varchar(100) DEFAULT NULL,
  `profile_pic_url` varchar(500) DEFAULT NULL,
  `expertise_area` varchar(500) DEFAULT NULL,
  `reputation_score` int(11) NOT NULL,
  `total_earnings` varchar(20) NOT NULL,
  PRIMARY KEY (`researcher_id`),
  UNIQUE KEY `user_id` (`user_id`),
  CONSTRAINT `researcher_ibfk_1` FOREIGN KEY (`user_id`) REFERENCES `user` (`user_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `researcher`
--

LOCK TABLES `researcher` WRITE;
/*!40000 ALTER TABLE `researcher` DISABLE KEYS */;
INSERT INTO `researcher` VALUES ('Kô¢Åaq≤E|È∆P','L=W∫X^iÄÇ¨πÕ	G','testuser',NULL,NULL,NULL,NULL,0,'0.00');
/*!40000 ALTER TABLE `researcher` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `review`
--

DROP TABLE IF EXISTS `review`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `review` (
  `review_id` binary(16) NOT NULL,
  `report_id` binary(16) NOT NULL,
  `reviewer_user_id` binary(16) NOT NULL,
  `rating` int(11) NOT NULL,
  `comment` text DEFAULT NULL,
  `review_type` enum('RESEARCHER_REVIEWED','ORGANIZATION_REVIEWED') NOT NULL,
  `created_at` datetime NOT NULL,
  `is_disputed` tinyint(1) NOT NULL,
  `dispute_resolved` tinyint(1) NOT NULL,
  PRIMARY KEY (`review_id`),
  KEY `report_id` (`report_id`),
  KEY `reviewer_user_id` (`reviewer_user_id`),
  CONSTRAINT `review_ibfk_1` FOREIGN KEY (`report_id`) REFERENCES `vulnerability_report` (`report_id`),
  CONSTRAINT `review_ibfk_2` FOREIGN KEY (`reviewer_user_id`) REFERENCES `user` (`user_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `review`
--

LOCK TABLES `review` WRITE;
/*!40000 ALTER TABLE `review` DISABLE KEYS */;
/*!40000 ALTER TABLE `review` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `scope`
--

DROP TABLE IF EXISTS `scope`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `scope` (
  `scope_id` binary(16) NOT NULL,
  `program_id` binary(16) NOT NULL,
  `asset_identifier` varchar(500) NOT NULL,
  `instruction_notes` text DEFAULT NULL,
  `is_in_scope` tinyint(1) NOT NULL,
  PRIMARY KEY (`scope_id`),
  KEY `program_id` (`program_id`),
  CONSTRAINT `scope_ibfk_1` FOREIGN KEY (`program_id`) REFERENCES `program` (`program_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `scope`
--

LOCK TABLES `scope` WRITE;
/*!40000 ALTER TABLE `scope` DISABLE KEYS */;
/*!40000 ALTER TABLE `scope` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `similar_bug`
--

DROP TABLE IF EXISTS `similar_bug`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `similar_bug` (
  `id` binary(16) NOT NULL,
  `triage_id` binary(16) NOT NULL,
  `similar_bug_id` binary(16) NOT NULL,
  `similarity_score` float NOT NULL,
  `created_at` datetime NOT NULL,
  PRIMARY KEY (`id`),
  KEY `similar_bug_id` (`similar_bug_id`),
  KEY `triage_id` (`triage_id`),
  CONSTRAINT `similar_bug_ibfk_1` FOREIGN KEY (`similar_bug_id`) REFERENCES `bug` (`bug_id`),
  CONSTRAINT `similar_bug_ibfk_2` FOREIGN KEY (`triage_id`) REFERENCES `triage` (`triage_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `similar_bug`
--

LOCK TABLES `similar_bug` WRITE;
/*!40000 ALTER TABLE `similar_bug` DISABLE KEYS */;
/*!40000 ALTER TABLE `similar_bug` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `staff`
--

DROP TABLE IF EXISTS `staff`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `staff` (
  `staff_id` binary(16) NOT NULL,
  `user_id` binary(16) NOT NULL,
  `staff_type` enum('TRIAGE','SUPPORT','MODERATOR') NOT NULL,
  `hire_date` datetime DEFAULT NULL,
  `is_active` tinyint(1) NOT NULL,
  PRIMARY KEY (`staff_id`),
  UNIQUE KEY `user_id` (`user_id`),
  CONSTRAINT `staff_ibfk_1` FOREIGN KEY (`user_id`) REFERENCES `user` (`user_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `staff`
--

LOCK TABLES `staff` WRITE;
/*!40000 ALTER TABLE `staff` DISABLE KEYS */;
/*!40000 ALTER TABLE `staff` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `triage`
--

DROP TABLE IF EXISTS `triage`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `triage` (
  `triage_id` binary(16) NOT NULL,
  `bug_id` binary(16) NOT NULL,
  `triage_team_id` binary(16) DEFAULT NULL,
  `ai_similarity` float DEFAULT NULL,
  `ai_cvss` varchar(10) DEFAULT NULL,
  `ai_severity` enum('NONE','LOW','MEDIUM','HIGH','CRITICAL') DEFAULT NULL,
  `ai_summary` text DEFAULT NULL,
  `triage_comment` text DEFAULT NULL,
  `triage_decision` enum('ACCEPTED','REJECTED','DUPLICATE','NEEDS_INFO') DEFAULT NULL,
  `similar_bug_ids` longtext CHARACTER SET utf8mb4 COLLATE utf8mb4_bin DEFAULT NULL CHECK (json_valid(`similar_bug_ids`)),
  `review_status` enum('PENDING','COMPLETED') NOT NULL,
  `reviewed_at` datetime DEFAULT NULL,
  `created_at` datetime NOT NULL,
  PRIMARY KEY (`triage_id`),
  UNIQUE KEY `bug_id` (`bug_id`),
  KEY `triage_team_id` (`triage_team_id`),
  CONSTRAINT `triage_ibfk_1` FOREIGN KEY (`bug_id`) REFERENCES `bug` (`bug_id`),
  CONSTRAINT `triage_ibfk_2` FOREIGN KEY (`triage_team_id`) REFERENCES `triage_team` (`triage_team_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `triage`
--

LOCK TABLES `triage` WRITE;
/*!40000 ALTER TABLE `triage` DISABLE KEYS */;
/*!40000 ALTER TABLE `triage` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `triage_team`
--

DROP TABLE IF EXISTS `triage_team`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `triage_team` (
  `triage_team_id` binary(16) NOT NULL,
  `team_name` varchar(255) NOT NULL,
  PRIMARY KEY (`triage_team_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `triage_team`
--

LOCK TABLES `triage_team` WRITE;
/*!40000 ALTER TABLE `triage_team` DISABLE KEYS */;
/*!40000 ALTER TABLE `triage_team` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `user`
--

DROP TABLE IF EXISTS `user`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `user` (
  `user_id` binary(16) NOT NULL,
  `email` varchar(255) NOT NULL,
  `password_hash` varchar(255) NOT NULL,
  `full_name` varchar(255) NOT NULL,
  `username` varchar(100) NOT NULL,
  `phone_number` varchar(50) DEFAULT NULL,
  `mfa_enabled` tinyint(1) NOT NULL,
  `totp_secret` varchar(64) DEFAULT NULL,
  `notification_preference` enum('EMAIL','SMS','BOTH','NONE') NOT NULL,
  `is_active` tinyint(1) NOT NULL,
  `is_verified` tinyint(1) NOT NULL,
  `abuse_score` int(11) NOT NULL,
  `created_at` datetime NOT NULL,
  `updated_at` datetime NOT NULL,
  `last_login` datetime DEFAULT NULL,
  `deleted_at` datetime DEFAULT NULL,
  `user_type` enum('RESEARCHER','ORG_MEMBER','STAFF','ADMIN') NOT NULL,
  PRIMARY KEY (`user_id`),
  UNIQUE KEY `ix_user_email` (`email`),
  UNIQUE KEY `ix_user_username` (`username`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `user`
--

LOCK TABLES `user` WRITE;
/*!40000 ALTER TABLE `user` DISABLE KEYS */;
INSERT INTO `user` VALUES ('L=W∫X^iÄÇ¨πÕ	G','testuser@cypher.com','$2b$12$BnvNIsCf268T/cc0a4Sxd.c5IMZTzFt1nd3I8r4Rsi3.PKXwlija.','Test User','testuser',NULL,0,NULL,'EMAIL',1,1,0,'2026-03-15 21:31:36','2026-03-15 21:31:36',NULL,NULL,'RESEARCHER');
/*!40000 ALTER TABLE `user` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `verification_document`
--

DROP TABLE IF EXISTS `verification_document`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `verification_document` (
  `document_id` binary(16) NOT NULL,
  `user_id` binary(16) NOT NULL,
  `file_path` varchar(500) NOT NULL,
  `document_type` enum('PASSPORT','NATIONAL_ID','BUSINESS_REG','OTHER') NOT NULL,
  `submitted_at` datetime NOT NULL,
  `verified_at` datetime DEFAULT NULL,
  `verified_by_user_id` binary(16) DEFAULT NULL,
  `verification_status` enum('PENDING','APPROVED','REJECTED') NOT NULL,
  `admin_feedback` text DEFAULT NULL,
  PRIMARY KEY (`document_id`),
  KEY `user_id` (`user_id`),
  KEY `verified_by_user_id` (`verified_by_user_id`),
  CONSTRAINT `verification_document_ibfk_1` FOREIGN KEY (`user_id`) REFERENCES `user` (`user_id`),
  CONSTRAINT `verification_document_ibfk_2` FOREIGN KEY (`verified_by_user_id`) REFERENCES `user` (`user_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `verification_document`
--

LOCK TABLES `verification_document` WRITE;
/*!40000 ALTER TABLE `verification_document` DISABLE KEYS */;
/*!40000 ALTER TABLE `verification_document` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `vulnerability_report`
--

DROP TABLE IF EXISTS `vulnerability_report`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `vulnerability_report` (
  `report_id` binary(16) NOT NULL,
  `researcher_id` binary(16) NOT NULL,
  `program_id` binary(16) NOT NULL,
  `title` varchar(500) NOT NULL,
  `overview` text NOT NULL,
  `total_bugs_submitted` int(11) NOT NULL,
  `account_details` blob DEFAULT NULL,
  `created_at` datetime NOT NULL,
  `submitted_at` datetime DEFAULT NULL,
  `updated_at` datetime NOT NULL,
  `status` enum('DRAFT','SUBMITTED','IN_REVIEW','NEEDS_INFO','ACCEPTED','REJECTED','RESOLVED','DISPUTED') NOT NULL,
  PRIMARY KEY (`report_id`),
  KEY `program_id` (`program_id`),
  KEY `researcher_id` (`researcher_id`),
  CONSTRAINT `vulnerability_report_ibfk_1` FOREIGN KEY (`program_id`) REFERENCES `program` (`program_id`),
  CONSTRAINT `vulnerability_report_ibfk_2` FOREIGN KEY (`researcher_id`) REFERENCES `researcher` (`researcher_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `vulnerability_report`
--

LOCK TABLES `vulnerability_report` WRITE;
/*!40000 ALTER TABLE `vulnerability_report` DISABLE KEYS */;
/*!40000 ALTER TABLE `vulnerability_report` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `wallet`
--

DROP TABLE IF EXISTS `wallet`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `wallet` (
  `wallet_id` binary(16) NOT NULL,
  `user_id` binary(16) DEFAULT NULL,
  `organization_id` binary(16) DEFAULT NULL,
  `current_balance` decimal(15,2) NOT NULL,
  `currency_code` varchar(3) NOT NULL,
  `last_updated_at` datetime NOT NULL,
  `is_active` tinyint(1) NOT NULL,
  PRIMARY KEY (`wallet_id`),
  KEY `currency_code` (`currency_code`),
  KEY `organization_id` (`organization_id`),
  KEY `user_id` (`user_id`),
  CONSTRAINT `wallet_ibfk_1` FOREIGN KEY (`currency_code`) REFERENCES `currency` (`currency_code`),
  CONSTRAINT `wallet_ibfk_2` FOREIGN KEY (`organization_id`) REFERENCES `organization` (`organization_id`),
  CONSTRAINT `wallet_ibfk_3` FOREIGN KEY (`user_id`) REFERENCES `user` (`user_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `wallet`
--

LOCK TABLES `wallet` WRITE;
/*!40000 ALTER TABLE `wallet` DISABLE KEYS */;
INSERT INTO `wallet` VALUES ('KT√¶ôùZ:∂`“,®{H3','L=W∫X^iÄÇ¨πÕ	G',NULL,0.00,'USD','2026-03-15 21:31:36',1);
/*!40000 ALTER TABLE `wallet` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `withdrawal`
--

DROP TABLE IF EXISTS `withdrawal`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `withdrawal` (
  `withdrawal_id` binary(16) NOT NULL,
  `wallet_id` binary(16) NOT NULL,
  `amount` decimal(15,2) NOT NULL,
  `currency` varchar(3) NOT NULL,
  `status` enum('PENDING','PROCESSING','COMPLETED','FAILED','CANCELLED') NOT NULL,
  `method` enum('BANK_TRANSFER','MOBILE_WALLET') NOT NULL,
  `account_details` text DEFAULT NULL,
  `created_at` datetime NOT NULL,
  `processed_at` datetime DEFAULT NULL,
  PRIMARY KEY (`withdrawal_id`),
  KEY `currency` (`currency`),
  KEY `wallet_id` (`wallet_id`),
  CONSTRAINT `withdrawal_ibfk_1` FOREIGN KEY (`currency`) REFERENCES `currency` (`currency_code`),
  CONSTRAINT `withdrawal_ibfk_2` FOREIGN KEY (`wallet_id`) REFERENCES `wallet` (`wallet_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `withdrawal`
--

LOCK TABLES `withdrawal` WRITE;
/*!40000 ALTER TABLE `withdrawal` DISABLE KEYS */;
/*!40000 ALTER TABLE `withdrawal` ENABLE KEYS */;
UNLOCK TABLES;
/*!40103 SET TIME_ZONE=@OLD_TIME_ZONE */;

/*!40101 SET SQL_MODE=@OLD_SQL_MODE */;
/*!40014 SET FOREIGN_KEY_CHECKS=@OLD_FOREIGN_KEY_CHECKS */;
/*!40014 SET UNIQUE_CHECKS=@OLD_UNIQUE_CHECKS */;
/*!40101 SET CHARACTER_SET_CLIENT=@OLD_CHARACTER_SET_CLIENT */;
/*!40101 SET CHARACTER_SET_RESULTS=@OLD_CHARACTER_SET_RESULTS */;
/*!40101 SET COLLATION_CONNECTION=@OLD_COLLATION_CONNECTION */;
/*!40111 SET SQL_NOTES=@OLD_SQL_NOTES */;

-- Dump completed on 2026-03-15 23:33:40
