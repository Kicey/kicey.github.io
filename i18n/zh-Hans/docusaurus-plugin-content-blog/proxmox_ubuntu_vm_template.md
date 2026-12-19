---
date: 2026-12-19
description: 在 Proxmox VE 上制作 Ubuntu 26.04 虚拟机模板，让克隆出的虚拟机自动配置 SSH 公钥、扩展根文件系统并向宿主机报告 IP 地址。
---

# 用 Proxmox 虚拟机模板和 Cloud-Init 快速创建 Ubuntu 虚拟机

需要一台新的 Ubuntu 虚拟机时，我只要在 Proxmox 里克隆模板、启动虚拟机，就可以通过 SSH 登录了。首次启动时，cloud-init 会自动配置用户和 SSH 公钥、扩展根文件系统，并安装 QEMU Guest Agent。

{/* truncate */}

我在一台 x86-64 主机上用 **Proxmox VE 9.2** 和 **Ubuntu Server 26.04 LTS** 验证了这套流程。制作模板时不用启动虚拟机。每台克隆出来的虚拟机都会从 Proxmox 获取自己的主机名和网络配置。

## 1. 下载可以直接启动的磁盘镜像

从安装 ISO 启动，进入的是安装程序。Ubuntu 云镜像里已经装好了操作系统，导入后就能当系统盘用。

先在 **Datacenter → Storage** 确认目录存储已启用 **Import** 和 **Snippets** 两种内容类型。我用 `os-images-dir` 存放镜像和配置片段，用 LVM-thin 存储池 `vmd-lvm` 存放虚拟机磁盘。下文的存储 ID、网桥和虚拟机 ID `9000` 请按实际环境替换。

