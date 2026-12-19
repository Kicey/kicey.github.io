---
date: 2026-12-19
description: Build an Ubuntu 26.04 template in Proxmox VE with SSH keys, automatic disk expansion, and a guest agent that reports each clone's IP address.
---

# Create Ubuntu VMs on Proxmox with a Cloud-Init Template

When I need a new Ubuntu VM, I clone a Proxmox template, start the VM, and log in over SSH. Cloud-init sets up my account and SSH key, expands the root filesystem, and installs the QEMU Guest Agent on first boot.

{/* truncate */}

I tested this on **Proxmox VE 9.2** with **Ubuntu Server 26.04 LTS** on a single x86-64 node. The template stays powered off. Each clone gets its own hostname and network configuration from Proxmox.

## 1. Download a bootable disk

An installer ISO boots an installer. An Ubuntu cloud image already contains an installed OS, so the image itself becomes the VM's system disk.

In **Datacenter → Storage**, check that you have directory storage with **Import** and **Snippets** enabled. I use `os-images-dir` for both and an LVM-thin pool called `vmd-lvm` for VM disks. Substitute your storage IDs, bridge, and an unused VM ID for `9000`.

Under your node, open **os-images-dir → Import → Download from URL**. Use this [official Ubuntu release](https://cloud-images.ubuntu.com/releases/26.04/release/):

```text
https://cloud-images.ubuntu.com/releases/26.04/release/ubuntu-26.04-server-cloudimg-amd64.img
```

Click **Query URL**, then set **File name** to `ubuntu-26.04-server-cloudimg-amd64.qcow2`. This particular `.img` is already QCOW2. Renaming it lets the import dialog recognize it; changing a file extension doesn't convert a disk.

Under **Advanced**, keep certificate verification enabled and select **SHA-256**. Copy the hash for the original `.img` filename from [SHA256SUMS](https://cloud-images.ubuntu.com/releases/26.04/release/SHA256SUMS). The release directory gets refreshed, so use the current hash. Download and check the task log for `checksum verified` and `TASK OK`.

## 2. Create the VM without booting it

Open **Create VM**. These are the settings I used:

| Tab | Settings |
| --- | --- |
| General | ID `9000`, name `ubuntu-2604-cloud-template` |
| OS | **Do not use any media**, Linux |
| System | `q35`, SeaBIOS, VirtIO SCSI single, enable **QEMU Agent** |
| Disks | Remove the wizard's proposed empty disk, then click **Import** |
| CPU | 1 socket, 2 cores, type `host` for my single node |
| Memory | 2048 MiB |
| Network | VirtIO on `vmbr0`, connected to a LAN with DHCP |

On **Disks**, select `os-images-dir` as **Import Storage**, choose the downloaded image, and set **Target Storage** to `vmd-lvm`. Use **SCSI 0**, enable **IO thread**, and enable **Discard** for LVM-thin. The target format is raw on this pool. Proxmox handles the conversion.

![Proxmox Disks tab with the Ubuntu image imported from os-images-dir to vmd-lvm as scsi0](./proxmox_ubuntu_vm_template.assets/import-disk.png)

On **Confirm**, leave **Start after created** unchecked. Click **Finish** and wait for the import to complete. We want each clone to run the image's first-boot setup for itself.

## 3. Prepare the disk, console, and SSH access

With VM 9000 stopped:

1. **Hardware → Add → CloudInit Drive**: choose `vmd-lvm` and a free slot. I used `ide0` because the empty CD/DVD drive occupied `ide2`. Proxmox attaches the configuration as a small virtual CD-ROM.
2. **Hardware → Hard Disk (scsi0) → Disk Action → Resize**: enter the **increment**, not the final size. My image started at 3584 MiB (3.5 GiB), so I added `60.5` GiB to reach 64 GiB. Check your own starting size first.
3. **Options → Boot Order**: put `scsi0` first.
4. **Hardware → Add → Serial Port**: add port `0`, then set **Display** to **Serial terminal 0**. This lets you watch cloud-init work before SSH is available.

Open **Cloud-Init**. Add your SSH **public** key and leave **User** at **Default**. The snippet below supplies the username. Leave **Password** empty on the template. If you want to log in through the Proxmox console, you can set a unique password on each clone before its first boot.

Set `net0` to IPv4 DHCP and, if your LAN advertises IPv6 prefixes, IPv6 Auto (SLAAC). I kept **Upgrade packages** enabled. The clone needs working DNS and access to Ubuntu's package repositories.

![Cloud-Init network settings for net0 with IPv4 DHCP and IPv6 SLAAC selected](./proxmox_ubuntu_vm_template.assets/cloud-init-network.png)

## 4. Install the guest agent on first boot

Checking **QEMU Agent** gives Proxmox a channel to the guest. The `qemu-guest-agent` service inside Ubuntu uses that channel to report the VM's IP addresses to Proxmox.

![System tab of the VM wizard with Qemu Agent enabled below the VirtIO SCSI single controller](./proxmox_ubuntu_vm_template.assets/system.png)

I used [cloud-init vendor-data](https://cloudinit.readthedocs.io/en/latest/explanation/vendordata.html) for the settings shared by every clone. This leaves Proxmox in charge of generating user-data, including the hostname and SSH keys, as well as the network configuration.

In **Node → Shell**, run `pvesm path` to resolve the snippet's storage ID to a path on the host:

```bash
pvesm path os-images-dir:snippets/ubuntu-2604-base-v1.yaml
```

This only prints a path. Create a new file at that path with the following contents, replacing `kicey` with your Linux username:

```yaml
#cloud-config
user:
  name: kicey

ssh_pwauth: false
package_update: true
packages:
  - qemu-guest-agent
```

Why leave **User** at **Default**? When I entered `kicey` in the UI, Proxmox stored `ciuser: kicey` and generated `user: kicey`. Ubuntu accepted that string but reported `degraded done` because the syntax is deprecated. The mapping above overrides the distribution's default username while retaining the account defaults. Leaving `ciuser` unset prevents the generated string from taking precedence.

Creating the file doesn't attach it. On the **Proxmox node**, use `qm set` to point VM 9000's `vendor` data at the snippet. Use the **storage ID**, not the absolute path. Then inspect the saved configuration with `qm config`:

```bash
qm set 9000 --cicustom "vendor=os-images-dir:snippets/ubuntu-2604-base-v1.yaml"
qm config 9000
```

Check for `agent: 1`, the `cicustom` reference, a Cloud-Init drive, and `sshkeys`. There should be no `ciuser` line. If you already have other `cicustom` entries, include them in the same setting to preserve them.

## 5. Convert, clone, and test

Right-click the stopped VM → **Convert to template**. Then right-click the template → **Clone**. Pick a new ID and hostname. I used a **Linked Clone** for the test: it shares the base disk and stores changes separately. Choose **Full Clone** when the new disk should be independent of the template.

![Clone dialog for template 9000 with Linked Clone selected and dev-server-01 as the new hostname](./proxmox_ubuntu_vm_template.assets/linked-clone.png)

### Optional: Set a console password before first boot

If the guest's network fails, you can still reach its login prompt through **Console**. To log in there, select the new VM, open **Cloud-Init → Password**, enter a unique password, and click **OK**. After cloud-init finishes, use the Linux username from the snippet (`kicey` here) and that password at the console prompt.

The top-level `ssh_pwauth: false` in the vendor-data snippet disables SSH password authentication without disabling local console login. Keep your SSH public key configured for remote access. If SSH is all you need, skip the password and start the clone as-is.

### Verify the first boot

Start the clone. Watch **Console** until `cloud-final.service` finishes, then look for the IP under **Summary**. On my fresh clone, the agent started during that first boot without a `runcmd` entry or a reboot.

From your workstation, use `ssh` with your chosen username and the IP shown in Summary:

```bash
ssh kicey@192.0.2.10
```

Inside the guest, check cloud-init's detailed result, the agent's service state, the root filesystem size in human-readable units, and your group memberships:

```bash
cloud-init status --long
systemctl is-active qemu-guest-agent
df -h /
id
```

My test clone reported `extended_status: done`, `errors: []`, `recoverable_errors: {}`, and an `active` agent. The `kicey` account belonged to `sudo`. The 64 GiB disk yielded a 61 GiB root filesystem after boot partitions and filesystem overhead.

If **Summary** stays blank, check **Console** for package download errors and **Options → QEMU Guest Agent** for the host-side setting. A login prompt can appear while cloud-init is still installing packages.

One dependency remains even with a full clone: `cicustom` references a file outside the VM disk. Back it up separately and make it available on any destination node. I keep `v1` in the filename so I can test a new snippet on a disposable clone before changing the template.
