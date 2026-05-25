# Cypher VPN Setup Log

## Document Metadata
- **Type:** Documentation
- **Tags:** `documentation`, `vpn`, `wireguard`, `wg-easy`, `cypher`
- **Relationships:** Complements [docs/VPN.md](docs/VPN.md), [README](README.md), and backend VPN service code.
- **Last Updated:** 2026-05-24

## Current Working Setup

This document describes only the current working production-style setup for the Cypher-managed VPN.

## Infrastructure Summary

### GCP VM
| Property | Value |
|----------|-------|
| Instance name | `cypher-vpn` |
| Project | `cypher-vpn-494214` |
| Zone | `us-central1-a` |
| External IP | `35.202.69.61` |
| Internal IP | `10.128.0.2` |
| Network interface | `ens4` |
| VPN software | `wg-easy` (`ghcr.io/wg-easy/wg-easy`) |

### Required GCE State
| Setting | Required value |
|---------|----------------|
| `canIpForward` | `true` |
| Instance status | `RUNNING` |

Verification:

```bash
gcloud compute instances describe cypher-vpn \
  --zone=us-central1-a \
  --format="get(canIpForward,status)"
```

Expected output:

```text
True    RUNNING
```

### Required Guest OS State

```bash
sudo sysctl -w net.ipv4.ip_forward=1
sudo sh -c 'printf "net.ipv4.ip_forward=1\n" > /etc/sysctl.d/99-ipforward.conf'
sudo sysctl --system
```

### `/etc/hosts` Fix

```bash
sudo sh -c 'printf "127.0.0.1 localhost\n127.0.1.1 cypher-vpn\n" > /etc/hosts'
```

## Active WireGuard / wg-easy Configuration

### Backend-facing values
| Key | Value |
|-----|-------|
| `VPN_SERVER_ENDPOINT` | `35.202.69.61:53` |
| `VPN_SERVER_PUBLIC_KEY` | `LyTo4JpH+oGuCAMJYF8jjc2EZxyaxddZjHIXed4w2EU=` |
| `WG_EASY_URL` | `http://35.202.69.61:51821` |
| `WG_EASY_PASSWORD` | Stored in `cypher-backend/.env` |

### Open ports
| Purpose | Protocol | Port |
|---------|----------|------|
| WireGuard tunnel (migrated) | UDP | `53` |
| wg-easy UI / API | TCP | `51821` |

### GCP firewall requirements
| Rule | Protocol | Port |
|------|----------|------|
| WireGuard ingress (DNS port) | UDP | `53` |
| wg-easy UI ingress | TCP | `51821` |

Example command used to allow port 53 UDP ingress:

```bash
gcloud compute instances add-tags cypher-vpn --zone=us-central1-a --tags=wireguard && (gcloud compute firewall-rules create allow-wireguard-dns --network=default --allow=udp:53 --direction=INGRESS --source-ranges=0.0.0.0/0 --target-tags=wireguard || gcloud compute firewall-rules update allow-wireguard-dns --allow=udp:53 --source-ranges=0.0.0.0/0 --target-tags=wireguard)
```

## resolving Port 53 Host Conflicts (systemd-resolved)

On standard Ubuntu/Debian instances on GCP, `systemd-resolved` binds to UDP port 53, preventing Docker from mapping port 53 to the container. To free up port 53 on the host:

1. Disable the DNS Stub Listener:
   ```bash
   sudo mkdir -p /etc/systemd/resolved.conf.d
   printf "[Resolve]\nDNSStubListener=no\n" | sudo tee /etc/systemd/resolved.conf.d/no-stub.conf
   ```
2. Restart systemd-resolved:
   ```bash
   sudo systemctl restart systemd-resolved
   ```
3. Update symlink for resolv.conf to retain internet access on the host:
   ```bash
   sudo ln -sf /run/systemd/resolve/resolv.conf /etc/resolv.conf
   ```

## wg-easy Container Notes

### Important auth behavior

- The running `wg-easy` image must be started with `PASSWORD_HASH`.
- Starting the container with `PASSWORD` causes it to crash-loop.
- The Cypher backend still logs into the wg-easy HTTP API using the plaintext password from `WG_EASY_PASSWORD` via `POST /api/session`.

### Working container shape

The container must expose these host mappings (mapping UDP host port 53 to container port 51820):

```text
53/udp -> 51820/udp
51821/tcp -> 51821/tcp
```

### Example recovery command

This pattern was used to recover the container with a bcrypt password hash and port 53 mapping:

```bash
sudo bash -lc 'docker rm -f wg-easy >/dev/null 2>&1 || true; HASH="$(docker run --rm --entrypoint node ghcr.io/wg-easy/wg-easy -e '\''console.log(require("bcryptjs").hashSync("YOUR_ADMIN_PASSWORD", 10))'\'')"; mkdir -p /home/cypherplatform/.wg-easy; docker run -d --name wg-easy --restart unless-stopped --cap-add NET_ADMIN --cap-add SYS_MODULE --sysctl net.ipv4.ip_forward=1 --sysctl net.ipv4.conf.all.src_valid_mark=1 -e LANG=en -e WG_HOST=35.202.69.61 -e WG_PORT=53 -e PASSWORD_HASH="$HASH" -v /home/cypherplatform/.wg-easy:/etc/wireguard -p 53:51820/udp -p 51821:51821/tcp ghcr.io/wg-easy/wg-easy'
```

## Backend Integration Expectations

The backend currently expects:

1. `WG_EASY_URL` to be reachable.
2. `WG_EASY_PASSWORD` to authenticate successfully against `POST /api/session`.
3. Peer management on:
   - `GET /api/wireguard/client`
   - `POST /api/wireguard/client`
   - `DELETE /api/wireguard/client/{id}`
   - `GET /api/wireguard/client/{id}/configuration`

## Verification Commands

### VM / container checks

```bash
sudo docker ps --filter name=wg-easy
sudo ss -ulnp | grep 51820
sudo ss -ltnp | grep 51821
sudo docker logs --tail=100 wg-easy
sudo docker exec wg-easy wg show
```

### API checks

```bash
python cypher-backend/test_vpn.py
python cypher-backend/test_conf_download.py
```

## UI Access

Open:

```text
http://35.202.69.61:51821
```

The login password must match the password used to generate the current container `PASSWORD_HASH` and the value configured in `cypher-backend/.env` as `WG_EASY_PASSWORD`.

## Known Good Outcome

When correctly configured:

1. The VM reports `canIpForward=True`.
2. The guest reports `net.ipv4.ip_forward = 1`.
3. `wg-easy` is healthy and listening on `53/udp` (mapped from container `51820/udp`) and `51821/tcp`.
4. The backend can authenticate to wg-easy and fetch peer configs.
5. Generated Cypher-managed VPN access payloads return host `35.202.69.61` and port `53`.
