# Cypher VPN – Complete Setup & Troubleshooting Log

## Document Metadata
- **Type:** Documentation
- **Tags:** `documentation`, `vpn-troubleshooting-log`, `cypher`
- **Relationships:** Depends on platform context and complements implementation references.
- **Related Links:** [README](README.md), [CONTEXT](CONTEXT.md), [ARCHITECTURE](ARCHITECTURE.md)
- **Last Updated:** 2026-05-09

> **Date:** 2026-05-04  
> **Session goal:** Get a live WireGuard VPN tunnel working end-to-end between a researcher's Windows machine and the Cypher GCP VPN server.

---

## 1. Infrastructure Summary

### GCP Server
| Property | Value |
|----------|-------|
| Instance name | `cypher-vpn` |
| External IP | `35.202.69.61` |
| Internal IP | `10.128.0.2` |
| Network interface | `ens4` (NOT `eth0`) |
| VPN software | `wg-easy` v11 (Docker, `ghcr.io/wg-easy/wg-easy`) |

### wg-easy Docker Config (final working)
```bash
sudo docker run -d \
  --name=wg-easy \
  --cap-add=NET_ADMIN \
  --cap-add=SYS_MODULE \
  --network=host \                          # CRITICAL: host networking, not bridge
  -e WG_HOST=35.202.69.61 \
  -e PASSWORD_HASH='$2a$12$lBv5D1wedsSAkSolesaMNO/F1YBzE6FSD.nWiqZjCdyjE7K1Jy.Fq' \
  -e WG_PORT=443 \                          # Changed from 51820 to bypass ISP blocks
  -e WG_DEFAULT_ADDRESS=10.100.0.x \
  -e WG_DEFAULT_DNS=10.100.0.1,1.1.1.1 \
  -v ~/.wg-easy:/etc/wireguard \
  --restart unless-stopped \
  ghcr.io/wg-easy/wg-easy
```

### Server WireGuard State
```
interface: wg0
  public key: LyTo4JpH+oGuCAMJYF8jjc2EZxyaxddZjHIXed4w2EU=
  private key: (hidden)
  listening port: 443       # was 51820, changed during troubleshooting

peer: yVOJly2C/vfdffK7FytMVgJnwXyMMRhpJ3HPNialAF4=
  preshared key: (hidden)
  allowed ips: 10.100.0.2/32

wg0 interface IP: 10.100.0.1/24
```

### wg-easy API Credentials
| Property | Value |
|----------|-------|
| URL | `http://35.202.69.61:51821` |
| Password | `CypherVPN2024!` |
| Auth endpoint | `POST /api/session` |
| Peer list | `GET /api/wireguard/client` |
| Create peer | `POST /api/wireguard/client` (body: `{"name": "...", "address": "..."}`) |
| Delete peer | `DELETE /api/wireguard/client/{id}` |
| Download conf | `GET /api/wireguard/client/{id}/configuration` |

---

## 2. Client VPN Config (Researcher Peer)

### Registered Peer
| Property | Value |
|----------|-------|
| Peer name | `cypher_vpn_omar` |
| Client VPN IP | `10.100.0.2/32` |
| Client public key | `yVOJly2C/vfdffK7FytMVgJnwXyMMRhpJ3HPNialAF4=` |
| Client private key | `SKKNRaKUsLfYHBsMw4d5HPVgVl+5KxR320ZuljfJpmI=` |
| Preshared key | `P+bdEAbj+5/tFIkA0ZxpBXaXb/1XOt8E9TvxTHgPhcc=` |

### WireGuard `.conf` File (Windows WireGuard app)
```ini
[Interface]
PrivateKey = SKKNRaKUsLfYHBsMw4d5HPVgVl+5KxR320ZuljfJpmI=
Address = 10.100.0.2/32
DNS = 10.100.0.1, 1.1.1.1

[Peer]
PublicKey = LyTo4JpH+oGuCAMJYF8jjc2EZxyaxddZjHIXed4w2EU=
PresharedKey = P+bdEAbj+5/tFIkA0ZxpBXaXb/1XOt8E9TvxTHgPhcc=
Endpoint = 35.202.69.61:443
AllowedIPs = 10.100.0.0/16
PersistentKeepalive = 25
```