在节点下打开 **os-images-dir → Import → Download from URL**，填写 [Ubuntu 官方发布目录](https://cloud-images.ubuntu.com/releases/26.04/release/)中的镜像地址：

```text
https://cloud-images.ubuntu.com/releases/26.04/release/ubuntu-26.04-server-cloudimg-amd64.img
```

点击 **Query URL**，再把 **File name** 改为 `ubuntu-26.04-server-cloudimg-amd64.qcow2`。这个 `.img` 文件本身就是 QCOW2 格式，改扩展名是为了让导入界面识别它。改名本身并不会转换磁盘格式。

展开 **Advanced**，保持证书验证开启，选择 **SHA-256**。从 [SHA256SUMS](https://cloud-images.ubuntu.com/releases/26.04/release/SHA256SUMS) 复制原始 `.img` 文件名对应的校验值。发布目录里的镜像会更新，请以下载时的校验值为准。下载后检查任务日志中是否出现 `checksum verified` 和 `TASK OK`。

## 2. 创建虚拟机，先别启动

打开 **Create VM**。以下是我使用的配置：

| 页面 | 配置 |
| --- | --- |
| General | ID `9000`，名称 `ubuntu-2604-cloud-template` |
| OS | **Do not use any media**，Linux |
| System | `q35`、SeaBIOS、VirtIO SCSI single，启用 **QEMU Agent** |
| Disks | 移除向导默认添加的空磁盘，然后点击 **Import** |
| CPU | 1 个插槽、2 个核心，单节点环境下我选了 `host` |
| Memory | 2048 MiB |
| Network | VirtIO，网桥 `vmbr0`，所在局域网提供 DHCP |

在 **Disks** 页面，将 **Import Storage** 设为 `os-images-dir`，选中下载好的镜像，将 **Target Storage** 设为 `vmd-lvm`。使用 **SCSI 0**，启用 **IO thread** 和适用于 LVM-thin 的 **Discard**。目标磁盘显示为 raw 格式，导入时 Proxmox 会自动转换。

![Proxmox 的 Disks 页面：将 Ubuntu 镜像从 os-images-dir 导入 vmd-lvm，作为 scsi0 系统盘](../../../blog/proxmox_ubuntu_vm_template.assets/import-disk.png)

在 **Confirm** 页面，保持 **Start after created** 未勾选。点击 **Finish**，等待导入完成。这样，每台克隆出来的虚拟机都能独立执行镜像的首次启动流程。

## 3. 配置磁盘、控制台和 SSH

让虚拟机 9000 保持关机状态：

1. **Hardware → Add → CloudInit Drive**：选择 `vmd-lvm` 和一个空闲接口。我的 `ide2` 已经被空光驱占用，所以选了 `ide0`。Proxmox 通过这张虚拟光盘把配置交给客户机。
2. **Hardware → Hard Disk (scsi0) → Disk Action → Resize**：输入的是**增量**，不是最终容量。我的镜像初始大小为 3584 MiB（3.5 GiB），要扩到 64 GiB，就填 `60.5` GiB。请先确认自己的初始容量。
3. **Options → Boot Order**：把 `scsi0` 放在第一位。
4. **Hardware → Add → Serial Port**：添加串口 `0`，再把 **Display** 设为 **Serial terminal 0**。这样即使还不能通过 SSH 登录，也可以观察 cloud-init 的执行过程。

打开 **Cloud-Init**，添加自己的 SSH **公钥**，**User** 保持 **Default**。用户名由下一节的配置片段提供。模板的 **Password** 留空。如果需要通过 Proxmox 控制台登录，可以在每台克隆出来的虚拟机首次启动前，分别设置不同的密码。

为 `net0` 启用 IPv4 DHCP；如果局域网通过路由通告发布 IPv6 前缀，可以选择 IPv6 Auto（SLAAC）。我保留了 **Upgrade packages**。首次启动时，虚拟机需要能解析域名并访问 Ubuntu 软件源。

![Cloud-Init 的 net0 网络设置：IPv4 选择 DHCP，IPv6 选择 SLAAC](../../../blog/proxmox_ubuntu_vm_template.assets/cloud-init-network.png)

## 4. 首次启动时自动安装 Guest Agent

勾选 **QEMU Agent** 后，Proxmox 会为客户机提供一个通信通道。Ubuntu 里的 `qemu-guest-agent` 服务通过这个通道向 Proxmox 报告虚拟机的 IP 地址。

![创建虚拟机向导的 System 页面：在 VirtIO SCSI single 控制器下方勾选 Qemu Agent](../../../blog/proxmox_ubuntu_vm_template.assets/system.png)

我用 [cloud-init vendor-data](https://cloudinit.readthedocs.io/en/latest/explanation/vendordata.html) 保存所有克隆共用的设置。这样，Proxmox 仍然可以为每台虚拟机生成包含主机名和 SSH 公钥的 user-data，以及独立的网络配置。

打开 **节点 → Shell**，用 `pvesm path` 把配置片段的存储卷标识解析为宿主机上的路径：

```bash
pvesm path os-images-dir:snippets/ubuntu-2604-base-v1.yaml
```

这条命令只输出路径。请在该路径新建文件，写入以下内容，把 `kicey` 换成自己的 Linux 用户名：

```yaml
#cloud-config
user:
  name: kicey

ssh_pwauth: false
package_update: true
packages:
  - qemu-guest-agent
```

为什么 **User** 要保留 **Default**？我在界面中填写 `kicey` 后，Proxmox 保存了 `ciuser: kicey`，并生成了 `user: kicey`。Ubuntu 仍然接受这种字符串写法，但由于它已被弃用，cloud-init 的状态变成了 `degraded done`。上面改用映射，只覆盖发行版默认账户的用户名，保留其他默认设置。清空 `ciuser` 就能避免 Proxmox 生成的字符串覆盖这段配置。

创建文件并不会自动关联虚拟机。在 **Proxmox 节点**上，用 `qm set` 将虚拟机 9000 的 `vendor` 指向这个片段。这里用**存储卷标识**而不是绝对路径。再用 `qm config` 查看保存后的配置：

```bash
qm set 9000 --cicustom "vendor=os-images-dir:snippets/ubuntu-2604-base-v1.yaml"
qm config 9000
```

确认能看到 `agent: 1`、`cicustom` 引用、Cloud-Init 驱动器和 `sshkeys`，并且没有 `ciuser`。如果已有其他 `cicustom` 配置项，请在同一次设置中一并保留。

## 5. 转成模板，克隆并验证

右键单击关机状态的虚拟机，选择 **Convert to template**。再右键单击模板，选择 **Clone**，填写新的 ID 和主机名。我用 **Linked Clone** 做测试，它共享基础磁盘，单独保存改动。如果希望新磁盘独立于模板，可以选择 **Full Clone**。

![模板 9000 的克隆窗口：选择 Linked Clone，新主机名填写 dev-server-01](../../../blog/proxmox_ubuntu_vm_template.assets/linked-clone.png)

### 可选：首次启动前设置控制台登录密码

即使客户机网络不通，也能通过 Proxmox 的 **Console** 看到登录提示符。如果想从这里登录，请选中刚克隆的虚拟机，打开 **Cloud-Init → Password**，为这台虚拟机设置独立的密码，点击 **OK**。等 cloud-init 执行完毕后，在控制台输入配置片段里的 Linux 用户名（这里是 `kicey`）和刚设置的密码即可登录。

上面 vendor-data 片段中的顶层配置项 `ssh_pwauth: false` 会禁用 SSH 密码认证，但不影响本地控制台登录。远程登录仍然使用之前配置的 SSH 公钥。如果只需要 SSH 登录，可以跳过密码设置，直接启动虚拟机。

### 验证首次启动结果

启动虚拟机，在 **Console** 中等 `cloud-final.service` 执行完毕，再去 **Summary** 查看 IP。我的测试虚拟机在首次启动时就运行了 Guest Agent，既没写 `runcmd`，也没有额外重启。

在自己的电脑上用 `ssh` 登录，把下面的用户名和示例 IP 换成自己的用户名和 Summary 中显示的地址：

```bash
ssh kicey@192.0.2.10
```

进入客户机后，依次检查 cloud-init 的详细状态、Guest Agent 服务状态、根文件系统容量和当前用户所属的组：

```bash
cloud-init status --long
systemctl is-active qemu-guest-agent
df -h /
id
```

我的测试结果是 `extended_status: done`、`errors: []`、`recoverable_errors: {}`，Guest Agent 状态为 `active`，`kicey` 属于 `sudo` 组。扣除启动分区和文件系统开销后，64 GiB 的磁盘上有一个 61 GiB 的根文件系统。

如果 **Summary** 里迟迟看不到 IP，先在 **Console** 检查软件包下载是否报错，再确认 **Options → QEMU Guest Agent** 已启用。看到登录提示符时，cloud-init 可能还在后台安装软件包。

最后，即使是完整克隆，`cicustom` 引用的文件也在虚拟机磁盘之外。记得单独备份它，迁移时也要确保目标节点可以访问。我在文件名里保留了 `v1`，这样下次可以先用临时虚拟机测试新版配置，再更新模板。