---

## 3. GCP Firewall Rules

| Name | Protocol | Port | Direction | Source | Status |
|------|----------|------|-----------|--------|--------|
| `allow-wg-easy` | TCP | 51821 | Ingress | 0.0.0.0/0 | ✅ Active |
| `allow-wireguard-udp` | UDP | 51820 | Ingress | 0.0.0.0/0 | ✅ Active |
| `allow-wireguard-443` | UDP | 443 | Ingress | 0.0.0.0/0 | ✅ Active |

> **Note:** All rules apply to all instances (no tag filter), priority 1000, default network.

---

## 4. Backend Code Changes

### `vpn_service.py`
- Added `_wg_easy_get_peer_config(session, peer_name)` — downloads the complete `.conf` file from wg-easy (with correct matching private key already embedded)
- Fixed `_wg_easy_session()` to handle HTTP 200 + `{success: true}` auth response (wg-easy v11)
- Fixed all API paths to `/api/wireguard/client`

### `testing.py`
- Added imports: `_wg_easy_session`, `_wg_easy_get_peer_config`
- Credentials endpoint now fetches **real `.conf` from wg-easy** (primary) instead of template with placeholder key (fallback)

### Root cause of key mismatch (original bug)
wg-easy auto-generates its own keypair when a peer is created. The old code served a `.conf` with `<YOUR_PRIVATE_KEY>` placeholder. Researchers replaced it with their own keys. The server had its own generated key → **key mismatch → 0 B received**.

Fix: fetch the complete conf from wg-easy's `/api/wireguard/client/{id}/configuration` endpoint which has the correct matching private key already embedded.

---

## 5. Troubleshooting Timeline & Findings

### Problem: `transfer: 0 B received, X B sent` — handshake never completes

#### Step 1: Server had 0 peers registered
- Old backend code had broken API paths for wg-easy v11
- Peers were never actually created on the server
- **Fix:** Corrected API paths and manually registered peer via `register_peer.py`

#### Step 2: WSL2 networking issue
- Tested from WSL2: `sudo wg-quick up cypher`
- `sudo tcpdump -i any -n udp port 51820` on GCP VM: **0 packets captured**
- WSL2 uses Hyper-V virtual NAT — WireGuard UDP packets never left the Windows machine
- **Fix:** Switched to Windows native WireGuard app

#### Step 3: Docker bridge networking issue
- Container ran with `-p 51820:51820/udp` (bridge mode)
- Docker's NAT may not properly handle WireGuard handshake timing
- **Fix:** Recreated container with `--network=host` — WireGuard binds directly to host interface

#### Step 4: Port 51820 possibly blocked by ISP/router
- Even with host networking, tcpdump showed 0 packets for UDP 51820
- **Fix:** Changed wg-easy port to 443 (UDP 443 is QUIC/HTTP3 and rarely blocked)

#### Step 5: Home network confirmed blocking VPN
- `Find-NetRoute -RemoteIPAddress 35.202.69.61` showed `NextHop: 192.168.1.1` (home router)
- Even on UDP 443, tcpdump showed 0 packets
- Switched to mobile hotspot: `NextHop: 10.199.190.99`
- **Status at session end:** tcpdump result on UDP 443 with mobile hotspot pending

---

## 6. Diagnostic Commands Reference

### On GCP VM
```bash
# Check what's listening on VPN port
sudo ss -ulnp | grep 443

# Check WireGuard status and peer handshakes
sudo wg show

# Check wg0 interface IP
ip addr show wg0

# Capture incoming UDP packets (replace 443 with your port)
sudo tcpdump -i any -n udp port 443 -c 10

# Check iptables (BOTH modern and legacy)
sudo iptables -L INPUT -n -v
sudo iptables-legacy -L INPUT -n -v
sudo iptables-legacy -L FORWARD -n -v

# Check UFW
sudo ufw status

# Find correct network interface name
ip link show | grep -E "^[0-9]"

# Check Docker network mode
sudo docker inspect wg-easy | grep -i network
```

### On Windows (Admin PowerShell)
```powershell
# Check routing to VPN server
Find-NetRoute -RemoteIPAddress 35.202.69.61 | Select InterfaceAlias, NextHop

# Check WireGuard firewall rules
Get-NetFirewallRule | Where-Object {$_.DisplayName -like "*WireGuard*"} | Select DisplayName, Enabled, Direction, Action

# Test TCP connectivity (note: WireGuard is UDP so this always "fails")
Test-NetConnection -ComputerName 35.202.69.61 -Port 443 -InformationLevel Detailed

# Add firewall rules for WireGuard
New-NetFirewallRule -DisplayName "WireGuard UDP 443 In" -Direction Inbound -Protocol UDP -RemotePort 443 -Action Allow
New-NetFirewallRule -DisplayName "WireGuard UDP 443 Out" -Direction Outbound -Protocol UDP -RemotePort 443 -Action Allow

# Send a raw UDP test packet (use while tcpdump runs on server)
$udpClient = New-Object System.Net.Sockets.UdpClient
$udpClient.Connect("35.202.69.61", 443)
$bytes = [System.Text.Encoding]::ASCII.GetBytes("test")
$udpClient.Send($bytes, $bytes.Length)
$udpClient.Close()
```

### On WSL2
```bash
# Check WireGuard tunnel status
sudo wg show

# Bring tunnel up/down
sudo wg-quick up cypher
sudo wg-quick down cypher

# View current conf
sudo cat /etc/wireguard/cypher.conf

# Test connectivity through tunnel
ping -c 3 10.100.0.1
```

---

## 7. wg-easy API Usage (Python)

```python
import requests

WG_EASY_URL = "http://35.202.69.61:51821"
PASSWORD = "CypherVPN2024!"

# Authenticate
s = requests.Session()
r = s.post(f"{WG_EASY_URL}/api/session", json={"password": PASSWORD}, timeout=8)
# Returns: {"success": true}  (HTTP 200)

# List all peers
peers = s.get(f"{WG_EASY_URL}/api/wireguard/client", timeout=8).json()

# Create a peer
r = s.post(f"{WG_EASY_URL}/api/wireguard/client",
           json={"name": "researcher_name", "address": "10.100.0.X"}, timeout=8)

# Download complete .conf for a peer (has correct PrivateKey embedded)
peer_id = peers[0]["id"]
conf = s.get(f"{WG_EASY_URL}/api/wireguard/client/{peer_id}/configuration", timeout=8)
print(conf.text)  # Complete ready-to-use WireGuard .conf

# Delete a peer
s.delete(f"{WG_EASY_URL}/api/wireguard/client/{peer_id}", timeout=8)
```

---

## 8. Remaining Issue & Next Steps

### Current Status
- ✅ Server running correctly (`wg0` up, peer registered, listening on UDP 443)
- ✅ GCP firewall rules correct
- ✅ Client `.conf` correct with matching keys
- ✅ Windows WireGuard app sending packets
- ❌ `0 B received` — handshake not completing
- ❓ **tcpdump result on UDP 443 from mobile hotspot not yet confirmed**

### Likely Cause
The home Wi-Fi ISP/router (`192.168.1.1`) is blocking WireGuard UDP. Mobile hotspot (`10.199.190.99`) test was in progress at session end.

### Next Steps (in order)
1. **Confirm mobile hotspot tcpdump result** — run `sudo tcpdump -i any -n udp port 443 -c 5` on GCP VM while WireGuard app is active on hotspot
2. **If hotspot works** → home ISP/router is blocking. Options:
   - Log into router (`192.168.1.1`) → disable SPI firewall / enable VPN passthrough
   - Contact ISP about VPN UDP blocking
3. **If hotspot also fails** → check `iptables-legacy -L INPUT -n -v` on GCP VM for hidden DROP rules
4. **If ISP confirmed blocking** → implement AmneziaWG or stunnel to obfuscate WireGuard traffic as regular HTTPS

### Alternative Approach If All Else Fails
Use **AmneziaWG** (obfuscated WireGuard) — wraps WireGuard handshake to look like random noise, bypasses all DPI-based VPN blocking:
- Server: `docker run -d amnezia/amneziawg`
- Client: AmneziaWG Windows client (drop-in replacement for WireGuard)

---

## 9. Key Lessons Learned

| # | Lesson |
|---|--------|
| 1 | **Always use `--network=host`** for wg-easy — bridge networking causes silent UDP failures |
| 2 | **Never serve a `.conf` with placeholder keys** — wg-easy generates its own keypair; use `/api/wireguard/client/{id}/configuration` to get the real conf |
| 3 | **WSL2 cannot reliably run WireGuard** — use the native Windows WireGuard app |
| 4 | **Port 51820 is often blocked** — use UDP 443 as default VPN port |
| 5 | **`iptables-legacy` can have hidden rules** — always check both `iptables` and `iptables-legacy` |
| 6 | **GCP external IP (`35.202.69.61`) requires Cloud Firewall rules** — iptables on the VM is not enough |
| 7 | **tcpdump on `ens4` (not `eth0`)** — GCP VMs use `ens4` as the primary NIC |
| 8 | **wg-easy auth returns HTTP 200** (not 204) — check `{"success": true}` in body |

---

## Session 2 — 2026-05-04: VPN Analysis, GCP Setup & wg-easy v14 Fixes

### 10. VPN Code Analysis — Real or Mock?

#### Summary
The Cypher backend VPN implementation is **production-ready skeleton code** — logic is fully written but was not connected to a real server.

| Component | Status |
|-----------|--------|
| `vpn_service.py` — WireGuard config generation | Real code |
| `vpn_service.py` — TOTP/MFA via `pyotp` | Real and functional |
| `vpn_service.py` — Device compliance evaluation | Real code |
| `vpn_service.py` — Anomaly detection | Real code |
| `testing.py` — Full REST API (8 endpoints) | Real code |
| `ai_vpn_tester.py` — AI VPN tester | **Explicitly mocked** (`time.sleep()`, hardcoded IPs) |
| WireGuard management API calls | **Placeholder** — comments say "call API here" |
| `VPN_SERVER_ENDPOINT` | Placeholder `vpn.cypher.io:51820` |
| `VPN_SERVER_PUBLIC_KEY` | Placeholder `<SERVER_PUBLIC_KEY>` |
| Firebase | **None** — Firebase is not used anywhere in this project |

#### Code changes made in this session

**`cypher-backend/app/config.py`** — added wg-easy management API settings:
```python
# ── wg-easy Management API (optional — enables peer auto-add/remove) ─
WG_EASY_URL: str = ""          # e.g. http://1.2.3.4:51821
WG_EASY_PASSWORD: str = ""     # admin password set when running wg-easy
```

**`cypher-backend/app/services/vpn_service.py`** — wired up real wg-easy API calls:
- Added `_wg_easy_session()` — authenticates with wg-easy REST API
- Added `_wg_easy_add_peer()` — registers a peer on the live WireGuard server
- Added `_wg_easy_remove_peer()` — removes a peer by name
- Updated `generate_vpn_credentials()` — calls `_wg_easy_add_peer()` if `WG_EASY_URL` is configured
- Removed unused imports: `secrets`, `hashlib`, `timedelta`

---

### 11. Firebase Clarification

**Firebase is NOT a VPS provider.** Firebase is Google's mobile/web app platform (Auth, Firestore, Hosting). It cannot run a WireGuard server.

The correct path: Firebase projects are backed by **Google Cloud Platform (GCP)**. GCP has **Compute Engine** (real Linux VMs) which can run WireGuard.

---

### 12. GCP VM Discovery

The user ran diagnostics in **Google Cloud Shell** (browser terminal) instead of the actual VM.  
Cloud Shell is ephemeral — no persistent IP, no open ports, cannot host a server.

Command to find and SSH into the real VM from Cloud Shell:
```bash
gcloud compute instances list
# Output showed: cypher-vpn  us-central1-a  e2-micro  10.128.0.2  35.202.69.61  RUNNING

gcloud compute ssh cypher-vpn --zone=us-central1-a
```

---

### 13. VM Diagnostic Results (on real VM)

| Property | Value |
|----------|-------|
| External IP | `35.202.69.61` |
| OS | Ubuntu 22.04.5 LTS |
| Network interface | `ens4` |
| WireGuard tools | Installed (`v1.0.20210914`) |
| Server public key | `mU4GBUEcLiKwS2qTIhzcbd8GwHxXAkqBYdMLzTjXXgE=` |
| `wg0.conf` | Existed and correct |
| Docker | Not installed |
| wg-easy | Not running |
| Port 51820 | UDP listening (WireGuard was already up) |
| UFW | Inactive |

---

### 14. Setup Errors & Fixes

#### Error 1: `wg0 already exists`
```
Job for wg-quick@wg0.service failed
wg-quick: 'wg0' already exists
```
**Cause:** WireGuard interface was already brought up manually; `systemctl start` tried to create it again.  
**Fix:** The interface was already running — `sudo wg show` confirmed it. No action needed.

#### Error 2: `address already in use` (wg-easy port conflict)
```
failed to bind host port 0.0.0.0:51820/udp: address already in use
```
**Cause:** WireGuard was listening on 51820 and wg-easy (bridge mode) tried to bind the same port.  
**Fix:**
```bash
sudo wg-quick down wg0
sudo systemctl disable wg-quick@wg0   # wg-easy will manage WireGuard from now on
docker rm wg-easy
# Re-run wg-easy
```

#### Error 3: wg-easy v14 rejects `PASSWORD` env var
```
Error: DO NOT USE PASSWORD ENVIRONMENT VARIABLE. USE PASSWORD_HASH INSTEAD.
```
**Cause:** wg-easy v14+ removed plain-text `PASSWORD` support — requires bcrypt hash.  
**Fix:** Generate hash using the wg-easy image itself:
```bash
docker run --rm ghcr.io/wg-easy/wg-easy wgpw 'CypherVPN2024!'
# Output: PASSWORD_HASH='$2a$12$lBv5D1wedsSAkSolesaMNO/F1YBzE6FSD.nWiqZjCdyjE7K1Jy.Fq'
```
Then use `-e PASSWORD_HASH='...'` (keep in single quotes — hash contains `$` signs).

#### Error 4: Invalid `WG_DEFAULT_ADDRESS=10.100.x.x`
```
Error: inet prefix is expected rather than "10.100.1.x/24".
```
**Cause:** wg-easy only substitutes the **last** octet. Two `x` values left the second one as literal `x`.  
**Fix:** Use `WG_DEFAULT_ADDRESS=10.100.0.x` (one `x` only, at the end).

---

### 15. Final wg-easy Run Command (Session 2 state)

```bash
docker run -d \
  --name=wg-easy \
  --cap-add=NET_ADMIN \
  --cap-add=SYS_MODULE \
  -e WG_HOST=35.202.69.61 \
  -e PASSWORD_HASH='$2a$12$lBv5D1wedsSAkSolesaMNO/F1YBzE6FSD.nWiqZjCdyjE7K1Jy.Fq' \
  -e WG_PORT=51820 \
  -e WG_DEFAULT_ADDRESS=10.100.0.x \
  -e WG_DEFAULT_DNS=10.100.0.1,1.1.1.1 \
  -v ~/.wg-easy:/etc/wireguard \
  -p 51820:51820/udp \
  -p 51821:51821/tcp \
  --restart unless-stopped \
  ghcr.io/wg-easy/wg-easy
```

> **Status at session end:** Container was re-run with correct `PASSWORD_HASH` and `WG_DEFAULT_ADDRESS=10.100.0.x`. Awaiting confirmation that it starts successfully.

---

### 16. `.env` Values to Set Once wg-easy Is Confirmed Running

```env
VPN_SERVER_ENDPOINT=35.202.69.61:51820
VPN_SERVER_PUBLIC_KEY=mU4GBUEcLiKwS2qTIhzcbd8GwHxXAkqBYdMLzTjXXgE=
WG_EASY_URL=http://35.202.69.61:51821
WG_EASY_PASSWORD=CypherVPN2024!
```
